\set ON_ERROR_STOP on
\pset pager off

SET client_min_messages = NOTICE;

\echo '============================================================'
\echo 'Boilab Database Final Inventory Verification'
\echo 'Target schema: app_database'
\echo '============================================================'

-- ============================================================
-- A. Full structural inventory assertions
-- ============================================================

DO $$
DECLARE
    n integer;
BEGIN

    -- --------------------------------------------------------
    -- 1. Logical tables
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_class c
    JOIN pg_namespace ns
      ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'app_database'
      AND c.relkind IN ('r', 'p')
      AND NOT c.relispartition
      AND c.relname <> '_prisma_migrations';

    IF n <> 83 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: logical tables expected 83, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS logical_tables = %', n;


    -- --------------------------------------------------------
    -- 2. Logical primary keys
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_constraint con
    JOIN pg_class c
      ON c.oid = con.conrelid
    JOIN pg_namespace ns
      ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'app_database'
      AND con.contype = 'p'
      AND con.conparentid = 0
      AND NOT c.relispartition
      AND c.relname <> '_prisma_migrations';

    IF n <> 83 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: primary keys expected 83, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS primary_keys = %', n;


    -- --------------------------------------------------------
    -- 3. Logical foreign keys
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_constraint con
    JOIN pg_class c
      ON c.oid = con.conrelid
    JOIN pg_namespace ns
      ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'app_database'
      AND con.contype = 'f'
      AND con.conparentid = 0
      AND NOT c.relispartition
      AND c.relname <> '_prisma_migrations';

    IF n <> 142 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: foreign keys expected 142, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS foreign_keys = %', n;


    -- --------------------------------------------------------
    -- 4. Partial UNIQUE indexes
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_index i
    JOIN pg_class tbl
      ON tbl.oid = i.indrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'app_database'
      AND i.indisunique
      AND i.indpred IS NOT NULL
      AND NOT tbl.relispartition;

    IF n <> 15 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: partial unique indexes expected 15, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS partial_unique_indexes = %', n;


    -- --------------------------------------------------------
    -- 5. UNIQUE NULLS NOT DISTINCT
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_constraint con
    JOIN pg_class tbl
      ON tbl.oid = con.conrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    JOIN pg_index i
      ON i.indexrelid = con.conindid
    WHERE ns.nspname = 'app_database'
      AND con.contype = 'u'
      AND i.indnullsnotdistinct
      AND NOT tbl.relispartition;

    IF n <> 2 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: NND constraints expected 2, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS nulls_not_distinct_constraints = %', n;


    -- --------------------------------------------------------
    -- 6. DEFERRABLE INITIALLY DEFERRED UNIQUE constraints
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_constraint con
    JOIN pg_class tbl
      ON tbl.oid = con.conrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'app_database'
      AND con.contype = 'u'
      AND con.condeferrable
      AND con.condeferred
      AND NOT tbl.relispartition;

    IF n <> 2 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: DEFERRABLE constraints expected 2, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS deferrable_unique_constraints = %', n;


    -- --------------------------------------------------------
    -- 7. CHECK constraints
    -- Physical parent/logical-table checks only.
    -- Partition child copies are deliberately excluded.
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_constraint con
    JOIN pg_class tbl
      ON tbl.oid = con.conrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'app_database'
      AND con.contype = 'c'
      AND con.conparentid = 0
      AND NOT tbl.relispartition;

    IF n <> 143 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: CHECK constraints expected 143, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS check_constraints = %', n;


    -- --------------------------------------------------------
    -- 8. GIN indexes
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_index i
    JOIN pg_class idx
      ON idx.oid = i.indexrelid
    JOIN pg_class tbl
      ON tbl.oid = i.indrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    JOIN pg_am am
      ON am.oid = idx.relam
    WHERE ns.nspname = 'app_database'
      AND am.amname = 'gin'
      AND NOT tbl.relispartition;

    IF n <> 7 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: GIN indexes expected 7, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS gin_indexes = %', n;


    -- --------------------------------------------------------
    -- 9. FTS tsvector triggers
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_trigger t
    JOIN pg_class tbl
      ON tbl.oid = t.tgrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'app_database'
      AND tbl.relname IN ('authors', 'translators', 'books')
      AND NOT t.tgisinternal
      AND pg_get_triggerdef(t.oid) ILIKE '%tsvector_update_trigger%';

    IF n <> 3 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: FTS triggers expected 3, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS fts_triggers = %', n;


    -- --------------------------------------------------------
    -- 10. ACTIVE SUPER_ADMIN guard functions
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_proc p
    JOIN pg_namespace ns
      ON ns.oid = p.pronamespace
    WHERE ns.nspname = 'app_database'
      AND p.proname IN (
          'lock_active_super_admin_invariant',
          'assert_active_super_admin_invariant'
      );

    IF n <> 2 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: SUPER_ADMIN functions expected 2, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS super_admin_guard_functions = %', n;


    -- --------------------------------------------------------
    -- 11. ACTIVE SUPER_ADMIN guard triggers
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_trigger t
    JOIN pg_proc p
      ON p.oid = t.tgfoid
    JOIN pg_namespace fn_ns
      ON fn_ns.oid = p.pronamespace
    WHERE NOT t.tgisinternal
      AND fn_ns.nspname = 'app_database'
      AND p.proname IN (
          'lock_active_super_admin_invariant',
          'assert_active_super_admin_invariant'
      );

    IF n <> 8 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: SUPER_ADMIN triggers expected 8, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS super_admin_guard_triggers = %', n;


    -- --------------------------------------------------------
    -- 12. Partitioned parents
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_class c
    JOIN pg_namespace ns
      ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'app_database'
      AND c.relkind = 'p'
      AND c.relname IN ('audit_logs', 'analytics_events');

    IF n <> 2 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: partition parents expected 2, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS partition_parents = %', n;


    -- --------------------------------------------------------
    -- 13. DEFAULT partitions must not exist
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_inherits inh
    JOIN pg_class parent
      ON parent.oid = inh.inhparent
    JOIN pg_class child
      ON child.oid = inh.inhrelid
    JOIN pg_namespace ns
      ON ns.oid = parent.relnamespace
    WHERE ns.nspname = 'app_database'
      AND parent.relname IN ('audit_logs', 'analytics_events')
      AND pg_get_expr(child.relpartbound, child.oid) = 'DEFAULT';

    IF n <> 0 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: DEFAULT partitions expected 0, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS default_partitions = %', n;


    -- --------------------------------------------------------
    -- 14. Initial six partitions must exist.
    -- We intentionally do not assert total child count = 6,
    -- because future partition-maintenance migrations may add more.
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM (
        VALUES
          ('audit_logs_2026_09'),
          ('audit_logs_2026_10'),
          ('audit_logs_2026_11'),
          ('analytics_events_2026_09'),
          ('analytics_events_2026_10'),
          ('analytics_events_2026_11')
    ) AS expected(relname)
    WHERE to_regclass(
        format('app_database.%I', expected.relname)
    ) IS NOT NULL;

    IF n <> 6 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: initial child partitions expected 6/6, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS initial_child_partitions = %/6', n;


    -- --------------------------------------------------------
    -- 15. Native PostgreSQL enums
    -- --------------------------------------------------------
    SELECT count(DISTINCT t.oid)
    INTO n
    FROM pg_type t
    JOIN pg_namespace ns
      ON ns.oid = t.typnamespace
    JOIN pg_enum e
      ON e.enumtypid = t.oid
    WHERE ns.nspname = 'app_database';

    IF n <> 4 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: native enums expected 4, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS native_enums = %', n;


    -- --------------------------------------------------------
    -- 16. PostgreSQL extensions must exist in app_database
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_extension e
    JOIN pg_namespace ns
      ON ns.oid = e.extnamespace
    WHERE e.extname IN ('pg_trgm', 'pgcrypto')
      AND ns.nspname = 'app_database';

    IF n <> 2 THEN
        RAISE EXCEPTION
            'INVENTORY FAIL: extensions in app_database expected 2, found %',
            n;
    END IF;

    RAISE NOTICE 'PASS extensions_in_app_database = %', n;


    -- --------------------------------------------------------
    -- 17. X-01:
    -- languages UNIQUE(lower(code))
    -- Structural proof:
    --   * languages table
    --   * UNIQUE
    --   * expression index
    --   * not partial
    --   * expression contains lower(code)
    -- --------------------------------------------------------
    SELECT count(*)
    INTO n
    FROM pg_index i
    JOIN pg_class tbl
      ON tbl.oid = i.indrelid
    JOIN pg_namespace ns
      ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'app_database'
      AND tbl.relname = 'languages'
      AND i.indisunique
      AND i.indexprs IS NOT NULL
      AND i.indpred IS NULL
      AND pg_get_expr(i.indexprs, i.indrelid) ILIKE '%lower%'
      AND pg_get_expr(i.indexprs, i.indrelid) ILIKE '%code%';

    IF n <> 1 THEN
        RAISE EXCEPTION
            'X-01 FAIL: UNIQUE(lower(code)) expected exactly 1, found %',
            n;
    END IF;

    RAISE NOTICE
        'X-01 STRUCTURAL PASS: UNIQUE(lower(code)) expression index = %',
        n;


    RAISE NOTICE '============================================================';
    RAISE NOTICE 'FULL INVENTORY STRUCTURAL ASSERTIONS PASS';
    RAISE NOTICE '============================================================';

END
$$;


-- ============================================================
-- B. X-01 behavioral proof
--
-- A case-variant language code must be rejected as SQLSTATE 23505.
-- Entire fixture is rolled back.
-- ============================================================

BEGIN;

DO $$
DECLARE
    v_state text;
BEGIN
    INSERT INTO app_database.languages (
        code,
        name
    )
    VALUES (
        'x01probe',
        'X-01 Probe'
    );

    BEGIN
        INSERT INTO app_database.languages (
            code,
            name
        )
        VALUES (
            'X01PROBE',
            'X-01 Probe Duplicate'
        );

        RAISE EXCEPTION
            'X-01 FAIL: case-variant duplicate accepted';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_state = RETURNED_SQLSTATE;

            IF v_state <> '23505' THEN
                RAISE EXCEPTION
                    'X-01 FAIL: expected SQLSTATE 23505, got %',
                    v_state;
            END IF;

            RAISE NOTICE
                'X-01 BEHAVIORAL PASS: case-variant duplicate rejected with SQLSTATE %',
                v_state;
    END;
END
$$;

ROLLBACK;

\echo '============================================================'
\echo 'BOILAB_FINAL_INVENTORY_AND_X01_PASS'
\echo '============================================================'