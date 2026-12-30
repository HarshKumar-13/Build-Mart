import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { SubOrdersController } from './sub-orders.controller';
import { SubOrdersService } from './sub-orders.service';

@Module({
  imports: [AuthModule],
  controllers: [OrdersController, SubOrdersController],
  providers: [OrdersService, SubOrdersService],
  exports: [OrdersService, SubOrdersService],
})
export class OrdersModule {}