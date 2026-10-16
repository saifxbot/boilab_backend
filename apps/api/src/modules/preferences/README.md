# preferences

Reader preferences surface (API Specification v1.2 — "Preferences & Settings").
Three distinct resources, each with its own endpoint per the spec:

| Method | Path | Phase | Notes |
|--------|------|-------|-------|
| `GET` | `/me/preferences` | MVP | Taxonomy affinity: `genreIds`, `themeIds`, `moodIds`, `configuredAt`. |
| `PUT` | `/me/preferences` | MVP | Replace taxonomy sets (dedup, rank-ordered). Unknown/archived ids → `422`. Supplying any section marks `users.preferences_configured_at`. |
| `GET` | `/me/reader-settings` | P1 | Font/size/lineHeight/margins/theme/pagingMode. Returns `ETag` (revision). |
| `PUT` | `/me/reader-settings` | P1 | Partial merge; clamps numeric ranges; bumps `revision`. `If-Match` → `412` on stale. |
| `GET` | `/me/notification-preferences` | P1 | Per-category toggles. |
| `PUT` | `/me/notification-preferences` | P1 | Upsert toggles; category codes are server-allowlisted (unknown → `422`). |

Backed by `user_genre_preferences`, `user_theme_preferences`,
`user_mood_preferences`, `user_reader_settings` and `notification_preferences`.

Controllers stay thin. Authorization, business transitions and persistence stay
in their proper boundaries.
