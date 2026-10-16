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
  BookmarkDto,
  BookmarkListResponseDto,
  CreateBookmarkDto,
  ListAnnotationsQueryDto,
  UpdateBookmarkDto,
} from './dto/annotations.dto';
import { BookmarksService } from './bookmarks.service';

@ApiTags('Annotations')
@NoStore()
@Controller('me')
export class BookmarksController {
  constructor(private readonly service: BookmarksService) {}

  @Get('books/:bookId/bookmarks')
  @ApiOperation({ summary: 'List the user bookmarks for a book' })
  @ApiOkResponse({ type: BookmarkListResponseDto })
  list(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Query() query: ListAnnotationsQueryDto,
  ): Promise<BookmarkListResponseDto> {
    return this.service.list(auth, bookId, query);
  }

  @Post('books/:bookId/bookmarks')
  @ApiOperation({ summary: 'Create a bookmark' })
  @ApiCreatedResponse({ type: BookmarkDto })
  create(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: CreateBookmarkDto,
  ): Promise<BookmarkDto> {
    return this.service.create(auth, bookId, dto);
  }

  @Patch('bookmarks/:bookmarkId')
  @ApiOperation({ summary: 'Update a bookmark label' })
  @ApiOkResponse({ type: BookmarkDto })
  update(
    @CurrentUser() auth: AuthUser,
    @Param('bookmarkId', ParseUUIDPipe) bookmarkId: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateBookmarkDto,
  ): Promise<BookmarkDto> {
    return this.service.update(auth, bookmarkId, dto, ifMatch);
  }

  @Delete('bookmarks/:bookmarkId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a bookmark (idempotent)' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() auth: AuthUser,
    @Param('bookmarkId', ParseUUIDPipe) bookmarkId: string,
  ): Promise<void> {
    await this.service.remove(auth, bookmarkId);
  }
}
