import {
  Injectable, NotFoundException, BadRequestException, ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RateSupportService } from './rate-support.service';
import { NeedType, TASK_TYPE_TAG, validateCEqAMinusB } from '@khaosat/shared';
import type {
  LoanStatus, VoucherRole, YesNo, TaskType, ActivityScope,
} from '@prisma/client';

interface UpsertRateSupportInput {
  loanStatus: LoanStatus;
  contractNumber?: string;
  contractDate?: string;
  bankCommitment?: YesNo;
  bankName: string;
  bankNameOther?: string;
  bankBranch: string;
  projectName: string;
  loanPurpose: string[];
  loanPurposeNote?: string;
  loanTotal: number;
  loanInnovationPart: number;
  loanInterestRate: number;
  loanTermMonths: number;
  loanFirstDisbursementDate?: string;
  loanOutstandingPrincipal?: number;
  loanExpectedSignDate?: string;
}

interface UpsertVoucherInput {
  voucherRole: VoucherRole;
  productIndex: number;
  productName?: string;
  techPriorityGroup: string[];
  productHasLegal?: YesNo;
  productLegalFiles?: string[];
  productHasCommercialPlan?: YesNo;
  productInnovationDesc?: string;
  productCatalogueFile?: string;
  listedPrice?: number;
  voucherDiscount?: number;
  voucherQuantity?: number;
  supplierCommitment?: boolean;
  marketStartDate?: string;
  voucherDuration?: string;
}

interface UpsertTaskInput {
  taskType: TaskType;
  taskName: string;
  taskSummary: string;
  taskOutputs?: string[];
  taskOutputsDetail?: string;
  taskImpact: string;
  taskTotalCost: number;
  taskSelfFund: number;
  taskFundRequest: number;
}

interface UpsertActivityInput {
  tag: string;
  activityName: string;
  activityScope?: ActivityScope;
  activityBeneficiaries?: string[];
  activityDesc?: string;
  kpiOrgsSupported?: number;
  kpiParticipants?: number;
  kpiTechConnected?: number;
  kpiEcosystemImpact?: string;
  activityTotalCost: number;
  activitySelfFund: number;
  activityFundRequest: number;
}

const SUBMISSION_INCLUDE = {
  rateSupports: true,
  voucherProducts: true,
  innovationTasks: true,
  innovationActivities: true,
  feedback: true,
} as const;

@Injectable()
export class SubmissionsService {
  constructor(
    private prisma: PrismaService,
    private rateSupportService: RateSupportService,
  ) {}

  async getOrCreate(organizationId: bigint, surveyYear = 2027) {
    const existing = await this.prisma.submission.findUnique({
      where: { organizationId_surveyYear: { organizationId, surveyYear } },
      include: SUBMISSION_INCLUDE,
    });
    if (existing) return existing;
    return this.prisma.submission.create({
      data: { organizationId, surveyYear },
      include: SUBMISSION_INCLUDE,
    });
  }

  async getMySubmission(userId: bigint, surveyYear = 2027) {
    const org = await this.prisma.organization.findFirst({
      where: { ownerUserId: userId },
    });
    if (!org) {
      throw new NotFoundException('Vui lòng hoàn thành hồ sơ tổ chức trước khi tiếp tục.');
    }
    return this.getOrCreate(org.id, surveyYear);
  }

  async updateNeeds(submissionId: bigint, needs: NeedType[]) {
    if (needs.length === 0) throw new BadRequestException('Vui lòng chọn ít nhất 1 nhóm nhu cầu.');
    return this.prisma.submission.update({
      where: { id: submissionId },
      data: { needs },
      include: SUBMISSION_INCLUDE,
    });
  }

  async saveDraft(submissionId: bigint) {
    return this.prisma.submission.update({
      where: { id: submissionId },
      data: { status: 'DRAFT' },
      select: { id: true, status: true, updatedAt: true },
    });
  }

  async deleteRateSupport(rateSupportId: bigint, submissionId: bigint) {
    const record = await this.prisma.rateSupport.findFirst({
      where: { id: rateSupportId, submissionId },
    });
    if (!record) throw new NotFoundException('Không tìm thấy dòng hỗ trợ lãi suất.');
    return this.prisma.rateSupport.delete({ where: { id: rateSupportId } });
  }

  async deleteVoucherProduct(vpId: bigint, submissionId: bigint) {
    const record = await this.prisma.voucherProduct.findFirst({
      where: { id: vpId, submissionId },
    });
    if (!record) throw new NotFoundException('Không tìm thấy sản phẩm voucher.');
    return this.prisma.voucherProduct.delete({ where: { id: vpId } });
  }

  async deleteInnovationTask(taskId: bigint, submissionId: bigint) {
    const record = await this.prisma.innovationTask.findFirst({
      where: { id: taskId, submissionId },
    });
    if (!record) throw new NotFoundException('Không tìm thấy nhiệm vụ ĐMST.');
    return this.prisma.innovationTask.delete({ where: { id: taskId } });
  }

  async deleteInnovationActivity(actId: bigint, submissionId: bigint) {
    const record = await this.prisma.innovationActivity.findFirst({
      where: { id: actId, submissionId },
    });
    if (!record) throw new NotFoundException('Không tìm thấy hoạt động ĐMST.');
    return this.prisma.innovationActivity.delete({ where: { id: actId } });
  }

  async uploadVoucherFiles(
    vpId: bigint,
    submissionId: bigint,
    fileType: 'legal' | 'catalogue',
    filePaths: string[],
  ) {
    const product = await this.prisma.voucherProduct.findFirst({
      where: { id: vpId, submissionId },
    });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm Voucher.');

    if (fileType === 'catalogue') {
      return this.prisma.voucherProduct.update({
        where: { id: vpId },
        data: { productCatalogueFile: filePaths[0] ?? null },
      });
    }
    const merged = [...product.productLegalFiles, ...filePaths];
    return this.prisma.voucherProduct.update({
      where: { id: vpId },
      data: { productLegalFiles: merged },
    });
  }

  async upsertRateSupport(submissionId: bigint, data: UpsertRateSupportInput, id?: bigint) {
    const { loanSupportEstimate, warnings } = this.rateSupportService.calcAndValidate({
      loanInnovationPart: data.loanInnovationPart,
      loanInterestRate: data.loanInterestRate,
      loanTermMonths: data.loanTermMonths,
      loanTotal: data.loanTotal,
    });

    const payload = {
      submissionId,
      loanStatus: data.loanStatus,
      contractNumber: data.contractNumber,
      contractDate: data.contractDate ? new Date(data.contractDate) : undefined,
      bankCommitment: data.bankCommitment,
      bankName: data.bankName,
      bankNameOther: data.bankNameOther,
      bankBranch: data.bankBranch,
      projectName: data.projectName,
      loanPurpose: data.loanPurpose,
      loanPurposeNote: data.loanPurposeNote,
      loanTotal: BigInt(data.loanTotal),
      loanInnovationPart: BigInt(data.loanInnovationPart),
      loanInterestRate: data.loanInterestRate,
      loanTermMonths: data.loanTermMonths,
      loanFirstDisbursementDate: data.loanFirstDisbursementDate,
      loanOutstandingPrincipal: data.loanOutstandingPrincipal != null ? BigInt(data.loanOutstandingPrincipal) : undefined,
      loanExpectedSignDate: data.loanExpectedSignDate,
      loanSupportEstimate,
    };

    let record;
    if (id) {
      record = await this.prisma.rateSupport.update({ where: { id }, data: payload });
    } else {
      record = await this.prisma.rateSupport.create({ data: payload });
    }

    return { record, warnings };
  }

  async upsertVoucherProduct(submissionId: bigint, data: UpsertVoucherInput) {
    const productEligible =
      data.productHasLegal === 'YES' && data.productHasCommercialPlan === 'YES';
    const extra = {
      listedPrice: data.listedPrice != null ? BigInt(data.listedPrice) : undefined,
      voucherDiscount: data.voucherDiscount != null ? BigInt(data.voucherDiscount) : undefined,
      voucherQuantity: data.voucherQuantity,
      supplierCommitment: data.supplierCommitment ?? false,
      marketStartDate: data.marketStartDate,
      voucherDuration: data.voucherDuration,
    };

    if (data.voucherRole === 'SUPPLIER') {
      const count = await this.prisma.voucherProduct.count({
        where: { submissionId, voucherRole: 'SUPPLIER' },
      });
      if (count >= 3 && data.productIndex > count) {
        throw new BadRequestException(
          'Mỗi đơn vị cung cấp sản phẩm chỉ được đăng ký tối đa 3 sản phẩm/dịch vụ trong 1 năm tài chính. (NĐ268 Đ23.2b)',
        );
      }
    }

    return this.prisma.voucherProduct.upsert({
      where: { submissionId_productIndex: { submissionId, productIndex: data.productIndex } },
      update: { ...data, ...extra, productEligible },
      create: {
        submissionId,
        voucherRole: data.voucherRole,
        productIndex: data.productIndex,
        productName: data.productName,
        techPriorityGroup: data.techPriorityGroup,
        productHasLegal: data.productHasLegal,
        productLegalFiles: data.productLegalFiles ?? [],
        productHasCommercialPlan: data.productHasCommercialPlan,
        productInnovationDesc: data.productInnovationDesc,
        productCatalogueFile: data.productCatalogueFile,
        productEligible,
        ...extra,
      },
    });
  }

  async upsertInnovationTask(submissionId: bigint, data: UpsertTaskInput, id?: bigint) {
    if (!validateCEqAMinusB(data.taskTotalCost, data.taskSelfFund, data.taskFundRequest)) {
      throw new BadRequestException(
        'Kinh phí đề nghị (C) phải bằng Tổng kinh phí (A) trừ Vốn đối ứng (B). (C = A − B)',
      );
    }
    if (data.taskFundRequest > data.taskTotalCost) {
      throw new BadRequestException('Kinh phí đề nghị hỗ trợ không được vượt quá Tổng kinh phí nhiệm vụ.');
    }
    const tag = TASK_TYPE_TAG[data.taskType];
    const payload = {
      submissionId,
      taskType: data.taskType,
      tag,
      taskName: data.taskName,
      taskSummary: data.taskSummary,
      taskOutputs: data.taskOutputs ?? [],
      taskOutputsDetail: data.taskOutputsDetail,
      taskImpact: data.taskImpact,
      taskTotalCost: BigInt(data.taskTotalCost),
      taskSelfFund: BigInt(data.taskSelfFund),
      taskFundRequest: BigInt(data.taskFundRequest),
    };
    if (id) {
      return this.prisma.innovationTask.update({ where: { id }, data: payload });
    }
    return this.prisma.innovationTask.create({ data: payload });
  }

  async upsertInnovationActivity(submissionId: bigint, data: UpsertActivityInput, id?: bigint) {
    if (!validateCEqAMinusB(data.activityTotalCost, data.activitySelfFund, data.activityFundRequest)) {
      throw new BadRequestException(
        'Kinh phí đề nghị (C) phải bằng Tổng kinh phí (A) trừ Vốn đối ứng (B). (C = A − B)',
      );
    }
    const payload = {
      submissionId,
      tag: data.tag,
      activityName: data.activityName,
      activityScope: data.activityScope,
      activityBeneficiaries: data.activityBeneficiaries ?? [],
      activityDesc: data.activityDesc,
      kpiOrgsSupported: data.kpiOrgsSupported ?? 0,
      kpiParticipants: data.kpiParticipants ?? 0,
      kpiTechConnected: data.kpiTechConnected ?? 0,
      kpiEcosystemImpact: data.kpiEcosystemImpact,
      activityTotalCost: BigInt(data.activityTotalCost),
      activitySelfFund: BigInt(data.activitySelfFund),
      activityFundRequest: BigInt(data.activityFundRequest),
    };
    if (id) {
      return this.prisma.innovationActivity.update({ where: { id }, data: payload });
    }
    return this.prisma.innovationActivity.create({ data: payload });
  }

  async submitSubmission(submissionId: bigint, commitmentChecked: boolean) {
    if (!commitmentChecked) {
      throw new BadRequestException('Vui lòng xác nhận cam kết trước khi nộp hồ sơ.');
    }

    const submission = await this.prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        organization: true,
        rateSupports: true,
        voucherProducts: true,
        innovationTasks: true,
        innovationActivities: true,
      },
    });
    if (!submission) throw new NotFoundException('Không tìm thấy phiếu khảo sát.');
    if (submission.status === 'SUBMITTED') {
      throw new ConflictException('Phiếu đã được nộp. Không thể nộp lại.');
    }

    for (const need of submission.needs) {
      if (need === 'RATE' && submission.rateSupports.length === 0) {
        throw new BadRequestException('Nhánh Hỗ trợ lãi suất cần ít nhất 1 khoản vay.');
      }
      if (need === 'VOUCHER' && submission.voucherProducts.length === 0) {
        throw new BadRequestException('Nhánh Voucher cần ít nhất 1 sản phẩm.');
      }
      if (need === 'TASK' && submission.innovationTasks.length === 0) {
        throw new BadRequestException('Nhánh Nhiệm vụ ĐMST cần ít nhất 1 nhiệm vụ.');
      }
      if (need === 'ACTIVITY' && submission.innovationActivities.length === 0) {
        throw new BadRequestException('Nhánh Hoạt động ĐMST cần ít nhất 1 hoạt động.');
      }
    }

    const seq = await this.prisma.submission.count({
      where: {
        organizationId: submission.organizationId,
        surveyYear: submission.surveyYear,
        status: { not: 'DRAFT' },
      },
    });
    const trackingCode = `KS${submission.surveyYear}-${submission.organization.taxCode}-${String(seq + 1).padStart(3, '0')}`;

    return this.prisma.submission.update({
      where: { id: submissionId },
      data: {
        status: 'SUBMITTED',
        commitmentChecked: true,
        submittedAt: new Date(),
        trackingCode,
      },
    });
  }

  async findById(id: bigint) {
    return this.prisma.submission.findUnique({
      where: { id },
      include: {
        organization: true,
        ...SUBMISSION_INCLUDE,
      },
    });
  }

  async checkOwnership(submissionId: bigint, userId: bigint): Promise<void> {
    const submission = await this.prisma.submission.findUnique({
      where: { id: submissionId },
      include: { organization: { select: { ownerUserId: true } } },
    });
    if (!submission) throw new NotFoundException('Không tìm thấy phiếu khảo sát.');
    if (submission.organization.ownerUserId !== userId) {
      throw new BadRequestException('Bạn không có quyền thao tác trên phiếu này.');
    }
  }
}
