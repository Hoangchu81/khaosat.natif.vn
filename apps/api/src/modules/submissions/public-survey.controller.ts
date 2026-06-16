import {
  Controller, Get, Post, Patch, Delete, Body, Param, Req, UseGuards, BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SubmissionsService } from './submissions.service';
import { SurveyTokenGuard } from './survey-token.guard';
import { UpsertRateSupportDto } from './dto/upsert-rate-support.dto';
import { UpsertVoucherDto } from './dto/upsert-voucher.dto';
import { UpsertInnovationTaskDto } from './dto/upsert-innovation-task.dto';
import { UpsertInnovationActivityDto } from './dto/upsert-innovation-activity.dto';

const SUB_INCLUDE = {
  organization: true, rateSupports: true, voucherProducts: true,
  innovationTasks: true, innovationActivities: true,
} as const;

@ApiTags('public-survey')
@Controller('public/survey')
export class PublicSurveyController {
  constructor(
    private prisma: PrismaService,
    private submissions: SubmissionsService,
    private jwt: JwtService,
  ) {}

  private sign(sid: bigint) {
    return this.jwt.sign({ kind: 'survey', sid: sid.toString() }, { expiresIn: '60d' });
  }

  @Post('start')
  async start(@Body() dto: any) {
    if (!dto?.taxCode || !dto?.orgName) {
      throw new BadRequestException('Vui lòng nhập Mã số thuế và Tên đơn vị.');
    }
    const data: any = {
      taxCode: dto.taxCode,
      orgName: dto.orgName,
      provinceCode: dto.provinceCode ?? '',
      addressDetail: dto.addressDetail,
      orgType: dto.orgType ?? 'OTHER',
      orgTypeOther: dto.orgTypeOther,
      sciTechCertCode: dto.sciTechCertCode,
      mainFieldCode: dto.mainFieldCode,
      mainFieldLabel: dto.mainFieldLabel,
      contactName: dto.contactName ?? '',
      contactPosition: dto.contactPosition,
      contactPhone: dto.contactPhone ?? '',
      contactEmail: dto.contactEmail ?? '',
    };
    const existing = await this.prisma.organization.findUnique({ where: { taxCode: dto.taxCode } });
    const org = existing
      ? await this.prisma.organization.update({ where: { id: existing.id }, data })
      : await this.prisma.organization.create({ data });
    const submission = await this.submissions.getOrCreate(org.id);
    return { surveyToken: this.sign(submission.id), submission };
  }

  @Post('resume')
  async resume(@Body() body: { taxCode?: string; trackingCode?: string }) {
    if (!body?.taxCode || !body?.trackingCode) {
      throw new BadRequestException('Vui lòng nhập Mã số thuế và Mã tra cứu.');
    }
    const org = await this.prisma.organization.findUnique({ where: { taxCode: body.taxCode } });
    if (!org) throw new NotFoundException('Không tìm thấy đơn vị với mã số thuế này.');
    const submission = await this.prisma.submission.findFirst({
      where: { organizationId: org.id, trackingCode: body.trackingCode },
      include: SUB_INCLUDE,
    });
    if (!submission) throw new NotFoundException('Không tìm thấy phiếu với mã tra cứu này.');
    return { surveyToken: this.sign(submission.id), submission };
  }

  @UseGuards(SurveyTokenGuard)
  @Get('current')
  current(@Req() req: any) {
    return this.submissions.findById(req.surveyId);
  }

  @UseGuards(SurveyTokenGuard)
  @Patch('needs')
  needs(@Req() req: any, @Body() body: { needs: any[] }) {
    return this.submissions.updateNeeds(req.surveyId, body.needs);
  }

  // Rate support
  @UseGuards(SurveyTokenGuard)
  @Post('rate-support')
  addRate(@Req() req: any, @Body() dto: UpsertRateSupportDto) {
    return this.submissions.upsertRateSupport(req.surveyId, dto as any);
  }
  @UseGuards(SurveyTokenGuard)
  @Patch('rate-support/:rsId')
  updRate(@Req() req: any, @Param('rsId') rsId: string, @Body() dto: UpsertRateSupportDto) {
    return this.submissions.upsertRateSupport(req.surveyId, dto as any, BigInt(rsId));
  }
  @UseGuards(SurveyTokenGuard)
  @Delete('rate-support/:rsId')
  delRate(@Req() req: any, @Param('rsId') rsId: string) {
    return this.submissions.deleteRateSupport(BigInt(rsId), req.surveyId);
  }

  // Voucher
  @UseGuards(SurveyTokenGuard)
  @Post('voucher')
  addVoucher(@Req() req: any, @Body() dto: UpsertVoucherDto) {
    return this.submissions.upsertVoucherProduct(req.surveyId, dto as any);
  }
  @UseGuards(SurveyTokenGuard)
  @Patch('voucher/:vpId')
  updVoucher(@Req() req: any, @Body() dto: UpsertVoucherDto) {
    return this.submissions.upsertVoucherProduct(req.surveyId, dto as any);
  }
  @UseGuards(SurveyTokenGuard)
  @Delete('voucher/:vpId')
  delVoucher(@Req() req: any, @Param('vpId') vpId: string) {
    return this.submissions.deleteVoucherProduct(BigInt(vpId), req.surveyId);
  }

  // Task
  @UseGuards(SurveyTokenGuard)
  @Post('task')
  addTask(@Req() req: any, @Body() dto: UpsertInnovationTaskDto) {
    return this.submissions.upsertInnovationTask(req.surveyId, dto as any);
  }
  @UseGuards(SurveyTokenGuard)
  @Patch('task/:taskId')
  updTask(@Req() req: any, @Param('taskId') taskId: string, @Body() dto: UpsertInnovationTaskDto) {
    return this.submissions.upsertInnovationTask(req.surveyId, dto as any, BigInt(taskId));
  }
  @UseGuards(SurveyTokenGuard)
  @Delete('task/:taskId')
  delTask(@Req() req: any, @Param('taskId') taskId: string) {
    return this.submissions.deleteInnovationTask(BigInt(taskId), req.surveyId);
  }

  // Activity
  @UseGuards(SurveyTokenGuard)
  @Post('activity')
  addAct(@Req() req: any, @Body() dto: UpsertInnovationActivityDto) {
    return this.submissions.upsertInnovationActivity(req.surveyId, dto as any);
  }
  @UseGuards(SurveyTokenGuard)
  @Patch('activity/:actId')
  updAct(@Req() req: any, @Param('actId') actId: string, @Body() dto: UpsertInnovationActivityDto) {
    return this.submissions.upsertInnovationActivity(req.surveyId, dto as any, BigInt(actId));
  }
  @UseGuards(SurveyTokenGuard)
  @Delete('activity/:actId')
  delAct(@Req() req: any, @Param('actId') actId: string) {
    return this.submissions.deleteInnovationActivity(BigInt(actId), req.surveyId);
  }

  @UseGuards(SurveyTokenGuard)
  @Post('submit')
  submit(@Req() req: any) {
    return this.submissions.submitSubmission(req.surveyId, true);
  }
}
