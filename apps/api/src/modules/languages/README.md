# languages

Reserved explicit language taxonomy surface.

Implementation layout:

```text
languages/
  dto/
  policies/
  mappers/
  languages.controller.ts
  languages.service.ts
  languages.module.ts
```

Controllers stay thin. Authorization, business transitions, persistence and external-service logic must remain in their proper boundaries.
