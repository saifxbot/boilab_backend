import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TriggerValidationDto {
  @ApiProperty({ description: 'Book version to validate.' })
  @IsUUID('4')
  versionId!: string;
}
