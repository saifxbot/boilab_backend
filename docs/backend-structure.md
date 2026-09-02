# Backend Structure

## Architectural style

Start as a modular monolith for the REST API plus an isolated asynchronous worker. Do not split feature microservices prematurely.

```text
Controller
  -> Application Service
     -> Domain Policy / Workflow
        -> Repository or External Adapter
           -> PostgreSQL | Redis | S3 | Cognito | Queue | FCM
```

## Dependency rules

- feature modules may depend on shared infrastructure libraries
- infrastructure libraries must not import feature modules
- controllers never call Prisma/S3/Redis directly
- user ownership is resolved from verified auth context, never a request-body `userId`
- Redis never owns permanent business state
- worker handles long-running/untrusted-file work
- admin state changes call audit boundary
- critical reader access calls centralized access policy
