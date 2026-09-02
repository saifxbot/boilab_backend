import { SetMetadata } from '@nestjs/common';
export const IF_MATCH_REQUIRED_KEY = 'ifMatchRequired';
export const RequireIfMatch = () => SetMetadata(IF_MATCH_REQUIRED_KEY, true);
