import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateSubOrderStatusDto } from './dto/update-sub-order-status.dto';
import { SubOrdersService } from './sub-orders.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class SubOrdersController {
  constructor(private readonly subOrdersService: SubOrdersService) {}

  @Get('vendors/me/sub-orders')
  listMyVendorSubOrders(@Req() req: { user: { sub: string } }) {
    return this.subOrdersService.listVendorSubOrders(req.user.sub);
  }

  @Get('sub-orders/:id')
  getVendorSubOrder(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.subOrdersService.getVendorSubOrder(req.user.sub, id);
  }

  @Patch('sub-orders/:id/status')
  updateStatus(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
    @Body() dto: UpdateSubOrderStatusDto,
  ) {
    return this.subOrdersService.updateSubOrderStatus(req.user.sub, id, dto);
  }
}