export type UserRole = 'BUYER' | 'VENDOR_OWNER' | 'VENDOR_STAFF' | 'ADMIN';

export interface AuthUser {
  id: string;
  phone: string;
  fullName: string;
  role: UserRole;
  dpdpConsentAt: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

export interface VendorSummary {
  id: string;
  legalName: string;
  tradeName: string;
  gstin: string;
  kycStatus: string;
  supportEmail: string;
  supportPhone: string;
}

export interface Inventory {
  id: string;
  skuId: string;
  availableQty: number;
  reservedQty: number;
  version: number;
}

export interface ProductSku {
  id: string;
  productId: string;
  skuCode: string;
  variantName: string;
  unit: string;
  mrpPaise: number;
  sellingPricePaise: number;
  minOrderQty: number;
  isActive: boolean;
  inventory: Inventory | null;
}

export interface Product {
  id: string;
  vendorId: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  brand: string;
  countryOfOrigin: string;
  hsnCode: string;
  gstRateBps: number;
  isBisCertified: boolean;
  bisLicenseNo: string | null;
  isActive: boolean;
  category?: Category;
  vendor?: VendorSummary;
  skus: ProductSku[];
}

export interface CartItem {
  skuId: string;
  productId: string;
  productSlug: string;
  productTitle: string;
  brand: string;
  skuCode: string;
  variantName: string;
  unit: string;
  hsnCode: string;
  gstRateBps: number;
  unitPricePaise: number;
  mrpPaise: number;
  minOrderQty: number;
  availableQty: number;
  vendorName: string;
  quantity: number;
}