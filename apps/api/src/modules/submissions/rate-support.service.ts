import { Injectable } from '@nestjs/common';
import { calcLoanSupportEstimate, RATE_MIN_REMAIN_MONTHS } from '@khaosat/shared';

interface LoanInput {
  loanInnovationPart: number;
  loanInterestRate: number;
  loanTermMonths: number;
  loanTotal: number;
}

export interface LoanEstimateResult {
  loanSupportEstimate: bigint;
  warnings: string[];
}

@Injectable()
export class RateSupportService {
  /**
   * Tính toán và kiểm tra logic nghiệp vụ lãi suất.
   * Backend là nguồn chân lý — frontend chỉ preview.
   */
  calcAndValidate(input: LoanInput): LoanEstimateResult {
    const warnings: string[] = [];

    if (input.loanInnovationPart > input.loanTotal) {
      warnings.push('Phần vốn vay cho ĐMST không được vượt quá Tổng giá trị khoản vay. (NĐ265 Đ6 k5)');
    }

    if (input.loanTermMonths < RATE_MIN_REMAIN_MONTHS) {
      warnings.push(
        `Khoản vay có thời hạn ${input.loanTermMonths} tháng (< 12 tháng). Theo NĐ268 Đ21.1, khoản vay phải còn tối thiểu 12 tháng thời hạn.`,
      );
    }

    const loanSupportEstimate = calcLoanSupportEstimate(
      input.loanInnovationPart,
      input.loanInterestRate,
      input.loanTermMonths,
    );

    return { loanSupportEstimate, warnings };
  }
}
