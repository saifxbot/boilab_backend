import { Module } from '@nestjs/common';
import { AdminBooksController } from './admin-books.controller';
import { AdminBooksService } from './admin-books.service';
import { AdminBookVersionsController } from './admin-book-versions.controller';
import { AdminBookVersionsService } from './admin-book-versions.service';
import { AdminBookAssetsController } from './admin-book-assets.controller';
import { AdminBookAssetsService } from './admin-book-assets.service';
import { AdminBookWorkflowController } from './admin-book-workflow.controller';
import { AdminBookWorkflowService } from './admin-book-workflow.service';
import { AdminBookPreviewSettingsController } from './admin-book-preview-settings.controller';
import { AdminBookPreviewSettingsService } from './admin-book-preview-settings.service';

@Module({
  controllers: [
    AdminBooksController,
    AdminBookVersionsController,
    AdminBookAssetsController,
    AdminBookWorkflowController,
    AdminBookPreviewSettingsController,
  ],
  providers: [
    AdminBooksService,
    AdminBookVersionsService,
    AdminBookAssetsService,
    AdminBookWorkflowService,
    AdminBookPreviewSettingsService,
  ],
})
export class AdminBooksModule {}
