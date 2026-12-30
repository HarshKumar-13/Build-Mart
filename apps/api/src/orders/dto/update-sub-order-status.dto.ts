import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSubOrderStatusDto {
  @IsIn(['PACKED', 'SHIPPED', 'DELIVERED'])
  status: 'PACKED' | 'SHIPPED' | 'DELIVERED';

  @IsOptional()
  @IsString()
  @MaxLength(250)
  note?: string;
}