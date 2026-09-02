import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(app: INestApplication) {
  const config = app.get(ConfigService);
  if (!config.get<boolean>('SWAGGER_ENABLED', false)) return;
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Ebook Platform API')
      .setDescription('API Specification v1.2 implementation surface')
      .setVersion('1.2')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup(config.get<string>('SWAGGER_PATH', 'docs'), app, document);
}
