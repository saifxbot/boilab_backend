# admin-authors

Author administration (REVIEWER read, EDITOR write).

Authors and translators are structurally identical "person" tables, so the CRUD
is implemented generically in [`admin-people`](../admin-people) and shared. This
module binds the author route surface only:

- `GET /admin/authors`, `POST /admin/authors`
- `GET /admin/authors/:id`, `PATCH /admin/authors/:id`
- `POST /admin/authors/:id/archive`, `POST /admin/authors/:id/restore`

Writes are idempotent and use optimistic concurrency via `If-Match` on `PATCH`.
Archive/restore toggle `is_active` + `archived_at`.

See `admin-people/` for `PeopleAdminService`, the DTOs and the shared base
controller.
