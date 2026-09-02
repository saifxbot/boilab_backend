import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Public } from '@app/common/decorators/public.decorator';
import { RedisService } from '@app/redis/redis.service';
import { DatabaseConnectivityService } from '@app/database/database-connectivity.service';

@Controller()
export class HealthController {
  constructor(
    private readonly redis: RedisService,
    private readonly database: DatabaseConnectivityService,
  ) {}

  @Public()
  @Get('/health/live')
  live() {
    return { status: 'ok' };
  }

  @Public()
  @Get('/health/ready')
  async ready() {
    const databaseOk = await this.database
      .ping()
      .then(() => true)
      .catch(() => false);

    const redisOk = !this.redis.enabled
      ? true
      : await this.redis
          .ping()
          .then(() => true)
          .catch(() => false);

    if (!databaseOk || !redisOk) {
      throw new ServiceUnavailableException(
        'Critical dependency unavailable.',
      );
    }

    return {
      status: 'ready',
      dependencies: {
        database: 'ok',
        redis: this.redis.enabled ? 'ok' : 'disabled',
      },
    };
  }
}