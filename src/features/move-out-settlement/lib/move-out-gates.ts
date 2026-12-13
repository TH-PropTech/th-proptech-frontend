import type { ContractFlowAction } from '@/features/contracts/api/contracts-api'
import { getFlowReasonLabel } from '@/features/contracts/lib/contract-labels'
import type { MoveOutActionKey, MoveOutGates } from '../api/move-out-types'

const MOVE_OUT_ACTIONS: ReadonlySet<string> = new Set<MoveOutActionKey>([
  'RECORD_MOVE_OUT_HANDOVER',
  'CONFIRM_MOVE_OUT_HANDOVER',
  'REPORT_MOVE_OUT_DISCREPANCY',
  'CREATE_DEPOSIT_STATEMENT',
  'RESPOND_DEPOSIT_STATEMENT',
  'RECORD_DEPOSIT_REFUND',
  'ACKNOWLEDGE_DEPOSIT_REFUND',
])

export function toMoveOutGates(actions: ContractFlowAction[]): MoveOutGates {
  const gates: MoveOutGates = {}
  for (const item of actions) {
    if (MOVE_OUT_ACTIONS.has(item.action)) {
      gates[item.action as MoveOutActionKey] = {
        enabled: item.enabled,
        reasonCode: item.reasonCode,
      }
    }
  }
  return gates
}

export const isGateBlocked = (
  gates: MoveOutGates | undefined,
  key: MoveOutActionKey
): boolean => gates?.[key]?.enabled === false

/** Các lý do (đã dịch, không trùng) của những thao tác đang bị khóa trong danh sách. */
export function getBlockedReasons(
  gates: MoveOutGates | undefined,
  keys: MoveOutActionKey[]
): string[] {
  const reasons = keys
    .filter(key => isGateBlocked(gates, key))
    .map(key => getFlowReasonLabel(gates?.[key]?.reasonCode))
  return Array.from(new Set(reasons))
}

/**
 * Trạng thái trả nhà sau chấm dứt khi chưa có biên bản trả nhà:
 * - `return-overdue`: đã qua ngày hiệu lực chấm dứt mà khách chưa báo đã trả nhà.
 * - `awaiting-record`: khách đã báo, chủ nhà còn trong hạn ghi biên bản.
 * - `record-overdue`: khách đã báo, chủ nhà quá hạn ghi biên bản.
 */
export type ReturnNoticeState =
  | 'return-overdue'
  | 'awaiting-record'
  | 'record-overdue'

export interface ReturnNoticeInput {
  contractStatus?: string | undefined
  terminationRequestId?: string | null | undefined
  terminationEffectiveAt?: string | null | undefined
  returnNotice?: { recordDueAt: string } | null | undefined
  /** `null` là chưa có biên bản; `undefined` là chưa biết nên không hiện gì. */
  handoverStatus?: string | null | undefined
  now: number
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
/** Số ngày lịch theo giờ Việt Nam, để so ngày hiệu lực với hôm nay. */
const vnDay = (time: number): number =>
  Math.floor((time + VN_OFFSET_MS) / DAY_MS)

export function getReturnNoticeState(
  input: ReturnNoticeInput
): ReturnNoticeState | null {
  if (input.handoverStatus !== null) return null
  if (input.returnNotice) {
    return input.now > Date.parse(input.returnNotice.recordDueAt)
      ? 'record-overdue'
      : 'awaiting-record'
  }
  if (
    input.contractStatus === 'terminated' &&
    input.terminationRequestId &&
    input.terminationEffectiveAt &&
    vnDay(Date.parse(input.terminationEffectiveAt)) < vnDay(input.now)
  )
    return 'return-overdue'
  return null
}

/** Khách được báo đã trả nhà khi hợp đồng đã chấm dứt hoặc đang có thông báo chấm dứt. */
export function canReportReturned(
  input: Omit<ReturnNoticeInput, 'now'>
): boolean {
  return (
    input.handoverStatus === null &&
    !input.returnNotice &&
    (input.contractStatus === 'terminated' ||
      (input.contractStatus === 'active' &&
        Boolean(input.terminationRequestId)))
  )
}
