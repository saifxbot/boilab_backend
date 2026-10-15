# admin-people

Shared, kind-generic CRUD for the author/translator "person" tables. Consumed by
[`admin-authors`](../admin-authors) and [`admin-translators`](../admin-translators),
which each register one concrete controller plus their own `PeopleAdminService`
instance.

```text
admin-people/
  dto/
  person-kind.ts              # kind -> table whitelist
  people-admin.controller.ts  # base controller + 2 concrete controllers
  people-admin.service.ts
```

This folder contributes no module to `AppModule` directly; it is a reuse point
for the two person modules.
