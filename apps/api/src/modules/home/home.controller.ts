import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { OptionalAuth } from '@app/common/decorators/public.decorator';
import { HomeService } from './home.service';
import { HomeQueryDto } from './dto/home-query.dto';
import { HomeResponseDto } from './dto/home-response.dto';

@ApiTags('Home & Discovery')
@Controller('home')
export class HomeController {
  constructor(private readonly service: HomeService) {}

  @OptionalAuth()
  @NoStore()
  @Get()
  @ApiOperation({
    summary: 'Aggregated home feed (continue-reading added when authenticated)',
  })
  @ApiOkResponse({ type: HomeResponseDto })
  get(@Query() query: HomeQueryDto, @CurrentUser() auth?: AuthUser) {
    return this.service.getHome(auth, query.locale?.trim() || '*');
  }
}
