import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateKycDto } from './dto/update-kyc.dto';

@Injectable()
export class VendorsService {
  async onboardVendor(ownerId: string, dto: CreateVendorDto) {
    const existingByOwner = await db.orm.public.Vendor.whereUnique({
      ownerId,
    }).first();
    if (existingByOwner) {
      throw new ConflictException('User already owns a vendor account');
    }

    const existingByGstin = await db.orm.public.Vendor.whereUnique({
      gstin: dto.gstin,
    }).first();
    if (existingByGstin) {
      throw new ConflictException('A vendor with this GSTIN already exists');
    }

    const vendor = await db.orm.public.Vendor.create({
      ownerId,
      legalName: dto.legalName,
      tradeName: dto.tradeName,
      gstin: dto.gstin,
      pan: dto.pan,
      supportEmail: dto.supportEmail,
      supportPhone: dto.supportPhone,
    });

    await db.orm.public.User.whereUnique({ id: ownerId }).updateFirst({
      role: 'VENDOR_OWNER',
    });

    await db.orm.public.AuditLog.create({
      actorId: ownerId,
      action: 'VENDOR_ONBOARDED',
      entityType: 'Vendor',
      entityId: vendor.id,
      metadata: { gstin: vendor.gstin, tradeName: vendor.tradeName },
    });

    return vendor;
  }

  async getMyVendor(ownerId: string) {
    const vendor = await db.orm.public.Vendor.whereUnique({
      ownerId,
    }).first();

    if (!vendor) {
      throw new NotFoundException('Vendor profile not found for this user');
    }
    return vendor;
  }

  async updateKycStatus(
    vendorId: string,
    actorId: string,
    dto: UpdateKycDto,
  ) {
    const vendor = await db.orm.public.Vendor.whereUnique({
      id: vendorId,
    }).first();

    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }

    const updated = await db.orm.public.Vendor.whereUnique({
      id: vendorId,
    }).updateFirst({
      kycStatus: dto.kycStatus,
    });

    await db.orm.public.AuditLog.create({
      actorId,
      action: `VENDOR_KYC_${dto.kycStatus}`,
      entityType: 'Vendor',
      entityId: vendorId,
      metadata: { reason: dto.reason ?? null },
    });

    return updated;
  }
}