import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import {
  LibraryItemDto,
  LibraryListResponseDto,
  LibrarySummaryDto,
  ListLibraryQueryDto,
  SetLibraryStatusDto,
} from './dto/library.dto';
import { LibraryService } from './library.service';

@ApiTags('Library')
@NoStore()
@Controller('me/library')
export class LibraryController {
  constructor(private readonly service: LibraryService) {}

  @Get()
  @ApiOperation({ summary: 'List the current user library' })
  @ApiOkResponse({ type: LibraryListResponseDto })
  list(
    @CurrentUser() auth: AuthUser,
    @Query() query: ListLibraryQueryDto,
  ): Promise<LibraryListResponseDto> {
    return this.service.list(auth, query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Library counts and recent items (preload)' })
  @ApiOkResponse({ type: LibrarySummaryDto })
  summary(@CurrentUser() auth: AuthUser): Promise<LibrarySummaryDto> {
    return this.service.summary(auth);
  }

  @Put(':bookId')
  @ApiOperation({ summary: 'Add or update a library item status' })
  @ApiOkResponse({ type: LibraryItemDto })
  setStatus(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: SetLibraryStatusDto,
  ): Promise<LibraryItemDto> {
    return this.service.setStatus(auth, bookId, dto.status);
  }

  @Delete(':bookId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a book from the library (idempotent)' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
  ): Promise<void> {
    await this.service.remove(auth, bookId);
  }
}
