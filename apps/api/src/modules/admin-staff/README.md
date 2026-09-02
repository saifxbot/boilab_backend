# admin-staff

Staff/RBAC/invitations and Super Admin safety rules.

Implementation layout:

```text
admin-staff/
  dto/
  policies/
    super-admin-safety.policy.ts
  admin-staff.controller.ts
  admin-staff.service.ts
  admin-staff.module.ts
```

The `>= 1 ACTIVE SUPER_ADMIN` invariant must be checked **transactionally** with locking when the database layer is implemented. The bootstrap policy documents the rule but does not pretend to provide database-level concurrency safety.
