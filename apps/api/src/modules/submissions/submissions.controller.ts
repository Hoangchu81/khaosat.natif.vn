import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query,
  UseGuards, UseInterceptors, UploadedFiles, BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { voucherDocMulterOptions } from '../../common/upload/upload.config';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { SubmissionsService } from './submissions.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateNeedsDto } from './dto/update-needs.dto';
import { UpsertRateSupportDto } from './dto/upsert-rate-support.dto';
import { UpsertVoucherDto } from './dto/upsert-voucher.dto';
import { UpsertInnovationTaskDto } from './dto/upsert-innovation-task.dto';
import { UpsertInnovationActivityDto } from './dto/upsert-innovation-activity.dto';

@ApiTags('submissions')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('submissions')
export class SubmissionsController {
  constructor(private submissionsService: SubmissionsService) {}

  @Get('me')
  getMySubmission(
    @CurrentUser() user: { id: string },
    @Query('year') year?: string,
  ) {
    const surveyYear = year ? parseInt(year, 10) : 2027;
    return this.submissionsService.getMySubmission(BigInt(user.id), surveyYear);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.findById(BigInt(id));
  }

  @Patch(':id/needs')
  async updateNeeds(
    @Param('id') id: string,
    @Body() dto: UpdateNeedsDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.updateNeeds(BigInt(id), dto.needs);
  }

  @Post(':id/save-draft')
  async saveDraft(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.saveDraft(BigInt(id));
  }

  // ── Nhánh 2.1 Hỗ trợ lãi suất ──────────────────────────────

  @Post(':id/rate-support')
  async addRateSupport(
    @Param('id') id: string,
    @Body() dto: UpsertRateSupportDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertRateSupport(BigInt(id), dto);
  }

  @Patch(':id/rate-support/:rsId')
  async updateRateSupport(
    @Param('id') id: string,
    @Param('rsId') rsId: string,
    @Body() dto: UpsertRateSupportDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertRateSupport(BigInt(id), dto, BigInt(rsId));
  }

  @Delete(':id/rate-support/:rsId')
  async deleteRateSupport(
    @Param('id') id: string,
    @Param('rsId') rsId: string,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.deleteRateSupport(BigInt(rsId), BigInt(id));
  }

  // ── Nhánh 2.2 Voucher ───────────────────────────────────────

  @Post(':id/voucher')
  async addVoucher(
    @Param('id') id: string,
    @Body() dto: UpsertVoucherDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertVoucherProduct(BigInt(id), dto);
  }

  @Patch(':id/voucher/:vpId')
  async updateVoucher(
    @Param('id') id: string,
    @Param('vpId') vpId: string,
    @Body() dto: UpsertVoucherDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    // upsert với productIndex đã có
    return this.submissionsService.upsertVoucherProduct(BigInt(id), dto);
  }

  @Delete(':id/voucher/:vpId')
  async deleteVoucher(
    @Param('id') id: string,
    @Param('vpId') vpId: string,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.deleteVoucherProduct(BigInt(vpId), BigInt(id));
  }

  @Post(':id/voucher/:vpId/upload')
  @UseInterceptors(FilesInterceptor('files', 5, voucherDocMulterOptions))
  async uploadVoucherFiles(
    @Param('id') id: string,
    @Param('vpId') vpId: string,
    @Query('fileType') fileType: string,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: { id: string },
  ) {
    if (fileType !== 'legal' && fileType !== 'catalogue') {
      throw new BadRequestException('fileType phải là "legal" hoặc "catalogue".');
    }
    if (!files?.length) throw new BadRequestException('Vui lòng chọn ít nhất 1 tệp.');
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.uploadVoucherFiles(
      BigInt(vpId),
      BigInt(id),
      fileType as 'legal' | 'catalogue',
      files.map((f) => f.path),
    );
  }

  // ── Nhánh 2.3 Nhiệm vụ ĐMST ─────────────────────────────────

  @Post(':id/task')
  async addTask(
    @Param('id') id: string,
    @Body() dto: UpsertInnovationTaskDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertInnovationTask(BigInt(id), dto);
  }

  @Patch(':id/task/:taskId')
  async updateTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpsertInnovationTaskDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertInnovationTask(BigInt(id), dto, BigInt(taskId));
  }

  @Delete(':id/task/:taskId')
  async deleteTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.deleteInnovationTask(BigInt(taskId), BigInt(id));
  }

  // ── Nhánh 2.4 Hoạt động ĐMST ────────────────────────────────

  @Post(':id/activity')
  async addActivity(
    @Param('id') id: string,
    @Body() dto: UpsertInnovationActivityDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertInnovationActivity(BigInt(id), dto);
  }

  @Patch(':id/activity/:actId')
  async updateActivity(
    @Param('id') id: string,
    @Param('actId') actId: string,
    @Body() dto: UpsertInnovationActivityDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.upsertInnovationActivity(BigInt(id), dto, BigInt(actId));
  }

  @Delete(':id/activity/:actId')
  async deleteActivity(
    @Param('id') id: string,
    @Param('actId') actId: string,
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.deleteInnovationActivity(BigInt(actId), BigInt(id));
  }

  // ── Submit ───────────────────────────────────────────────────

  @Post(':id/submit')
  async submit(
    @Param('id') id: string,
    @Body() body: { commitmentChecked: boolean },
    @CurrentUser() user: { id: string },
  ) {
    await this.submissionsService.checkOwnership(BigInt(id), BigInt(user.id));
    return this.submissionsService.submitSubmission(BigInt(id), body.commitmentChecked);
  }
}
