import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Post()
  create(
    @Req() req: { user: { sub: string } },
    @Body() dto: CreateAddressDto,
  ) {
    return this.addressesService.create(req.user.sub, dto);
  }

  @Get()
  list(@Req() req: { user: { sub: string } }) {
    return this.addressesService.listByUser(req.user.sub);
  }
}