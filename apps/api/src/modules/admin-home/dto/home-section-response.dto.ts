import { ApiProperty } from '@nestjs/swagger';

export class HomeSectionBookDto {
  @ApiProperty() bookId!: string;
  @ApiProperty() displayOrder!: number;
}

export class HomeSectionSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() key!: string;
  @ApiProperty() title!: string;
  @ApiProperty() type!: string;
  @ApiProperty({ nullable: true }) collectionId!: string | null;
  @ApiProperty() locale!: string;
  @ApiProperty() status!: string;
  @ApiProperty() visibility!: string;
  @ApiProperty() displayOrder!: number;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class HomeSectionDetailDto extends HomeSectionSummaryDto {
  @ApiProperty({ type: Object }) config!: Record<string, unknown>;
  @ApiProperty({ nullable: true }) activatedAt!: string | null;
  @ApiProperty({ nullable: true }) deactivatedAt!: string | null;
  @ApiProperty({ type: [HomeSectionBookDto] }) books!: HomeSectionBookDto[];
}

export class HomeSectionListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class HomeSectionListResponseDto {
  @ApiProperty({ type: [HomeSectionSummaryDto] })
  data!: HomeSectionSummaryDto[];
  @ApiProperty({ type: HomeSectionListPageDto }) page!: HomeSectionListPageDto;
}
