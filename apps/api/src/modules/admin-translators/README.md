# admin-translators

Translator administration (REVIEWER read, EDITOR write).

Authors and translators are structurally identical "person" tables, so the CRUD
is implemented generically in [`admin-people`](../admin-people) and shared. This
module binds the translator route surface only:

- `GET/POST /admin/translators`, `GET/PATCH /admin/translators/:id`

Writes are idempotent (create) and use optimistic concurrency via `If-Match`
(update). Archiving is folded into `PATCH { isActive: false }`.

See `admin-people/` for `PeopleAdminService`, the DTOs and the shared base
controller.
