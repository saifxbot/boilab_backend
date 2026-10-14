import { Global, Module } from '@nestjs/common';
import { ClamAvScanner } from './clamav-scanner.service';
import { EpubCheckRunner } from './epubcheck-runner.service';
import { AssetValidationService } from './asset-validation.service';

@Global()
@Module({
  providers: [ClamAvScanner, EpubCheckRunner, AssetValidationService],
  exports: [ClamAvScanner, EpubCheckRunner, AssetValidationService],
})
export class EpubModule {}
