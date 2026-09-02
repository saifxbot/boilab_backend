# admin-users

User administration.

Implementation layout:

```text
admin-users/
  dto/
  policies/
  mappers/
  admin-users.controller.ts
  admin-users.service.ts
  admin-users.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
