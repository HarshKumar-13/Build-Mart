import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { db } from '../prisma/db';
import { CreateOrderDto } from './dto/create-order.dto';

interface PricedLine {
  vendorId: string;
  skuId: string;
  productTitle: string;
  skuCode: string;
  hsnCode: string;
  gstRateBps: number;
  unitPricePaise: number;
  quantity: number;
  lineSubtotalPaise: number;
  lineTaxPaise: number;
  lineTotalPaise: number;
}

@Injectable()
export class OrdersService {
  private generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    return `BM-${year}-${suffix}`;
  }

  async createOrder(buyerId: string, dto: CreateOrderDto) {
    // 1. Idempotency check
    const existingOrder = await db.orm.public.Order.whereUnique({
      idempotencyKey: dto.idempotencyKey,
    })
      .include('subOrders', (s) => s.include('items'))
      .first();

    if (existingOrder) {
      if (existingOrder.buyerId !== buyerId) {
        throw new ConflictException('Idempotency key already used');
      }
      return existingOrder;
    }

    // 2. Reject duplicate SKUs in the same request
    const uniqueSkuIds = new Set(dto.items.map((i) => i.skuId));
    if (uniqueSkuIds.size !== dto.items.length) {
      throw new BadRequestException(
        'Duplicate skuId entries in items array; combine quantities instead',
      );
    }

    // 3. Validate shipping address ownership
    const address = await db.orm.public.Address.whereUnique({
      id: dto.shippingAddressId,
    }).first();
    if (!address) {
      throw new NotFoundException('Shipping address not found');
    }
    if (address.userId !== buyerId) {
      throw new ForbiddenException('Shipping address does not belong to you');
    }

    // 4. Atomic reservation + multi-vendor order creation
    const orderId = await db.transaction(async (tx) => {
      const pricedLines: PricedLine[] = [];

      for (const item of dto.items) {
        const sku = await tx.orm.public.ProductSku.whereUnique({
          id: item.skuId,
        })
          .include('product')
          .include('inventory')
          .first();

        if (!sku || !sku.isActive || !sku.product.isActive) {
          throw new NotFoundException(`Active SKU not found: ${item.skuId}`);
        }

        if (item.quantity < sku.minOrderQty) {
          throw new BadRequestException(
            `Minimum order quantity for ${sku.skuCode} is ${sku.minOrderQty}`,
          );
        }

        if (!sku.inventory || sku.inventory.availableQty < item.quantity) {
          throw new ConflictException(
            `Insufficient stock for SKU ${sku.skuCode}`,
          );
        }

        // Optimistic lock update on inventory
        const updatedInventory = await tx.orm.public.Inventory.where({
          skuId: sku.id,
          version: sku.inventory.version,
        }).updateFirst({
          availableQty: sku.inventory.availableQty - item.quantity,
          reservedQty: sku.inventory.reservedQty + item.quantity,
          version: sku.inventory.version + 1,
        });

        if (!updatedInventory) {
          throw new ConflictException(
            `Concurrent stock update for SKU ${sku.skuCode}; please retry`,
          );
        }

        const lineSubtotalPaise = sku.sellingPricePaise * item.quantity;
        const lineTaxPaise = Math.round(
          (lineSubtotalPaise * sku.product.gstRateBps) / 10000,
        );
        const lineTotalPaise = lineSubtotalPaise + lineTaxPaise;

        pricedLines.push({
          vendorId: sku.product.vendorId,
          skuId: sku.id,
          productTitle: sku.product.title,
          skuCode: sku.skuCode,
          hsnCode: sku.product.hsnCode,
          gstRateBps: sku.product.gstRateBps,
          unitPricePaise: sku.sellingPricePaise,
          quantity: item.quantity,
          lineSubtotalPaise,
          lineTaxPaise,
          lineTotalPaise,
        });
      }

      // Group lines by vendor
      const byVendor = new Map<string, PricedLine[]>();
      for (const line of pricedLines) {
        const list = byVendor.get(line.vendorId) ?? [];
        list.push(line);
        byVendor.set(line.vendorId, list);
      }

      const subtotalPaise = pricedLines.reduce(
        (sum, l) => sum + l.lineSubtotalPaise,
        0,
      );
      const taxPaise = pricedLines.reduce((sum, l) => sum + l.lineTaxPaise, 0);
      const deliveryFeePaise = 0;
      const totalPaise = subtotalPaise + taxPaise + deliveryFeePaise;
      const orderNumber = this.generateOrderNumber();

      const order = await tx.orm.public.Order.create({
        orderNumber,
        buyerId,
        shippingAddressId: dto.shippingAddressId,
        subtotalPaise,
        taxPaise,
        deliveryFeePaise,
        totalPaise,
        idempotencyKey: dto.idempotencyKey,
      });

      let vendorIndex = 1;
      for (const [vendorId, lines] of byVendor.entries()) {
        const subSubtotal = lines.reduce(
          (sum, l) => sum + l.lineSubtotalPaise,
          0,
        );
        const subTax = lines.reduce((sum, l) => sum + l.lineTaxPaise, 0);

        const subOrder = await tx.orm.public.SubOrder.create({
          subOrderNumber: `${orderNumber}-V${vendorIndex++}`,
          orderId: order.id,
          vendorId,
          subtotalPaise: subSubtotal,
          taxPaise: subTax,
          totalPaise: subSubtotal + subTax,
        });

        for (const line of lines) {
          await tx.orm.public.OrderItem.create({
            subOrderId: subOrder.id,
            skuId: line.skuId,
            productTitle: line.productTitle,
            skuCode: line.skuCode,
            hsnCode: line.hsnCode,
            gstRateBps: line.gstRateBps,
            unitPricePaise: line.unitPricePaise,
            quantity: line.quantity,
            lineTaxPaise: line.lineTaxPaise,
            lineTotalPaise: line.lineTotalPaise,
          });
        }
      }

      // 15-minute reservation TTL
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      for (const line of pricedLines) {
        await tx.orm.public.InventoryReservation.create({
          skuId: line.skuId,
          userId: buyerId,
          orderId: order.id,
          quantity: line.quantity,
          expiresAt,
        });
      }

      await tx.orm.public.AuditLog.create({
        actorId: buyerId,
        action: 'ORDER_CREATED',
        entityType: 'Order',
        entityId: order.id,
        metadata: {
          orderNumber,
          vendorCount: byVendor.size,
          totalPaise,
        },
      });

      return order.id;
    });

    return this.getOrderById(buyerId, orderId);
  }

  async confirmPayment(buyerId: string, orderId: string) {
    await db.transaction(async (tx) => {
      const order = await tx.orm.public.Order.whereUnique({
        id: orderId,
      }).first();

      if (!order) {
        throw new NotFoundException('Order not found');
      }
      if (order.buyerId !== buyerId) {
        throw new ForbiddenException('You do not have access to this order');
      }
      if (order.status !== 'PENDING_PAYMENT') {
        throw new ConflictException(
          `Order cannot be confirmed in status ${order.status}`,
        );
      }

      const reservations = await tx.orm.public.InventoryReservation.where({
        orderId: order.id,
        status: 'ACTIVE',
      }).all();

      const now = new Date();
      for (const res of reservations) {
        if (res.expiresAt < now) {
          throw new ConflictException(
            'Inventory reservation has expired; please create a new order',
          );
        }

        const inv = await tx.orm.public.Inventory.whereUnique({
          skuId: res.skuId,
        }).first();

        if (!inv || inv.reservedQty < res.quantity) {
          throw new ConflictException('Inventory reservation mismatch');
        }

        const committedInv = await tx.orm.public.Inventory.where({
          skuId: res.skuId,
          version: inv.version,
        }).updateFirst({
          reservedQty: inv.reservedQty - res.quantity,
          version: inv.version + 1,
        });

        if (!committedInv) {
          throw new ConflictException(
            'Concurrent inventory update during payment confirmation; please retry',
          );
        }

        await tx.orm.public.InventoryReservation.whereUnique({
          id: res.id,
        }).updateFirst({ status: 'COMMITTED' });
      }

      await tx.orm.public.Order.whereUnique({ id: order.id }).updateFirst({
        status: 'CONFIRMED',
        paymentStatus: 'CAPTURED',
      });

      await tx.orm.public.SubOrder.where({ orderId: order.id }).updateAll({
        status: 'CONFIRMED',
      });

      await tx.orm.public.AuditLog.create({
        actorId: buyerId,
        action: 'ORDER_PAYMENT_CONFIRMED',
        entityType: 'Order',
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber },
      });
    });

    return this.getOrderById(buyerId, orderId);
  }

  async cancelOrder(buyerId: string, orderId: string) {
    await db.transaction(async (tx) => {
      const order = await tx.orm.public.Order.whereUnique({
        id: orderId,
      }).first();

      if (!order) {
        throw new NotFoundException('Order not found');
      }
      if (order.buyerId !== buyerId) {
        throw new ForbiddenException('You do not have access to this order');
      }
      if (order.status !== 'PENDING_PAYMENT') {
        throw new ConflictException(
          `Only PENDING_PAYMENT orders can be cancelled directly (current: ${order.status})`,
        );
      }

      const reservations = await tx.orm.public.InventoryReservation.where({
        orderId: order.id,
        status: 'ACTIVE',
      }).all();

      for (const res of reservations) {
        const inv = await tx.orm.public.Inventory.whereUnique({
          skuId: res.skuId,
        }).first();

        if (inv) {
          await tx.orm.public.Inventory.where({
            skuId: res.skuId,
            version: inv.version,
          }).updateFirst({
            availableQty: inv.availableQty + res.quantity,
            reservedQty: Math.max(0, inv.reservedQty - res.quantity),
            version: inv.version + 1,
          });
        }

        await tx.orm.public.InventoryReservation.whereUnique({
          id: res.id,
        }).updateFirst({ status: 'RELEASED' });
      }

      await tx.orm.public.Order.whereUnique({ id: order.id }).updateFirst({
        status: 'CANCELLED',
        paymentStatus: 'FAILED',
      });

      await tx.orm.public.SubOrder.where({ orderId: order.id }).updateAll({
        status: 'CANCELLED',
      });

      await tx.orm.public.AuditLog.create({
        actorId: buyerId,
        action: 'ORDER_CANCELLED',
        entityType: 'Order',
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber },
      });
    });

    return this.getOrderById(buyerId, orderId);
  }

  async listMyOrders(buyerId: string) {
    return db.orm.public.Order.where({ buyerId })
      .orderBy((o) => o.createdAt.desc())
      .include('subOrders', (s) => s.include('items'))
      .all();
  }

  async getOrderById(buyerId: string, orderId: string) {
    const order = await db.orm.public.Order.whereUnique({ id: orderId })
      .include('shippingAddress')
      .include('subOrders', (s) => s.include('items'))
      .include('reservations')
      .first();

    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.buyerId !== buyerId) {
      throw new ForbiddenException('You do not have access to this order');
    }
    return order;
  }
}