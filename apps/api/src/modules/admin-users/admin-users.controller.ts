import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { Idempotent } from '@app/common/decorators/idempotent.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminUsersService } from './admin-users.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { SuspendUserDto } from './dto/suspend-user.dto';
import { UserDetailDto, UserListResponseDto } from './dto/user-response.dto';

type RequestWithId = { requestId?: string };

@ApiTags('Admin Users')
@MinimumRole('ADMIN')
@NoStore()
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}

  @Get()
  @ApiOperation({ summary: 'List users with filters' })
  @ApiOkResponse({ type: UserListResponseDto })
  list(@Query() query: ListUsersQueryDto) {
    return this.service.listUsers(query);
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get user detail with auth identities' })
  @ApiOkResponse({ type: UserDetailDto })
  get(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.service.getUser(userId);
  }

  @Idempotent()
  @HttpCode(200)
  @Post(':userId/suspend')
  @ApiOperation({ summary: 'Suspend a user account' })
  @ApiOkResponse({ type: UserDetailDto })
  suspend(
    @CurrentUser() auth: AuthUser,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SuspendUserDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.suspend(auth, userId, dto, request.requestId);
  }

  @Idempotent()
  @HttpCode(200)
  @Post(':userId/unsuspend')
  @ApiOperation({ summary: 'Reactivate a suspended user account' })
  @ApiOkResponse({ type: UserDetailDto })
  unsuspend(
    @CurrentUser() auth: AuthUser,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Req() request: RequestWithId,
  ) {
    return this.service.unsuspend(auth, userId, request.requestId);
  }
}
