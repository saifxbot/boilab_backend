import { ApiProperty } from '@nestjs/swagger';

export class PublicPersonDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) sortName!: string | null;
  @ApiProperty() slug!: string;
  @ApiProperty({ nullable: true }) bio!: string | null;
  @ApiProperty({ nullable: true }) website!: string | null;
}

export class PublicPersonListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class PublicPersonListResponseDto {
  @ApiProperty({ type: [PublicPersonDto] }) data!: PublicPersonDto[];
  @ApiProperty({ type: PublicPersonListPageDto })
  page!: PublicPersonListPageDto;
}
