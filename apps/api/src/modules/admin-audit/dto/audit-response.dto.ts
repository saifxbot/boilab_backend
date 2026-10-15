import { ApiProperty } from '@nestjs/swagger';

export class AuditLogSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() actorType!: string;
  @ApiProperty({ nullable: true }) actorUserId!: string | null;
  @ApiProperty({ nullable: true }) actorStaffProfileId!: string | null;
  @ApiProperty() action!: string;
  @ApiProperty() resourceType!: string;
  @ApiProperty({ nullable: true }) resourceId!: string | null;
  @ApiProperty() outcome!: string;
  @ApiProperty({ nullable: true }) requestId!: string | null;
  @ApiProperty() createdAt!: string;
}

export class AuditLogDetailDto extends AuditLogSummaryDto {
  @ApiProperty({ nullable: true, type: Object }) beforeData!: unknown;
  @ApiProperty({ nullable: true, type: Object }) afterData!: unknown;
  @ApiProperty({ type: Object }) metadata!: Record<string, unknown>;
}

export class AuditListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class AuditListResponseDto {
  @ApiProperty({ type: [AuditLogSummaryDto] }) data!: AuditLogSummaryDto[];
  @ApiProperty({ type: AuditListPageDto }) page!: AuditListPageDto;
}
