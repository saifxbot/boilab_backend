import { ApiProperty } from '@nestjs/swagger';

export class LanguageItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) nativeName!: string | null;
  @ApiProperty() displayOrder!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ nullable: true }) archivedAt!: string | null;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class LanguageListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class LanguageListResponseDto {
  @ApiProperty({ type: [LanguageItemDto] }) data!: LanguageItemDto[];
  @ApiProperty({ type: LanguageListPageDto }) page!: LanguageListPageDto;
}
