# preferences

Reader preferences: taxonomy affinity (genre/theme/mood), reader display
settings and per-category notification opt-in.

## Endpoints

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| `GET` | `/me/preferences` | User | Returns selected taxonomy ids, reader settings (defaults when unset), notification opt-ins and `configuredAt`. |
| `PUT` | `/me/preferences` | User | Partial update — any of `genreIds` / `themeIds` / `moodIds` / `readerSettings` / `notifications`. Supplying any taxonomy section marks first-time preference selection complete (`users.preferences_configured_at`). |

## Behavior

- Taxonomy sections are **replace** semantics: the supplied id list (de-duplicated,
  rank-ordered) overwrites the current set. Unknown ids are rejected with `422`.
- `readerSettings` is a **merge**: only supplied fields change; the row is upserted
  and its `revision` is bumped on each write.
- `notifications` upsert per `categoryCode`.

Backed by `user_genre_preferences`, `user_theme_preferences`,
`user_mood_preferences`, `user_reader_settings` and `notification_preferences`.

Controllers stay thin. Authorization, business transitions and persistence stay
in their proper boundaries.
