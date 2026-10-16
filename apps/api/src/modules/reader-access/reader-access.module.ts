import { Module } from '@nestjs/common';
import { ReaderAccessController } from './reader-access.controller';
import { ReaderAccessService } from './reader-access.service';

/**
 * Authenticated reader access: short-lived signed EPUB delivery for the active
 * published version (POST /books/:id/access) and a cheap preflight
 * (GET /books/:id/access-status). Never issues a permanent S3 URL.
 */
@Module({
  controllers: [ReaderAccessController],
  providers: [ReaderAccessService],
})
export class ReaderAccessModule {}
