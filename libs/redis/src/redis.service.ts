import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client?: Redis;
  readonly keyPrefix: string;
  readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.keyPrefix = config.get<string>('REDIS_KEY_PREFIX', 'ebook:');

    const redisUrl = config.get<string>('REDIS_URL')?.trim();

    this.enabled = Boolean(redisUrl);

    if (!redisUrl) {
      this.client = undefined;
      return;
    }

    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
    });
  }

  key(...parts: string[]) {
    return `${this.keyPrefix}${parts.join(':')}`;
  }

  async ping() {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Redis is not configured.',
      );
    }

    return this.client.ping();
  }

  async onModuleDestroy() {
    if (!this.client) {
      return;
    }

    await this.client.quit();
  }
}