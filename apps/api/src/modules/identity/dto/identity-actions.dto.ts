import {
  Equals,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateMeDto {
  @ApiPropertyOptional({ maxLength: 100, description: 'User-editable display name.' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  displayName?: string;
}

export class LogoutDto {
  @ApiPropertyOptional({ description: 'Detach sessions for this device only.' })
  @IsOptional()
  @IsUUID('4')
  deviceId?: string;
}

export class RequestAccountDeletionDto {
  @ApiProperty({ description: 'Must be true to confirm the deletion request.' })
  @IsBoolean()
  @Equals(true)
  confirmation!: boolean;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}

export class AccountDeletionDto {
  @ApiProperty() id!: string;
  @ApiProperty() status!: string;
  @ApiProperty() requestedAt!: string;
  @ApiProperty({ nullable: true }) scheduledFor!: string | null;
}

export class AccountDeletionStatusDto {
  @ApiProperty({
    type: AccountDeletionDto,
    nullable: true,
    description: 'The active deletion request, or null when none is pending.',
  })
  request!: AccountDeletionDto | null;
}
