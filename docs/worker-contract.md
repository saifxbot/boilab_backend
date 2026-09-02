# Worker Contract

Long-running or security-sensitive tasks do not execute on the API request thread.

Core job classes:

- asset validation: S3 quarantine -> ClamAV -> EPUBCheck
- notification dispatch: domain event -> recipient selection -> FCM -> token cleanup
- scheduled publishing: durable EventBridge/SQS-driven publish/unpublish
- data export
- optional P1 analytics ingestion
- quarantine cleanup

Every worker job must eventually define:

- idempotency key/job ID
- timeout
- retry count/backoff
- dead-letter/terminal failure behavior
- structured result/error persistence
- request/correlation ID propagation
- critical CloudWatch alarm conditions
