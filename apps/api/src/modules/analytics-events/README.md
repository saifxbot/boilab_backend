# analytics-events

Reserved P1 privacy-limited analytics ingestion.

Implementation layout:

```text
analytics-events/
  dto/
  policies/
  mappers/
  analytics-events.controller.ts
  analytics-events.service.ts
  analytics-events.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
