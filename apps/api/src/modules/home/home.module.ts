import { Module } from '@nestjs/common';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

/**
 * Aggregated reader home feed: curated sections (active home_sections),
 * new releases, popular, genres, and continue-reading for authenticated users.
 */
@Module({
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
