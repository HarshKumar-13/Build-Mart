import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class CreateVendorDto {
  @IsString()
  @MinLength(2)
  legalName: string;

  @IsString()
  @MinLength(2)
  tradeName: string;

  @IsString()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    message: 'Invalid 15-character Indian GSTIN format',
  })
  gstin: string;

  @IsString()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, {
    message: 'Invalid 10-character Indian PAN format',
  })
  pan: string;

  @IsEmail()
  supportEmail: string;

  @IsString()
  @Matches(/^\+91[6-9]\d{9}$/, {
    message: 'Support phone must be in +91XXXXXXXXXX format',
  })
  supportPhone: string;
}