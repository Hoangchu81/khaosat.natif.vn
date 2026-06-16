import { describe, it, expect } from 'vitest';
import {
  calcLoanSupportEstimate,
  isLoanTermWarning,
  validateCEqAMinusB,
  RATE_SUPPORT_PCT,
  RATE_SUPPORT_CAP,
  RATE_TERM_MAX_MONTHS,
  RATE_MIN_REMAIN_MONTHS,
} from '../formulas';

// Unit test bắt buộc cho công thức hỗ trợ lãi suất — NĐ268 Đ21.1–21.2

describe('calcLoanSupportEstimate', () => {
  it('lãi suất 10%/năm → rate_eff = min(5, 6) = 5%', () => {
    // principal=1_000_000_000, rate=10%, term=12 tháng
    // support = 1_000_000_000 * 0.05 * 1 = 50_000_000
    const result = calcLoanSupportEstimate(1_000_000_000, 10, 12);
    expect(result).toBe(BigInt(50_000_000));
  });

  it('lãi suất 14%/năm → rate_eff = min(7, 6) = 6% (chạm trần)', () => {
    // support = 1_000_000_000 * 0.06 * 1 = 60_000_000
    const result = calcLoanSupportEstimate(1_000_000_000, 14, 12);
    expect(result).toBe(BigInt(60_000_000));
  });

  it('thời hạn 72 tháng → yearsCap = 60/12 = 5 năm (áp trần)', () => {
    // rate=10% → rate_eff=5%, yearsCap=5
    // support = 1_000_000_000 * 0.05 * 5 = 250_000_000
    const result = calcLoanSupportEstimate(1_000_000_000, 10, 72);
    expect(result).toBe(BigInt(250_000_000));
  });

  it('thời hạn đúng 60 tháng = 5 năm (không bị cắt)', () => {
    const result = calcLoanSupportEstimate(1_000_000_000, 10, 60);
    expect(result).toBe(BigInt(250_000_000));
  });

  it('thời hạn 24 tháng = 2 năm', () => {
    // rate=12% → rate_eff=min(6,6)=6%, yearsCap=2
    // support = 500_000_000 * 0.06 * 2 = 60_000_000
    const result = calcLoanSupportEstimate(500_000_000, 12, 24);
    expect(result).toBe(BigInt(60_000_000));
  });

  it('lãi suất 4%/năm → rate_eff = min(2, 6) = 2%', () => {
    // support = 1_000_000_000 * 0.02 * 1 = 20_000_000
    const result = calcLoanSupportEstimate(1_000_000_000, 4, 12);
    expect(result).toBe(BigInt(20_000_000));
  });

  it('principal = 0 → support = 0', () => {
    const result = calcLoanSupportEstimate(0, 10, 12);
    expect(result).toBe(BigInt(0));
  });

  it('hằng số pháp lý đúng với NĐ268 Đ21', () => {
    expect(RATE_SUPPORT_PCT).toBe(50);
    expect(RATE_SUPPORT_CAP).toBe(6.0);
    expect(RATE_TERM_MAX_MONTHS).toBe(60);
    expect(RATE_MIN_REMAIN_MONTHS).toBe(12);
  });
});

describe('isLoanTermWarning', () => {
  it('11 tháng → cảnh báo đỏ', () => {
    expect(isLoanTermWarning(11)).toBe(true);
  });

  it('12 tháng → không cảnh báo', () => {
    expect(isLoanTermWarning(12)).toBe(false);
  });

  it('6 tháng → cảnh báo đỏ', () => {
    expect(isLoanTermWarning(6)).toBe(true);
  });
});

describe('validateCEqAMinusB', () => {
  it('C = A - B → hợp lệ', () => {
    expect(validateCEqAMinusB(100, 30, 70)).toBe(true);
  });

  it('C ≠ A - B → lỗi', () => {
    expect(validateCEqAMinusB(100, 30, 80)).toBe(false);
  });

  it('B = 0 → C = A → hợp lệ', () => {
    expect(validateCEqAMinusB(100, 0, 100)).toBe(true);
  });

  it('giá trị lớn BigInt', () => {
    expect(validateCEqAMinusB(
      1_000_000_000_000,
      300_000_000_000,
      700_000_000_000,
    )).toBe(true);
  });
});
