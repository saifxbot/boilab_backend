import { Module } from '@nestjs/common';
import {
  AdminGenresController,
  AdminMoodsController,
  AdminThemesController,
} from './admin-taxonomy.controller';
import { AdminTaxonomyService } from './admin-taxonomy.service';

/**
 * Genre/theme/mood administration. The three vocab tables share one generic
 * service; each kind is exposed under its own route prefix.
 */
@Module({
  controllers: [
    AdminGenresController,
    AdminThemesController,
    AdminMoodsController,
  ],
  providers: [AdminTaxonomyService],
})
export class AdminTaxonomyModule {}
