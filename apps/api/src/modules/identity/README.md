# identity

GET/PATCH /me, logout, account deletion/export/session surface.

Implementation layout:

```text
identity/
  dto/
  policies/
  mappers/
  identity.controller.ts
  identity.service.ts
  identity.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
