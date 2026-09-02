# Book access policy

`BookAccessPolicyService.canReadBook()` is the centralized content gate.

## FULL access

Requires:

- `bookStatus === PUBLISHED`
- authenticated Cognito-backed user
- internal user status `ACTIVE`

## PREVIEW access

Requires:

- `bookStatus === PUBLISHED`
- `previewAllowed === true`

Authentication is **not** required. This preserves the locked guest-preview MVP flow.
The preview endpoint must issue only a preview/sample asset or manifest, never the full EPUB.
