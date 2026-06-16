import { Controller, Get, Patch, Query, Param, Body, UseGuards, BadRequestException, Res } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@khaosat/shared';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { AdminService } from './admin.service';
import { ExportService } from './export.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.FUND_STAFF, UserRole.FUND_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private exportService: ExportService,
  ) {}

  @Get('submissions')
  async listSubmissions(@Query() query: any) {
    return this.adminService.listSubmissions({
      year: query.year ? parseInt(query.year, 10) : 2027,
      status: query.status,
      province: query.province,
      need: query.need,
      tag: query.tag,
      q: query.q,
      limit: query.limit ? parseInt(query.limit, 10) : 50,
      offset: query.offset ? parseInt(query.offset, 10) : 0,
    });
  }

  @Get('submissions/:id')
  async getSubmissionDetail(@Param('id') id: string) {
    return this.adminService.getSubmissionDetail(BigInt(id));
  }

  @Patch('submissions/:id/status')
  async updateSubmissionStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    return this.adminService.updateSubmissionStatus(BigInt(id), body.status);
  }

  @Get('export')
  async exportSubmissions(
    @Query('year') year = '2027',
    @Query('type') type = 'ALL',
    @Res() res: Response,
  ) {
    const validTypes = ['ALL', 'RATE', 'VOUCHER', 'TASK', 'ACTIVITY', 'BIEU_3_2', 'BIEU_2_1'];
    if (!validTypes.includes(type)) {
      throw new BadRequestException('Export type không hợp lệ.');
    }

    const submissions = await this.adminService.getAllForExport(parseInt(year, 10));
    const buffer = await this.exportService.exportSubmissions(submissions, type as any);

    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="khaosat-${year}-${type}.xlsx"`,
    });
    res.send(buffer);
  }
}
