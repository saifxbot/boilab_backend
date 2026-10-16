import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

/**
 * Public catalog: book list/detail, preview policy and signed preview-sample
 * access. Only PUBLISHED books surface; detail enriches with the caller's
 * reading state when authenticated (OptionalAuth).
 */
@Module({
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
