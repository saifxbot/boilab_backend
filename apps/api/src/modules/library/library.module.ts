import { Module } from '@nestjs/common';
import { BookCardService } from './book-card.service';
import { LibraryController } from './library.controller';
import { LibraryService } from './library.service';
import { ReadingProgressController } from './reading-progress.controller';
import { ReadingProgressService } from './reading-progress.service';

/**
 * Reader library and cross-device reading progress (API spec v1.2
 * "Library & Progress"):
 *   - /me/library (list/summary/PUT/DELETE)
 *   - /me/reading-progress (list/get/PUT)
 */
@Module({
  controllers: [
    LibraryController,
    ReadingProgressController,
  ],
  providers: [LibraryService, ReadingProgressService, BookCardService],
})
export class LibraryModule {}
