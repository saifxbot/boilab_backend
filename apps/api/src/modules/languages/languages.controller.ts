import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CachePublic } from '@app/cache/cache-policy.decorator';
import { Public } from '@app/common/decorators/public.decorator';
import { LanguagesService } from './languages.service';
import { PublicLanguageListResponseDto } from './dto/language-response.dto';

@ApiTags('Languages')
@Controller('languages')
export class LanguagesController {
  constructor(private readonly service: LanguagesService) {}

  @Public()
  @CachePublic(300)
  @Get()
  @ApiOperation({ summary: 'List active languages' })
  @ApiOkResponse({ type: PublicLanguageListResponseDto })
  list() {
    return this.service.listActive();
  }
}
