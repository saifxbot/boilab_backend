import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminAuditService } from './admin-audit.service';
import { ListAuditQueryDto } from './dto/list-audit-query.dto';
import {
  AuditListResponseDto,
  AuditLogDetailDto,
} from './dto/audit-response.dto';

@ApiTags('Admin Audit Logs')
@MinimumRole('ADMIN')
@NoStore()
@Controller('admin/audit-logs')
export class AdminAuditController {
  constructor(private readonly service: AdminAuditService) {}

  @Get()
  @ApiOperation({ summary: 'List audit-log entries with filters' })
  @ApiOkResponse({ type: AuditListResponseDto })
  list(@Query() query: ListAuditQueryDto) {
    return this.service.list(query);
  }

  @Get(':auditId')
  @ApiOperation({ summary: 'Get a single audit-log entry' })
  @ApiOkResponse({ type: AuditLogDetailDto })
  get(@Param('auditId', ParseUUIDPipe) auditId: string) {
    return this.service.get(auditId);
  }
}
