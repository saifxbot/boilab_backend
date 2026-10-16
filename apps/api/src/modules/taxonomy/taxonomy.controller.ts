import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CachePublic } from '@app/cache/cache-policy.decorator';
import { Public } from '@app/common/decorators/public.decorator';
import { TaxonomyService } from './taxonomy.service';
import { PublicGenreListResponseDto } from './dto/public-genre-response.dto';

@ApiTags('Taxonomy')
@Controller('genres')
export class TaxonomyController {
  constructor(private readonly service: TaxonomyService) {}

  @Public()
  @CachePublic(300)
  @Get()
  @ApiOperation({ summary: 'List active genres with published-book counts' })
  @ApiOkResponse({ type: PublicGenreListResponseDto })
  listGenres() {
    return this.service.listGenres();
  }
}
