import { ApiProperty } from '@nestjs/swagger';

export class PublicLanguageDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) nativeName!: string | null;
  @ApiProperty() displayOrder!: number;
}

export class PublicLanguageListResponseDto {
  @ApiProperty({ type: [PublicLanguageDto] }) data!: PublicLanguageDto[];
}
