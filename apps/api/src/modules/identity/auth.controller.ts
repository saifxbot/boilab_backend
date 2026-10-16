import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { LogoutDto } from './dto/identity-actions.dto';
import { IdentityService } from './identity.service';

@ApiTags('Identity')
@NoStore()
@Controller('auth')
export class AuthController {
  constructor(private readonly identityService: IdentityService) {}

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Detach backend session(s); client clears Cognito tokens',
  })
  @ApiNoContentResponse()
  async logout(
    @CurrentUser() auth: AuthUser,
    @Body() dto: LogoutDto,
  ): Promise<void> {
    await this.identityService.logout(auth, dto.deviceId);
  }
}
