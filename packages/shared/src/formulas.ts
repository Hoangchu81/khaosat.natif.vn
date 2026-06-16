// Công thức tài chính — nguồn chân lý (backend dùng, frontend preview dùng)
// Căn cứ: NĐ268 Đ21.1–21.2, NĐ265 Đ6 k5

// Hằng số pháp lý — đồng bộ với catalog CONFIG
export const RATE_SUPPORT_PCT = 50;      // %
export const RATE_SUPPORT_CAP = 6.0;     // %/năm
export const RATE_TERM_MAX_MONTHS = 60;  // tháng
export const RATE_MIN_REMAIN_MONTHS = 12; // tháng

/**
 * Tính toán hỗ trợ lãi suất ước tính.
 * @param loanInnovationPart - Phần vốn vay dành cho ĐMST (VNĐ, BIGINT)
 * @param loanInterestRate   - Lãi suất hợp đồng (%/năm)
 * @param loanTermMonths     - Thời hạn vay (tháng)
 * @returns Số tiền hỗ trợ ước tính (VNĐ, làm tròn về số nguyên)
 */
export function calcLoanSupportEstimate(
  loanInnovationPart: number | bigint,
  loanInterestRate: number,
  loanTermMonths: number,
): bigint {
  const principal = Number(loanInnovationPart);
  const rateEff = Math.min(loanInterestRate * (RATE_SUPPORT_PCT / 100), RATE_SUPPORT_CAP);
  const yearsCap = Math.min(loanTermMonths, RATE_TERM_MAX_MONTHS) / 12;
  const support = Math.round(principal * (rateEff / 100) * yearsCap);
  return BigInt(support);
}

/**
 * Kiểm tra cảnh báo thời hạn còn lại < 12 tháng (NĐ268 Đ21.1).
 * Dùng khi loan_status = HAS_CONTRACT có contract_date.
 */
export function isLoanTermWarning(loanTermMonths: number): boolean {
  return loanTermMonths < RATE_MIN_REMAIN_MONTHS;
}

/**
 * Kiểm tra C = A - B (nhiệm vụ ĐMST & hoạt động ĐMST).
 */
export function validateCEqAMinusB(
  total: number | bigint,
  selfFund: number | bigint,
  fundRequest: number | bigint,
): boolean {
  return BigInt(fundRequest) === BigInt(total) - BigInt(selfFund);
}
