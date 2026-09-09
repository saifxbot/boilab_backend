import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';

interface ExpectedPartitionRow extends QueryResultRow {
  parent_name: string;
  child_name: string;
  attached: boolean;
}

interface DefaultPartitionRow extends QueryResultRow {
  default_partition_count: string;
}

@Injectable()
export class PartitionMaintenanceService {
  private readonly logger = new Logger(
    PartitionMaintenanceService.name,
  );

  private readonly minHorizonMonths: number;

  constructor(
    private readonly database: DatabaseService,
    config: ConfigService,
  ) {
    this.minHorizonMonths =
      config.getOrThrow<number>(
        'PARTITION_MIN_HORIZON_MONTHS',
      );
  }

  async run(monthsAhead: number): Promise<void> {
    if (
      !Number.isInteger(monthsAhead) ||
      monthsAhead < 1 ||
      monthsAhead > 24
    ) {
      throw new Error(
        `monthsAhead must be an integer between 1 and 24; received ${monthsAhead}`,
      );
    }

    if (this.minHorizonMonths >= monthsAhead) {
      throw new Error(
        `PARTITION_MIN_HORIZON_MONTHS (${this.minHorizonMonths}) must be lower than monthsAhead (${monthsAhead}).`,
      );
    }

    const startedAt = Date.now();

    /*
     * Inspect the minimum operational horizon before attempting
     * maintenance. Missing partitions here indicate that the
     * configured safety buffer has already been breached.
     *
     * Maintenance is still allowed to continue so it can repair
     * the condition.
     */
    const preMaintenancePartitions =
      await this.getExpectedPartitions(
        this.minHorizonMonths,
      );

    const preMaintenanceMissing =
      preMaintenancePartitions.rows.filter(
        (row) => !row.attached,
      );

    if (preMaintenanceMissing.length > 0) {
      this.logger.warn(
        JSON.stringify({
          event: 'partition_horizon_below_minimum',
          minHorizonMonths:
            this.minHorizonMonths,
          missingPartitions:
            preMaintenanceMissing,
        }),
      );
    }

    /*
     * Ensure the full configured target horizon exists.
     */
    await this.database.query(
      'SELECT app_database.ensure_monthly_partitions($1)',
      [monthsAhead],
    );

    /*
     * Verify the full target horizon after maintenance.
     */
    const expectedPartitions =
      await this.getExpectedPartitions(
        monthsAhead,
      );

    const missingPartitions =
      expectedPartitions.rows.filter(
        (row) => !row.attached,
      );

    /*
     * Partitioned parents intentionally have no DEFAULT
     * partition. Writes outside the prepared horizon must fail
     * closed rather than silently accumulating elsewhere.
     */
    const defaultPartitions =
      await this.database.query<DefaultPartitionRow>(
        `
          SELECT
            count(*)::text AS default_partition_count
          FROM pg_catalog.pg_inherits inheritance
          JOIN pg_catalog.pg_class parent
            ON parent.oid = inheritance.inhparent
          JOIN pg_catalog.pg_class child
            ON child.oid = inheritance.inhrelid
          JOIN pg_catalog.pg_namespace namespace
            ON namespace.oid = parent.relnamespace
          WHERE namespace.nspname = 'app_database'
            AND parent.relname IN (
              'audit_logs',
              'analytics_events'
            )
            AND pg_catalog.pg_get_expr(
              child.relpartbound,
              child.oid
            ) = 'DEFAULT'
        `,
      );

    const defaultPartitionCount = Number(
      defaultPartitions.rows[0]
        ?.default_partition_count ?? 0,
    );

    if (
      missingPartitions.length > 0 ||
      defaultPartitionCount !== 0
    ) {
      this.logger.error(
        JSON.stringify({
          event: 'partition_maintenance_failed',
          monthsAhead,
          minHorizonMonths:
            this.minHorizonMonths,
          missingPartitions,
          defaultPartitionCount,
        }),
      );

      throw new Error(
        'Partition horizon verification failed.',
      );
    }

    this.logger.log(
      JSON.stringify({
        event: 'partition_maintenance_pass',
        monthsAhead,
        minHorizonMonths:
          this.minHorizonMonths,
        expectedAttachedPartitions:
          expectedPartitions.rows.length,
        repairedMinimumHorizon:
          preMaintenanceMissing.length > 0,
        defaultPartitionCount,
        durationMs: Date.now() - startedAt,
      }),
    );
  }

  private getExpectedPartitions(
    monthsAhead: number,
  ) {
    return this.database.query<ExpectedPartitionRow>(
      `
        WITH months AS (
          SELECT
            date_trunc(
              'month',
              CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
            ) + make_interval(
              months => month_offset
            ) AS month_start
          FROM generate_series(
            0,
            $1::integer
          ) AS month_offset
        ),
        parents(parent_name) AS (
          VALUES
            ('audit_logs'::text),
            ('analytics_events'::text)
        ),
        expected AS (
          SELECT
            parent_name,
            format(
              '%s_%s',
              parent_name,
              to_char(
                month_start,
                'YYYY_MM'
              )
            ) AS child_name
          FROM parents
          CROSS JOIN months
        )
        SELECT
          expected.parent_name,
          expected.child_name,
          EXISTS (
            SELECT 1
            FROM pg_catalog.pg_inherits inheritance
            JOIN pg_catalog.pg_class parent
              ON parent.oid =
                inheritance.inhparent
            JOIN pg_catalog.pg_namespace parent_namespace
              ON parent_namespace.oid =
                parent.relnamespace
            JOIN pg_catalog.pg_class child
              ON child.oid =
                inheritance.inhrelid
            JOIN pg_catalog.pg_namespace child_namespace
              ON child_namespace.oid =
                child.relnamespace
            WHERE parent_namespace.nspname =
              'app_database'
              AND child_namespace.nspname =
                'app_database'
              AND parent.relname =
                expected.parent_name
              AND child.relname =
                expected.child_name
          ) AS attached
        FROM expected
        ORDER BY
          expected.parent_name,
          expected.child_name
      `,
      [monthsAhead],
    );
  }
}