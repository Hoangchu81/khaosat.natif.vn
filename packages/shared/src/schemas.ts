import { z } from 'zod';
import {
  OrgType,
  FieldRefType,
  LoanStatus,
  VoucherRole,
  YesNo,
  TaskType,
  ActivityScope,
  NeedType,
} from './enums';

// ====== REGEX ======

export const TAX_CODE_REGEX = /^(\d{10}|\d{10}-\d{3})$/;
export const PHONE_REGEX = /^0\d{9}$/;

// ====== PHẦN 1 — Thông tin tổ chức ======

export const OrganizationSchema = z.object({
  taxCode: z
    .string()
    .regex(TAX_CODE_REGEX, 'Mã số thuế phải gồm 10 hoặc 13 chữ số (dạng XXXXXXXXXX hoặc XXXXXXXXXX-XXX).'),
  orgName: z.string().min(1, 'Vui lòng nhập tên đầy đủ của đơn vị.'),
  provinceCode: z.string().min(1, 'Vui lòng chọn Tỉnh/Thành phố.'),
  addressDetail: z.string().optional(),
  orgType: z.nativeEnum(OrgType),
  orgTypeOther: z.string().optional(),
  sciTechCertCode: z.string().optional(),
  mainFieldRef: z.nativeEnum(FieldRefType).optional(),
  mainFieldCode: z.string().optional(),
  mainFieldLabel: z.string().optional(),
  contactName: z.string().min(1, 'Vui lòng nhập họ tên người liên hệ.'),
  contactPosition: z.string().optional(),
  contactPhone: z
    .string()
    .regex(PHONE_REGEX, 'Số điện thoại phải gồm đúng 10 chữ số, bắt đầu bằng 0.'),
  contactEmail: z.string().email('Email không hợp lệ.'),
}).superRefine((data, ctx) => {
  if (['SCI_TECH', 'HIGH_TECH'].includes(data.orgType) && !data.sciTechCertCode) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['sciTechCertCode'],
      message: 'Vui lòng nhập mã số sản phẩm/giấy chứng nhận.',
    });
  }
});

// ====== NHÁNH 2.1 — Hỗ trợ lãi suất ======

export const RateSupportSchema = z.object({
  loanStatus: z.nativeEnum(LoanStatus),
  contractNumber: z.string().optional(),
  contractDate: z.string().optional(), // ISO date string
  loanFirstDisbursementDate: z.string().optional(),
  loanOutstandingPrincipal: z.number().int().min(0).optional(),
  loanExpectedSignDate: z.string().optional(),
  bankCommitment: z.nativeEnum(YesNo).optional(),
  bankName: z.string().min(1, 'Vui lòng chọn tổ chức tín dụng.'),
  bankNameOther: z.string().optional(),
  bankBranch: z.string().min(1, 'Vui lòng nhập tên chi nhánh.'),
  projectName: z.string().min(1, 'Vui lòng nhập tên dự án/phương án đầu tư.'),
  loanPurpose: z.array(z.string()).min(1, 'Vui lòng chọn ít nhất 1 mục đích sử dụng vốn vay.'),
  loanPurposeNote: z.string().optional(),
  loanTotal: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  loanInnovationPart: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  loanInterestRate: z.number().min(0, 'Lãi suất phải ≥ 0.'),
  loanTermMonths: z.number().int().min(1, 'Thời hạn vay phải ≥ 1 tháng.'),
}).superRefine((data, ctx) => {
  if (data.loanInnovationPart > data.loanTotal) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['loanInnovationPart'],
      message: 'Phần vốn vay cho ĐMST không được vượt quá Tổng giá trị khoản vay.',
    });
  }
  if (data.loanStatus === 'HAS_CONTRACT' && !data.contractNumber) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['contractNumber'],
      message: 'Vui lòng nhập số hợp đồng tín dụng.',
    });
  }
  if (data.bankName === 'OTHER' && !data.bankNameOther) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['bankNameOther'],
      message: 'Vui lòng ghi rõ tên tổ chức tín dụng.',
    });
  }
});

// ====== NHÁNH 2.2 — Voucher ======

export const VoucherProductSchema = z.object({
  voucherRole: z.nativeEnum(VoucherRole),
  productIndex: z.number().int().min(1).max(3),
  productName: z.string().min(1, 'Vui lòng nhập tên sản phẩm/dịch vụ.'),
  techPriorityGroup: z.array(z.string()).min(1, 'Vui lòng chọn ít nhất 1 nhóm công nghệ.'),
  productHasLegal: z.nativeEnum(YesNo),
  productLegalFiles: z.array(z.string()).optional(),
  productHasCommercialPlan: z.nativeEnum(YesNo).optional(),
  productInnovationDesc: z.string().optional(),
  productCatalogueFile: z.string().optional(),
  listedPrice: z.number().int().min(0).optional(),
  voucherDiscount: z.number().int().min(0).optional(),
  voucherQuantity: z.number().int().min(0).optional(),
  supplierCommitment: z.boolean().optional(),
  marketStartDate: z.string().optional(),
  voucherDuration: z.string().optional(),
});

// ====== NHÁNH 2.3 — Nhiệm vụ ĐMST ======

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export const InnovationTaskSchema = z.object({
  taskType: z.nativeEnum(TaskType),
  taskName: z.string().min(1, 'Vui lòng nhập tên nhiệm vụ.'),
  taskSummary: z.string().min(1, 'Vui lòng nhập mục tiêu và tóm tắt nội dung.')
    .refine((v) => countWords(v) <= 500, 'Tóm tắt nội dung không được quá 500 từ.'),
  taskOutputs: z.array(z.string()).optional(),
  taskOutputsDetail: z.string().optional(),
  taskImpact: z.string().min(1, 'Vui lòng mô tả tác động KT-XH dự kiến.'),
  taskTotalCost: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  taskSelfFund: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  taskFundRequest: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
}).superRefine((data, ctx) => {
  if (data.taskFundRequest > data.taskTotalCost) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['taskFundRequest'],
      message: 'Kinh phí đề nghị hỗ trợ không được vượt quá Tổng kinh phí nhiệm vụ.',
    });
  }
  if (data.taskFundRequest !== data.taskTotalCost - data.taskSelfFund) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['taskFundRequest'],
      message: 'Kinh phí đề nghị (C) phải bằng Tổng kinh phí (A) trừ Vốn đối ứng (B).',
    });
  }
});

// ====== NHÁNH 2.4 — Hoạt động ĐMST & KNST ======

export const InnovationActivitySchema = z.object({
  tag: z.string().min(1),
  activityName: z.string().min(1, 'Vui lòng nhập tên chương trình/hoạt động.'),
  activityScope: z.nativeEnum(ActivityScope).optional(),
  activityBeneficiaries: z.array(z.string()).optional(),
  activityDesc: z.string().optional(),
  kpiOrgsSupported: z.number().int().min(0).optional(),
  kpiParticipants: z.number().int().min(0).optional(),
  kpiTechConnected: z.number().int().min(0).optional(),
  kpiEcosystemImpact: z.string().optional(),
  activityTotalCost: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  activitySelfFund: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
  activityFundRequest: z.number().int().min(0, 'Giá trị phải ≥ 0.'),
}).superRefine((data, ctx) => {
  if (data.activityFundRequest > data.activityTotalCost) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['activityFundRequest'],
      message: 'Kinh phí đề nghị hỗ trợ không được vượt quá Tổng kinh phí.',
    });
  }
  if (data.activityFundRequest !== data.activityTotalCost - data.activitySelfFund) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['activityFundRequest'],
      message: 'Kinh phí đề nghị (C) phải bằng Tổng kinh phí (A) trừ Vốn đối ứng (B).',
    });
  }
});

// ====== PHẦN C — Cam kết ======

export const SubmissionFeedbackSchema = z.object({
  feedbackDifficulties: z.string().optional(),
  feedbackDifficultyTags: z.array(z.string()).optional(),
  feedbackProposals: z.string().optional(),
});

export const CommitmentSchema = z.object({
  commitmentChecked: z.literal(true, {
    errorMap: () => ({ message: 'Vui lòng xác nhận cam kết để nộp hồ sơ.' }),
  }),
});

// ====== BƯỚC 2 — Chọn nhu cầu ======

export const NeedsSelectionSchema = z.object({
  needs: z.array(z.nativeEnum(NeedType)).min(1, 'Vui lòng chọn ít nhất 1 nhóm nhu cầu.'),
});
