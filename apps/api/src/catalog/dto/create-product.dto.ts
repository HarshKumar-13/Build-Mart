import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @IsUUID()
  categoryId: string;

  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must use lowercase letters, numbers, and hyphens only',
  })
  slug: string;

  @IsString()
  @MinLength(10)
  description: string;

  @IsString()
  @MinLength(2)
  brand: string;

  @IsOptional()
  @IsString()
  countryOfOrigin?: string;

  @IsString()
  @Matches(/^\d{4}(\d{2})?(\d{2})?$/, {
    message: 'HSN code must be 4, 6, or 8 digits',
  })
  hsnCode: string;

  @IsInt()
  @IsIn([0, 500, 1200, 1800, 2800], {
    message: 'gstRateBps must be a valid Indian GST slab (0, 500, 1200, 1800, 2800)',
  })
  gstRateBps: number;

  @IsOptional()
  @IsBoolean()
  isBisCertified?: boolean;

  @IsOptional()
  @IsString()
  bisLicenseNo?: string;
}