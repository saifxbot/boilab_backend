# admin-taxonomy

Genre/theme/mood administration (REVIEWER read, EDITOR write).

The three vocab tables are structurally identical, so one generic
`AdminTaxonomyService` (keyed by `TaxonomyKind`) backs three thin controllers
that inherit the CRUD route surface from `AdminTaxonomyBaseController`:

Each kind (`genres`, `themes`, `moods`) exposes:

- `GET /admin/{kind}`, `POST /admin/{kind}`
- `GET /admin/{kind}/:id`, `PATCH /admin/{kind}/:id`
- `POST /admin/{kind}/:id/archive`, `POST /admin/{kind}/:id/restore`

Writes are idempotent and use optimistic concurrency via `If-Match` on `PATCH`.
Archive stamps `archived_at` and sets `is_active = false`; restore clears it.
`PATCH { isActive }` also toggles the same state for convenience.

```text
admin-taxonomy/
  dto/
  taxonomy-kind.ts            # kind -> table whitelist
  admin-taxonomy.controller.ts
  admin-taxonomy.service.ts
  admin-taxonomy.module.ts
```
