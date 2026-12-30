import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db';
import { UpdateSubOrderStatusDto } from './dto/update-sub-order-status.dto';

type ParentOrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'PARTIALLY_SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

const ALLOWED_VENDOR_TRANSITIONS: Record<string, string[]> = {
  CONFIRMED: ['PACKED'],
  PACKED: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
};

@Injectable()
export class SubOrdersService {
  private async requireVendor(ownerId: string) {
    const vendor = await db.orm.public.Vendor.whereUnique({ ownerId }).first();
    if (!vendor) {
      throw new ForbiddenException('Only vendors can access fulfillment orders');
    }
    return vendor;
  }

  async listVendorSubOrders(ownerId: string) {
    const vendor = await this.requireVendor(ownerId);

    return db.orm.public.SubOrder.where({ vendorId: vendor.id })
      .orderBy((s) => s.createdAt.desc())
      .include('items')
      .include('order')
      .all();
  }

  async getVendorSubOrder(ownerId: string, subOrderId: string) {
    const vendor = await this.requireVendor(ownerId);

    const subOrder = await db.orm.public.SubOrder.whereUnique({
      id: subOrderId,
    })
      .include('items')
      .include('order')
      .first();

    if (!subOrder) {
      throw new NotFoundException('Sub-order not found');
    }
    if (subOrder.vendorId !== vendor.id) {
      throw new ForbiddenException('This sub-order belongs to another vendor');
    }

    const shippingAddress = await db.orm.public.Address.whereUnique({
      id: subOrder.order.shippingAddressId,
    }).first();

    return {
      ...subOrder,
      shippingAddress,
    };
  }

  async updateSubOrderStatus(
    ownerId: string,
    subOrderId: string,
    dto: UpdateSubOrderStatusDto,
  ) {
    const vendor = await this.requireVendor(ownerId);

    const result = await db.transaction(async (tx) => {
      const subOrder = await tx.orm.public.SubOrder.whereUnique({
        id: subOrderId,
      }).first();

      if (!subOrder) {
        throw new NotFoundException('Sub-order not found');
      }
      if (subOrder.vendorId !== vendor.id) {
        throw new ForbiddenException('This sub-order belongs to another vendor');
      }

      const allowedNext = ALLOWED_VENDOR_TRANSITIONS[subOrder.status] ?? [];
      if (!allowedNext.includes(dto.status)) {
        throw new BadRequestException(
          `Cannot transition sub-order from ${subOrder.status} to ${dto.status}. Allowed: ${
            allowedNext.length ? allowedNext.join(', ') : 'none'
          }`,
        );
      }

      const updatedSubOrder = await tx.orm.public.SubOrder.whereUnique({
        id: subOrder.id,
      }).updateFirst({
        status: dto.status,
      });

      // Recompute parent Order status from all sibling SubOrders
      const siblings = await tx.orm.public.SubOrder.where({
        orderId: subOrder.orderId,
      }).all();

      const statuses = siblings.map((s) =>
        s.id === subOrder.id ? dto.status : s.status,
      );

      let nextParentStatus: ParentOrderStatus = 'CONFIRMED';
      if (statuses.every((s) => s === 'DELIVERED')) {
        nextParentStatus = 'COMPLETED';
      } else if (statuses.every((s) => s === 'CANCELLED')) {
        nextParentStatus = 'CANCELLED';
      } else if (statuses.some((s) => s === 'SHIPPED' || s === 'DELIVERED')) {
        nextParentStatus = 'PARTIALLY_SHIPPED';
      }

      const parentOrder = await tx.orm.public.Order.whereUnique({
        id: subOrder.orderId,
      }).first();

      if (parentOrder && parentOrder.status !== nextParentStatus) {
        await tx.orm.public.Order.whereUnique({
          id: parentOrder.id,
        }).updateFirst({
          status: nextParentStatus,
        });
      }

      await tx.orm.public.AuditLog.create({
        actorId: ownerId,
        action: `SUB_ORDER_${dto.status}`,
        entityType: 'SubOrder',
        entityId: subOrder.id,
        metadata: {
          subOrderNumber: subOrder.subOrderNumber,
          fromStatus: subOrder.status,
          toStatus: dto.status,
          parentOrderId: subOrder.orderId,
          parentOrderStatus: nextParentStatus,
          note: dto.note ?? null,
        },
      });

      return {
        subOrder: updatedSubOrder,
        parentOrderId: subOrder.orderId,
        parentOrderStatus: nextParentStatus,
      };
    });

    return result;
  }
}