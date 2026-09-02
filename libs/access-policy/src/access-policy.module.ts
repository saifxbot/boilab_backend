import { Global, Module } from '@nestjs/common';
import { BookAccessPolicyService } from './book-access-policy.service';
@Global() @Module({ providers: [BookAccessPolicyService], exports: [BookAccessPolicyService] })
export class AccessPolicyModule {}
