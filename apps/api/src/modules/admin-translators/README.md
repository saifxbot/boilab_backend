# admin-translators

Translator administration (REVIEWER read, EDITOR write).

Authors and translators are structurally identical "person" tables, so the CRUD
is implemented generically in [`admin-people`](../admin-people) and shared. This
module binds the translator route surface only:

- `GET /admin/translators`, `POST /admin/translators`
- `GET /admin/translators/:id`, `PATCH /admin/translators/:id`
- `POST /admin/translators/:id/archive`, `POST /admin/translators/:id/restore`

Writes are idempotent and use optimistic concurrency via `If-Match` on `PATCH`.
Archive/restore toggle `is_active` + `archived_at`.

See `admin-people/` for `PeopleAdminService`, the DTOs and the shared base
controller.
