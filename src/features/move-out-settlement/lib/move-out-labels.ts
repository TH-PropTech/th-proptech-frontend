import { formatIsoDateTime } from '@/shared/lib/format-date-time'
import { humanizeCode } from '@/features/contracts/lib/contract-labels'
import { readApiErrorCode } from '@/shared/api'
import type {
  DepositStatementStatus,
  MoveOutHandoverStatus,
  MoveOutItemCondition,
} from '../api/move-out-types'

const HANDOVER_STATUS_LABELS: Record<MoveOutHandoverStatus, string> = {
  recorded: 'Chờ khách xác nhận',
  completed: 'Đã hoàn tất',
  disputed: 'Đang có tranh chấp',
}

const STATEMENT_STATUS_LABELS: Record<DepositStatementStatus, string> = {
  draft: 'Chủ nhà đang soạn',
  'awaiting-tenant': 'Chờ khách phản hồi',
  accepted: 'Đã thống nhất',
  disputed: 'Đang có tranh chấp',
  'refund-recorded': 'Chủ nhà đã hoàn cọc',
  closed: 'Đã đóng',
}

export const CONDITION_LABELS: Record<MoveOutItemCondition, string> = {
  good: 'Tốt',
  damaged: 'Hư hỏng',
  missing: 'Mất',
}

const COMPLETION_REASON_LABELS: Record<string, string> = {
  'both-confirmed': 'Hai bên đã xác nhận biên bản.',
  'tenant-no-response':
    'Khách thuê không phản hồi trong hạn nên biên bản được xem là đã đồng ý.',
}

const ACCEPTED_REASON_LABELS: Record<string, string> = {
  'tenant-accepted': 'Khách thuê đã đồng ý các khoản khấu trừ.',
  'tenant-no-response':
    'Khách thuê không phản hồi trong hạn nên được xem là đã đồng ý.',
  'no-deductions': 'Chủ nhà không khấu trừ khoản nào.',
}

const CLOSE_REASON_LABELS: Record<string, string> = {
  'tenant-acknowledged': 'Khách thuê đã xác nhận nhận đủ tiền cọc.',
  'tenant-no-acknowledge':
    'Khách thuê không xác nhận trong hạn nên hồ sơ được đóng.',
  'no-refund-due': 'Không có khoản cọc nào phải hoàn.',
}

const ERROR_LABELS: Record<string, string> = {
  METER_READING_REGRESSION:
    'Chỉ số trả nhà nhỏ hơn chỉ số nhận nhà. Vui lòng kiểm tra lại hoặc xác nhận công tơ đã được thay.',
  MOVE_OUT_HANDOVER_EXISTS: 'Biên bản trả nhà đã có. Hãy tải lại trang để sửa.',
  STATEMENT_EXISTS:
    'Bảng khấu trừ vừa được tạo ở nơi khác. Hãy tải lại trang để tiếp tục.',
  STATEMENT_EVIDENCE_URL_NOT_ALLOWED:
    'Ảnh chứng từ phải được tải lên qua hệ thống. Hãy tải lại ảnh rồi lưu lại.',
  MOVE_OUT_REVISION_STALE:
    'Biên bản vừa được cập nhật. Vui lòng tải lại và xem bản mới nhất.',
  MOVE_OUT_DISCREPANCY_OPEN:
    'Bạn đã phản đối bản này. Chờ chủ nhà sửa biên bản rồi xác nhận lại.',
  MOVE_OUT_HANDOVER_NOT_COMPLETED: 'Biên bản trả nhà chưa hoàn tất.',
  TENANT_WALLET_NOT_LINKED:
    'Khách thuê chưa liên kết Ví Mộc. Hãy nhắc khách liên kết Ví Mộc rồi hoàn cọc lại.',
  STATEMENT_REFUND_COMPLETE: 'Cọc đã được hoàn đủ.',
  DEPOSIT_REFUND_UNAVAILABLE:
    'Chưa hoàn cọc qua Ví Mộc được lúc này. Hãy thử lại sau.',
  ACCOUNT_NUMBER_INVALID: 'Số tài khoản Ví Mộc gồm 12 chữ số.',
  MOVE_OUT_DATE_BEFORE_MOVE_IN:
    'Thời gian trả nhà không được trước thời gian nhận nhà.',
  MOVE_OUT_DATE_IN_FUTURE: 'Thời gian trả nhà không được sau hôm nay.',
  MOVE_IN_HANDOVER_NOT_COMPLETED:
    'Cần có biên bản nhận nhà đã hoàn tất trước khi lập biên bản trả nhà.',
  STATEMENT_RESPONSE_EXPIRED:
    'Đã quá hạn phản hồi bảng khấu trừ. Nội dung được xem là đã đồng ý.',
  STATEMENT_NOT_AWAITING_TENANT: 'Bảng khấu trừ không còn chờ phản hồi.',
  STATEMENT_DEDUCTION_EXCEEDS_DEPOSIT:
    'Tổng khấu trừ không được vượt quá tiền cọc.',
  STATEMENT_REFUND_EXCEEDS_LIMIT: 'Số tiền hoàn vượt quá số cọc còn phải hoàn.',
  MOVE_OUT_CONTRACT_STATE_INVALID:
    'Chỉ báo đã trả nhà được khi hợp đồng đã chấm dứt hoặc đã có thông báo chấm dứt.',
  HTTP_403: 'Bạn không có quyền thực hiện thao tác này.',
  HTTP_409: 'Trạng thái đã thay đổi. Vui lòng tải lại trang.',
}

export const getHandoverStatusLabel = (status: string): string =>
  HANDOVER_STATUS_LABELS[status as MoveOutHandoverStatus] ??
  humanizeCode(status)

export const getStatementStatusLabel = (status: string): string =>
  STATEMENT_STATUS_LABELS[status as DepositStatementStatus] ??
  humanizeCode(status)

export const getConditionLabel = (condition: string): string =>
  CONDITION_LABELS[condition as MoveOutItemCondition] ?? humanizeCode(condition)

export const getCompletionReasonLabel = (reason: string | null): string =>
  (reason && COMPLETION_REASON_LABELS[reason]) || 'Biên bản đã hoàn tất.'

export const getAcceptedReasonLabel = (reason: string | null): string | null =>
  reason ? (ACCEPTED_REASON_LABELS[reason] ?? humanizeCode(reason)) : null

export const getCloseReasonLabel = (reason: string | null): string | null =>
  reason ? (CLOSE_REASON_LABELS[reason] ?? humanizeCode(reason)) : null

/** Mã lỗi lạ không bao giờ hiện thô: dùng câu dự phòng. */
export function getMoveOutErrorMessage(
  error: unknown,
  fallback: string
): string {
  const code = readApiErrorCode(error)
  return (code && ERROR_LABELS[code]) || fallback
}

export const UTILITY_SUGGESTION_NOTES: Record<string, string> = {
  NO_RATES:
    'Hợp đồng không ghi đơn giá điện, nước nên chưa gợi ý được. Bạn có thể tự thêm khoản và đính ảnh công tơ.',
  NO_MOVE_IN_READINGS:
    'Biên bản nhận nhà không có chỉ số điện, nước nên chưa gợi ý được khoản điện nước.',
  ELECTRICITY_READING_REGRESSION:
    'Chỉ số điện lúc trả nhà nhỏ hơn lúc nhận nhà, nên chưa gợi ý khoản điện.',
  WATER_READING_REGRESSION:
    'Chỉ số nước lúc trả nhà nhỏ hơn lúc nhận nhà, nên chưa gợi ý khoản nước.',
  NO_SERVICE_MONTHS:
    'Nhập số tháng phí dịch vụ chưa thu nếu muốn gợi ý khoản dịch vụ.',
}

export const formatMoney = (amount: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(amount)} đ`

export const formatDateTime = formatIsoDateTime

export const formatDate = (value: string): string =>
  new Date(value).toLocaleDateString('vi-VN')

export const REFUND_DECLARATION_NOTICE =
  'Khoản hoàn cọc chuyển qua Ví Mộc và được khách thuê xác nhận. Nền tảng không giữ, không chuyển và không kiểm chứng tiền.'

/** Nội dung banner trả nhà sau chấm dứt, theo vai trò người xem. */
export function getReturnNoticeBanner(
  state: 'return-overdue' | 'awaiting-record' | 'record-overdue',
  role: 'tenant' | 'landlord',
  dates: {
    effectiveAt?: string | null | undefined
    recordDueAt?: string | null | undefined
  }
): { title: string; body: string } {
  const due = dates.recordDueAt ? formatDate(dates.recordDueAt) : ''
  if (state === 'awaiting-record') {
    return role === 'tenant'
      ? {
          title: 'Đã báo trả nhà',
          body: `Chủ nhà cần ghi biên bản trả nhà trước ${due}. Căn hộ được mở cho thuê lại khi có biên bản.`,
        }
      : {
          title: 'Khách thuê báo đã trả nhà',
          body: `Vui lòng ghi biên bản trả nhà trước ${due}.`,
        }
  }
  if (state === 'record-overdue') {
    return role === 'tenant'
      ? {
          title: 'Chủ nhà quá hạn ghi biên bản trả nhà',
          body: `Hạn ghi biên bản là ${due}. Hệ thống đã lưu lại sự việc làm chứng cứ.`,
        }
      : {
          title: 'Quá hạn ghi biên bản trả nhà',
          body: `Hạn ghi biên bản là ${due}. Vui lòng ghi biên bản trả nhà ngay.`,
        }
  }
  const effective = dates.effectiveAt ? formatDate(dates.effectiveAt) : ''
  return {
    title: 'Quá hạn trả nhà',
    body: `Hợp đồng đã chấm dứt từ ngày ${effective}. Khách thuê phải trả tiền thuê cho thời gian chậm trả nhà; khoản này được khấu trừ qua bảng khấu trừ cọc.`,
  }
}
