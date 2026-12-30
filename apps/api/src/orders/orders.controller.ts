import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(
    @Req() req: { user: { sub: string } },
    @Body() dto: CreateOrderDto,
  ) {
    return this.ordersService.createOrder(req.user.sub, dto);
  }

  @Get()
  list(@Req() req: { user: { sub: string } }) {
    return this.ordersService.listMyOrders(req.user.sub);
  }

  @Get(':id')
  getOne(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.ordersService.getOrderById(req.user.sub, id);
  }

  @Post(':id/confirm-payment')
  confirmPayment(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.ordersService.confirmPayment(req.user.sub, id);
  }

  @Post(':id/cancel')
  cancel(
    @Req() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.ordersService.cancelOrder(req.user.sub, id);
  }
}