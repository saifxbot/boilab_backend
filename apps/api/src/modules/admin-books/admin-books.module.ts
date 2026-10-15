import { Module } from '@nestjs/common';
import { AdminBooksController } from './admin-books.controller';
import { AdminBooksService } from './admin-books.service';
import { AdminBookVersionsController } from './admin-book-versions.controller';
import { AdminBookVersionsService } from './admin-book-versions.service';
import { AdminBookAssetsController } from './admin-book-assets.controller';
import { AdminBookAssetsService } from './admin-book-assets.service';

@Module({
  controllers: [
    AdminBooksController,
    AdminBookVersionsController,
    AdminBookAssetsController,
  ],
  providers: [
    AdminBooksService,
    AdminBookVersionsService,
    AdminBookAssetsService,
  ],
})
export class AdminBooksModule {}
