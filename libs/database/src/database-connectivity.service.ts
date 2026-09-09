import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { DatabaseService } from './database.service';

@Injectable()
export class DatabaseConnectivityService {
  private readonly logger = new Logger(
    DatabaseConnectivityService.name,
  );

  constructor(
    private readonly database: DatabaseService,
  ) {}

  async ping(): Promise<boolean> {
    try {
      const result = await this.database.query<{ ok: number }>(
        'SELECT 1 AS ok',
      );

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
}