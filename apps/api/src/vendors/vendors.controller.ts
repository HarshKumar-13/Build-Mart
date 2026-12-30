import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateKycDto } from './dto/update-kyc.dto';
import { VendorsService } from './vendors.service';

@Controller('vendors')
@UseGuards(JwtAuthGuard)
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Post()
  onboard(
    @Req() req: { user: { sub: string } },
    @Body() dto: CreateVendorDto,
  ) {
    return this.vendorsService.onboardVendor(req.user.sub, dto);
  }

  @Get('me')
  getMyVendor(@Req() req: { user: { sub: string } }) {
    return this.vendorsService.getMyVendor(req.user.sub);
  }

  @Patch(':id/kyc')
  updateKyc(
    @Param('id') id: string,
    @Req() req: { user: { sub: string } },
    @Body() dto: UpdateKycDto,
  ) {
    return this.vendorsService.updateKycStatus(id, req.user.sub, dto);
  }
}