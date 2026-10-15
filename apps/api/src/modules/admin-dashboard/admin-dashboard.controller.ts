import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminDashboardDto } from './dto/dashboard-response.dto';

@ApiTags('Admin Dashboard')
@MinimumRole('REVIEWER')
@NoStore()
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly service: AdminDashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Admin overview aggregates' })
  @ApiOkResponse({ type: AdminDashboardDto })
  get() {
    return this.service.getOverview();
  }
}
