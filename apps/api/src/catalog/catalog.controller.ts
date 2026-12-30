import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CatalogService } from './catalog.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateSkuDto } from './dto/create-sku.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @UseGuards(JwtAuthGuard)
  @Post('categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalogService.createCategory(dto);
  }

  @Get('categories')
  listCategories() {
    return this.catalogService.listCategories();
  }

  @UseGuards(JwtAuthGuard)
  @Post('products')
  createProduct(
    @Req() req: { user: { sub: string } },
    @Body() dto: CreateProductDto,
  ) {
    return this.catalogService.createProduct(req.user.sub, dto);
  }

  @Get('products')
  listProducts(
    @Query('categoryId') categoryId?: string,
    @Query('vendorId') vendorId?: string,
  ) {
    return this.catalogService.listProducts(categoryId, vendorId);
  }

  @Get('products/:slug')
  getProduct(@Param('slug') slug: string) {
    return this.catalogService.getProductBySlug(slug);
  }

  @UseGuards(JwtAuthGuard)
  @Post('products/:productId/skus')
  createSku(
    @Req() req: { user: { sub: string } },
    @Param('productId') productId: string,
    @Body() dto: CreateSkuDto,
  ) {
    return this.catalogService.createSku(req.user.sub, productId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('skus/:skuId/inventory')
  updateInventory(
    @Req() req: { user: { sub: string } },
    @Param('skuId') skuId: string,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.catalogService.updateInventory(req.user.sub, skuId, dto);
  }
}