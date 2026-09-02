# Frontend -> Backend bootstrap map

| Frontend flow | Backend module / contract |
|---|---|
| Splash | `bootstrap` -> `GET /app-config` |
| Onboarding | local-only; no backend required |
| Cognito login | Cognito client flow; API verifies token |
| Profile/session sync | `identity` -> `GET /me` |
| First-time preferences | `preferences` -> `GET/PUT /me/preferences` |
| Initial preload | `home` + library summary |
| Guest discovery | `home`, `catalog`, `taxonomy`, authors/translators, `search` |
| Reader | `reader-access`, `library`, `annotations` |
| Translation feedback | `feedback` |
| Admin PWA | `/admin/*` feature modules + shared RBAC/audit/concurrency boundaries |
