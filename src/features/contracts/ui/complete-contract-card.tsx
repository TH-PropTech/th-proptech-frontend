'use client'

import * as React from 'react'
import { CheckCircle2 } from 'lucide-react'
import { readApiErrorCode } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { completeContract } from '../api/contracts-api'

const ERROR_MESSAGES: Record<string, string> = {
  CONTRACT_COMPLETE_LANDLORD_ONLY: 'Chỉ chủ nhà mới kết thúc được hợp đồng.',
  CONTRACT_COMPLETE_REQUIRES_ACTIVE:
    'Chỉ hợp đồng đang hiệu lực mới kết thúc được.',
  CONTRACT_COMPLETE_MOVE_OUT_PENDING: 'Biên bản trả nhà chưa hoàn tất.',
  CONTRACT_COMPLETE_DEPOSIT_PENDING: 'Chưa hoàn cọc xong.',
}

export interface CompleteContractCardProps {
  contractId: string
  /** Chỉ chủ nhà thấy nút; khách thuê chỉ thấy dòng chờ. */
  isLandlord: boolean
  onCompleted: () => void
}

/** Bước cuối khi đã trả nhà và hoàn cọc xong: kết thúc hợp đồng và mở lại căn hộ. */
export function CompleteContractCard({
  contractId,
  isLandlord,
  onCompleted,
}: CompleteContractCardProps): React.ReactElement {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const complete = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await completeContract(contractId)
      onCompleted()
    } catch (cause) {
      const code = readApiErrorCode(cause)
      setError(
        (code ? ERROR_MESSAGES[code] : undefined) ??
          'Không kết thúc được hợp đồng. Vui lòng thử lại.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      data-testid="complete-contract-card"
      className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5"
    >
      <h3 className="text-xs font-bold text-[var(--fg)]">Kết thúc hợp đồng</h3>
      <p className="text-[11px] leading-relaxed text-[var(--muted)]">
        Đã bàn giao trả nhà và hoàn cọc xong.{' '}
        {isLandlord
          ? 'Bấm kết thúc để hoàn thành hợp đồng và mở lại căn hộ cho thuê.'
          : 'Chờ chủ nhà kết thúc hợp đồng.'}
      </p>
      {isLandlord ? (
        <Button
          type="button"
          data-testid="complete-contract-btn"
          className="h-11 min-h-11 w-full text-xs font-semibold"
          disabled={busy}
          onClick={() => void complete()}
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Kết thúc hợp đồng
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-[11px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
