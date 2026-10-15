import { ApiProperty } from '@nestjs/swagger';

export class UserSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty({ nullable: true }) email!: string | null;
  @ApiProperty({ nullable: true }) displayName!: string | null;
  @ApiProperty() status!: string;
  @ApiProperty() emailVerified!: boolean;
  @ApiProperty({ nullable: true }) lastSeenAt!: string | null;
  @ApiProperty() createdAt!: string;
}

export class UserIdentityDto {
  @ApiProperty() provider!: string;
  @ApiProperty() issuer!: string;
  @ApiProperty() subject!: string;
  @ApiProperty({ nullable: true }) emailSnapshot!: string | null;
  @ApiProperty({ nullable: true }) lastSyncedAt!: string | null;
}

export class UserDetailDto extends UserSummaryDto {
  @ApiProperty({ nullable: true }) statusReason!: string | null;
  @ApiProperty({ nullable: true }) suspendedUntil!: string | null;
  @ApiProperty({ nullable: true }) adminNote!: string | null;
  @ApiProperty({ nullable: true }) onboardingCompletedAt!: string | null;
  @ApiProperty({ nullable: true }) preferencesConfiguredAt!: string | null;
  @ApiProperty() isStaff!: boolean;
  @ApiProperty() revision!: number;
  @ApiProperty() updatedAt!: string;
  @ApiProperty({ type: [UserIdentityDto] }) identities!: UserIdentityDto[];
}

export class UserListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class UserListResponseDto {
  @ApiProperty({ type: [UserSummaryDto] }) data!: UserSummaryDto[];
  @ApiProperty({ type: UserListPageDto }) page!: UserListPageDto;
}
