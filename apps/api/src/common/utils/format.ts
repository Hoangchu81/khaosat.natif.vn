export function formatVnd(amount: number | bigint | string): string {
  const n = typeof amount === 'string' ? BigInt(amount) : BigInt(amount);
  return n.toLocaleString('vi-VN');
}
