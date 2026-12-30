import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateKycDto {
  @IsIn(['VERIFIED', 'REJECTED', 'SUSPENDED'])
  kycStatus: 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

  @IsOptional()
  @IsString()
  reason?: string;
}