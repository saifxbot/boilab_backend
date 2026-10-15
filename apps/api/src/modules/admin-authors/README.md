# admin-authors

Author administration (REVIEWER read, EDITOR write).

Authors and translators are structurally identical "person" tables, so the CRUD
is implemented generically in [`admin-people`](../admin-people) and shared. This
module binds the author route surface only:

- `GET/POST /admin/authors`, `GET/PATCH /admin/authors/:id`

Writes are idempotent (create) and use optimistic concurrency via `If-Match`
(update). Archiving is folded into `PATCH { isActive: false }`.

See `admin-people/` for `PeopleAdminService`, the DTOs and the shared base
controller.
