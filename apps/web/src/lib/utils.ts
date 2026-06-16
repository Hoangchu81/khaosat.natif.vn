import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Định dạng số VNĐ có phân tách hàng nghìn */
export function formatVnd(value: number | bigint | null | undefined): string {
  if (value === null || value === undefined) return '';
  return Number(value).toLocaleString('vi-VN');
}

/** Parse chuỗi tiền VNĐ về số nguyên */
export function parseVnd(value: string): number {
  return parseInt(value.replace(/[^0-9]/g, ''), 10) || 0;
}
