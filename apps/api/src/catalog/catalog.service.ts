import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateSkuDto } from './dto/create-sku.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';

@Injectable()
export class CatalogService {
  private async requireVerifiedVendor(ownerId: string) {
    const vendor = await db.orm.public.Vendor.whereUnique({ ownerId }).first();
    if (!vendor) {
      throw new ForbiddenException('Only onboarded vendors can manage catalog items');
    }
    if (vendor.kycStatus !== 'VERIFIED') {
      throw new ForbiddenException('Vendor KYC must be VERIFIED before listing products');
    }
    return vendor;
  }

  async createCategory(dto: CreateCategoryDto) {
    const existing = await db.orm.public.Category.whereUnique({
      slug: dto.slug,
    }).first();
    if (existing) {
      throw new ConflictException('Category slug already exists');
    }

    if (dto.parentId) {
      const parent = await db.orm.public.Category.whereUnique({
        id: dto.parentId,
      }).first();
      if (!parent) {
        throw new NotFoundException('Parent category not found');
      }
    }

    return db.orm.public.Category.create({
      name: dto.name,
      slug: dto.slug,
      parentId: dto.parentId ?? null,
    });
  }

  async listCategories() {
    return db.orm.public.Category.all();
  }

  async createProduct(ownerId: string, dto: CreateProductDto) {
    const vendor = await this.requireVerifiedVendor(ownerId);

    if (dto.isBisCertified && !dto.bisLicenseNo) {
      throw new BadRequestException(
        'bisLicenseNo is required when isBisCertified is true',
      );
    }

    const category = await db.orm.public.Category.whereUnique({
      id: dto.categoryId,
    }).first();
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const existing = await db.orm.public.Product.whereUnique({
      slug: dto.slug,
    }).first();
    if (existing) {
      throw new ConflictException('Product slug already exists');
    }

    return db.orm.public.Product.create({
      vendorId: vendor.id,
      categoryId: dto.categoryId,
      title: dto.title,
      slug: dto.slug,
      description: dto.description,
      brand: dto.brand,
      countryOfOrigin: dto.countryOfOrigin ?? 'India',
      hsnCode: dto.hsnCode,
      gstRateBps: dto.gstRateBps,
      isBisCertified: dto.isBisCertified ?? false,
      bisLicenseNo: dto.bisLicenseNo ?? null,
    });
  }

  async listProducts(categoryId?: string, vendorId?: string) {
    const base = db.orm.public.Product
      .include('category')
      .include('vendor')
      .include('skus', (s) => s.where({ isActive: true }).include('inventory'));

    if (categoryId && vendorId) {
      return base.where({ isActive: true, categoryId, vendorId }).all();
    }
    if (categoryId) {
      return base.where({ isActive: true, categoryId }).all();
    }
    if (vendorId) {
      return base.where({ isActive: true, vendorId }).all();
    }
    return base.where({ isActive: true }).all();
  }

  async getProductBySlug(slug: string) {
    const product = await db.orm.public.Product.whereUnique({ slug })
      .include('category')
      .include('vendor')
      .include('skus', (s) => s.where({ isActive: true }).include('inventory'))
      .first();

    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async createSku(ownerId: string, productId: string, dto: CreateSkuDto) {
    const vendor = await this.requireVerifiedVendor(ownerId);

    if (dto.sellingPricePaise > dto.mrpPaise) {
      throw new BadRequestException(
        'sellingPricePaise cannot exceed mrpPaise under Indian Legal Metrology rules',
      );
    }

    const product = await db.orm.public.Product.whereUnique({
      id: productId,
    }).first();
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if (product.vendorId !== vendor.id) {
      throw new ForbiddenException('You can only add SKUs to your own products');
    }

    const existingSku = await db.orm.public.ProductSku.whereUnique({
      skuCode: dto.skuCode,
    }).first();
    if (existingSku) {
      throw new ConflictException('SKU code already exists');
    }

    return db.transaction(async (tx) => {
      const sku = await tx.orm.public.ProductSku.create({
        productId: product.id,
        skuCode: dto.skuCode,
        variantName: dto.variantName,
        unit: dto.unit,
        mrpPaise: dto.mrpPaise,
        sellingPricePaise: dto.sellingPricePaise,
        minOrderQty: dto.minOrderQty ?? 1,
      });

      const inventory = await tx.orm.public.Inventory.create({
        skuId: sku.id,
        availableQty: dto.initialStock ?? 0,
      });

      return { ...sku, inventory };
    });
  }

  async updateInventory(
    ownerId: string,
    skuId: string,
    dto: UpdateInventoryDto,
  ) {
    const vendor = await this.requireVerifiedVendor(ownerId);

    const sku = await db.orm.public.ProductSku.whereUnique({ id: skuId })
      .include('product')
      .include('inventory')
      .first();

    if (!sku) {
      throw new NotFoundException('SKU not found');
    }
    if (sku.product.vendorId !== vendor.id) {
      throw new ForbiddenException(
        'You can only update inventory for your own SKUs',
      );
    }
    if (!sku.inventory) {
      throw new NotFoundException('Inventory record not found for this SKU');
    }

    return db.orm.public.Inventory.whereUnique({ skuId }).updateFirst({
      availableQty: dto.availableQty,
      version: sku.inventory.version + 1,
    });
  }
}