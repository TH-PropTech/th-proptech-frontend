/**
 * Định dạng số tiền VND thống nhất theo mẫu `1.000.000 ₫`
 * (dấu chấm phân nghìn, khoảng trắng, ký hiệu `₫`).
 */
export function formatVnd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—'
  }
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))} ₫`
}
