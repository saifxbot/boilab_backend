import { ApiProperty } from '@nestjs/swagger';

export class TaxonomyItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty() displayOrder!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ nullable: true }) archivedAt!: string | null;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class TaxonomyListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class TaxonomyListResponseDto {
  @ApiProperty({ type: [TaxonomyItemDto] }) data!: TaxonomyItemDto[];
  @ApiProperty({ type: TaxonomyListPageDto }) page!: TaxonomyListPageDto;
}
