import { describe, it, expect } from 'vitest';
import { OrganizationSchema, RateSupportSchema, InnovationTaskSchema } from '../schemas';

describe('OrganizationSchema', () => {
  it('MST 10 chữ số hợp lệ', () => {
    const result = OrganizationSchema.safeParse({
      taxCode: '1234567890',
      orgName: 'Công ty TNHH ABC',
      provinceCode: 'HANOI',
      orgType: 'STARTUP',
      contactName: 'Nguyễn Văn A',
      contactPhone: '0912345678',
      contactEmail: 'a@company.vn',
    });
    expect(result.success).toBe(true);
  });

  it('MST 13 chữ số (dạng XXXXXXXXXX-XXX) hợp lệ', () => {
    const result = OrganizationSchema.safeParse({
      taxCode: '1234567890-001',
      orgName: 'Chi nhánh ABC',
      provinceCode: 'HCMC',
      orgType: 'SCI_TECH',
      sciTechCertCode: 'CN-2025-001',
      contactName: 'Trần Thị B',
      contactPhone: '0987654321',
      contactEmail: 'b@org.vn',
    });
    expect(result.success).toBe(true);
  });

  it('MST sai định dạng → lỗi', () => {
    const result = OrganizationSchema.safeParse({
      taxCode: '123456789',
      orgName: 'Test',
      provinceCode: 'HANOI',
      orgType: 'STARTUP',
      contactName: 'A',
      contactPhone: '0912345678',
      contactEmail: 'a@test.vn',
    });
    expect(result.success).toBe(false);
  });

  it('org_type=SCI_TECH mà không có sciTechCertCode → lỗi', () => {
    const result = OrganizationSchema.safeParse({
      taxCode: '1234567890',
      orgName: 'Test',
      provinceCode: 'HANOI',
      orgType: 'SCI_TECH',
      contactName: 'A',
      contactPhone: '0912345678',
      contactEmail: 'a@test.vn',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const msgs = result.error.errors.map((e) => e.path[0]);
      expect(msgs).toContain('sciTechCertCode');
    }
  });

  it('số điện thoại 9 chữ số → lỗi', () => {
    const result = OrganizationSchema.safeParse({
      taxCode: '1234567890',
      orgName: 'Test',
      provinceCode: 'HANOI',
      orgType: 'STARTUP',
      contactName: 'A',
      contactPhone: '091234567',
      contactEmail: 'a@test.vn',
    });
    expect(result.success).toBe(false);
  });
});

describe('RateSupportSchema — ràng buộc R3: loan_innovation_part ≤ loan_total', () => {
  it('innovation > total → lỗi R3', () => {
    const result = RateSupportSchema.safeParse({
      loanStatus: 'HAS_CONTRACT',
      contractNumber: 'HD-001',
      bankName: 'VCB',
      bankBranch: 'Chi nhánh Hà Nội',
      projectName: 'Dự án A',
      loanPurpose: ['EQUIPMENT'],
      loanTotal: 1_000_000_000,
      loanInnovationPart: 1_200_000_000,
      loanInterestRate: 10,
      loanTermMonths: 24,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.errors[0].message).toContain('không được vượt quá');
    }
  });

  it('innovation = total → hợp lệ', () => {
    const result = RateSupportSchema.safeParse({
      loanStatus: 'HAS_CONTRACT',
      contractNumber: 'HD-001',
      bankName: 'VCB',
      bankBranch: 'Chi nhánh Hà Nội',
      projectName: 'Dự án A',
      loanPurpose: ['EQUIPMENT'],
      loanTotal: 1_000_000_000,
      loanInnovationPart: 1_000_000_000,
      loanInterestRate: 10,
      loanTermMonths: 24,
    });
    expect(result.success).toBe(true);
  });
});

describe('InnovationTaskSchema — ràng buộc T3/T4: C ≤ A và C = A - B', () => {
  it('C > A → lỗi T3', () => {
    const result = InnovationTaskSchema.safeParse({
      taskType: 'RENEW_TECH',
      taskName: 'Đổi mới công nghệ X',
      taskSummary: 'Mục tiêu thử nghiệm.',
      taskImpact: 'Tác động tích cực.',
      taskTotalCost: 500_000_000,
      taskSelfFund: 0,
      taskFundRequest: 600_000_000,
    });
    expect(result.success).toBe(false);
  });

  it('C ≠ A - B → lỗi T4', () => {
    const result = InnovationTaskSchema.safeParse({
      taskType: 'RENEW_TECH',
      taskName: 'Đổi mới công nghệ X',
      taskSummary: 'Mục tiêu thử nghiệm.',
      taskImpact: 'Tác động tích cực.',
      taskTotalCost: 500_000_000,
      taskSelfFund: 100_000_000,
      taskFundRequest: 500_000_000, // nên là 400_000_000
    });
    expect(result.success).toBe(false);
  });

  it('C = A - B hợp lệ', () => {
    const result = InnovationTaskSchema.safeParse({
      taskType: 'RENEW_TECH',
      taskName: 'Đổi mới công nghệ X',
      taskSummary: 'Mục tiêu thử nghiệm.',
      taskImpact: 'Tác động tích cực.',
      taskTotalCost: 500_000_000,
      taskSelfFund: 100_000_000,
      taskFundRequest: 400_000_000,
    });
    expect(result.success).toBe(true);
  });
});
