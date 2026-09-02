# preferences

Genre/theme/mood, reader and notification preferences.

Implementation layout:

```text
preferences/
  dto/
  policies/
  mappers/
  preferences.controller.ts
  preferences.service.ts
  preferences.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
