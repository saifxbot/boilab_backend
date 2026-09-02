# home

Aggregated reader-facing Home endpoint.

Implementation layout:

```text
home/
  dto/
  policies/
  mappers/
  home.controller.ts
  home.service.ts
  home.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
