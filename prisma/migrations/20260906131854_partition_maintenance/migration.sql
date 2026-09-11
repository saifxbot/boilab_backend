-- ============================================================
-- F-1: Monthly partition maintenance
--
-- Maintains a UTC partition horizon for:
--   app_database.audit_logs       (created_at)
--   app_database.analytics_events (received_at)
--
-- months_ahead means future months in addition to current month.
-- Default 6 => current month + next six months.
-- ============================================================

CREATE OR REPLACE FUNCTION app_database.ensure_monthly_partitions(
    months_ahead integer DEFAULT 6
)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, app_database
AS $$
DECLARE
    v_parent_name       text;
    v_partition_column  text;
    v_child_name        text;
    v_bound_check_name  text;

    v_month_start       timestamptz;
    v_month_end         timestamptz;

    v_child_oid         oid;
    v_parent_oid        oid;
    v_is_attached       boolean;

    i                   integer;
BEGIN
    IF months_ahead IS NULL
       OR months_ahead < 1
       OR months_ahead > 24 THEN
        RAISE EXCEPTION
            'months_ahead must be between 1 and 24, got %',
            months_ahead
            USING ERRCODE = '22023';
    END IF;

    -- Separate lock namespace from the SUPER_ADMIN invariant.
    -- Transaction scoped: released automatically at transaction end.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'boilab.partition.maintenance',
            0
        )
    );

    FOR v_parent_name, v_partition_column IN
        SELECT *
        FROM (
            VALUES
                ('audit_logs'::text,       'created_at'::text),
                ('analytics_events'::text, 'received_at'::text)
        ) AS parents(parent_name, partition_column)
    LOOP

        SELECT c.oid
        INTO v_parent_oid
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n
          ON n.oid = c.relnamespace
        WHERE n.nspname = 'app_database'
          AND c.relname = v_parent_name
          AND c.relkind = 'p';

        IF v_parent_oid IS NULL THEN
            RAISE EXCEPTION
                'partition parent app_database.% does not exist',
                v_parent_name;
        END IF;

        FOR i IN 0..months_ahead
        LOOP
            -- UTC-safe month boundaries, independent of session TimeZone.
            v_month_start :=
                (
                    pg_catalog.date_trunc(
                        'month',
                        CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
                    )
                    + pg_catalog.make_interval(months => i)
                ) AT TIME ZONE 'UTC';

            v_month_end :=
                (
                    pg_catalog.date_trunc(
                        'month',
                        CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
                    )
                    + pg_catalog.make_interval(months => i + 1)
                ) AT TIME ZONE 'UTC';

            v_child_name :=
                pg_catalog.format(
                    '%s_%s',
                    v_parent_name,
                    pg_catalog.to_char(
                        v_month_start AT TIME ZONE 'UTC',
                        'YYYY_MM'
                    )
                );

            v_bound_check_name :=
                pg_catalog.format(
                    '%s_partition_bound_check',
                    v_child_name
                );

            SELECT c.oid
            INTO v_child_oid
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n
              ON n.oid = c.relnamespace
            WHERE n.nspname = 'app_database'
              AND c.relname = v_child_name;

            IF v_child_oid IS NOT NULL THEN

                SELECT EXISTS (
                    SELECT 1
                    FROM pg_catalog.pg_inherits inh
                    WHERE inh.inhrelid = v_child_oid
                      AND inh.inhparent = v_parent_oid
                )
                INTO v_is_attached;

                IF v_is_attached THEN
                    CONTINUE;
                END IF;

                RAISE EXCEPTION
                    'relation app_database.% already exists but is not attached to app_database.%',
                    v_child_name,
                    v_parent_name;
            END IF;


            -- ----------------------------------------------------
            -- Create standalone table first.
            --
            -- Do not use CREATE TABLE ... PARTITION OF here:
            -- ATTACH PARTITION allows weaker locking on the hot
            -- partitioned parent.
            --
            -- Parent indexes/FKs are reconciled by PostgreSQL when
            -- the table is attached.
            -- ----------------------------------------------------
            BEGIN
                EXECUTE pg_catalog.format(
                    'CREATE TABLE app_database.%I ' ||
                    '(LIKE app_database.%I ' ||
                    'INCLUDING DEFAULTS ' ||
                    'INCLUDING CONSTRAINTS ' ||
                    'INCLUDING STORAGE)',
                    v_child_name,
                    v_parent_name
                );

            EXCEPTION
                WHEN duplicate_table THEN
                    -- Belt-and-braces protection against an
                    -- unexpected external concurrent creator.
                    NULL;
            END;


            SELECT c.oid
            INTO v_child_oid
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n
              ON n.oid = c.relnamespace
            WHERE n.nspname = 'app_database'
              AND c.relname = v_child_name;

            IF v_child_oid IS NULL THEN
                RAISE EXCEPTION
                    'failed to create partition staging table app_database.%',
                    v_child_name;
            END IF;


            SELECT EXISTS (
                SELECT 1
                FROM pg_catalog.pg_inherits inh
                WHERE inh.inhrelid = v_child_oid
                  AND inh.inhparent = v_parent_oid
            )
            INTO v_is_attached;

            IF v_is_attached THEN
                CONTINUE;
            END IF;


            -- A valid matching CHECK lets PostgreSQL prove the
            -- partition bound without scanning the standalone table.
            EXECUTE pg_catalog.format(
                'ALTER TABLE app_database.%I ' ||
                'ADD CONSTRAINT %I ' ||
                'CHECK (%I >= %L::timestamptz ' ||
                'AND %I < %L::timestamptz)',
                v_child_name,
                v_bound_check_name,
                v_partition_column,
                v_month_start,
                v_partition_column,
                v_month_end
            );


            EXECUTE pg_catalog.format(
                'ALTER TABLE app_database.%I ' ||
                'ATTACH PARTITION app_database.%I ' ||
                'FOR VALUES FROM (%L) TO (%L)',
                v_parent_name,
                v_child_name,
                v_month_start,
                v_month_end
            );


            -- Partition bound itself now enforces the range.
            -- Remove the temporary scan-avoidance CHECK.
            EXECUTE pg_catalog.format(
                'ALTER TABLE app_database.%I ' ||
                'DROP CONSTRAINT %I',
                v_child_name,
                v_bound_check_name
            );

        END LOOP;
    END LOOP;
END;
$$;


-- Establish the initial operational horizon immediately.
SELECT app_database.ensure_monthly_partitions(6);