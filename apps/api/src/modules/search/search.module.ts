import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

/**
 * Public search (API spec v1.2 "Search", MVP): PostgreSQL FTS + pg_trgm over
 * published books and active authors/translators. GET /search?q&type&page&limit.
 * Suggestions and search-history are P1/Later and not yet wired.
 */
@Module({
  controllers: [SearchController],
  providers: [SearchService],
})
export class SearchModule {}
