import type { INestApplication } from '@nestjs/common';
import { ValidationPipe, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import { json, urlencoded } from 'express';
import helmet from 'helmet';

export function configureHttp(app: INestApplication) {
  const config = app.get(ConfigService);

  const http = app.getHttpAdapter().getInstance() as Express;

  http.disable('x-powered-by');
  http.set('trust proxy', config.get<number>('TRUST_PROXY', 1));

  app.use(helmet());

  app.use(
    json({
      limit: config.get<string>('JSON_BODY_LIMIT', '256kb'),
    }),
  );

  app.use(
    urlencoded({
      extended: false,
      limit: config.get<string>('JSON_BODY_LIMIT', '256kb'),
    }),
  );

  const origins = config
    .get<string>('CORS_ORIGINS', '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Idempotency-Key',
      'If-Match',
      'X-Request-Id',
    ],
    exposedHeaders: ['ETag', 'X-Request-Id'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    }),
  );

  app.setGlobalPrefix(config.get<string>('API_PREFIX', 'api/v1'), {
    exclude: ['health/live', 'health/ready', 'metrics'],
  });
}