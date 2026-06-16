// Enums đồng bộ với Prisma schema — dùng cho cả frontend và backend

export const UserRole = {
  ORG_USER: 'ORG_USER',
  FUND_STAFF: 'FUND_STAFF',
  FUND_ADMIN: 'FUND_ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const OrgType = {
  STARTUP: 'STARTUP',
  SCI_TECH: 'SCI_TECH',
  HIGH_TECH: 'HIGH_TECH',
  SCI_ORG: 'SCI_ORG',
  OTHER: 'OTHER',
} as const;
export type OrgType = (typeof OrgType)[keyof typeof OrgType];

export const OrgTypeLabel: Record<OrgType, string> = {
  STARTUP: 'Doanh nghiệp khởi nghiệp sáng tạo',
  SCI_TECH: 'Doanh nghiệp khoa học và công nghệ',
  HIGH_TECH: 'Doanh nghiệp công nghệ cao',
  SCI_ORG: 'Tổ chức KH&CN (Viện/Trường/Trung tâm)',
  OTHER: 'Khác',
};

export const FieldRefType = {
  VSIC: 'VSIC',
  TT24: 'TT24',
} as const;
export type FieldRefType = (typeof FieldRefType)[keyof typeof FieldRefType];

export const SubmissionStatus = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  NEED_MORE_INFO: 'NEED_MORE_INFO',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
} as const;
export type SubmissionStatus = (typeof SubmissionStatus)[keyof typeof SubmissionStatus];

export const SubmissionStatusLabel: Record<SubmissionStatus, string> = {
  DRAFT: 'Nháp',
  SUBMITTED: 'Đã nộp',
  UNDER_REVIEW: 'Đang xét duyệt',
  NEED_MORE_INFO: 'Cần bổ sung hồ sơ',
  ACCEPTED: 'Chấp thuận',
  REJECTED: 'Từ chối',
};

export const NeedType = {
  RATE: 'RATE',
  VOUCHER: 'VOUCHER',
  TASK: 'TASK',
  ACTIVITY: 'ACTIVITY',
} as const;
export type NeedType = (typeof NeedType)[keyof typeof NeedType];

export const NeedTypeLabel: Record<NeedType, string> = {
  RATE: '2.1 Hỗ trợ lãi suất vay',
  VOUCHER: '2.2 Voucher (phiếu hỗ trợ tài chính)',
  TASK: '2.3 Nhiệm vụ ĐMST (R&D, chuyển giao…)',
  ACTIVITY: '2.4 Hoạt động ĐMST & KNST',
};

export const LoanStatus = {
  HAS_CONTRACT: 'HAS_CONTRACT',
  PLAN_2027: 'PLAN_2027',
} as const;
export type LoanStatus = (typeof LoanStatus)[keyof typeof LoanStatus];

export const VoucherRole = {
  SUPPLIER: 'SUPPLIER',
  USER: 'USER',
} as const;
export type VoucherRole = (typeof VoucherRole)[keyof typeof VoucherRole];

export const YesNo = {
  YES: 'YES',
  NO: 'NO',
} as const;
export type YesNo = (typeof YesNo)[keyof typeof YesNo];

export const TaskType = {
  APPLY_TRANSFER: 'APPLY_TRANSFER',
  RENEW_TECH: 'RENEW_TECH',
  IP_DEV: 'IP_DEV',
  PRODUCTIVITY: 'PRODUCTIVITY',
  STARTUP_SUPPORT: 'STARTUP_SUPPORT',
} as const;
export type TaskType = (typeof TaskType)[keyof typeof TaskType];

export const TaskTypeLabel: Record<TaskType, string> = {
  APPLY_TRANSFER: 'a) Nhiệm vụ ứng dụng, chuyển giao công nghệ',
  RENEW_TECH: 'b) Nhiệm vụ đổi mới công nghệ',
  IP_DEV: 'c) Nhiệm vụ phát triển quyền sở hữu trí tuệ',
  PRODUCTIVITY: 'd) Nhiệm vụ nâng cao năng suất, chất lượng',
  STARTUP_SUPPORT: 'đ) Nhiệm vụ hỗ trợ khởi nghiệp sáng tạo',
};

// Tag pháp lý cho mỗi loại nhiệm vụ
export const TASK_TYPE_TAG: Record<TaskType, string> = {
  APPLY_TRANSFER: 'ND268_TASK_APPLY_TRANSFER',
  RENEW_TECH: 'ND268_TASK_RENEW_TECH',
  IP_DEV: 'ND268_TASK_IP_DEV',
  PRODUCTIVITY: 'ND268_TASK_PRODUCTIVITY',
  STARTUP_SUPPORT: 'ND268_TASK_STARTUP_SUPPORT',
};

export const ActivityScope = {
  INTERNATIONAL: 'INTERNATIONAL',
  NATIONAL: 'NATIONAL',
  REGIONAL: 'REGIONAL',
  PROVINCIAL: 'PROVINCIAL',
} as const;
export type ActivityScope = (typeof ActivityScope)[keyof typeof ActivityScope];

export const ActivityScopeLabel: Record<ActivityScope, string> = {
  INTERNATIONAL: 'Cấp Quốc tế',
  NATIONAL: 'Cấp Quốc gia',
  REGIONAL: 'Cấp Vùng',
  PROVINCIAL: 'Cấp Tỉnh, Thành phố',
};

// Tag nhóm hoạt động ĐMST (NĐ265 K6)
export const ACTIVITY_TAGS = [
  'ND265_K6_A',
  'ND265_K6_BC',
  'ND265_K6_D',
  'ND265_K6_DE',
  'ND265_K6_G',
  'ND265_K6_I',
] as const;
export type ActivityTag = (typeof ACTIVITY_TAGS)[number];
