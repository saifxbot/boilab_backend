\set ON_ERROR_STOP on
\pset pager off

SET search_path TO app_database, public;

-- ============================================================
-- BoiLab Database Behavioral Verification
-- Section A — Foreign-key behavioral evidence
--
-- Representative cases:
--   RESTRICT:
--     book_authors_author_id_fkey
--
--   CASCADE:
--     book_authors_book_id_fkey
--
--   SET NULL:
--     notifications_book_id_fkey
--
-- Evidence format:
--   attempt -> SQLSTATE/constraint -> row state -> rollback cleanup
-- ============================================================

SELECT
    gen_random_uuid() AS lang_id,
    gen_random_uuid() AS author_id,
    gen_random_uuid() AS book_id,
    gen_random_uuid() AS notification_id,
    'zz' || substr(md5(random()::text), 1, 8) AS lang_code,
    'dbverify-author-' || substr(md5(random()::text), 1, 12) AS author_slug,
    'dbverify-book-' || substr(md5(random()::text), 1, 12) AS book_slug
\gset

SELECT set_config('boilab.verify.author_id', :'author_id', false);
SELECT set_config('boilab.verify.book_id', :'book_id', false);
SELECT set_config('boilab.verify.notification_id', :'notification_id', false);

BEGIN;

-- ------------------------------------------------------------
-- Fixture
-- ------------------------------------------------------------

INSERT INTO languages (
    id,
    code,
    name
)
VALUES (
    :'lang_id',
    :'lang_code',
    'DB Verification Language'
);

INSERT INTO authors (
    id,
    name,
    normalized_name,
    slug,
    search_text_normalized
)
VALUES (
    :'author_id',
    'DB Verification Author',
    'db verification author',
    :'author_slug',
    'db verification author'
);

INSERT INTO books (
    id,
    slug,
    title,
    title_normalized,
    description,
    source_language_id,
    reading_language_id,
    search_text_normalized
)
VALUES (
    :'book_id',
    :'book_slug',
    'DB Verification Book',
    'db verification book',
    'Rollback-safe FK behavioral verification fixture.',
    :'lang_id',
    :'lang_id',
    'db verification book'
);

INSERT INTO book_authors (
    book_id,
    author_id
)
VALUES (
    :'book_id',
    :'author_id'
);

INSERT INTO notifications (
    id,
    type,
    category_code,
    title,
    body,
    book_id
)
VALUES (
    :'notification_id',
    'DB_VERIFY',
    'DB_VERIFY',
    'Database verification',
    'Rollback-safe SET NULL verification fixture.',
    :'book_id'
);

-- ------------------------------------------------------------
-- A1. FK RESTRICT
--
-- Deleting the referenced author must fail while book_authors
-- still references it.
-- Expected:
--   SQLSTATE 23503
--   constraint book_authors_author_id_fkey
--   author row unchanged
--   book_authors row unchanged
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        DELETE FROM authors
        WHERE id = current_setting('boilab.verify.author_id')::uuid;

        RAISE EXCEPTION
            'A1 FAIL: author DELETE unexpectedly succeeded';
    EXCEPTION
        WHEN foreign_key_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23503' THEN
                RAISE EXCEPTION
                    'A1 FAIL: expected SQLSTATE 23503, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <> 'book_authors_author_id_fkey' THEN
                RAISE EXCEPTION
                    'A1 FAIL: expected constraint book_authors_author_id_fkey, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'A1 PASS: RESTRICT rejected author DELETE | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF (
        SELECT count(*)
        FROM authors
        WHERE id = current_setting('boilab.verify.author_id')::uuid
    ) <> 1 THEN
        RAISE EXCEPTION
            'A1 FAIL: author row changed after rejected DELETE';
    END IF;

    IF (
        SELECT count(*)
        FROM book_authors
        WHERE book_id = current_setting('boilab.verify.book_id')::uuid
          AND author_id = current_setting('boilab.verify.author_id')::uuid
    ) <> 1 THEN
        RAISE EXCEPTION
            'A1 FAIL: book_authors row changed after rejected DELETE';
    END IF;

    RAISE NOTICE
        'A1 PASS: parent and child row state unchanged';
END
$$;

-- ------------------------------------------------------------
-- A2 + A3. FK CASCADE + SET NULL
--
-- Deleting books.id must:
--   CASCADE delete book_authors row
--   SET NULL notifications.book_id
-- ------------------------------------------------------------

DELETE FROM books
WHERE id = :'book_id'::uuid;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM books
        WHERE id = current_setting('boilab.verify.book_id')::uuid
    ) THEN
        RAISE EXCEPTION
            'A2 FAIL: parent book still exists';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM book_authors
        WHERE book_id = current_setting('boilab.verify.book_id')::uuid
    ) THEN
        RAISE EXCEPTION
            'A2 FAIL: CASCADE child row still exists';
    END IF;

    RAISE NOTICE
        'A2 PASS: book_authors_book_id_fkey CASCADE removed child row';

    IF (
        SELECT count(*)
        FROM notifications
        WHERE id = current_setting('boilab.verify.notification_id')::uuid
    ) <> 1 THEN
        RAISE EXCEPTION
            'A3 FAIL: notification row was deleted';
    END IF;

    IF (
        SELECT book_id
        FROM notifications
        WHERE id = current_setting('boilab.verify.notification_id')::uuid
    ) IS NOT NULL THEN
        RAISE EXCEPTION
            'A3 FAIL: notifications.book_id was not SET NULL';
    END IF;

    RAISE NOTICE
        'A3 PASS: notifications_book_id_fkey preserved row and SET book_id = NULL';
END
$$;

ROLLBACK;

-- ------------------------------------------------------------
-- Cleanup proof
-- ------------------------------------------------------------

SELECT
    (
        SELECT count(*) FROM languages
        WHERE id = :'lang_id'::uuid
    )
    +
    (
        SELECT count(*) FROM authors
        WHERE id = :'author_id'::uuid
    )
    +
    (
        SELECT count(*) FROM books
        WHERE id = :'book_id'::uuid
    )
    +
    (
        SELECT count(*) FROM book_authors
        WHERE book_id = :'book_id'::uuid
           OR author_id = :'author_id'::uuid
    )
    +
    (
        SELECT count(*) FROM notifications
        WHERE id = :'notification_id'::uuid
    )
    AS permanent_fixture_rows;

\echo BOILAB_SECTION_A_FK_BEHAVIORAL_ASSERTIONS_PASS



-- ============================================================
-- Section B — Full-text-search trigger behavioral evidence
--
-- Representative triggers:
--   authors_search_vector_sync
--   books_search_vector_sync
--   translators_search_vector_sync
--
-- Evidence:
--   INSERT -> search_vector contains inserted token
--   UPDATE -> search_vector contains new token
--             and no longer contains old token
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS fts_lang_id,
    gen_random_uuid() AS fts_author_id,
    gen_random_uuid() AS fts_translator_id,
    gen_random_uuid() AS fts_book_id,
    'zf' || substr(md5(random()::text), 1, 8) AS fts_lang_code,
    'dbverify-fts-author-' || substr(md5(random()::text), 1, 10) AS fts_author_slug,
    'dbverify-fts-translator-' || substr(md5(random()::text), 1, 10) AS fts_translator_slug,
    'dbverify-fts-book-' || substr(md5(random()::text), 1, 10) AS fts_book_slug,
    'ftsalpha' || substr(md5(random()::text), 1, 10) AS fts_old_token,
    'ftsbeta' || substr(md5(random()::text), 1, 10) AS fts_new_token
\gset

SELECT set_config('boilab.verify.fts_author_id', :'fts_author_id', false);
SELECT set_config('boilab.verify.fts_translator_id', :'fts_translator_id', false);
SELECT set_config('boilab.verify.fts_book_id', :'fts_book_id', false);
SELECT set_config('boilab.verify.fts_old_token', :'fts_old_token', false);
SELECT set_config('boilab.verify.fts_new_token', :'fts_new_token', false);

BEGIN;

INSERT INTO languages (
    id,
    code,
    name
)
VALUES (
    :'fts_lang_id',
    :'fts_lang_code',
    'DB Verification FTS Language'
);

INSERT INTO authors (
    id,
    name,
    normalized_name,
    slug,
    search_text_normalized
)
VALUES (
    :'fts_author_id',
    'DB Verification FTS Author',
    'db verification fts author',
    :'fts_author_slug',
    :'fts_old_token'
);

INSERT INTO translators (
    id,
    name,
    normalized_name,
    slug,
    search_text_normalized
)
VALUES (
    :'fts_translator_id',
    'DB Verification FTS Translator',
    'db verification fts translator',
    :'fts_translator_slug',
    :'fts_old_token'
);

INSERT INTO books (
    id,
    slug,
    title,
    title_normalized,
    description,
    source_language_id,
    reading_language_id,
    search_text_normalized
)
VALUES (
    :'fts_book_id',
    :'fts_book_slug',
    'DB Verification FTS Book',
    'db verification fts book',
    'Rollback-safe FTS behavioral verification fixture.',
    :'fts_lang_id',
    :'fts_lang_id',
    :'fts_old_token'
);

-- ------------------------------------------------------------
-- B1. INSERT synchronization
-- ------------------------------------------------------------

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM authors
        WHERE id = current_setting('boilab.verify.fts_author_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
    ) THEN
        RAISE EXCEPTION
            'B1 FAIL: authors_search_vector_sync did not populate search_vector on INSERT';
    END IF;

    RAISE NOTICE
        'B1 PASS: authors_search_vector_sync populated search_vector on INSERT';

    IF NOT EXISTS (
        SELECT 1
        FROM translators
        WHERE id = current_setting('boilab.verify.fts_translator_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
    ) THEN
        RAISE EXCEPTION
            'B1 FAIL: translators_search_vector_sync did not populate search_vector on INSERT';
    END IF;

    RAISE NOTICE
        'B1 PASS: translators_search_vector_sync populated search_vector on INSERT';

    IF NOT EXISTS (
        SELECT 1
        FROM books
        WHERE id = current_setting('boilab.verify.fts_book_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
    ) THEN
        RAISE EXCEPTION
            'B1 FAIL: books_search_vector_sync did not populate search_vector on INSERT';
    END IF;

    RAISE NOTICE
        'B1 PASS: books_search_vector_sync populated search_vector on INSERT';
END
$$;

-- ------------------------------------------------------------
-- B2. UPDATE synchronization
-- ------------------------------------------------------------

UPDATE authors
SET search_text_normalized = :'fts_new_token'
WHERE id = :'fts_author_id'::uuid;

UPDATE translators
SET search_text_normalized = :'fts_new_token'
WHERE id = :'fts_translator_id'::uuid;

UPDATE books
SET search_text_normalized = :'fts_new_token'
WHERE id = :'fts_book_id'::uuid;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM authors
        WHERE id = current_setting('boilab.verify.fts_author_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_new_token')
              )
          AND NOT (
              search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
          )
    ) THEN
        RAISE EXCEPTION
            'B2 FAIL: authors_search_vector_sync did not replace search_vector content on UPDATE';
    END IF;

    RAISE NOTICE
        'B2 PASS: authors_search_vector_sync refreshed search_vector on UPDATE';

    IF NOT EXISTS (
        SELECT 1
        FROM translators
        WHERE id = current_setting('boilab.verify.fts_translator_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_new_token')
              )
          AND NOT (
              search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
          )
    ) THEN
        RAISE EXCEPTION
            'B2 FAIL: translators_search_vector_sync did not replace search_vector content on UPDATE';
    END IF;

    RAISE NOTICE
        'B2 PASS: translators_search_vector_sync refreshed search_vector on UPDATE';

    IF NOT EXISTS (
        SELECT 1
        FROM books
        WHERE id = current_setting('boilab.verify.fts_book_id')::uuid
          AND search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_new_token')
              )
          AND NOT (
              search_vector @@
              plainto_tsquery(
                  'pg_catalog.simple',
                  current_setting('boilab.verify.fts_old_token')
              )
          )
    ) THEN
        RAISE EXCEPTION
            'B2 FAIL: books_search_vector_sync did not replace search_vector content on UPDATE';
    END IF;

    RAISE NOTICE
        'B2 PASS: books_search_vector_sync refreshed search_vector on UPDATE';
END
$$;

ROLLBACK;

SELECT
    (
        SELECT count(*)
        FROM languages
        WHERE id = :'fts_lang_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM authors
        WHERE id = :'fts_author_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM translators
        WHERE id = :'fts_translator_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM books
        WHERE id = :'fts_book_id'::uuid
    )
    AS permanent_fts_fixture_rows;

\echo BOILAB_SECTION_B_FTS_BEHAVIORAL_ASSERTIONS_PASS

-- ============================================================
-- Section C1 — Active normalized-email uniqueness
--
-- Index:
--   users_normalized_email_active_key
--
-- Evidence:
--   duplicate active email -> SQLSTATE 23505
--   exact index name
--   existing row unchanged
--   soft-delete original user
--   same normalized_email becomes reusable
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS email_user_1,
    gen_random_uuid() AS email_user_2,
    'dbverify-' || substr(md5(random()::text), 1, 12) || '@example.test'
        AS verify_email
\gset

SELECT set_config(
    'boilab.verify.email_user_1',
    :'email_user_1',
    false
);

SELECT set_config(
    'boilab.verify.email_user_2',
    :'email_user_2',
    false
);

SELECT set_config(
    'boilab.verify.email_value',
    :'verify_email',
    false
);

BEGIN;

-- ------------------------------------------------------------
-- Baseline active user
-- ------------------------------------------------------------

INSERT INTO users (
    id,
    email,
    normalized_email
)
VALUES (
    :'email_user_1',
    :'verify_email',
    lower(:'verify_email')
);

-- ------------------------------------------------------------
-- C1.1 Duplicate ACTIVE normalized email must fail
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        INSERT INTO users (
            id,
            email,
            normalized_email
        )
        VALUES (
            current_setting('boilab.verify.email_user_2')::uuid,
            current_setting('boilab.verify.email_value'),
            lower(current_setting('boilab.verify.email_value'))
        );

        RAISE EXCEPTION
            'C1.1 FAIL: duplicate active normalized_email unexpectedly succeeded';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23505' THEN
                RAISE EXCEPTION
                    'C1.1 FAIL: expected SQLSTATE 23505, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <> 'users_normalized_email_active_key' THEN
                RAISE EXCEPTION
                    'C1.1 FAIL: expected users_normalized_email_active_key, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'C1.1 PASS: duplicate active normalized_email rejected | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF (
        SELECT count(*)
        FROM users
        WHERE normalized_email =
              lower(current_setting('boilab.verify.email_value'))
          AND deleted_at IS NULL
    ) <> 1 THEN
        RAISE EXCEPTION
            'C1.1 FAIL: active-user row state incorrect after rejected duplicate';
    END IF;

    RAISE NOTICE
        'C1.1 PASS: original active user remained unchanged';
END
$$;

-- ------------------------------------------------------------
-- C1.2 Soft-delete original; email must become reusable
-- ------------------------------------------------------------

UPDATE users
SET
    status = 'DELETED',
    deleted_at = CURRENT_TIMESTAMP
WHERE id = :'email_user_1'::uuid;

INSERT INTO users (
    id,
    email,
    normalized_email
)
VALUES (
    :'email_user_2',
    :'verify_email',
    lower(:'verify_email')
);

DO $$
BEGIN
    IF (
        SELECT count(*)
        FROM users
        WHERE normalized_email =
              lower(current_setting('boilab.verify.email_value'))
    ) <> 2 THEN
        RAISE EXCEPTION
            'C1.2 FAIL: expected deleted original + active replacement';
    END IF;

    IF (
        SELECT count(*)
        FROM users
        WHERE normalized_email =
              lower(current_setting('boilab.verify.email_value'))
          AND deleted_at IS NULL
          AND status = 'ACTIVE'
    ) <> 1 THEN
        RAISE EXCEPTION
            'C1.2 FAIL: expected exactly one active reusable-email user';
    END IF;

    RAISE NOTICE
        'C1.2 PASS: normalized_email reusable after soft delete';
END
$$;

ROLLBACK;

SELECT
    (
        SELECT count(*)
        FROM users
        WHERE id IN (
            :'email_user_1'::uuid,
            :'email_user_2'::uuid
        )
    )
    AS permanent_email_fixture_rows;

\echo BOILAB_SECTION_C1_EMAIL_UNIQUENESS_ASSERTIONS_PASS

-- ============================================================
-- Section C2 — One active account-deletion request per user
--
-- Index:
--   account_deletion_requests_one_active_per_user_key
--
-- Active statuses:
--   REQUESTED
--   SCHEDULED
--   PROCESSING
--
-- Evidence:
--   second active request -> SQLSTATE 23505
--   exact index name
--   existing active row unchanged
--   terminal COMPLETED row allows new active request
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS deletion_user_id,
    gen_random_uuid() AS deletion_request_1,
    gen_random_uuid() AS deletion_request_2
\gset

SELECT set_config(
    'boilab.verify.deletion_user_id',
    :'deletion_user_id',
    false
);

SELECT set_config(
    'boilab.verify.deletion_request_1',
    :'deletion_request_1',
    false
);

SELECT set_config(
    'boilab.verify.deletion_request_2',
    :'deletion_request_2',
    false
);

BEGIN;

-- ------------------------------------------------------------
-- Baseline user + first active request
-- ------------------------------------------------------------

INSERT INTO users (
    id
)
VALUES (
    :'deletion_user_id'
);

INSERT INTO account_deletion_requests (
    id,
    user_id,
    status
)
VALUES (
    :'deletion_request_1',
    :'deletion_user_id',
    'REQUESTED'
);

-- ------------------------------------------------------------
-- C2.1 Second active request must fail
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        INSERT INTO account_deletion_requests (
            id,
            user_id,
            status
        )
        VALUES (
            current_setting('boilab.verify.deletion_request_2')::uuid,
            current_setting('boilab.verify.deletion_user_id')::uuid,
            'PROCESSING'
        );

        RAISE EXCEPTION
            'C2.1 FAIL: second active deletion request unexpectedly succeeded';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23505' THEN
                RAISE EXCEPTION
                    'C2.1 FAIL: expected SQLSTATE 23505, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <>
               'account_deletion_requests_one_active_per_user_key' THEN
                RAISE EXCEPTION
                    'C2.1 FAIL: expected account_deletion_requests_one_active_per_user_key, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'C2.1 PASS: second active deletion request rejected | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF (
        SELECT count(*)
        FROM account_deletion_requests
        WHERE user_id =
              current_setting('boilab.verify.deletion_user_id')::uuid
          AND status IN ('REQUESTED', 'SCHEDULED', 'PROCESSING')
    ) <> 1 THEN
        RAISE EXCEPTION
            'C2.1 FAIL: active request row-state incorrect after rejected duplicate';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM account_deletion_requests
        WHERE id =
              current_setting('boilab.verify.deletion_request_1')::uuid
          AND status = 'REQUESTED'
    ) THEN
        RAISE EXCEPTION
            'C2.1 FAIL: original active request changed unexpectedly';
    END IF;

    RAISE NOTICE
        'C2.1 PASS: original active request remained unchanged';
END
$$;

-- ------------------------------------------------------------
-- C2.2 Terminal state must release uniqueness slot
-- ------------------------------------------------------------

UPDATE account_deletion_requests
SET
    status = 'COMPLETED',
    completed_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
WHERE id = :'deletion_request_1'::uuid;

INSERT INTO account_deletion_requests (
    id,
    user_id,
    status
)
VALUES (
    :'deletion_request_2',
    :'deletion_user_id',
    'REQUESTED'
);

DO $$
BEGIN
    IF (
        SELECT count(*)
        FROM account_deletion_requests
        WHERE user_id =
              current_setting('boilab.verify.deletion_user_id')::uuid
    ) <> 2 THEN
        RAISE EXCEPTION
            'C2.2 FAIL: expected terminal original + new active request';
    END IF;

    IF (
        SELECT count(*)
        FROM account_deletion_requests
        WHERE user_id =
              current_setting('boilab.verify.deletion_user_id')::uuid
          AND status IN ('REQUESTED', 'SCHEDULED', 'PROCESSING')
    ) <> 1 THEN
        RAISE EXCEPTION
            'C2.2 FAIL: expected exactly one active request after terminal transition';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM account_deletion_requests
        WHERE id =
              current_setting('boilab.verify.deletion_request_1')::uuid
          AND status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION
            'C2.2 FAIL: original request is not terminal COMPLETED';
    END IF;

    RAISE NOTICE
        'C2.2 PASS: terminal request released active uniqueness slot';
END
$$;

ROLLBACK;

SELECT
    (
        SELECT count(*)
        FROM account_deletion_requests
        WHERE id IN (
            :'deletion_request_1'::uuid,
            :'deletion_request_2'::uuid
        )
    )
    +
    (
        SELECT count(*)
        FROM users
        WHERE id = :'deletion_user_id'::uuid
    )
    AS permanent_deletion_fixture_rows;

\echo BOILAB_SECTION_C2_ACCOUNT_DELETION_ASSERTIONS_PASS

-- ============================================================
-- Section C3 — Active processing-job deduplication
--
-- Index:
--   processing_jobs_active_dedupe_key
--
-- Active statuses:
--   QUEUED
--   RUNNING
--   RETRY_SCHEDULED
--
-- Evidence:
--   duplicate active job -> SQLSTATE 23505
--   exact index name
--   original active row unchanged
--   terminal SUCCEEDED row releases dedupe slot
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS job_id_1,
    gen_random_uuid() AS job_id_2,
    'DB_VERIFY_' || substr(md5(random()::text), 1, 10) AS job_type,
    'dedupe-' || substr(md5(random()::text), 1, 16) AS dedupe_key
\gset

SELECT set_config(
    'boilab.verify.job_id_1',
    :'job_id_1',
    false
);

SELECT set_config(
    'boilab.verify.job_id_2',
    :'job_id_2',
    false
);

SELECT set_config(
    'boilab.verify.job_type',
    :'job_type',
    false
);

SELECT set_config(
    'boilab.verify.dedupe_key',
    :'dedupe_key',
    false
);

BEGIN;

-- ------------------------------------------------------------
-- Baseline active job
-- ------------------------------------------------------------

INSERT INTO processing_jobs (
    id,
    job_type,
    status,
    dedupe_key
)
VALUES (
    :'job_id_1',
    :'job_type',
    'QUEUED',
    :'dedupe_key'
);

-- ------------------------------------------------------------
-- C3.1 Duplicate active job must fail
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        INSERT INTO processing_jobs (
            id,
            job_type,
            status,
            dedupe_key
        )
        VALUES (
            current_setting('boilab.verify.job_id_2')::uuid,
            current_setting('boilab.verify.job_type'),
            'RUNNING',
            current_setting('boilab.verify.dedupe_key')
        );

        RAISE EXCEPTION
            'C3.1 FAIL: duplicate active processing job unexpectedly succeeded';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23505' THEN
                RAISE EXCEPTION
                    'C3.1 FAIL: expected SQLSTATE 23505, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <> 'processing_jobs_active_dedupe_key' THEN
                RAISE EXCEPTION
                    'C3.1 FAIL: expected processing_jobs_active_dedupe_key, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'C3.1 PASS: duplicate active processing job rejected | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF (
        SELECT count(*)
        FROM processing_jobs
        WHERE job_type =
              current_setting('boilab.verify.job_type')
          AND dedupe_key =
              current_setting('boilab.verify.dedupe_key')
          AND status IN ('QUEUED', 'RUNNING', 'RETRY_SCHEDULED')
    ) <> 1 THEN
        RAISE EXCEPTION
            'C3.1 FAIL: active processing-job row state incorrect';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM processing_jobs
        WHERE id =
              current_setting('boilab.verify.job_id_1')::uuid
          AND status = 'QUEUED'
    ) THEN
        RAISE EXCEPTION
            'C3.1 FAIL: original active processing job changed unexpectedly';
    END IF;

    RAISE NOTICE
        'C3.1 PASS: original active processing job remained unchanged';
END
$$;

-- ------------------------------------------------------------
-- C3.2 Terminal state must release dedupe slot
-- ------------------------------------------------------------

UPDATE processing_jobs
SET
    status = 'SUCCEEDED',
    completed_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
WHERE id = :'job_id_1'::uuid;

INSERT INTO processing_jobs (
    id,
    job_type,
    status,
    dedupe_key
)
VALUES (
    :'job_id_2',
    :'job_type',
    'QUEUED',
    :'dedupe_key'
);

DO $$
BEGIN
    IF (
        SELECT count(*)
        FROM processing_jobs
        WHERE job_type =
              current_setting('boilab.verify.job_type')
          AND dedupe_key =
              current_setting('boilab.verify.dedupe_key')
    ) <> 2 THEN
        RAISE EXCEPTION
            'C3.2 FAIL: expected terminal original + new active job';
    END IF;

    IF (
        SELECT count(*)
        FROM processing_jobs
        WHERE job_type =
              current_setting('boilab.verify.job_type')
          AND dedupe_key =
              current_setting('boilab.verify.dedupe_key')
          AND status IN ('QUEUED', 'RUNNING', 'RETRY_SCHEDULED')
    ) <> 1 THEN
        RAISE EXCEPTION
            'C3.2 FAIL: expected exactly one active job after terminal transition';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM processing_jobs
        WHERE id =
              current_setting('boilab.verify.job_id_1')::uuid
          AND status = 'SUCCEEDED'
    ) THEN
        RAISE EXCEPTION
            'C3.2 FAIL: original processing job is not terminal SUCCEEDED';
    END IF;

    RAISE NOTICE
        'C3.2 PASS: terminal processing job released active dedupe slot';
END
$$;

ROLLBACK;

SELECT
    (
        SELECT count(*)
        FROM processing_jobs
        WHERE id IN (
            :'job_id_1'::uuid,
            :'job_id_2'::uuid
        )
    )
    AS permanent_processing_job_fixture_rows;

\echo BOILAB_SECTION_C3_PROCESSING_JOB_DEDUPE_ASSERTIONS_PASS

-- ============================================================
-- Section C4 — book_toc UNIQUE NULLS NOT DISTINCT behavior
--
-- Constraint:
--   book_toc_book_version_id_href_fragment_key
--
-- Definition:
--   UNIQUE NULLS NOT DISTINCT (book_version_id, href, fragment)
--
-- Evidence:
--   duplicate (..., href, NULL) -> SQLSTATE 23505
--   exact constraint name
--   original TOC row unchanged
--   different non-NULL fragment remains allowed
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS toc_lang_id,
    gen_random_uuid() AS toc_book_id,
    gen_random_uuid() AS toc_version_id,
    gen_random_uuid() AS toc_id_1,
    gen_random_uuid() AS toc_id_2,
    'zt' || substr(md5(random()::text), 1, 8) AS toc_lang_code,
    'dbverify-toc-book-' || substr(md5(random()::text), 1, 10) AS toc_book_slug,
    'chapter-' || substr(md5(random()::text), 1, 12) || '.xhtml' AS toc_href,
    'anchor-' || substr(md5(random()::text), 1, 10) AS toc_fragment
\gset

SELECT set_config(
    'boilab.verify.toc_id_1',
    :'toc_id_1',
    false
);

SELECT set_config(
    'boilab.verify.toc_id_2',
    :'toc_id_2',
    false
);

SELECT set_config(
    'boilab.verify.toc_version_id',
    :'toc_version_id',
    false
);

SELECT set_config(
    'boilab.verify.toc_href',
    :'toc_href',
    false
);

BEGIN;

-- ------------------------------------------------------------
-- Fixture
-- ------------------------------------------------------------

INSERT INTO languages (
    id,
    code,
    name
)
VALUES (
    :'toc_lang_id',
    :'toc_lang_code',
    'DB Verification TOC Language'
);

INSERT INTO books (
    id,
    slug,
    title,
    title_normalized,
    description,
    source_language_id,
    reading_language_id,
    search_text_normalized
)
VALUES (
    :'toc_book_id',
    :'toc_book_slug',
    'DB Verification TOC Book',
    'db verification toc book',
    'Rollback-safe NULLS NOT DISTINCT verification fixture.',
    :'toc_lang_id',
    :'toc_lang_id',
    'db verification toc book'
);

INSERT INTO book_versions (
    id,
    book_id,
    version_label
)
VALUES (
    :'toc_version_id',
    :'toc_book_id',
    'dbverify-v1'
);

INSERT INTO book_toc (
    id,
    book_version_id,
    href,
    fragment,
    title,
    display_order
)
VALUES (
    :'toc_id_1',
    :'toc_version_id',
    :'toc_href',
    NULL,
    'DB Verification Chapter',
    1
);

-- ------------------------------------------------------------
-- C4.1 Same version + href + NULL fragment must fail
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        INSERT INTO book_toc (
            id,
            book_version_id,
            href,
            fragment,
            title,
            display_order
        )
        VALUES (
            current_setting('boilab.verify.toc_id_2')::uuid,
            current_setting('boilab.verify.toc_version_id')::uuid,
            current_setting('boilab.verify.toc_href'),
            NULL,
            'DB Verification Duplicate Chapter',
            2
        );

        RAISE EXCEPTION
            'C4.1 FAIL: duplicate NULL fragment unexpectedly succeeded';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23505' THEN
                RAISE EXCEPTION
                    'C4.1 FAIL: expected SQLSTATE 23505, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <>
               'book_toc_book_version_id_href_fragment_key' THEN
                RAISE EXCEPTION
                    'C4.1 FAIL: expected book_toc_book_version_id_href_fragment_key, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'C4.1 PASS: duplicate NULL fragment rejected | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF (
        SELECT count(*)
        FROM book_toc
        WHERE book_version_id =
              current_setting('boilab.verify.toc_version_id')::uuid
          AND href =
              current_setting('boilab.verify.toc_href')
          AND fragment IS NULL
    ) <> 1 THEN
        RAISE EXCEPTION
            'C4.1 FAIL: original NULL-fragment TOC row state incorrect';
    END IF;

    RAISE NOTICE
        'C4.1 PASS: original NULL-fragment TOC row remained unchanged';
END
$$;

-- ------------------------------------------------------------
-- C4.2 Different non-NULL fragment must remain allowed
-- ------------------------------------------------------------

INSERT INTO book_toc (
    id,
    book_version_id,
    href,
    fragment,
    title,
    display_order
)
VALUES (
    :'toc_id_2',
    :'toc_version_id',
    :'toc_href',
    :'toc_fragment',
    'DB Verification Anchored Chapter',
    2
);

DO $$
BEGIN
    IF (
        SELECT count(*)
        FROM book_toc
        WHERE book_version_id =
              current_setting('boilab.verify.toc_version_id')::uuid
          AND href =
              current_setting('boilab.verify.toc_href')
    ) <> 2 THEN
        RAISE EXCEPTION
            'C4.2 FAIL: expected NULL-fragment row + distinct-fragment row';
    END IF;

    RAISE NOTICE
        'C4.2 PASS: distinct non-NULL fragment allowed';
END
$$;

ROLLBACK;

SELECT
    (
        SELECT count(*)
        FROM book_toc
        WHERE id IN (
            :'toc_id_1'::uuid,
            :'toc_id_2'::uuid
        )
    )
    +
    (
        SELECT count(*)
        FROM book_versions
        WHERE id = :'toc_version_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM books
        WHERE id = :'toc_book_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM languages
        WHERE id = :'toc_lang_id'::uuid
    )
    AS permanent_toc_fixture_rows;

\echo BOILAB_SECTION_C4_TOC_NULLS_NOT_DISTINCT_ASSERTIONS_PASS

-- ============================================================
-- Section C5 — collection_books DEFERRABLE ordering behavior
--
-- Constraint:
--   collection_books_collection_id_display_order_key
--
-- Definition:
--   UNIQUE (collection_id, display_order)
--   DEFERRABLE INITIALLY DEFERRED
--
-- Evidence:
--   forced deferred conflict -> SQLSTATE 23505
--   exact constraint name
--   failed conflict attempt leaves original ordering unchanged
--   multi-statement 1 <-> 2 swap succeeds while deferred
--   final ordering remains unique
--   rollback -> permanent fixture rows = 0
-- ============================================================

SELECT
    gen_random_uuid() AS cb_lang_id,
    gen_random_uuid() AS cb_book_1,
    gen_random_uuid() AS cb_book_2,
    gen_random_uuid() AS cb_collection_id,
    'zc' || substr(md5(random()::text), 1, 8) AS cb_lang_code,
    'dbverify-cb-book1-' || substr(md5(random()::text), 1, 10) AS cb_book_slug_1,
    'dbverify-cb-book2-' || substr(md5(random()::text), 1, 10) AS cb_book_slug_2,
    'dbverify-collection-' || substr(md5(random()::text), 1, 10) AS cb_collection_slug
\gset

SELECT set_config(
    'boilab.verify.cb_book_1',
    :'cb_book_1',
    false
);

SELECT set_config(
    'boilab.verify.cb_book_2',
    :'cb_book_2',
    false
);

SELECT set_config(
    'boilab.verify.cb_collection_id',
    :'cb_collection_id',
    false
);

BEGIN;

-- ------------------------------------------------------------
-- Fixture
-- ------------------------------------------------------------

INSERT INTO languages (
    id,
    code,
    name
)
VALUES (
    :'cb_lang_id',
    :'cb_lang_code',
    'DB Verification Collection Language'
);

INSERT INTO books (
    id,
    slug,
    title,
    title_normalized,
    description,
    source_language_id,
    reading_language_id,
    search_text_normalized
)
VALUES
(
    :'cb_book_1',
    :'cb_book_slug_1',
    'DB Verification Collection Book One',
    'db verification collection book one',
    'Rollback-safe deferrable uniqueness fixture.',
    :'cb_lang_id',
    :'cb_lang_id',
    'db verification collection book one'
),
(
    :'cb_book_2',
    :'cb_book_slug_2',
    'DB Verification Collection Book Two',
    'db verification collection book two',
    'Rollback-safe deferrable uniqueness fixture.',
    :'cb_lang_id',
    :'cb_lang_id',
    'db verification collection book two'
);

INSERT INTO collections (
    id,
    name,
    slug
)
VALUES (
    :'cb_collection_id',
    'DB Verification Collection',
    :'cb_collection_slug'
);

INSERT INTO collection_books (
    collection_id,
    book_id,
    display_order
)
VALUES
(
    :'cb_collection_id',
    :'cb_book_1',
    1
),
(
    :'cb_collection_id',
    :'cb_book_2',
    2
);

-- ------------------------------------------------------------
-- C5.1 Deferred duplicate must fail when constraint is forced
--      IMMEDIATE.
--
-- The nested PL/pgSQL block creates a subtransaction, so the
-- failed conflict attempt is rolled back without aborting the
-- outer verification transaction.
-- ------------------------------------------------------------

DO $$
DECLARE
    v_constraint text;
BEGIN
    BEGIN
        UPDATE collection_books
        SET display_order = 1
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
          AND book_id =
              current_setting('boilab.verify.cb_book_2')::uuid;

        SET CONSTRAINTS
            collection_books_collection_id_display_order_key
            IMMEDIATE;

        RAISE EXCEPTION
            'C5.1 FAIL: deferred duplicate ordering unexpectedly succeeded';

    EXCEPTION
        WHEN unique_violation THEN
            GET STACKED DIAGNOSTICS
                v_constraint = CONSTRAINT_NAME;

            IF SQLSTATE <> '23505' THEN
                RAISE EXCEPTION
                    'C5.1 FAIL: expected SQLSTATE 23505, got %',
                    SQLSTATE;
            END IF;

            IF v_constraint <>
               'collection_books_collection_id_display_order_key' THEN
                RAISE EXCEPTION
                    'C5.1 FAIL: expected collection_books_collection_id_display_order_key, got %',
                    v_constraint;
            END IF;

            RAISE NOTICE
                'C5.1 PASS: deferred ordering conflict rejected | SQLSTATE=% | constraint=%',
                SQLSTATE,
                v_constraint;
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM collection_books
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
          AND book_id =
              current_setting('boilab.verify.cb_book_1')::uuid
          AND display_order = 1
    ) THEN
        RAISE EXCEPTION
            'C5.1 FAIL: book 1 ordering changed after rejected conflict';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM collection_books
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
          AND book_id =
              current_setting('boilab.verify.cb_book_2')::uuid
          AND display_order = 2
    ) THEN
        RAISE EXCEPTION
            'C5.1 FAIL: book 2 ordering changed after rejected conflict';
    END IF;

    RAISE NOTICE
        'C5.1 PASS: original collection ordering remained unchanged';
END
$$;

-- Return to deferred mode explicitly.
SET CONSTRAINTS
    collection_books_collection_id_display_order_key
    DEFERRED;

-- ------------------------------------------------------------
-- C5.2 Multi-statement reorder swap
--
-- First statement temporarily creates duplicate display_order=2.
-- Because the UNIQUE constraint is deferred, the second statement
-- can complete the 1 <-> 2 swap before validation.
-- ------------------------------------------------------------

UPDATE collection_books
SET display_order = 2
WHERE collection_id = :'cb_collection_id'::uuid
  AND book_id = :'cb_book_1'::uuid;

UPDATE collection_books
SET display_order = 1
WHERE collection_id = :'cb_collection_id'::uuid
  AND book_id = :'cb_book_2'::uuid;

SET CONSTRAINTS
    collection_books_collection_id_display_order_key
    IMMEDIATE;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM collection_books
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
          AND book_id =
              current_setting('boilab.verify.cb_book_1')::uuid
          AND display_order = 2
    ) THEN
        RAISE EXCEPTION
            'C5.2 FAIL: book 1 did not move to display_order 2';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM collection_books
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
          AND book_id =
              current_setting('boilab.verify.cb_book_2')::uuid
          AND display_order = 1
    ) THEN
        RAISE EXCEPTION
            'C5.2 FAIL: book 2 did not move to display_order 1';
    END IF;

    IF (
        SELECT count(DISTINCT display_order)
        FROM collection_books
        WHERE collection_id =
              current_setting('boilab.verify.cb_collection_id')::uuid
    ) <> 2 THEN
        RAISE EXCEPTION
            'C5.2 FAIL: final display_order values are not unique';
    END IF;

    RAISE NOTICE
        'C5.2 PASS: deferred multi-statement ordering swap completed successfully';
END
$$;

ROLLBACK;

-- ------------------------------------------------------------
-- Cleanup proof
-- ------------------------------------------------------------

SELECT
    (
        SELECT count(*)
        FROM collection_books
        WHERE collection_id = :'cb_collection_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM collections
        WHERE id = :'cb_collection_id'::uuid
    )
    +
    (
        SELECT count(*)
        FROM books
        WHERE id IN (
            :'cb_book_1'::uuid,
            :'cb_book_2'::uuid
        )
    )
    +
    (
        SELECT count(*)
        FROM languages
        WHERE id = :'cb_lang_id'::uuid
    )
    AS permanent_collection_fixture_rows;

\echo BOILAB_SECTION_C5_DEFERRABLE_ORDERING_ASSERTIONS_PASS
