# RBAC evolution

The v0.1.1 bootstrap keeps the API-spec access classes as a minimum-role hierarchy:

`REVIEWER < EDITOR < ADMIN < SUPER_ADMIN`

This is only a coarse endpoint gate.

A separate `@Permissions(...)` + `PermissionsGuard` scaffold now exists for the later RBAC model. Once staff roles/permissions are persisted, trusted server-side auth context should resolve permissions and granular editorial actions should use permissions rather than relying only on role rank.

Never accept permissions from request bodies or arbitrary client headers.
