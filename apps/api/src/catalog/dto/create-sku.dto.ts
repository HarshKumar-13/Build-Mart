import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateSkuDto {
  @IsString()
  @MinLength(3)
  skuCode: string;

  @IsString()
  @MinLength(2)
  variantName: string;

  @IsString()
  @MinLength(1)
  unit: string;

  @IsInt()
  @Min(1)
  mrpPaise: number;

  @IsInt()
  @Min(1)
  sellingPricePaise: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minOrderQty?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  initialStock?: number;
}