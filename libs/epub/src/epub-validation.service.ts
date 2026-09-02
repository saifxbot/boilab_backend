import { Injectable } from '@nestjs/common';

@Injectable()
export class EpubValidationService {
  // Untrusted upload pipeline:
  // S3 quarantine -> ClamAV malware scan -> EPUBCheck structural validation
  // -> structured validation result -> clean/rejected/publishable state.
  // Execution belongs in the isolated worker, never the API request thread.
}
