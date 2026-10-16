import { Module } from '@nestjs/common';
import { AnnotationSupportService } from './annotation-support.service';
import { BookmarksController } from './bookmarks.controller';
import { BookmarksService } from './bookmarks.service';
import { HighlightsController } from './highlights.controller';
import { HighlightsService } from './highlights.service';

/**
 * Reader annotations (API spec v1.2 "Annotations"): bookmarks and highlights
 * (MVP). Notes are P1 and not yet wired. Each annotation is bound to the book's
 * active publication version; deletes are soft tombstones for offline sync.
 */
@Module({
  controllers: [BookmarksController, HighlightsController],
  providers: [BookmarksService, HighlightsService, AnnotationSupportService],
})
export class AnnotationsModule {}
