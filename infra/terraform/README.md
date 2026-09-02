# Terraform layout placeholder

No AWS resource is provisioned by this bootstrap yet.

Planned module boundaries:

- network / security groups
- ECS API service
- ECS worker service
- ECR
- RDS PostgreSQL
- ElastiCache Redis
- private S3 + CloudFront
- Cognito
- SQS / EventBridge / Scheduler
- WAF / edge protection
- Secrets Manager
- CloudWatch alarms/log groups

Use separate environment state for dev/staging/prod.
