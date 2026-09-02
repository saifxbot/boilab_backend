# bootstrap

Application configuration and startup bootstrap contract.

Implementation layout:

```text
bootstrap/
  dto/
  policies/
  mappers/
  bootstrap.controller.ts
  bootstrap.service.ts
  bootstrap.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
