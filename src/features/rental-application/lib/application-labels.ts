import { humanizeCode } from '@/features/contracts/lib/contract-labels'

const REASON_LABELS: Record<string, string> = {
  PROPERTY_UNAVAILABLE: 'Căn hộ đã có người thuê/giữ chỗ',
  PET_POLICY_VIOLATION: 'Không phù hợp chính sách thú cưng',
  INSUFFICIENT_CRITERIA: 'Chưa đáp ứng tiêu chí',
  OCCUPANCY_EXCEEDED: 'Vượt quá số người ở cho phép',
  TENANT_WITHDRAWN: 'Khách thuê đã rút hồ sơ',
  SELF_LEASE_DATA_CLEANUP: 'Dữ liệu thử nghiệm tự thuê đã được dọn',
  OTHER: 'Lý do khác',
}

/** Tin quá hạn đăng (30 ngày kể từ khi duyệt) và chủ nhà chưa đăng lại. */
export const LISTING_EXPIRED_MESSAGE =
  'Tin đăng đã hết hạn, chủ nhà chưa đăng lại. Vui lòng quay lại sau.'

/** Lỗi khi gửi hồ sơ thuê: dịch mã tin hết hạn, các lỗi khác giữ câu máy chủ trả về. */
export function getRentalSubmitErrorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : ''
  if (message.includes('LISTING_EXPIRED')) return LISTING_EXPIRED_MESSAGE
  return message || 'Không thể gửi hồ sơ thuê căn hộ'
}

export const RESERVATION_CONFLICT_MESSAGE =
  'Căn hộ đã có hồ sơ khác được chấp thuận. Hồ sơ này đã được tự động từ chối.'
const ALREADY_RESOLVED_MESSAGE =
  'Hồ sơ này đã được xử lý trước đó. Dữ liệu đang được làm mới.'
const STALE_MESSAGE =
  'Hồ sơ đã được cập nhật bởi một phiên làm việc khác. Dữ liệu đang được làm mới.'
const FALLBACK_ERROR = 'Xử lý hồ sơ thất bại'

export function getApplicationReasonLabel(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/\s+/g, '_')
  return REASON_LABELS[code] ?? REASON_LABELS[normalized] ?? humanizeCode(code)
}

function hasCode(err: unknown, code: string): boolean {
  if (!(err instanceof Error)) return false
  const body = (err as { body?: { code?: string } }).body
  return err.message.includes(code) || body?.code === code
}

export function getRespondErrorMessage(err: unknown, isStale = false): string {
  if (hasCode(err, 'RENTAL_RESERVATION_CONFLICT')) {
    return RESERVATION_CONFLICT_MESSAGE
  }
  if (err instanceof Error && err.message.includes('already been resolved')) {
    return ALREADY_RESOLVED_MESSAGE
  }
  if (isStale || hasCode(err, 'APPLICATION_REVISION_STALE')) {
    return STALE_MESSAGE
  }
  return err instanceof Error ? err.message : FALLBACK_ERROR
}
