-- ============================================================
-- CONSOLIDATED FROM: 20260904170954_s01a_baseline
-- ============================================================

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'DISABLED', 'DELETED');

-- CreateEnum
CREATE TYPE "device_platform" AS ENUM ('ANDROID', 'IOS', 'WEB', 'WINDOWS');

-- CreateEnum
CREATE TYPE "auth_provider" AS ENUM ('COGNITO');

-- CreateEnum
CREATE TYPE "push_provider" AS ENUM ('FCM');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(320),
    "normalized_email" VARCHAR(320),
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "display_name" VARCHAR(100),
    "avatar_url" TEXT,
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "status_reason" TEXT,
    "suspended_until" TIMESTAMPTZ(6),
    "admin_note" TEXT,
    "onboarding_completed_at" TIMESTAMPTZ(6),
    "preferences_configured_at" TIMESTAMPTZ(6),
    "last_seen_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_auth_identities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "provider" "auth_provider" NOT NULL DEFAULT 'COGNITO',
    "issuer" TEXT NOT NULL,
    "subject" VARCHAR(255) NOT NULL,
    "email_snapshot" VARCHAR(320),
    "email_verified" BOOLEAN,
    "last_synced_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_auth_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "session_label" VARCHAR(120),
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revocation_reason" VARCHAR(120),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "devices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "installation_id" VARCHAR(255) NOT NULL,
    "platform" "device_platform" NOT NULL,
    "app_version" VARCHAR(50) NOT NULL,
    "locale" VARCHAR(20),
    "push_provider" "push_provider",
    "push_token" TEXT,
    "push_token_hash" CHAR(64),
    "push_status" VARCHAR(32) NOT NULL DEFAULT 'UNREGISTERED',
    "push_token_refreshed_at" TIMESTAMPTZ(6),
    "push_token_invalidated_at" TIMESTAMPTZ(6),
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unregistered_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_deletion_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
    "reason" TEXT,
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduled_for" TIMESTAMPTZ(6),
    "processing_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "failed_at" TIMESTAMPTZ(6),
    "failure_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_export_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    "s3_bucket" TEXT,
    "s3_key" TEXT,
    "content_type" VARCHAR(100),
    "size_bytes" BIGINT,
    "checksum_sha256" CHAR(64),
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_export_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "job_title" VARCHAR(160),
    "status" VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    "disabled_reason" TEXT,
    "disabled_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(64) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "role_assignments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "staff_profile_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "assigned_by_staff_id" UUID,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_invitations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(320) NOT NULL,
    "normalized_email" VARCHAR(320) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "invited_by_staff_id" UUID NOT NULL,
    "acceptance_token_hash" CHAR(64),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "accepted_by_user_id" UUID,
    "accepted_staff_profile_id" UUID,
    "accepted_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_invitation_roles" (
    "staff_invitation_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_invitation_roles_pkey" PRIMARY KEY ("staff_invitation_id","role_id")
);

-- CreateTable
CREATE TABLE "app_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "platform_scope" VARCHAR(16) NOT NULL DEFAULT 'ALL',
    "locale" VARCHAR(20) NOT NULL DEFAULT '*',
    "minimum_supported_version" VARCHAR(32),
    "maintenance_mode" BOOLEAN NOT NULL DEFAULT false,
    "guest_policy" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "legal_urls" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_flags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "rollout_percentage" DECIMAL(5,2),
    "targeting" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feature_flags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "languages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(16) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "native_name" VARCHAR(120),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "languages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "document_type" VARCHAR(32) NOT NULL,
    "locale" VARCHAR(20) NOT NULL DEFAULT 'en',
    "version" VARCHAR(64) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    "effective_at" TIMESTAMPTZ(6),
    "content" TEXT,
    "content_url" TEXT,
    "published_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_legal_consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "legal_document_id" UUID NOT NULL,
    "document_type_snapshot" VARCHAR(32) NOT NULL,
    "version_snapshot" VARCHAR(64) NOT NULL,
    "accepted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" VARCHAR(32) NOT NULL DEFAULT 'APP',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_legal_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publishers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "normalized_name" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "is_imprint" BOOLEAN NOT NULL DEFAULT false,
    "parent_publisher_id" UUID,
    "description" TEXT,
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publishers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "normalized_name" VARCHAR(200) NOT NULL,
    "sort_name" VARCHAR(200),
    "slug" VARCHAR(220) NOT NULL,
    "bio" TEXT,
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "search_text_normalized" TEXT NOT NULL DEFAULT '',
    "search_vector" tsvector,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "translators" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "normalized_name" VARCHAR(200) NOT NULL,
    "sort_name" VARCHAR(200),
    "slug" VARCHAR(220) NOT NULL,
    "bio" TEXT,
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "search_text_normalized" TEXT NOT NULL DEFAULT '',
    "search_vector" tsvector,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "translators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genres" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "normalized_name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "genres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "themes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "normalized_name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "themes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moods" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "normalized_name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "series" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "normalized_name" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_by_staff_id" UUID NOT NULL,
    "type" VARCHAR(32) NOT NULL,
    "file_name" TEXT NOT NULL,
    "content_type" VARCHAR(150) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "checksum_sha256" CHAR(64),
    "s3_bucket" TEXT NOT NULL,
    "s3_key" TEXT NOT NULL,
    "presign_expires_at" TIMESTAMPTZ(6),
    "multipart_upload_id" TEXT,
    "etag" TEXT,
    "status" VARCHAR(32) NOT NULL DEFAULT 'CREATED',
    "completed_at" TIMESTAMPTZ(6),
    "aborted_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "books" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" VARCHAR(240) NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "title_normalized" VARCHAR(300) NOT NULL,
    "original_title" VARCHAR(300),
    "subtitle" VARCHAR(300),
    "description" TEXT NOT NULL,
    "source_language_id" UUID NOT NULL,
    "reading_language_id" UUID NOT NULL,
    "publisher_id" UUID,
    "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    "current_version_id" UUID,
    "original_publication_date" DATE,
    "published_at" TIMESTAMPTZ(6),
    "unpublished_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID,
    "updated_by_staff_id" UUID,
    "search_text_normalized" TEXT NOT NULL DEFAULT '',
    "search_vector" tsvector,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_id" UUID NOT NULL,
    "version_label" VARCHAR(64) NOT NULL,
    "changelog" TEXT,
    "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    "source_upload_id" UUID,
    "format" VARCHAR(32) NOT NULL DEFAULT 'EPUB3',
    "validation_state" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "activated_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "retired_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_id" UUID NOT NULL,
    "book_version_id" UUID,
    "upload_id" UUID,
    "role" VARCHAR(32) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "s3_bucket" TEXT NOT NULL,
    "s3_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "content_type" VARCHAR(150) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "checksum_sha256" CHAR(64) NOT NULL,
    "retired_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_toc" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_version_id" UUID NOT NULL,
    "parent_id" UUID,
    "href" TEXT NOT NULL,
    "fragment" TEXT,
    "title" VARCHAR(300) NOT NULL,
    "display_order" INTEGER NOT NULL,
    "depth" INTEGER NOT NULL DEFAULT 0,
    "media_type" VARCHAR(150),
    "progression_start" DECIMAL(8,6),
    "progression_end" DECIMAL(8,6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_toc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "book_authors" (
    "book_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "role" VARCHAR(64) NOT NULL DEFAULT 'AUTHOR',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_authors_pkey" PRIMARY KEY ("book_id","author_id")
);

-- CreateTable
CREATE TABLE "book_translators" (
    "book_id" UUID NOT NULL,
    "translator_id" UUID NOT NULL,
    "role" VARCHAR(64) NOT NULL DEFAULT 'TRANSLATOR',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_translators_pkey" PRIMARY KEY ("book_id","translator_id")
);

-- CreateTable
CREATE TABLE "book_genres" (
    "book_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_genres_pkey" PRIMARY KEY ("book_id","genre_id")
);

-- CreateTable
CREATE TABLE "book_themes" (
    "book_id" UUID NOT NULL,
    "theme_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_themes_pkey" PRIMARY KEY ("book_id","theme_id")
);

-- CreateTable
CREATE TABLE "book_moods" (
    "book_id" UUID NOT NULL,
    "mood_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_moods_pkey" PRIMARY KEY ("book_id","mood_id")
);

-- CreateTable
CREATE TABLE "series_books" (
    "series_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "position" DECIMAL(10,2),
    "volume_label" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "series_books_pkey" PRIMARY KEY ("series_id","book_id")
);

-- CreateTable
CREATE TABLE "user_genre_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,
    "preference_rank" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_genre_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_theme_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "theme_id" UUID NOT NULL,
    "preference_rank" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_theme_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_mood_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "mood_id" UUID NOT NULL,
    "preference_rank" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_mood_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_reader_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "font_family" VARCHAR(100),
    "font_size" DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    "line_height" DECIMAL(5,2) NOT NULL DEFAULT 1.50,
    "margin_horizontal" INTEGER NOT NULL DEFAULT 16,
    "margin_vertical" INTEGER NOT NULL DEFAULT 16,
    "theme" VARCHAR(32) NOT NULL DEFAULT 'SYSTEM',
    "paging_mode" VARCHAR(32) NOT NULL DEFAULT 'PAGED',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_reader_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "category_code" VARCHAR(64) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "published_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_books" (
    "collection_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_books_pkey" PRIMARY KEY ("collection_id","book_id")
);

-- CreateTable
CREATE TABLE "home_sections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(100) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "collection_id" UUID,
    "locale" VARCHAR(20) NOT NULL DEFAULT '*',
    "status" VARCHAR(32) NOT NULL DEFAULT 'INACTIVE',
    "visibility" VARCHAR(32) NOT NULL DEFAULT 'PUBLIC',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "config" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "activated_at" TIMESTAMPTZ(6),
    "deactivated_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_section_books" (
    "home_section_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_section_books_pkey" PRIMARY KEY ("home_section_id","book_id")
);

-- CreateTable
CREATE TABLE "preview_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_id" UUID NOT NULL,
    "book_version_id" UUID,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "mode" VARCHAR(32) NOT NULL DEFAULT 'PERCENTAGE',
    "percentage" DECIMAL(5,2),
    "range_start_locator" JSONB,
    "range_end_locator" JSONB,
    "sample_file_id" UUID,
    "needs_revalidation" BOOLEAN NOT NULL DEFAULT false,
    "last_validated_at" TIMESTAMPTZ(6),
    "updated_by_staff_id" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "preview_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preview_setting_toc_entries" (
    "preview_setting_id" UUID NOT NULL,
    "book_toc_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "preview_setting_toc_entries_pkey" PRIMARY KEY ("preview_setting_id","book_toc_id")
);

-- CreateTable
CREATE TABLE "user_library" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "status" VARCHAR(16) NOT NULL DEFAULT 'SAVED',
    "saved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),
    "last_opened_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_library_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_progress" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID NOT NULL,
    "locator" JSONB NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "chapter_toc_id" UUID,
    "client_updated_at" TIMESTAMPTZ(6) NOT NULL,
    "locator_stale" BOOLEAN NOT NULL DEFAULT false,
    "remapped_from_version_id" UUID,
    "remapped_at" TIMESTAMPTZ(6),
    "last_read_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reading_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID,
    "first_opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "open_count" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reading_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookmarks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID NOT NULL,
    "locator" JSONB NOT NULL,
    "label" VARCHAR(300),
    "locator_stale" BOOLEAN NOT NULL DEFAULT false,
    "remapped_from_version_id" UUID,
    "remapped_at" TIMESTAMPTZ(6),
    "locator_hash" CHAR(64) NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "highlights" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID NOT NULL,
    "locator" JSONB NOT NULL,
    "selected_text" TEXT NOT NULL,
    "style" VARCHAR(32),
    "locator_stale" BOOLEAN NOT NULL DEFAULT false,
    "remapped_from_version_id" UUID,
    "remapped_at" TIMESTAMPTZ(6),
    "locator_hash" CHAR(64) NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "highlights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID NOT NULL,
    "highlight_id" UUID,
    "locator" JSONB NOT NULL,
    "text" TEXT NOT NULL,
    "locator_stale" BOOLEAN NOT NULL DEFAULT false,
    "remapped_from_version_id" UUID,
    "remapped_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "query" VARCHAR(300) NOT NULL,
    "normalized_query" VARCHAR(300) NOT NULL,
    "result_type" VARCHAR(32) NOT NULL DEFAULT 'ALL',
    "filters" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "search_count" INTEGER NOT NULL DEFAULT 1,
    "last_searched_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(64) NOT NULL,
    "label" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID NOT NULL,
    "book_version_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    "locator" JSONB NOT NULL,
    "selected_text" TEXT NOT NULL,
    "comment" TEXT,
    "suggested_correction" TEXT,
    "resolution_note" TEXT,
    "fixed_in_version_id" UUID,
    "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawn_at" TIMESTAMPTZ(6),
    "resolved_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "feedback_id" UUID NOT NULL,
    "from_status" VARCHAR(32),
    "to_status" VARCHAR(32) NOT NULL,
    "actor_type" VARCHAR(16) NOT NULL,
    "actor_user_id" UUID,
    "actor_staff_profile_id" UUID,
    "note" TEXT,
    "reason" TEXT,
    "fixed_in_version_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_assignments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "feedback_id" UUID NOT NULL,
    "assigned_to_staff_id" UUID NOT NULL,
    "assigned_by_staff_id" UUID,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassigned_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_type" VARCHAR(16) NOT NULL,
    "actor_user_id" UUID,
    "actor_staff_profile_id" UUID,
    "action" VARCHAR(160) NOT NULL,
    "resource_type" VARCHAR(100) NOT NULL,
    "resource_id" UUID,
    "outcome" VARCHAR(32) NOT NULL DEFAULT 'SUCCESS',
    "request_id" VARCHAR(100),
    "before_data" JSONB,
    "after_data" JSONB,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("created_at","id")
);

-- CreateTable
CREATE TABLE "workflow_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "resource_type" VARCHAR(100) NOT NULL,
    "resource_id" UUID NOT NULL,
    "workflow_type" VARCHAR(64) NOT NULL,
    "from_status" VARCHAR(32),
    "to_status" VARCHAR(32) NOT NULL,
    "actor_staff_profile_id" UUID,
    "actor_user_id" UUID,
    "note" TEXT,
    "reason" TEXT,
    "request_id" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workflow_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "validation_results" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "processing_job_id" UUID,
    "upload_id" UUID,
    "book_version_id" UUID,
    "validator" VARCHAR(32) NOT NULL,
    "validator_version" VARCHAR(100),
    "status" VARCHAR(16) NOT NULL,
    "severity" VARCHAR(16),
    "code" VARCHAR(100),
    "message" TEXT,
    "location" TEXT,
    "details" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "validation_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processing_jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "job_type" VARCHAR(80) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    "resource_type" VARCHAR(100),
    "resource_id" UUID,
    "requested_by_user_id" UUID,
    "requested_by_staff_id" UUID,
    "payload" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "result" JSONB,
    "error_code" VARCHAR(100),
    "error_message" TEXT,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "dedupe_key" VARCHAR(200),
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_by" VARCHAR(120),
    "locked_at" TIMESTAMPTZ(6),
    "lock_expires_at" TIMESTAMPTZ(6),
    "heartbeat_at" TIMESTAMPTZ(6),
    "timeout_seconds" INTEGER NOT NULL DEFAULT 900,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "failed_at" TIMESTAMPTZ(6),
    "parent_job_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "processing_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_records" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_type" VARCHAR(16) NOT NULL,
    "actor_id" UUID NOT NULL,
    "method" VARCHAR(12) NOT NULL,
    "route" VARCHAR(255) NOT NULL,
    "idempotency_key" VARCHAR(255) NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "status" VARCHAR(24) NOT NULL DEFAULT 'IN_PROGRESS',
    "response_status" INTEGER,
    "response_body" JSONB,
    "completed_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "aggregate_type" VARCHAR(100) NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "event_type" VARCHAR(120) NOT NULL,
    "payload" JSONB NOT NULL,
    "dedupe_key" VARCHAR(200),
    "status" VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 10,
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_by" VARCHAR(120),
    "locked_at" TIMESTAMPTZ(6),
    "lock_expires_at" TIMESTAMPTZ(6),
    "heartbeat_at" TIMESTAMPTZ(6),
    "timeout_seconds" INTEGER NOT NULL DEFAULT 60,
    "published_at" TIMESTAMPTZ(6),
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publishing_schedules" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "book_id" UUID NOT NULL,
    "book_version_id" UUID,
    "publish_at" TIMESTAMPTZ(6) NOT NULL,
    "unpublish_at" TIMESTAMPTZ(6),
    "status" VARCHAR(32) NOT NULL DEFAULT 'SCHEDULED',
    "publish_job_id" UUID,
    "unpublish_job_id" UUID,
    "created_by_staff_id" UUID NOT NULL,
    "cancelled_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publishing_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_exports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requested_by_staff_id" UUID NOT NULL,
    "report_type" VARCHAR(80) NOT NULL,
    "filters" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "format" VARCHAR(16) NOT NULL DEFAULT 'CSV',
    "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    "s3_bucket" TEXT,
    "s3_key" TEXT,
    "size_bytes" BIGINT,
    "checksum_sha256" CHAR(64),
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_exports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" VARCHAR(80) NOT NULL,
    "category_code" VARCHAR(64) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "deep_link" TEXT,
    "book_id" UUID,
    "resource_type" VARCHAR(100),
    "resource_id" UUID,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "status" VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    "created_by_staff_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "dismissed_at" TIMESTAMPTZ(6),
    "opened_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "category_code" VARCHAR(64) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "deep_link" TEXT,
    "audience" JSONB NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    "scheduled_at" TIMESTAMPTZ(6),
    "sent_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "created_by_staff_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_deliveries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "notification_id" UUID,
    "campaign_id" UUID,
    "user_id" UUID,
    "device_id" UUID NOT NULL,
    "provider" "push_provider" NOT NULL DEFAULT 'FCM',
    "provider_message_id" TEXT,
    "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "queued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(6),
    "delivered_at" TIMESTAMPTZ(6),
    "opened_at" TIMESTAMPTZ(6),
    "failed_at" TIMESTAMPTZ(6),
    "error_code" VARCHAR(100),
    "error_message" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_type" VARCHAR(80) NOT NULL,
    "user_id" UUID,
    "installation_key_hash" CHAR(64),
    "book_id" UUID,
    "occurred_at" TIMESTAMPTZ(6),
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platform" "device_platform",
    "app_version" VARCHAR(50),
    "locale" VARCHAR(20),
    "properties" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("received_at","id")
);

-- CreateTable
CREATE TABLE "book_metrics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "metric_date" DATE NOT NULL,
    "book_id" UUID NOT NULL,
    "detail_views" BIGINT NOT NULL DEFAULT 0,
    "reader_opens" BIGINT NOT NULL DEFAULT 0,
    "completions" BIGINT NOT NULL DEFAULT 0,
    "unique_readers" BIGINT NOT NULL DEFAULT 0,
    "saves" BIGINT NOT NULL DEFAULT 0,
    "feedback_submissions" BIGINT NOT NULL DEFAULT 0,
    "avg_completion_percent" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genre_metrics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "metric_date" DATE NOT NULL,
    "genre_id" UUID NOT NULL,
    "detail_views" BIGINT NOT NULL DEFAULT 0,
    "reader_opens" BIGINT NOT NULL DEFAULT 0,
    "completions" BIGINT NOT NULL DEFAULT 0,
    "unique_readers" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "genre_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_metrics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "metric_date" DATE NOT NULL,
    "reader_opens" BIGINT NOT NULL DEFAULT 0,
    "completions" BIGINT NOT NULL DEFAULT 0,
    "unique_readers" BIGINT NOT NULL DEFAULT 0,
    "avg_completion_percent" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reading_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_metrics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "metric_date" DATE NOT NULL,
    "book_id" UUID,
    "submitted_count" BIGINT NOT NULL DEFAULT 0,
    "accepted_count" BIGINT NOT NULL DEFAULT 0,
    "rejected_count" BIGINT NOT NULL DEFAULT 0,
    "resolved_count" BIGINT NOT NULL DEFAULT 0,
    "avg_resolution_seconds" BIGINT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_metrics" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "metric_date" DATE NOT NULL,
    "new_users" BIGINT NOT NULL DEFAULT 0,
    "active_users" BIGINT NOT NULL DEFAULT 0,
    "returning_users" BIGINT NOT NULL DEFAULT 0,
    "suspended_users" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_activity_summary" (
    "user_id" UUID NOT NULL,
    "last_active_at" TIMESTAMPTZ(6),
    "last_read_at" TIMESTAMPTZ(6),
    "books_saved" INTEGER NOT NULL DEFAULT 0,
    "books_started" INTEGER NOT NULL DEFAULT 0,
    "books_finished" INTEGER NOT NULL DEFAULT 0,
    "feedback_submitted" INTEGER NOT NULL DEFAULT 0,
    "active_days_30d" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_activity_summary_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" VARCHAR(80) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "currency" CHAR(3) NOT NULL,
    "price_minor" BIGINT NOT NULL,
    "billing_interval" VARCHAR(16) NOT NULL,
    "billing_interval_count" INTEGER NOT NULL DEFAULT 1,
    "status" VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "provider" VARCHAR(40) NOT NULL,
    "provider_subscription_id" VARCHAR(255) NOT NULL,
    "status" VARCHAR(32) NOT NULL,
    "current_period_start" TIMESTAMPTZ(6),
    "current_period_end" TIMESTAMPTZ(6),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "cancelled_at" TIMESTAMPTZ(6),
    "ended_at" TIMESTAMPTZ(6),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entitlements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "book_id" UUID,
    "source_type" VARCHAR(32) NOT NULL,
    "source_id" UUID,
    "access_type" VARCHAR(32) NOT NULL DEFAULT 'FULL_READ',
    "status" VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    "starts_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ends_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entitlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checkout_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "provider" VARCHAR(40) NOT NULL,
    "provider_session_id" VARCHAR(255) NOT NULL,
    "status" VARCHAR(24) NOT NULL DEFAULT 'CREATED',
    "checkout_url" TEXT,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checkout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "subscription_id" UUID,
    "provider" VARCHAR(40) NOT NULL,
    "provider_payment_id" VARCHAR(255) NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" VARCHAR(24) NOT NULL,
    "paid_at" TIMESTAMPTZ(6),
    "refunded_at" TIMESTAMPTZ(6),
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider" VARCHAR(40) NOT NULL,
    "provider_event_id" VARCHAR(255) NOT NULL,
    "event_type" VARCHAR(120) NOT NULL,
    "signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "processing_status" VARCHAR(24) NOT NULL DEFAULT 'RECEIVED',
    "payload" JSONB NOT NULL,
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "error_code" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "users_last_seen_at_idx" ON "users"("last_seen_at");

-- CreateIndex
CREATE INDEX "user_auth_identities_user_id_idx" ON "user_auth_identities"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_auth_identities_issuer_subject_key" ON "user_auth_identities"("issuer", "subject");

-- CreateIndex
CREATE INDEX "sessions_user_id_revoked_at_idx" ON "sessions"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "sessions_user_id_last_seen_at_idx" ON "sessions"("user_id", "last_seen_at" DESC);

-- CreateIndex
CREATE INDEX "sessions_device_id_idx" ON "sessions"("device_id");

-- CreateIndex
CREATE UNIQUE INDEX "devices_installation_id_key" ON "devices"("installation_id");

-- CreateIndex
CREATE INDEX "devices_user_id_last_seen_at_idx" ON "devices"("user_id", "last_seen_at" DESC);

-- CreateIndex
CREATE INDEX "account_deletion_requests_user_id_status_idx" ON "account_deletion_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "account_deletion_requests_status_scheduled_for_idx" ON "account_deletion_requests"("status", "scheduled_for");

-- CreateIndex
CREATE INDEX "data_export_requests_user_id_status_idx" ON "data_export_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "data_export_requests_expires_at_idx" ON "data_export_requests"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "staff_profiles_user_id_key" ON "staff_profiles"("user_id");

-- CreateIndex
CREATE INDEX "staff_profiles_status_idx" ON "staff_profiles"("status");

-- CreateIndex
CREATE UNIQUE INDEX "roles_key_key" ON "roles"("key");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "role_assignments_staff_profile_id_revoked_at_idx" ON "role_assignments"("staff_profile_id", "revoked_at");

-- CreateIndex
CREATE INDEX "role_assignments_role_id_revoked_at_idx" ON "role_assignments"("role_id", "revoked_at");

-- CreateIndex
CREATE INDEX "staff_invitations_expires_at_status_idx" ON "staff_invitations"("expires_at", "status");

-- CreateIndex
CREATE UNIQUE INDEX "app_config_platform_scope_locale_key" ON "app_config"("platform_scope", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "feature_flags_key_key" ON "feature_flags"("key");

-- CreateIndex
CREATE INDEX "feature_flags_enabled_idx" ON "feature_flags"("enabled");

-- CreateIndex
CREATE INDEX "languages_is_active_display_order_idx" ON "languages"("is_active", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "legal_documents_document_type_locale_version_key" ON "legal_documents"("document_type", "locale", "version");

-- CreateIndex
CREATE INDEX "user_legal_consents_user_id_document_type_snapshot_accepted_idx" ON "user_legal_consents"("user_id", "document_type_snapshot", "accepted_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "user_legal_consents_user_id_legal_document_id_key" ON "user_legal_consents"("user_id", "legal_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "publishers_slug_key" ON "publishers"("slug");

-- CreateIndex
CREATE INDEX "publishers_normalized_name_idx" ON "publishers"("normalized_name");

-- CreateIndex
CREATE INDEX "publishers_is_active_idx" ON "publishers"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "authors_slug_key" ON "authors"("slug");

-- CreateIndex
CREATE INDEX "authors_normalized_name_idx" ON "authors"("normalized_name");

-- CreateIndex
CREATE INDEX "authors_is_active_idx" ON "authors"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "translators_slug_key" ON "translators"("slug");

-- CreateIndex
CREATE INDEX "translators_normalized_name_idx" ON "translators"("normalized_name");

-- CreateIndex
CREATE INDEX "translators_is_active_idx" ON "translators"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "genres_normalized_name_key" ON "genres"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "genres_slug_key" ON "genres"("slug");

-- CreateIndex
CREATE INDEX "genres_is_active_display_order_idx" ON "genres"("is_active", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "themes_normalized_name_key" ON "themes"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "themes_slug_key" ON "themes"("slug");

-- CreateIndex
CREATE INDEX "themes_is_active_display_order_idx" ON "themes"("is_active", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "moods_normalized_name_key" ON "moods"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "moods_slug_key" ON "moods"("slug");

-- CreateIndex
CREATE INDEX "moods_is_active_display_order_idx" ON "moods"("is_active", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "series_slug_key" ON "series"("slug");

-- CreateIndex
CREATE INDEX "series_normalized_name_idx" ON "series"("normalized_name");

-- CreateIndex
CREATE INDEX "series_is_active_idx" ON "series"("is_active");

-- CreateIndex
CREATE INDEX "uploads_created_by_staff_id_created_at_idx" ON "uploads"("created_by_staff_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "uploads_status_created_at_idx" ON "uploads"("status", "created_at");

-- CreateIndex
CREATE INDEX "uploads_presign_expires_at_idx" ON "uploads"("presign_expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "uploads_s3_bucket_s3_key_key" ON "uploads"("s3_bucket", "s3_key");

-- CreateIndex
CREATE UNIQUE INDEX "books_slug_key" ON "books"("slug");

-- CreateIndex
CREATE INDEX "books_status_published_at_idx" ON "books"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "books_source_language_id_idx" ON "books"("source_language_id");

-- CreateIndex
CREATE INDEX "books_reading_language_id_idx" ON "books"("reading_language_id");

-- CreateIndex
CREATE INDEX "books_publisher_id_idx" ON "books"("publisher_id");

-- CreateIndex
CREATE INDEX "book_versions_book_id_status_idx" ON "book_versions"("book_id", "status");

-- CreateIndex
CREATE INDEX "book_versions_source_upload_id_idx" ON "book_versions"("source_upload_id");

-- CreateIndex
CREATE UNIQUE INDEX "book_versions_book_id_version_label_key" ON "book_versions"("book_id", "version_label");

-- CreateIndex
CREATE INDEX "book_files_book_id_role_status_idx" ON "book_files"("book_id", "role", "status");

-- CreateIndex
CREATE INDEX "book_files_book_version_id_role_status_idx" ON "book_files"("book_version_id", "role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "book_files_s3_bucket_s3_key_key" ON "book_files"("s3_bucket", "s3_key");

-- CreateIndex
CREATE INDEX "book_toc_book_version_id_display_order_idx" ON "book_toc"("book_version_id", "display_order");

-- CreateIndex
CREATE INDEX "book_toc_parent_id_idx" ON "book_toc"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "book_toc_book_version_id_href_fragment_key" ON "book_toc"("book_version_id", "href", "fragment");

-- CreateIndex
CREATE INDEX "book_authors_author_id_idx" ON "book_authors"("author_id");

-- CreateIndex
CREATE INDEX "book_translators_translator_id_idx" ON "book_translators"("translator_id");

-- CreateIndex
CREATE INDEX "book_genres_genre_id_idx" ON "book_genres"("genre_id");

-- CreateIndex
CREATE INDEX "book_themes_theme_id_idx" ON "book_themes"("theme_id");

-- CreateIndex
CREATE INDEX "book_moods_mood_id_idx" ON "book_moods"("mood_id");

-- CreateIndex
CREATE INDEX "series_books_book_id_idx" ON "series_books"("book_id");

-- CreateIndex
CREATE INDEX "series_books_series_id_position_idx" ON "series_books"("series_id", "position");

-- CreateIndex
CREATE INDEX "user_genre_preferences_genre_id_idx" ON "user_genre_preferences"("genre_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_genre_preferences_user_id_genre_id_key" ON "user_genre_preferences"("user_id", "genre_id");

-- CreateIndex
CREATE INDEX "user_theme_preferences_theme_id_idx" ON "user_theme_preferences"("theme_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_theme_preferences_user_id_theme_id_key" ON "user_theme_preferences"("user_id", "theme_id");

-- CreateIndex
CREATE INDEX "user_mood_preferences_mood_id_idx" ON "user_mood_preferences"("mood_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_mood_preferences_user_id_mood_id_key" ON "user_mood_preferences"("user_id", "mood_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_reader_settings_user_id_key" ON "user_reader_settings"("user_id");

-- CreateIndex
CREATE INDEX "notification_preferences_category_code_enabled_idx" ON "notification_preferences"("category_code", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_category_code_key" ON "notification_preferences"("user_id", "category_code");

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX "collections_status_display_order_idx" ON "collections"("status", "display_order");

-- CreateIndex
CREATE INDEX "collection_books_book_id_idx" ON "collection_books"("book_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_books_collection_id_display_order_key" ON "collection_books"("collection_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "home_sections_key_key" ON "home_sections"("key");

-- CreateIndex
CREATE INDEX "home_sections_status_locale_display_order_idx" ON "home_sections"("status", "locale", "display_order");

-- CreateIndex
CREATE INDEX "home_sections_collection_id_idx" ON "home_sections"("collection_id");

-- CreateIndex
CREATE INDEX "home_section_books_book_id_idx" ON "home_section_books"("book_id");

-- CreateIndex
CREATE UNIQUE INDEX "home_section_books_home_section_id_display_order_key" ON "home_section_books"("home_section_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "preview_settings_book_id_key" ON "preview_settings"("book_id");

-- CreateIndex
CREATE INDEX "preview_settings_book_version_id_idx" ON "preview_settings"("book_version_id");

-- CreateIndex
CREATE INDEX "preview_setting_toc_entries_book_toc_id_idx" ON "preview_setting_toc_entries"("book_toc_id");

-- CreateIndex
CREATE INDEX "user_library_user_id_status_updated_at_idx" ON "user_library"("user_id", "status", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "user_library_book_id_idx" ON "user_library"("book_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_library_user_id_book_id_key" ON "user_library"("user_id", "book_id");

-- CreateIndex
CREATE INDEX "reading_progress_user_id_updated_at_idx" ON "reading_progress"("user_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "reading_progress_book_id_idx" ON "reading_progress"("book_id");

-- CreateIndex
CREATE UNIQUE INDEX "reading_progress_user_id_book_id_key" ON "reading_progress"("user_id", "book_id");

-- CreateIndex
CREATE INDEX "reading_history_user_id_last_opened_at_idx" ON "reading_history"("user_id", "last_opened_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "reading_history_user_id_book_id_key" ON "reading_history"("user_id", "book_id");

-- CreateIndex
CREATE INDEX "bookmarks_user_id_book_id_created_at_idx" ON "bookmarks"("user_id", "book_id", "created_at");

-- CreateIndex
CREATE INDEX "bookmarks_user_id_updated_at_idx" ON "bookmarks"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "bookmarks_book_version_id_idx" ON "bookmarks"("book_version_id");

-- CreateIndex
CREATE INDEX "highlights_user_id_book_id_created_at_idx" ON "highlights"("user_id", "book_id", "created_at");

-- CreateIndex
CREATE INDEX "highlights_user_id_updated_at_idx" ON "highlights"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "highlights_book_version_id_idx" ON "highlights"("book_version_id");

-- CreateIndex
CREATE INDEX "notes_user_id_book_id_created_at_idx" ON "notes"("user_id", "book_id", "created_at");

-- CreateIndex
CREATE INDEX "notes_user_id_updated_at_idx" ON "notes"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "notes_highlight_id_idx" ON "notes"("highlight_id");

-- CreateIndex
CREATE INDEX "search_history_user_id_last_searched_at_idx" ON "search_history"("user_id", "last_searched_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "search_history_user_id_normalized_query_result_type_key" ON "search_history"("user_id", "normalized_query", "result_type");

-- CreateIndex
CREATE UNIQUE INDEX "feedback_categories_code_key" ON "feedback_categories"("code");

-- CreateIndex
CREATE INDEX "feedback_categories_is_active_display_order_idx" ON "feedback_categories"("is_active", "display_order");

-- CreateIndex
CREATE INDEX "feedback_user_id_created_at_idx" ON "feedback"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "feedback_status_created_at_idx" ON "feedback"("status", "created_at");

-- CreateIndex
CREATE INDEX "feedback_book_id_book_version_id_status_idx" ON "feedback"("book_id", "book_version_id", "status");

-- CreateIndex
CREATE INDEX "feedback_category_id_status_idx" ON "feedback"("category_id", "status");

-- CreateIndex
CREATE INDEX "feedback_status_history_feedback_id_created_at_idx" ON "feedback_status_history"("feedback_id", "created_at");

-- CreateIndex
CREATE INDEX "feedback_status_history_to_status_created_at_idx" ON "feedback_status_history"("to_status", "created_at");

-- CreateIndex
CREATE INDEX "feedback_assignments_feedback_id_assigned_at_idx" ON "feedback_assignments"("feedback_id", "assigned_at" DESC);

-- CreateIndex
CREATE INDEX "feedback_assignments_assigned_to_staff_id_unassigned_at_idx" ON "feedback_assignments"("assigned_to_staff_id", "unassigned_at");

-- CreateIndex
CREATE INDEX "audit_logs_id_idx" ON "audit_logs"("id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_staff_profile_id_created_at_idx" ON "audit_logs"("actor_staff_profile_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_resource_type_resource_id_created_at_idx" ON "audit_logs"("resource_type", "resource_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_request_id_idx" ON "audit_logs"("request_id");

-- CreateIndex
CREATE INDEX "workflow_history_resource_type_resource_id_created_at_idx" ON "workflow_history"("resource_type", "resource_id", "created_at");

-- CreateIndex
CREATE INDEX "workflow_history_to_status_created_at_idx" ON "workflow_history"("to_status", "created_at");

-- CreateIndex
CREATE INDEX "validation_results_processing_job_id_idx" ON "validation_results"("processing_job_id");

-- CreateIndex
CREATE INDEX "validation_results_book_version_id_validator_status_idx" ON "validation_results"("book_version_id", "validator", "status");

-- CreateIndex
CREATE INDEX "validation_results_upload_id_validator_status_idx" ON "validation_results"("upload_id", "validator", "status");

-- CreateIndex
CREATE INDEX "processing_jobs_status_available_at_idx" ON "processing_jobs"("status", "available_at");

-- CreateIndex
CREATE INDEX "processing_jobs_job_type_status_idx" ON "processing_jobs"("job_type", "status");

-- CreateIndex
CREATE INDEX "processing_jobs_resource_type_resource_id_idx" ON "processing_jobs"("resource_type", "resource_id");

-- CreateIndex
CREATE INDEX "processing_jobs_lock_expires_at_idx" ON "processing_jobs"("lock_expires_at");

-- CreateIndex
CREATE INDEX "processing_jobs_created_at_idx" ON "processing_jobs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "idempotency_records_expires_at_idx" ON "idempotency_records"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_records_actor_type_actor_id_method_route_idempo_key" ON "idempotency_records"("actor_type", "actor_id", "method", "route", "idempotency_key");

-- CreateIndex
CREATE INDEX "outbox_events_status_available_at_idx" ON "outbox_events"("status", "available_at");

-- CreateIndex
CREATE INDEX "outbox_events_lock_expires_at_idx" ON "outbox_events"("lock_expires_at");

-- CreateIndex
CREATE INDEX "outbox_events_aggregate_type_aggregate_id_idx" ON "outbox_events"("aggregate_type", "aggregate_id");

-- CreateIndex
CREATE INDEX "publishing_schedules_status_publish_at_idx" ON "publishing_schedules"("status", "publish_at");

-- CreateIndex
CREATE INDEX "publishing_schedules_book_id_status_idx" ON "publishing_schedules"("book_id", "status");

-- CreateIndex
CREATE INDEX "report_exports_requested_by_staff_id_created_at_idx" ON "report_exports"("requested_by_staff_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "report_exports_status_created_at_idx" ON "report_exports"("status", "created_at");

-- CreateIndex
CREATE INDEX "report_exports_expires_at_idx" ON "report_exports"("expires_at");

-- CreateIndex
CREATE INDEX "notifications_category_code_created_at_idx" ON "notifications"("category_code", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_book_id_created_at_idx" ON "notifications"("book_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_type_created_at_idx" ON "notifications"("type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "user_notifications_user_id_dismissed_at_read_at_created_at_idx" ON "user_notifications"("user_id", "dismissed_at", "read_at", "created_at" DESC);

-- CreateIndex
CREATE INDEX "user_notifications_notification_id_idx" ON "user_notifications"("notification_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_notifications_user_id_notification_id_key" ON "user_notifications"("user_id", "notification_id");

-- CreateIndex
CREATE INDEX "notification_campaigns_category_code_status_scheduled_at_idx" ON "notification_campaigns"("category_code", "status", "scheduled_at");

-- CreateIndex
CREATE INDEX "notification_campaigns_status_scheduled_at_idx" ON "notification_campaigns"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "notification_campaigns_created_at_idx" ON "notification_campaigns"("created_at" DESC);

-- CreateIndex
CREATE INDEX "notification_deliveries_campaign_id_status_idx" ON "notification_deliveries"("campaign_id", "status");

-- CreateIndex
CREATE INDEX "notification_deliveries_device_id_created_at_idx" ON "notification_deliveries"("device_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notification_deliveries_user_id_created_at_idx" ON "notification_deliveries"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notification_deliveries_provider_message_id_idx" ON "notification_deliveries"("provider_message_id");

-- CreateIndex
CREATE INDEX "analytics_events_event_type_received_at_idx" ON "analytics_events"("event_type", "received_at");

-- CreateIndex
CREATE INDEX "analytics_events_book_id_received_at_idx" ON "analytics_events"("book_id", "received_at");

-- CreateIndex
CREATE INDEX "analytics_events_user_id_received_at_idx" ON "analytics_events"("user_id", "received_at");

-- CreateIndex
CREATE INDEX "book_metrics_book_id_metric_date_idx" ON "book_metrics"("book_id", "metric_date" DESC);

-- CreateIndex
CREATE INDEX "book_metrics_metric_date_reader_opens_idx" ON "book_metrics"("metric_date", "reader_opens" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "book_metrics_metric_date_book_id_key" ON "book_metrics"("metric_date", "book_id");

-- CreateIndex
CREATE INDEX "genre_metrics_genre_id_metric_date_idx" ON "genre_metrics"("genre_id", "metric_date" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "genre_metrics_metric_date_genre_id_key" ON "genre_metrics"("metric_date", "genre_id");

-- CreateIndex
CREATE UNIQUE INDEX "reading_metrics_metric_date_key" ON "reading_metrics"("metric_date");

-- CreateIndex
CREATE INDEX "feedback_metrics_book_id_metric_date_idx" ON "feedback_metrics"("book_id", "metric_date" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "feedback_metrics_metric_date_book_id_key" ON "feedback_metrics"("metric_date", "book_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_metrics_metric_date_key" ON "user_metrics"("metric_date");

-- CreateIndex
CREATE INDEX "user_activity_summary_last_active_at_idx" ON "user_activity_summary"("last_active_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "plans_key_key" ON "plans"("key");

-- CreateIndex
CREATE INDEX "plans_status_idx" ON "plans"("status");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_provider_subscription_id_key" ON "subscriptions"("provider_subscription_id");

-- CreateIndex
CREATE INDEX "subscriptions_user_id_status_idx" ON "subscriptions"("user_id", "status");

-- CreateIndex
CREATE INDEX "subscriptions_plan_id_status_idx" ON "subscriptions"("plan_id", "status");

-- CreateIndex
CREATE INDEX "entitlements_user_id_status_ends_at_idx" ON "entitlements"("user_id", "status", "ends_at");

-- CreateIndex
CREATE INDEX "entitlements_book_id_status_idx" ON "entitlements"("book_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "checkout_sessions_provider_session_id_key" ON "checkout_sessions"("provider_session_id");

-- CreateIndex
CREATE INDEX "checkout_sessions_user_id_created_at_idx" ON "checkout_sessions"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_payment_id_key" ON "payments"("provider_payment_id");

-- CreateIndex
CREATE INDEX "payments_user_id_created_at_idx" ON "payments"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "payments_subscription_id_idx" ON "payments"("subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_events_provider_event_id_key" ON "payment_events"("provider_event_id");

-- CreateIndex
CREATE INDEX "payment_events_processing_status_received_at_idx" ON "payment_events"("processing_status", "received_at");

-- AddForeignKey
ALTER TABLE "user_auth_identities" ADD CONSTRAINT "user_auth_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_export_requests" ADD CONSTRAINT "data_export_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_assignments" ADD CONSTRAINT "role_assignments_staff_profile_id_fkey" FOREIGN KEY ("staff_profile_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_assignments" ADD CONSTRAINT "role_assignments_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_assignments" ADD CONSTRAINT "role_assignments_assigned_by_staff_id_fkey" FOREIGN KEY ("assigned_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_invited_by_staff_id_fkey" FOREIGN KEY ("invited_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_accepted_by_user_id_fkey" FOREIGN KEY ("accepted_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_accepted_staff_profile_id_fkey" FOREIGN KEY ("accepted_staff_profile_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitation_roles" ADD CONSTRAINT "staff_invitation_roles_staff_invitation_id_fkey" FOREIGN KEY ("staff_invitation_id") REFERENCES "staff_invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitation_roles" ADD CONSTRAINT "staff_invitation_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_documents" ADD CONSTRAINT "legal_documents_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_legal_consents" ADD CONSTRAINT "user_legal_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_legal_consents" ADD CONSTRAINT "user_legal_consents_legal_document_id_fkey" FOREIGN KEY ("legal_document_id") REFERENCES "legal_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishers" ADD CONSTRAINT "publishers_parent_publisher_id_fkey" FOREIGN KEY ("parent_publisher_id") REFERENCES "publishers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_source_language_id_fkey" FOREIGN KEY ("source_language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_reading_language_id_fkey" FOREIGN KEY ("reading_language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_publisher_id_fkey" FOREIGN KEY ("publisher_id") REFERENCES "publishers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_current_version_id_fkey" FOREIGN KEY ("current_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_updated_by_staff_id_fkey" FOREIGN KEY ("updated_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_versions" ADD CONSTRAINT "book_versions_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_versions" ADD CONSTRAINT "book_versions_source_upload_id_fkey" FOREIGN KEY ("source_upload_id") REFERENCES "uploads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_versions" ADD CONSTRAINT "book_versions_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_files" ADD CONSTRAINT "book_files_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_files" ADD CONSTRAINT "book_files_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_files" ADD CONSTRAINT "book_files_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "uploads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_toc" ADD CONSTRAINT "book_toc_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_toc" ADD CONSTRAINT "book_toc_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "book_toc"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_authors" ADD CONSTRAINT "book_authors_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_translators" ADD CONSTRAINT "book_translators_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_translators" ADD CONSTRAINT "book_translators_translator_id_fkey" FOREIGN KEY ("translator_id") REFERENCES "translators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_genres" ADD CONSTRAINT "book_genres_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_genres" ADD CONSTRAINT "book_genres_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_themes" ADD CONSTRAINT "book_themes_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_themes" ADD CONSTRAINT "book_themes_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_moods" ADD CONSTRAINT "book_moods_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_moods" ADD CONSTRAINT "book_moods_mood_id_fkey" FOREIGN KEY ("mood_id") REFERENCES "moods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "series_books" ADD CONSTRAINT "series_books_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "series"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "series_books" ADD CONSTRAINT "series_books_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_genre_preferences" ADD CONSTRAINT "user_genre_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_genre_preferences" ADD CONSTRAINT "user_genre_preferences_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_theme_preferences" ADD CONSTRAINT "user_theme_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_theme_preferences" ADD CONSTRAINT "user_theme_preferences_theme_id_fkey" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mood_preferences" ADD CONSTRAINT "user_mood_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mood_preferences" ADD CONSTRAINT "user_mood_preferences_mood_id_fkey" FOREIGN KEY ("mood_id") REFERENCES "moods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_reader_settings" ADD CONSTRAINT "user_reader_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collections" ADD CONSTRAINT "collections_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_books" ADD CONSTRAINT "collection_books_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_books" ADD CONSTRAINT "collection_books_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_sections" ADD CONSTRAINT "home_sections_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_sections" ADD CONSTRAINT "home_sections_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_section_books" ADD CONSTRAINT "home_section_books_home_section_id_fkey" FOREIGN KEY ("home_section_id") REFERENCES "home_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_section_books" ADD CONSTRAINT "home_section_books_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_settings" ADD CONSTRAINT "preview_settings_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_settings" ADD CONSTRAINT "preview_settings_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_settings" ADD CONSTRAINT "preview_settings_sample_file_id_fkey" FOREIGN KEY ("sample_file_id") REFERENCES "book_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_settings" ADD CONSTRAINT "preview_settings_updated_by_staff_id_fkey" FOREIGN KEY ("updated_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_setting_toc_entries" ADD CONSTRAINT "preview_setting_toc_entries_preview_setting_id_fkey" FOREIGN KEY ("preview_setting_id") REFERENCES "preview_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_setting_toc_entries" ADD CONSTRAINT "preview_setting_toc_entries_book_toc_id_fkey" FOREIGN KEY ("book_toc_id") REFERENCES "book_toc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_library" ADD CONSTRAINT "user_library_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_library" ADD CONSTRAINT "user_library_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_chapter_toc_id_fkey" FOREIGN KEY ("chapter_toc_id") REFERENCES "book_toc"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_remapped_from_version_id_fkey" FOREIGN KEY ("remapped_from_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_history" ADD CONSTRAINT "reading_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_history" ADD CONSTRAINT "reading_history_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_history" ADD CONSTRAINT "reading_history_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_remapped_from_version_id_fkey" FOREIGN KEY ("remapped_from_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_remapped_from_version_id_fkey" FOREIGN KEY ("remapped_from_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_highlight_id_fkey" FOREIGN KEY ("highlight_id") REFERENCES "highlights"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_remapped_from_version_id_fkey" FOREIGN KEY ("remapped_from_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_history" ADD CONSTRAINT "search_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "feedback_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_fixed_in_version_id_fkey" FOREIGN KEY ("fixed_in_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_status_history" ADD CONSTRAINT "feedback_status_history_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_status_history" ADD CONSTRAINT "feedback_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_status_history" ADD CONSTRAINT "feedback_status_history_actor_staff_profile_id_fkey" FOREIGN KEY ("actor_staff_profile_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_status_history" ADD CONSTRAINT "feedback_status_history_fixed_in_version_id_fkey" FOREIGN KEY ("fixed_in_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_assignments" ADD CONSTRAINT "feedback_assignments_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_assignments" ADD CONSTRAINT "feedback_assignments_assigned_to_staff_id_fkey" FOREIGN KEY ("assigned_to_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_assignments" ADD CONSTRAINT "feedback_assignments_assigned_by_staff_id_fkey" FOREIGN KEY ("assigned_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_staff_profile_id_fkey" FOREIGN KEY ("actor_staff_profile_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_history" ADD CONSTRAINT "workflow_history_actor_staff_profile_id_fkey" FOREIGN KEY ("actor_staff_profile_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_history" ADD CONSTRAINT "workflow_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validation_results" ADD CONSTRAINT "validation_results_processing_job_id_fkey" FOREIGN KEY ("processing_job_id") REFERENCES "processing_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validation_results" ADD CONSTRAINT "validation_results_upload_id_fkey" FOREIGN KEY ("upload_id") REFERENCES "uploads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validation_results" ADD CONSTRAINT "validation_results_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_requested_by_staff_id_fkey" FOREIGN KEY ("requested_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_parent_job_id_fkey" FOREIGN KEY ("parent_job_id") REFERENCES "processing_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_schedules" ADD CONSTRAINT "publishing_schedules_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_schedules" ADD CONSTRAINT "publishing_schedules_book_version_id_fkey" FOREIGN KEY ("book_version_id") REFERENCES "book_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_schedules" ADD CONSTRAINT "publishing_schedules_publish_job_id_fkey" FOREIGN KEY ("publish_job_id") REFERENCES "processing_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_schedules" ADD CONSTRAINT "publishing_schedules_unpublish_job_id_fkey" FOREIGN KEY ("unpublish_job_id") REFERENCES "processing_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_schedules" ADD CONSTRAINT "publishing_schedules_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_requested_by_staff_id_fkey" FOREIGN KEY ("requested_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_campaigns" ADD CONSTRAINT "notification_campaigns_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "staff_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "notification_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_metrics" ADD CONSTRAINT "book_metrics_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "genre_metrics" ADD CONSTRAINT "genre_metrics_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_metrics" ADD CONSTRAINT "feedback_metrics_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_activity_summary" ADD CONSTRAINT "user_activity_summary_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_sessions" ADD CONSTRAINT "checkout_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_sessions" ADD CONSTRAINT "checkout_sessions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- S-01A: Blueprint partial unique indexes
-- Prisma 7.10 partialIndexes preview: OFF
-- ============================================================

CREATE UNIQUE INDEX "users_normalized_email_active_key"
ON "app_database"."users" ("normalized_email")
WHERE "normalized_email" IS NOT NULL
  AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "devices_active_push_token_hash_key"
ON "app_database"."devices" ("push_token_hash")
WHERE "push_status" = 'ACTIVE'
  AND "push_token_hash" IS NOT NULL;

CREATE UNIQUE INDEX "account_deletion_requests_one_active_per_user_key"
ON "app_database"."account_deletion_requests" ("user_id")
WHERE "status" IN ('REQUESTED', 'SCHEDULED', 'PROCESSING');

CREATE UNIQUE INDEX "role_assignments_active_staff_role_key"
ON "app_database"."role_assignments" ("staff_profile_id", "role_id")
WHERE "revoked_at" IS NULL;

CREATE UNIQUE INDEX "staff_invitations_pending_normalized_email_key"
ON "app_database"."staff_invitations" ("normalized_email")
WHERE "status" = 'PENDING';

CREATE UNIQUE INDEX "staff_invitations_acceptance_token_hash_key"
ON "app_database"."staff_invitations" ("acceptance_token_hash")
WHERE "acceptance_token_hash" IS NOT NULL;

CREATE UNIQUE INDEX "legal_documents_published_type_locale_key"
ON "app_database"."legal_documents" ("document_type", "locale")
WHERE "status" = 'PUBLISHED';

CREATE UNIQUE INDEX "feedback_assignments_active_feedback_key"
ON "app_database"."feedback_assignments" ("feedback_id")
WHERE "unassigned_at" IS NULL;

CREATE UNIQUE INDEX "book_files_primary_version_role_key"
ON "app_database"."book_files" ("book_version_id", "role")
WHERE "is_primary" = TRUE
  AND "status" = 'ACTIVE'
  AND "book_version_id" IS NOT NULL;

CREATE UNIQUE INDEX "book_files_primary_book_role_key"
ON "app_database"."book_files" ("book_id", "role")
WHERE "is_primary" = TRUE
  AND "status" = 'ACTIVE'
  AND "book_version_id" IS NULL;

CREATE UNIQUE INDEX "bookmarks_active_locator_key"
ON "app_database"."bookmarks" ("user_id", "book_version_id", "locator_hash")
WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX "highlights_active_locator_key"
ON "app_database"."highlights" ("user_id", "book_version_id", "locator_hash")
WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX "processing_jobs_active_dedupe_key"
ON "app_database"."processing_jobs" ("job_type", "dedupe_key")
WHERE "dedupe_key" IS NOT NULL
  AND "status" IN ('QUEUED', 'RUNNING', 'RETRY_SCHEDULED');

CREATE UNIQUE INDEX "outbox_events_dedupe_key"
ON "app_database"."outbox_events" ("dedupe_key")
WHERE "dedupe_key" IS NOT NULL;

CREATE UNIQUE INDEX "publishing_schedules_active_book_key"
ON "app_database"."publishing_schedules" ("book_id")
WHERE "status" IN ('SCHEDULED', 'RUNNING');



-- ============================================================
-- CONSOLIDATED FROM: 20260905103815_s02_advanced_uniqueness_probe
-- ============================================================

BEGIN;

-- ============================================================
-- S-02 probe: NULLS NOT DISTINCT
-- ============================================================

DROP INDEX app_database."book_toc_book_version_id_href_fragment_key";

ALTER TABLE app_database."book_toc"
  ADD CONSTRAINT "book_toc_book_version_id_href_fragment_key"
  UNIQUE NULLS NOT DISTINCT ("book_version_id", "href", "fragment");

DROP INDEX app_database."feedback_metrics_metric_date_book_id_key";

ALTER TABLE app_database."feedback_metrics"
  ADD CONSTRAINT "feedback_metrics_metric_date_book_id_key"
  UNIQUE NULLS NOT DISTINCT ("metric_date", "book_id");

-- ============================================================
-- S-02 probe: DEFERRABLE ordered uniqueness
-- ============================================================

DROP INDEX app_database."collection_books_collection_id_display_order_key";

ALTER TABLE app_database."collection_books"
  ADD CONSTRAINT "collection_books_collection_id_display_order_key"
  UNIQUE ("collection_id", "display_order")
  DEFERRABLE INITIALLY DEFERRED;

DROP INDEX app_database."home_section_books_home_section_id_display_order_key";

ALTER TABLE app_database."home_section_books"
  ADD CONSTRAINT "home_section_books_home_section_id_display_order_key"
  UNIQUE ("home_section_id", "display_order")
  DEFERRABLE INITIALLY DEFERRED;

COMMIT;

-- ============================================================
-- CONSOLIDATED FROM: 20260905110709_s03_partitioning_probe
-- ============================================================

BEGIN;

-- ============================================================
-- S-03 safety: these scratch tables must still be empty
-- ============================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM app_database.audit_logs
        LIMIT 1
    ) THEN
        RAISE EXCEPTION
            'S03_SAFETY_STOP: audit_logs is not empty';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM app_database.analytics_events
        LIMIT 1
    ) THEN
        RAISE EXCEPTION
            'S03_SAFETY_STOP: analytics_events is not empty';
    END IF;
END
$$;

-- ============================================================
-- audit_logs
-- Monthly RANGE partitioning by created_at
-- ============================================================

DROP TABLE app_database.audit_logs;

CREATE TABLE app_database.audit_logs (
    id                     UUID NOT NULL DEFAULT gen_random_uuid(),
    actor_type             VARCHAR(16) NOT NULL,
    actor_user_id          UUID,
    actor_staff_profile_id UUID,
    action                 VARCHAR(160) NOT NULL,
    resource_type          VARCHAR(100) NOT NULL,
    resource_id            UUID,
    outcome                VARCHAR(32) NOT NULL DEFAULT 'SUCCESS',
    request_id             VARCHAR(100),
    before_data            JSONB,
    after_data             JSONB,
    metadata               JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at             TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT audit_logs_pkey
        PRIMARY KEY (created_at, id),

    CONSTRAINT audit_logs_actor_user_id_fkey
        FOREIGN KEY (actor_user_id)
        REFERENCES app_database.users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    CONSTRAINT audit_logs_actor_staff_profile_id_fkey
        FOREIGN KEY (actor_staff_profile_id)
        REFERENCES app_database.staff_profiles(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
)
PARTITION BY RANGE (created_at);

CREATE TABLE app_database.audit_logs_2026_09
    PARTITION OF app_database.audit_logs
    FOR VALUES FROM ('2026-09-01 00:00:00+00')
                 TO ('2026-10-01 00:00:00+00');

CREATE TABLE app_database.audit_logs_2026_10
    PARTITION OF app_database.audit_logs
    FOR VALUES FROM ('2026-10-01 00:00:00+00')
                 TO ('2026-11-01 00:00:00+00');

CREATE TABLE app_database.audit_logs_2026_11
    PARTITION OF app_database.audit_logs
    FOR VALUES FROM ('2026-11-01 00:00:00+00')
                 TO ('2026-12-01 00:00:00+00');

CREATE INDEX audit_logs_id_idx
    ON app_database.audit_logs (id);

CREATE INDEX audit_logs_actor_staff_profile_id_created_at_idx
    ON app_database.audit_logs (actor_staff_profile_id, created_at DESC);

CREATE INDEX audit_logs_actor_user_id_created_at_idx
    ON app_database.audit_logs (actor_user_id, created_at DESC);

CREATE INDEX audit_logs_resource_type_resource_id_created_at_idx
    ON app_database.audit_logs (resource_type, resource_id, created_at DESC);

CREATE INDEX audit_logs_action_created_at_idx
    ON app_database.audit_logs (action, created_at DESC);

CREATE INDEX audit_logs_request_id_idx
    ON app_database.audit_logs (request_id);

-- ============================================================
-- analytics_events
-- Monthly RANGE partitioning by received_at
-- ============================================================

DROP TABLE app_database.analytics_events;

CREATE TABLE app_database.analytics_events (
    id                    UUID NOT NULL DEFAULT gen_random_uuid(),
    event_type            VARCHAR(80) NOT NULL,
    user_id               UUID,
    installation_key_hash CHAR(64),
    book_id               UUID,
    occurred_at           TIMESTAMPTZ(6),
    received_at           TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
    platform              app_database.device_platform,
    app_version           VARCHAR(50),
    locale                VARCHAR(20),
    properties            JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at            TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

    CONSTRAINT analytics_events_pkey
        PRIMARY KEY (received_at, id)
)
PARTITION BY RANGE (received_at);

CREATE TABLE app_database.analytics_events_2026_09
    PARTITION OF app_database.analytics_events
    FOR VALUES FROM ('2026-09-01 00:00:00+00')
                 TO ('2026-10-01 00:00:00+00');

CREATE TABLE app_database.analytics_events_2026_10
    PARTITION OF app_database.analytics_events
    FOR VALUES FROM ('2026-10-01 00:00:00+00')
                 TO ('2026-11-01 00:00:00+00');

CREATE TABLE app_database.analytics_events_2026_11
    PARTITION OF app_database.analytics_events
    FOR VALUES FROM ('2026-11-01 00:00:00+00')
                 TO ('2026-12-01 00:00:00+00');

CREATE INDEX analytics_events_event_type_received_at_idx
    ON app_database.analytics_events (event_type, received_at);

CREATE INDEX analytics_events_book_id_received_at_idx
    ON app_database.analytics_events (book_id, received_at);

CREATE INDEX analytics_events_user_id_received_at_idx
    ON app_database.analytics_events (user_id, received_at);

COMMIT;

-- ============================================================
-- CONSOLIDATED FROM: 20260905125021_s05_extensions_probe
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm
    WITH SCHEMA app_database;

CREATE EXTENSION IF NOT EXISTS pgcrypto
    WITH SCHEMA app_database;

DO $$
DECLARE
    pg_trgm_schema text;
    pgcrypto_schema text;
BEGIN
    SELECT n.nspname
      INTO pg_trgm_schema
    FROM pg_extension e
    JOIN pg_namespace n
      ON n.oid = e.extnamespace
    WHERE e.extname = 'pg_trgm';

    SELECT n.nspname
      INTO pgcrypto_schema
    FROM pg_extension e
    JOIN pg_namespace n
      ON n.oid = e.extnamespace
    WHERE e.extname = 'pgcrypto';

    IF pg_trgm_schema IS DISTINCT FROM 'app_database' THEN
        RAISE EXCEPTION
            'S05_EXTENSION_SCHEMA_MISMATCH: pg_trgm is in %, expected app_database',
            pg_trgm_schema;
    END IF;

    IF pgcrypto_schema IS DISTINCT FROM 'app_database' THEN
        RAISE EXCEPTION
            'S05_EXTENSION_SCHEMA_MISMATCH: pgcrypto is in %, expected app_database',
            pgcrypto_schema;
    END IF;
END
$$;

COMMIT;

-- ============================================================
-- SEARCH HARDENING: PostgreSQL FTS + pg_trgm
-- Blueprint v1.1 / API v1.2
--
-- search_text_normalized is application-maintained.
-- search_vector is database-maintained from normalized text.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- Maintain tsvector columns
-- ------------------------------------------------------------

CREATE TRIGGER authors_search_vector_sync
BEFORE INSERT OR UPDATE
ON app_database.authors
FOR EACH ROW
EXECUTE FUNCTION pg_catalog.tsvector_update_trigger(
    search_vector,
    'pg_catalog.simple',
    search_text_normalized
);

CREATE TRIGGER translators_search_vector_sync
BEFORE INSERT OR UPDATE
ON app_database.translators
FOR EACH ROW
EXECUTE FUNCTION pg_catalog.tsvector_update_trigger(
    search_vector,
    'pg_catalog.simple',
    search_text_normalized
);

CREATE TRIGGER books_search_vector_sync
BEFORE INSERT OR UPDATE
ON app_database.books
FOR EACH ROW
EXECUTE FUNCTION pg_catalog.tsvector_update_trigger(
    search_vector,
    'pg_catalog.simple',
    search_text_normalized
);

-- ------------------------------------------------------------
-- Backfill vectors if this SQL is replayed with existing rows
-- ------------------------------------------------------------

UPDATE app_database.authors
SET search_vector =
    to_tsvector('pg_catalog.simple', COALESCE(search_text_normalized, ''));

UPDATE app_database.translators
SET search_vector =
    to_tsvector('pg_catalog.simple', COALESCE(search_text_normalized, ''));

UPDATE app_database.books
SET search_vector =
    to_tsvector('pg_catalog.simple', COALESCE(search_text_normalized, ''));

-- ------------------------------------------------------------
-- Full-text-search GIN indexes
-- ------------------------------------------------------------

CREATE INDEX authors_search_vector_gin_idx
    ON app_database.authors
    USING GIN (search_vector);

CREATE INDEX translators_search_vector_gin_idx
    ON app_database.translators
    USING GIN (search_vector);

CREATE INDEX books_search_vector_gin_idx
    ON app_database.books
    USING GIN (search_vector);

-- ------------------------------------------------------------
-- pg_trgm indexes
--
-- pg_trgm is intentionally installed in app_database, therefore
-- its operator class is explicitly schema-qualified here.
-- ------------------------------------------------------------

CREATE INDEX authors_search_text_normalized_trgm_idx
    ON app_database.authors
    USING GIN (
        search_text_normalized app_database.gin_trgm_ops
    );

CREATE INDEX translators_search_text_normalized_trgm_idx
    ON app_database.translators
    USING GIN (
        search_text_normalized app_database.gin_trgm_ops
    );

CREATE INDEX books_search_text_normalized_trgm_idx
    ON app_database.books
    USING GIN (
        search_text_normalized app_database.gin_trgm_ops
    );

CREATE INDEX books_title_normalized_trgm_idx
    ON app_database.books
    USING GIN (
        title_normalized app_database.gin_trgm_ops
    );

COMMIT;


-- Boilab CHECK constraints patch
-- Authority: Database Schema Blueprint API v1.2 v1.1
-- 143 database CHECK constraints aligned with Blueprint v1.1, including multi-column integrity checks

BEGIN;

ALTER TABLE app_database.app_config
    ADD CONSTRAINT app_config_platform_scope_check
    CHECK ("platform_scope" IN ('ALL', 'ANDROID', 'IOS', 'WEB', 'WINDOWS'));

ALTER TABLE app_database.app_config
    ADD CONSTRAINT app_config_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.feature_flags
    ADD CONSTRAINT feature_flags_rollout_percentage_check
    CHECK ("rollout_percentage" >= 0 AND "rollout_percentage" <= 100);

ALTER TABLE app_database.feature_flags
    ADD CONSTRAINT feature_flags_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.languages
    ADD CONSTRAINT languages_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.legal_documents
    ADD CONSTRAINT legal_documents_document_type_check
    CHECK ("document_type" IN ('TERMS', 'PRIVACY'));

ALTER TABLE app_database.legal_documents
    ADD CONSTRAINT legal_documents_status_check
    CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'ARCHIVED'));

ALTER TABLE app_database.legal_documents
    ADD CONSTRAINT legal_documents_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.user_legal_consents
    ADD CONSTRAINT user_legal_consents_source_check
    CHECK ("source" IN ('APP', 'WEB', 'ADMIN_IMPORT'));

ALTER TABLE app_database.users
    ADD CONSTRAINT users_deleted_status_check
    CHECK (("status" = 'DELETED') = ("deleted_at" IS NOT NULL));

ALTER TABLE app_database.users
    ADD CONSTRAINT users_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.devices
    ADD CONSTRAINT devices_push_status_check
    CHECK ("push_status" IN ('ACTIVE', 'INVALID', 'UNREGISTERED'));

ALTER TABLE app_database.devices
    ADD CONSTRAINT devices_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.account_deletion_requests
    ADD CONSTRAINT account_deletion_requests_status_check
    CHECK ("status" IN ('REQUESTED', 'SCHEDULED', 'PROCESSING', 'COMPLETED', 'CANCELLED', 'FAILED'));

ALTER TABLE app_database.data_export_requests
    ADD CONSTRAINT data_export_requests_status_check
    CHECK ("status" IN ('QUEUED', 'PROCESSING', 'READY', 'EXPIRED', 'FAILED', 'CANCELLED'));

ALTER TABLE app_database.data_export_requests
    ADD CONSTRAINT data_export_requests_size_bytes_check
    CHECK ("size_bytes" >= 0);

ALTER TABLE app_database.user_genre_preferences
    ADD CONSTRAINT user_genre_preferences_preference_rank_check
    CHECK ("preference_rank" > 0);

ALTER TABLE app_database.user_theme_preferences
    ADD CONSTRAINT user_theme_preferences_preference_rank_check
    CHECK ("preference_rank" > 0);

ALTER TABLE app_database.user_mood_preferences
    ADD CONSTRAINT user_mood_preferences_preference_rank_check
    CHECK ("preference_rank" > 0);

ALTER TABLE app_database.user_reader_settings
    ADD CONSTRAINT user_reader_settings_margin_horizontal_check
    CHECK ("margin_horizontal" >= 0);

ALTER TABLE app_database.user_reader_settings
    ADD CONSTRAINT user_reader_settings_margin_vertical_check
    CHECK ("margin_vertical" >= 0);

ALTER TABLE app_database.user_reader_settings
    ADD CONSTRAINT user_reader_settings_theme_check
    CHECK ("theme" IN ('SYSTEM', 'LIGHT', 'DARK', 'SEPIA'));

ALTER TABLE app_database.user_reader_settings
    ADD CONSTRAINT user_reader_settings_paging_mode_check
    CHECK ("paging_mode" IN ('PAGED', 'SCROLL'));

ALTER TABLE app_database.user_reader_settings
    ADD CONSTRAINT user_reader_settings_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.publishers
    ADD CONSTRAINT publishers_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.authors
    ADD CONSTRAINT authors_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.translators
    ADD CONSTRAINT translators_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.genres
    ADD CONSTRAINT genres_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.themes
    ADD CONSTRAINT themes_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.moods
    ADD CONSTRAINT moods_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.series
    ADD CONSTRAINT series_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.books
    ADD CONSTRAINT books_status_check
    CHECK ("status" IN ('DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'));

ALTER TABLE app_database.books
    ADD CONSTRAINT books_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.book_versions
    ADD CONSTRAINT book_versions_status_check
    CHECK ("status" IN ('DRAFT', 'VALIDATING', 'VALID', 'INVALID', 'ACTIVE', 'RETIRED'));

ALTER TABLE app_database.book_versions
    ADD CONSTRAINT book_versions_format_check
    CHECK ("format" IN ('EPUB3'));

ALTER TABLE app_database.book_versions
    ADD CONSTRAINT book_versions_validation_state_check
    CHECK ("validation_state" IN ('PENDING', 'RUNNING', 'PASS', 'WARN', 'FAIL'));

ALTER TABLE app_database.book_files
    ADD CONSTRAINT book_files_role_check
    CHECK ("role" IN ('EPUB', 'COVER', 'SUPPLEMENT', 'PREVIEW'));

ALTER TABLE app_database.book_files
    ADD CONSTRAINT book_files_status_check
    CHECK ("status" IN ('ACTIVE', 'RETIRED', 'QUARANTINED'));

ALTER TABLE app_database.book_files
    ADD CONSTRAINT book_files_size_bytes_check
    CHECK ("size_bytes" >= 0);

ALTER TABLE app_database.book_toc
    ADD CONSTRAINT book_toc_depth_check
    CHECK ("depth" >= 0);

ALTER TABLE app_database.book_toc
    ADD CONSTRAINT book_toc_progression_start_check
    CHECK ("progression_start" >= 0 AND "progression_start" <= 1);

ALTER TABLE app_database.book_toc
    ADD CONSTRAINT book_toc_progression_end_check
    CHECK ("progression_end" >= 0 AND "progression_end" <= 1);

ALTER TABLE app_database.book_authors
    ADD CONSTRAINT book_authors_role_check
    CHECK ("role" IN ('AUTHOR', 'CO_AUTHOR'));

ALTER TABLE app_database.collections
    ADD CONSTRAINT collections_status_check
    CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'ARCHIVED'));

ALTER TABLE app_database.collections
    ADD CONSTRAINT collections_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.home_sections
    ADD CONSTRAINT home_sections_type_check
    CHECK ("type" IN ('FEATURED', 'EDITORS_PICK', 'COLLECTION', 'CUSTOM'));

ALTER TABLE app_database.home_sections
    ADD CONSTRAINT home_sections_status_check
    CHECK ("status" IN ('ACTIVE', 'INACTIVE', 'ARCHIVED'));

ALTER TABLE app_database.home_sections
    ADD CONSTRAINT home_sections_visibility_check
    CHECK ("visibility" IN ('PUBLIC', 'AUTHENTICATED'));

ALTER TABLE app_database.home_sections
    ADD CONSTRAINT home_sections_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.preview_settings
    ADD CONSTRAINT preview_settings_mode_check
    CHECK ("mode" IN ('CHAPTERS', 'RANGE', 'PERCENTAGE', 'SAMPLE_FILE'));

ALTER TABLE app_database.preview_settings
    ADD CONSTRAINT preview_settings_percentage_check
    CHECK ("percentage" >= 0 AND "percentage" <= 100);

ALTER TABLE app_database.preview_settings
    ADD CONSTRAINT preview_settings_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.user_library
    ADD CONSTRAINT user_library_status_check
    CHECK ("status" IN ('SAVED', 'READING', 'FINISHED'));

ALTER TABLE app_database.reading_progress
    ADD CONSTRAINT reading_progress_percentage_check
    CHECK ("percentage" >= 0 AND "percentage" <= 100);

ALTER TABLE app_database.reading_history
    ADD CONSTRAINT reading_history_open_count_check
    CHECK ("open_count" >= 0);

ALTER TABLE app_database.bookmarks
    ADD CONSTRAINT bookmarks_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.highlights
    ADD CONSTRAINT highlights_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.notes
    ADD CONSTRAINT notes_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.search_history
    ADD CONSTRAINT search_history_result_type_check
    CHECK ("result_type" IN ('ALL', 'BOOKS', 'AUTHORS', 'TRANSLATORS'));

ALTER TABLE app_database.search_history
    ADD CONSTRAINT search_history_search_count_check
    CHECK ("search_count" > 0);

ALTER TABLE app_database.feedback_categories
    ADD CONSTRAINT feedback_categories_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.feedback
    ADD CONSTRAINT feedback_status_check
    CHECK ("status" IN ('SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'FIXED', 'RESOLVED', 'WITHDRAWN'));

ALTER TABLE app_database.feedback
    ADD CONSTRAINT feedback_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.feedback_status_history
    ADD CONSTRAINT feedback_status_history_actor_type_check
    CHECK ("actor_type" IN ('USER', 'STAFF', 'SYSTEM'));

ALTER TABLE app_database.staff_profiles
    ADD CONSTRAINT staff_profiles_status_check
    CHECK ("status" IN ('ACTIVE', 'DISABLED'));

ALTER TABLE app_database.staff_profiles
    ADD CONSTRAINT staff_profiles_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.staff_invitations
    ADD CONSTRAINT staff_invitations_status_check
    CHECK ("status" IN ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED'));

ALTER TABLE app_database.audit_logs
    ADD CONSTRAINT audit_logs_actor_type_check
    CHECK ("actor_type" IN ('USER', 'STAFF', 'SYSTEM', 'SERVICE'));

ALTER TABLE app_database.audit_logs
    ADD CONSTRAINT audit_logs_outcome_check
    CHECK ("outcome" IN ('SUCCESS', 'FAILURE', 'DENIED'));

ALTER TABLE app_database.uploads
    ADD CONSTRAINT uploads_type_check
    CHECK ("type" IN ('EPUB', 'COVER', 'ASSET'));

ALTER TABLE app_database.uploads
    ADD CONSTRAINT uploads_size_bytes_check
    CHECK ("size_bytes" >= 0);

ALTER TABLE app_database.uploads
    ADD CONSTRAINT uploads_status_check
    CHECK ("status" IN ('CREATED', 'UPLOADING', 'UPLOADED', 'PROCESSING', 'CLEAN', 'REJECTED', 'ABORTED', 'FAILED'));

ALTER TABLE app_database.uploads
    ADD CONSTRAINT uploads_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.validation_results
    ADD CONSTRAINT validation_results_validator_check
    CHECK ("validator" IN ('CLAMAV', 'EPUBCHECK', 'MIME', 'CHECKSUM'));

ALTER TABLE app_database.validation_results
    ADD CONSTRAINT validation_results_status_check
    CHECK ("status" IN ('PASS', 'WARN', 'FAIL'));

ALTER TABLE app_database.validation_results
    ADD CONSTRAINT validation_results_severity_check
    CHECK ("severity" IN ('INFO', 'WARN', 'ERROR', 'CRITICAL'));

ALTER TABLE app_database.processing_jobs
    ADD CONSTRAINT processing_jobs_status_check
    CHECK ("status" IN ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'RETRY_SCHEDULED', 'CANCELLED'));

ALTER TABLE app_database.processing_jobs
    ADD CONSTRAINT processing_jobs_attempt_count_check
    CHECK ("attempt_count" >= 0);

ALTER TABLE app_database.processing_jobs
    ADD CONSTRAINT processing_jobs_max_attempts_check
    CHECK ("max_attempts" > 0);

ALTER TABLE app_database.processing_jobs
    ADD CONSTRAINT processing_jobs_timeout_seconds_check
    CHECK ("timeout_seconds" > 0);

ALTER TABLE app_database.idempotency_records
    ADD CONSTRAINT idempotency_records_actor_type_check
    CHECK ("actor_type" IN ('USER', 'STAFF', 'SERVICE'));

ALTER TABLE app_database.idempotency_records
    ADD CONSTRAINT idempotency_records_status_check
    CHECK ("status" IN ('IN_PROGRESS', 'COMPLETED', 'FAILED'));

ALTER TABLE app_database.outbox_events
    ADD CONSTRAINT outbox_events_status_check
    CHECK ("status" IN ('PENDING', 'PUBLISHING', 'PUBLISHED', 'FAILED'));

ALTER TABLE app_database.outbox_events
    ADD CONSTRAINT outbox_events_attempt_count_check
    CHECK ("attempt_count" >= 0);

ALTER TABLE app_database.outbox_events
    ADD CONSTRAINT outbox_events_max_attempts_check
    CHECK ("max_attempts" > 0);

ALTER TABLE app_database.outbox_events
    ADD CONSTRAINT outbox_events_timeout_seconds_check
    CHECK ("timeout_seconds" > 0);

ALTER TABLE app_database.publishing_schedules
    ADD CONSTRAINT publishing_schedules_status_check
    CHECK ("status" IN ('SCHEDULED', 'RUNNING', 'COMPLETED', 'CANCELLED', 'FAILED'));

ALTER TABLE app_database.publishing_schedules
    ADD CONSTRAINT publishing_schedules_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.report_exports
    ADD CONSTRAINT report_exports_format_check
    CHECK ("format" IN ('CSV'));

ALTER TABLE app_database.report_exports
    ADD CONSTRAINT report_exports_status_check
    CHECK ("status" IN ('QUEUED', 'PROCESSING', 'READY', 'EXPIRED', 'FAILED', 'CANCELLED'));

ALTER TABLE app_database.report_exports
    ADD CONSTRAINT report_exports_size_bytes_check
    CHECK ("size_bytes" >= 0);

ALTER TABLE app_database.notifications
    ADD CONSTRAINT notifications_status_check
    CHECK ("status" IN ('ACTIVE', 'RETIRED'));

ALTER TABLE app_database.notification_campaigns
    ADD CONSTRAINT notification_campaigns_status_check
    CHECK ("status" IN ('DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'CANCELLED', 'FAILED'));

ALTER TABLE app_database.notification_campaigns
    ADD CONSTRAINT notification_campaigns_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.notification_deliveries
    ADD CONSTRAINT notification_deliveries_status_check
    CHECK ("status" IN ('QUEUED', 'SENT', 'DELIVERED', 'OPENED', 'FAILED', 'INVALID_TOKEN'));

ALTER TABLE app_database.notification_deliveries
    ADD CONSTRAINT notification_deliveries_attempt_number_check
    CHECK ("attempt_number" > 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_detail_views_check
    CHECK ("detail_views" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_reader_opens_check
    CHECK ("reader_opens" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_completions_check
    CHECK ("completions" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_unique_readers_check
    CHECK ("unique_readers" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_saves_check
    CHECK ("saves" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_feedback_submissions_check
    CHECK ("feedback_submissions" >= 0);

ALTER TABLE app_database.book_metrics
    ADD CONSTRAINT book_metrics_avg_completion_percent_check
    CHECK ("avg_completion_percent" >= 0 AND "avg_completion_percent" <= 100);

ALTER TABLE app_database.genre_metrics
    ADD CONSTRAINT genre_metrics_detail_views_check
    CHECK ("detail_views" >= 0);

ALTER TABLE app_database.genre_metrics
    ADD CONSTRAINT genre_metrics_reader_opens_check
    CHECK ("reader_opens" >= 0);

ALTER TABLE app_database.genre_metrics
    ADD CONSTRAINT genre_metrics_completions_check
    CHECK ("completions" >= 0);

ALTER TABLE app_database.genre_metrics
    ADD CONSTRAINT genre_metrics_unique_readers_check
    CHECK ("unique_readers" >= 0);

ALTER TABLE app_database.reading_metrics
    ADD CONSTRAINT reading_metrics_reader_opens_check
    CHECK ("reader_opens" >= 0);

ALTER TABLE app_database.reading_metrics
    ADD CONSTRAINT reading_metrics_completions_check
    CHECK ("completions" >= 0);

ALTER TABLE app_database.reading_metrics
    ADD CONSTRAINT reading_metrics_unique_readers_check
    CHECK ("unique_readers" >= 0);

ALTER TABLE app_database.reading_metrics
    ADD CONSTRAINT reading_metrics_avg_completion_percent_check
    CHECK ("avg_completion_percent" >= 0 AND "avg_completion_percent" <= 100);

ALTER TABLE app_database.feedback_metrics
    ADD CONSTRAINT feedback_metrics_submitted_count_check
    CHECK ("submitted_count" >= 0);

ALTER TABLE app_database.feedback_metrics
    ADD CONSTRAINT feedback_metrics_accepted_count_check
    CHECK ("accepted_count" >= 0);

ALTER TABLE app_database.feedback_metrics
    ADD CONSTRAINT feedback_metrics_rejected_count_check
    CHECK ("rejected_count" >= 0);

ALTER TABLE app_database.feedback_metrics
    ADD CONSTRAINT feedback_metrics_resolved_count_check
    CHECK ("resolved_count" >= 0);

ALTER TABLE app_database.feedback_metrics
    ADD CONSTRAINT feedback_metrics_avg_resolution_seconds_check
    CHECK ("avg_resolution_seconds" >= 0);

ALTER TABLE app_database.user_metrics
    ADD CONSTRAINT user_metrics_new_users_check
    CHECK ("new_users" >= 0);

ALTER TABLE app_database.user_metrics
    ADD CONSTRAINT user_metrics_active_users_check
    CHECK ("active_users" >= 0);

ALTER TABLE app_database.user_metrics
    ADD CONSTRAINT user_metrics_returning_users_check
    CHECK ("returning_users" >= 0);

ALTER TABLE app_database.user_metrics
    ADD CONSTRAINT user_metrics_suspended_users_check
    CHECK ("suspended_users" >= 0);

ALTER TABLE app_database.user_activity_summary
    ADD CONSTRAINT user_activity_summary_books_saved_check
    CHECK ("books_saved" >= 0);

ALTER TABLE app_database.user_activity_summary
    ADD CONSTRAINT user_activity_summary_books_started_check
    CHECK ("books_started" >= 0);

ALTER TABLE app_database.user_activity_summary
    ADD CONSTRAINT user_activity_summary_books_finished_check
    CHECK ("books_finished" >= 0);

ALTER TABLE app_database.user_activity_summary
    ADD CONSTRAINT user_activity_summary_feedback_submitted_check
    CHECK ("feedback_submitted" >= 0);

ALTER TABLE app_database.user_activity_summary
    ADD CONSTRAINT user_activity_summary_active_days_30d_check
    CHECK ("active_days_30d" >= 0 AND "active_days_30d" <= 31);

ALTER TABLE app_database.plans
    ADD CONSTRAINT plans_price_minor_check
    CHECK ("price_minor" >= 0);

ALTER TABLE app_database.plans
    ADD CONSTRAINT plans_billing_interval_check
    CHECK ("billing_interval" IN ('MONTH', 'YEAR', 'ONE_TIME'));

ALTER TABLE app_database.plans
    ADD CONSTRAINT plans_billing_interval_count_check
    CHECK ("billing_interval_count" > 0);

ALTER TABLE app_database.plans
    ADD CONSTRAINT plans_status_check
    CHECK ("status" IN ('ACTIVE', 'INACTIVE', 'ARCHIVED'));

ALTER TABLE app_database.plans
    ADD CONSTRAINT plans_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.subscriptions
    ADD CONSTRAINT subscriptions_status_check
    CHECK ("status" IN ('PENDING', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'));

ALTER TABLE app_database.subscriptions
    ADD CONSTRAINT subscriptions_revision_check
    CHECK ("revision" >= 1);

ALTER TABLE app_database.entitlements
    ADD CONSTRAINT entitlements_source_type_check
    CHECK ("source_type" IN ('SUBSCRIPTION', 'PURCHASE', 'ADMIN', 'PROMO'));

ALTER TABLE app_database.entitlements
    ADD CONSTRAINT entitlements_access_type_check
    CHECK ("access_type" IN ('FULL_READ', 'PREVIEW'));

ALTER TABLE app_database.entitlements
    ADD CONSTRAINT entitlements_status_check
    CHECK ("status" IN ('ACTIVE', 'REVOKED', 'EXPIRED'));

ALTER TABLE app_database.checkout_sessions
    ADD CONSTRAINT checkout_sessions_status_check
    CHECK ("status" IN ('CREATED', 'OPEN', 'COMPLETED', 'EXPIRED', 'CANCELLED'));

ALTER TABLE app_database.payments
    ADD CONSTRAINT payments_amount_minor_check
    CHECK ("amount_minor" >= 0);

ALTER TABLE app_database.payments
    ADD CONSTRAINT payments_status_check
    CHECK ("status" IN ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'));

ALTER TABLE app_database.payment_events
    ADD CONSTRAINT payment_events_processing_status_check
    CHECK ("processing_status" IN ('RECEIVED', 'PROCESSED', 'FAILED', 'IGNORED'));

ALTER TABLE app_database.home_sections
    ADD CONSTRAINT home_sections_collection_type_check
    CHECK (("type" = 'COLLECTION' AND "collection_id" IS NOT NULL) OR ("type" <> 'COLLECTION' AND "collection_id" IS NULL));

ALTER TABLE app_database.preview_settings
    ADD CONSTRAINT preview_settings_mode_payload_check
    CHECK (("mode" <> 'PERCENTAGE' OR "percentage" IS NOT NULL) AND ("mode" <> 'RANGE' OR ("range_start_locator" IS NOT NULL AND "range_end_locator" IS NOT NULL)) AND ("mode" <> 'SAMPLE_FILE' OR "sample_file_id" IS NOT NULL));

ALTER TABLE app_database.notification_deliveries
    ADD CONSTRAINT notification_deliveries_source_check
    CHECK ("notification_id" IS NOT NULL OR "campaign_id" IS NOT NULL);

COMMIT;
BEGIN;

ALTER TABLE app_database.legal_documents
    ADD CONSTRAINT legal_documents_content_or_url_check
    CHECK ("content" IS NOT NULL OR "content_url" IS NOT NULL);

COMMIT;


-- ============================================================
-- ACTIVE SUPER_ADMIN transactional invariant
-- Blueprint v1.1
-- ============================================================

BEGIN;

-- Acquire one transaction-scoped global lock before any mutation
-- that can reduce the effective ACTIVE SUPER_ADMIN set.
CREATE OR REPLACE FUNCTION app_database.lock_active_super_admin_invariant()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, app_database
AS $$
BEGIN
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'boilab.active_super_admin.invariant',
            0
        )
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

-- Deferred final-state assertion.
CREATE OR REPLACE FUNCTION app_database.assert_active_super_admin_invariant()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, app_database
AS $$
BEGIN
    -- Defensive acquisition: normally already held by BEFORE trigger.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'boilab.active_super_admin.invariant',
            0
        )
    );

    IF NOT EXISTS (
        SELECT 1
        FROM app_database.staff_profiles sp
        JOIN app_database.users u
          ON u.id = sp.user_id
        JOIN app_database.role_assignments ra
          ON ra.staff_profile_id = sp.id
         AND ra.revoked_at IS NULL
        JOIN app_database.roles r
          ON r.id = ra.role_id
        WHERE sp.status = 'ACTIVE'
          AND u.status = 'ACTIVE'
          AND u.deleted_at IS NULL
          AND r.key = 'SUPER_ADMIN'
          AND r.is_active = true
    ) THEN
        RAISE EXCEPTION
            USING
                ERRCODE = '23514',
                MESSAGE = 'At least one ACTIVE SUPER_ADMIN must remain.',
                CONSTRAINT = 'active_super_admin_invariant';
    END IF;

    RETURN NULL;
END;
$$;


-- ------------------------------------------------------------
-- role_assignments
-- ------------------------------------------------------------

CREATE TRIGGER active_super_admin_lock_role_assignments
BEFORE UPDATE OF staff_profile_id, role_id, revoked_at OR DELETE
ON app_database.role_assignments
FOR EACH ROW
EXECUTE FUNCTION app_database.lock_active_super_admin_invariant();

CREATE CONSTRAINT TRIGGER active_super_admin_check_role_assignments
AFTER UPDATE OF staff_profile_id, role_id, revoked_at OR DELETE
ON app_database.role_assignments
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION app_database.assert_active_super_admin_invariant();


-- ------------------------------------------------------------
-- staff_profiles
-- ------------------------------------------------------------

CREATE TRIGGER active_super_admin_lock_staff_profiles
BEFORE UPDATE OF user_id, status OR DELETE
ON app_database.staff_profiles
FOR EACH ROW
EXECUTE FUNCTION app_database.lock_active_super_admin_invariant();

CREATE CONSTRAINT TRIGGER active_super_admin_check_staff_profiles
AFTER UPDATE OF user_id, status OR DELETE
ON app_database.staff_profiles
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION app_database.assert_active_super_admin_invariant();


-- ------------------------------------------------------------
-- users
-- Covers DISABLED / SUSPENDED / DELETED account state,
-- including account-deletion finalization.
-- ------------------------------------------------------------

CREATE TRIGGER active_super_admin_lock_users
BEFORE UPDATE OF status, deleted_at OR DELETE
ON app_database.users
FOR EACH ROW
EXECUTE FUNCTION app_database.lock_active_super_admin_invariant();

CREATE CONSTRAINT TRIGGER active_super_admin_check_users
AFTER UPDATE OF status, deleted_at OR DELETE
ON app_database.users
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION app_database.assert_active_super_admin_invariant();


-- ------------------------------------------------------------
-- roles
-- Prevent renaming/deactivating/deleting the effective role.
-- ------------------------------------------------------------

CREATE TRIGGER active_super_admin_lock_roles
BEFORE UPDATE OF key, is_active OR DELETE
ON app_database.roles
FOR EACH ROW
EXECUTE FUNCTION app_database.lock_active_super_admin_invariant();

CREATE CONSTRAINT TRIGGER active_super_admin_check_roles
AFTER UPDATE OF key, is_active OR DELETE
ON app_database.roles
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION app_database.assert_active_super_admin_invariant();

COMMIT;