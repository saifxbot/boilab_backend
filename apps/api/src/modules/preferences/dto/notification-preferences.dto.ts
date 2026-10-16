import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class NotificationPreferenceDto {
  @ApiProperty({ maxLength: 64, example: 'NEW_RELEASES' })
  @IsString()
  @Length(1, 64)
  categoryCode!: string;

  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
}

/**
 * PUT /me/notification-preferences (P1) — upsert per-category toggles. Category
 * codes are server-allowlisted; unknown codes are rejected.
 */
export class UpdateNotificationPreferencesDto {
  @ApiProperty({ type: [NotificationPreferenceDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => NotificationPreferenceDto)
  preferences!: NotificationPreferenceDto[];
}

export class NotificationPreferencesDto {
  @ApiProperty({ type: [NotificationPreferenceDto] })
  preferences!: NotificationPreferenceDto[];
}
