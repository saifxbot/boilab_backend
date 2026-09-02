# devices

Device registration and push-token lifecycle.

Implementation layout:

```text
devices/
  dto/
  policies/
  mappers/
  devices.controller.ts
  devices.service.ts
  devices.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
