import {
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

@Injectable()
export class DatabaseConnectivityService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseConnectivityService.name);
  private readonly pool: Pool;

  constructor(config: ConfigService) {
    this.pool = new Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
      max: 2,
      connectionTimeoutMillis: 1500,
      idleTimeoutMillis: 10_000,
      application_name: 'ebook-platform-api-health',

      ssl: {
        rejectUnauthorized: false,
      },
    });
  }

  async ping(): Promise<boolean> {
    try {
      const result = await this.pool.query('SELECT 1 AS ok');
      return result.rowCount === 1;
    } catch (error) {
      if (error instanceof Error) {
        this.logger.error(
          `Database connectivity check failed: ${error.message}`,
          error.stack,
        );
      } else {
        this.logger.error(
          'Database connectivity check failed with an unknown error.',
        );
      }

      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}