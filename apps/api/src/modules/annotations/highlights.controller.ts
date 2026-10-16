import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import {
  CreateHighlightDto,
  HighlightDto,
  HighlightListResponseDto,
  ListAnnotationsQueryDto,
  UpdateHighlightDto,
} from './dto/annotations.dto';
import { HighlightsService } from './highlights.service';

@ApiTags('Annotations')
@NoStore()
@Controller('me')
export class HighlightsController {
  constructor(private readonly service: HighlightsService) {}

  @Get('books/:bookId/highlights')
  @ApiOperation({ summary: 'List the user highlights for a book' })
  @ApiOkResponse({ type: HighlightListResponseDto })
  list(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Query() query: ListAnnotationsQueryDto,
  ): Promise<HighlightListResponseDto> {
    return this.service.list(auth, bookId, query);
  }

  @Post('books/:bookId/highlights')
  @ApiOperation({ summary: 'Create a highlight' })
  @ApiCreatedResponse({ type: HighlightDto })
  create(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: CreateHighlightDto,
  ): Promise<HighlightDto> {
    return this.service.create(auth, bookId, dto);
  }

  @Patch('highlights/:highlightId')
  @ApiOperation({ summary: 'Update a highlight style or text' })
  @ApiOkResponse({ type: HighlightDto })
  update(
    @CurrentUser() auth: AuthUser,
    @Param('highlightId', ParseUUIDPipe) highlightId: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateHighlightDto,
  ): Promise<HighlightDto> {
    return this.service.update(auth, highlightId, dto, ifMatch);
  }

  @Delete('highlights/:highlightId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a highlight (idempotent)' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() auth: AuthUser,
    @Param('highlightId', ParseUUIDPipe) highlightId: string,
  ): Promise<void> {
    await this.service.remove(auth, highlightId);
  }
}
