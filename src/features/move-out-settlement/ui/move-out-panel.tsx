'use client'

import { useState, type ReactElement } from 'react'
import type {
  ContractMoveOutHandoverStatus,
  ContractMoveOutPhase,
} from '@/features/contracts/api/contracts-api'
import { getMoveOutPhaseLabel } from '@/features/contracts/lib/contract-labels'
import type { UtilityRatesView } from '@/entities/legal-source'
import type { MoveOutGates, MoveOutReturnNotice } from '../api/move-out-types'
import { DepositStatementSection } from './deposit-statement-section'
import {
  MoveOutHandoverSection,
  type MoveOutRole,
} from './move-out-handover-section'
import { ReturnedNoticeCard } from './returned-notice-card'

export interface MoveOutPanelProps {
  contractId: string
  role: MoveOutRole
  /** Tiền cọc của hợp đồng (đồng). */
  depositAmount: number
  /** Quyền thao tác từ flow của hợp đồng; vắng thì không chặn thêm. */
  gates?: MoveOutGates
  /** Gọi sau mỗi thao tác ghi thành công để cha tải lại hợp đồng. */
  onChanged?: () => unknown
  /** Giai đoạn do server tính, hiện thành nhãn tiếng Việt. */
  phase?: ContractMoveOutPhase | undefined
  /** Đơn giá điện nước trong hợp đồng; hợp đồng cũ không có. */
  utilityRates?: UtilityRatesView | undefined
  /** Thời điểm nhận nhà, làm mốc sớm nhất cho ngày trả nhà. */
  moveInHandedOverAt?: string | undefined
  /** Trạng thái biên bản trả nhà do server tính; `null` là chưa có biên bản. */
  handoverStatus?: ContractMoveOutHandoverStatus | undefined
  /** Trạng thái hợp đồng, dùng cho hạn trả nhà sau chấm dứt. */
  contractStatus?: string | undefined
  terminationRequestId?: string | null | undefined
  terminationEffectiveAt?: string | null | undefined
  /** Khách đã báo trả nhà mà chủ nhà chưa ghi biên bản. */
  returnNotice?: MoveOutReturnNotice | null | undefined
}

/**
 * Server chỉ đưa hợp đồng chưa có biên bản trả nhà vào giai đoạn quyết toán cọc
 * khi hợp đồng chấm dứt trước khi khách nhận nhà: không có gì để trả.
 */
export function skipsMoveOutHandover(
  phase: ContractMoveOutPhase | undefined,
  handoverStatus: ContractMoveOutHandoverStatus | undefined
): boolean {
  return (
    handoverStatus === null &&
    (phase === 'awaiting-deposit-settlement' || phase === 'settled')
  )
}

/** Trả nhà và hoàn cọc: biên bản trả nhà trước, bảng khấu trừ và hoàn cọc sau. */
export function MoveOutPanel({
  contractId,
  role,
  depositAmount,
  gates,
  onChanged,
  phase,
  utilityRates,
  handoverStatus,
  moveInHandedOverAt,
  contractStatus,
  terminationRequestId,
  terminationEffectiveAt,
  returnNotice,
}: MoveOutPanelProps): ReactElement {
  const [handoverCompleted, setHandoverCompleted] = useState(false)
  const skipped = skipsMoveOutHandover(phase, handoverStatus)
  return (
    <div data-testid="move-out-panel" className="space-y-4">
      {phase ? (
        <p className="text-xs font-semibold text-[var(--fg)]">
          Giai đoạn: {getMoveOutPhaseLabel(phase)}
        </p>
      ) : null}
      {skipped ? (
        <p
          data-testid="move-out-handover-skipped"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--muted)]"
        >
          Hợp đồng chấm dứt trước khi khách nhận nhà nên không có biên bản trả
          nhà. Tiền cọc được quyết toán ngay theo thỏa thuận chấm dứt và khoản 2
          Điều 328 Bộ luật Dân sự 2015.
        </p>
      ) : (
        <>
          <ReturnedNoticeCard
            contractId={contractId}
            role={role}
            onChanged={onChanged}
            contractStatus={contractStatus}
            terminationRequestId={terminationRequestId}
            terminationEffectiveAt={terminationEffectiveAt}
            returnNotice={returnNotice}
            handoverStatus={handoverStatus}
          />
          <MoveOutHandoverSection
            contractId={contractId}
            role={role}
            gates={gates}
            onChanged={onChanged}
            utilityRates={utilityRates}
            moveInHandedOverAt={moveInHandedOverAt}
            onCompletedChange={setHandoverCompleted}
          />
        </>
      )}
      <DepositStatementSection
        contractId={contractId}
        role={role}
        enabled={handoverCompleted || skipped}
        gates={gates}
        onChanged={onChanged}
        depositAmount={depositAmount}
      />
    </div>
  )
}
