# admin-translators

Translator administration.

Implementation layout:

```text
admin-translators/
  dto/
  policies/
  mappers/
  admin-translators.controller.ts
  admin-translators.service.ts
  admin-translators.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
