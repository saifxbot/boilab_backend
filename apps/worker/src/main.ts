import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });
  app.enableShutdownHooks();
  // TODO: bind SQS consumers / EventBridge scheduled-job handlers.
  // Every handler must have timeout, retry/backoff, idempotency and a terminal failure path.
}
void bootstrap();
