import { Module } from '@nestjs/common';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';

/**
 * User administration (ADMIN+): list/detail and suspend/unsuspend. All
 * mutations record audit entries. Deleted users are hidden and immutable.
 */
@Module({
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
})
export class AdminUsersModule {}
