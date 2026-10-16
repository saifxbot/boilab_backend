import { ApiProperty } from '@nestjs/swagger';

export class PublicGenreDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty() displayOrder!: number;
  @ApiProperty({ description: 'Number of published books in this genre.' })
  bookCount!: number;
}

export class PublicGenreListResponseDto {
  @ApiProperty({ type: [PublicGenreDto] }) data!: PublicGenreDto[];
}
