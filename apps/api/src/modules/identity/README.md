# identity

Identity & profile surface (API spec v1.2 "Identity & Profile").

| Method | Path | Phase | Notes |
|--------|------|-------|-------|
| `GET` | `/me` | MVP | Profile sync; provisions the internal user on first login. |
| `PATCH` | `/me` | MVP | Update allowlisted fields (`displayName`); optional `If-Match` → `412`. |
| `POST` | `/auth/logout` | MVP | Detach backend session(s); `{deviceId?}`; idempotent `204`. |
| `POST` | `/me/account-deletion` | MVP | Request deletion (`Idempotency-Key`); `confirmation` must be true; 30-day grace. |
| `GET` | `/me/account-deletion` | P1 | Current active deletion request (or `null`). |

## Behavior

- Account-deletion insert uses the partial-unique `(user_id) WHERE status IN
  (REQUESTED,SCHEDULED,PROCESSING)` index: a second request while one is active
  returns the existing one (idempotent). Finalization/anonymization (and the
  ≥1 ACTIVE SUPER_ADMIN invariant) is handled by the deletion worker, not here.
- `logout-all`, `/me/sessions` and data-export remain P1/Later.
- Device registration (`/devices`) is P1 (ships with push) and is not yet wired.
