import {
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { PartitionMaintenanceService } from './maintenance/partition-maintenance.service';
import { WorkerModule } from './worker.module';

const bootstrapLogger = new Logger('WorkerBootstrap');

const PARTITION_MAINTENANCE_COMMAND =
  'partition-maintenance';

async function bootstrap(): Promise<void> {
  const command = process.argv[2];

  if (command !== PARTITION_MAINTENANCE_COMMAND) {
    throw new Error(
      `Unsupported worker command "${command ?? '<none>'}". ` +
      `Long-running queue consumption is not implemented. ` +
      `Use "${PARTITION_MAINTENANCE_COMMAND}" for the scheduled maintenance task.`,
    );
  }

  const app =
    await NestFactory.createApplicationContext(
      WorkerModule,
    );

  app.enableShutdownHooks();

  try {
    const config = app.get(ConfigService);

    const configuredMonthsAhead =
      config.getOrThrow<number>(
        'PARTITION_MAINTENANCE_MONTHS_AHEAD',
      );

    const rawMonthsAhead = process.argv[3];

    const monthsAhead =
      rawMonthsAhead === undefined
        ? configuredMonthsAhead
        : Number(rawMonthsAhead);

    const service = app.get(
      PartitionMaintenanceService,
    );

    await service.run(monthsAhead);
  } finally {
    await app.close();
  }
}

void bootstrap().catch((error: unknown) => {
  if (error instanceof Error) {
    bootstrapLogger.error(
      error.message,
      error.stack,
    );
  } else {
    bootstrapLogger.error(
      'Worker bootstrap failed with an unknown error.',
    );
  }

  process.exitCode = 1;
});
