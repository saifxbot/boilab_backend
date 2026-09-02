# admin-uploads

Presigned uploads/quarantine/asset attachment.

Implementation layout:

```text
admin-uploads/
  dto/
  policies/
  mappers/
  admin-uploads.controller.ts
  admin-uploads.service.ts
  admin-uploads.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
