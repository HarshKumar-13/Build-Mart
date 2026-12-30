import { Injectable } from '@nestjs/common';
import { db } from '../prisma/db';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddressesService {
  async create(userId: string, dto: CreateAddressDto) {
    return db.transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.orm.public.Address.where({
          userId,
          isDefault: true,
        }).updateAll({ isDefault: false });
      }

      return tx.orm.public.Address.create({
        userId,
        label: dto.label ?? 'Site',
        line1: dto.line1,
        line2: dto.line2 ?? null,
        city: dto.city,
        state: dto.state,
        pincode: dto.pincode,
        isDefault: dto.isDefault ?? false,
      });
    });
  }

  async listByUser(userId: string) {
    return db.orm.public.Address.where({ userId }).all();
  }
}