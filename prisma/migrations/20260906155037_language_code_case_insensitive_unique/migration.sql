-- ============================================================
-- X-01: Language code case-insensitive uniqueness
-- Contract requirement: UNIQUE(lower(code))
-- ============================================================

CREATE UNIQUE INDEX "languages_code_lower_unique_idx"
ON app_database.languages (lower("code"));