import { Global, Module } from '@nestjs/common';
import { EpubValidationService } from './epub-validation.service';
@Global() @Module({ providers: [EpubValidationService], exports: [EpubValidationService] })
export class EpubModule {}
