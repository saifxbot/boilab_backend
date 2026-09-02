import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageService {
  // Boundary for private S3 objects and short-lived access.
  // TODO after concrete upload DTOs:
  // - presigned admin upload to quarantine prefix
  // - checksum/metadata verification
  // - clean/rejected transitions
  // - short-lived reader access via CloudFront/S3 signing
  // - cover/public-cache policy
  // Permanent public EPUB URLs are forbidden.
}
