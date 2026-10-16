import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CachePublic } from '@app/cache/cache-policy.decorator';
import { Public } from '@app/common/decorators/public.decorator';
import { PublicPeopleService } from './public-people.service';
import { ListPeopleQueryDto } from './dto/list-people-query.dto';
import {
  PublicPersonDto,
  PublicPersonListResponseDto,
} from './dto/public-person-response.dto';
import type { PersonKind } from './person-kind';

/**
 * Shared public read surface for authors/translators. Concrete controllers
 * bind the route prefix and person kind.
 */
@Public()
export abstract class PublicPeopleBaseController {
  protected abstract readonly kind: PersonKind;

  constructor(protected readonly service: PublicPeopleService) {}

  @CachePublic(120)
  @Get()
  @ApiOperation({ summary: 'List people' })
  @ApiOkResponse({ type: PublicPersonListResponseDto })
  list(@Query() query: ListPeopleQueryDto) {
    return this.service.list(this.kind, query);
  }

  @CachePublic(300)
  @Get(':id')
  @ApiOperation({ summary: 'Get a person' })
  @ApiOkResponse({ type: PublicPersonDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(this.kind, id);
  }
}

@ApiTags('Authors')
@Controller('authors')
export class AuthorsController extends PublicPeopleBaseController {
  protected readonly kind = 'AUTHOR' as const;
}

@ApiTags('Translators')
@Controller('translators')
export class TranslatorsController extends PublicPeopleBaseController {
  protected readonly kind = 'TRANSLATOR' as const;
}
