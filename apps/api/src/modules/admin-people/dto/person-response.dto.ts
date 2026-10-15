import { ApiProperty } from '@nestjs/swagger';

export class PersonItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) sortName!: string | null;
  @ApiProperty() slug!: string;
  @ApiProperty({ nullable: true }) bio!: string | null;
  @ApiProperty({ nullable: true }) website!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ nullable: true }) archivedAt!: string | null;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class PersonListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class PersonListResponseDto {
  @ApiProperty({ type: [PersonItemDto] }) data!: PersonItemDto[];
  @ApiProperty({ type: PersonListPageDto }) page!: PersonListPageDto;
}
