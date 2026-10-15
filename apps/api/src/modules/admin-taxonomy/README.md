# admin-taxonomy

Genre/theme/mood administration (REVIEWER read, EDITOR write).

The three vocab tables are structurally identical, so one generic
`AdminTaxonomyService` (keyed by `TaxonomyKind`) backs three thin controllers
that inherit the CRUD route surface from `AdminTaxonomyBaseController`:

- `GET/POST /admin/genres`, `GET/PATCH /admin/genres/:id`
- `GET/POST /admin/themes`, `GET/PATCH /admin/themes/:id`
- `GET/POST /admin/moods`, `GET/PATCH /admin/moods/:id`

Writes are idempotent (create) and use optimistic concurrency via `If-Match`
(update). Archiving is folded into `PATCH { isActive: false }`, which stamps
`archived_at`; restoring sends `{ isActive: true }`.

```text
admin-taxonomy/
  dto/
  taxonomy-kind.ts            # kind -> table whitelist
  admin-taxonomy.controller.ts
  admin-taxonomy.service.ts
  admin-taxonomy.module.ts
```
