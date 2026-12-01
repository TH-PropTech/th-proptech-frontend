'use client'

import * as React from 'react'
import { XCircle } from 'lucide-react'
import { readApiErrorCode } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'
import { cancelContractBeforeActive } from '../api/contracts-api'

const ERROR_MESSAGES: Record<string, string> = {
  DEPOSIT_CANCELLATION_NOT_ALLOWED:
    'Tiền cọc đã được ghi nhận: hợp đồng đã có hiệu lực, chỉ chấm dứt được.',
  DEPOSIT_ACCESS_DENIED: 'Bạn không phải một bên của hợp đồng này.',
  DEPOSIT_PAYMENT_IN_PROGRESS:
    'Khách đang thanh toán tiền cọc. Vui lòng thử lại sau ít phút.',
}

export interface CancelContractCardProps {
  depositAgreementId: string
  onCancelled: () => void
}

/**
 * Hủy hợp đồng khi chưa có hiệu lực (chưa khóa, chưa ký hoặc chưa chuyển cọc).
 * Chưa có khoản cọc nên không bên nào chịu chế tài; căn hộ được mở lại cho thuê.
 */
export function CancelContractCard({
  depositAgreementId,
  onCancelled,
}: CancelContractCardProps): React.ReactElement {
  const [confirming, setConfirming] = React.useState(false)
  const [reason, setReason] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const trimmed = reason.trim()

  const cancel = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await cancelContractBeforeActive(depositAgreementId, trimmed)
      onCancelled()
    } catch (cause) {
      const code = readApiErrorCode(cause)
      setError(
        (code ? ERROR_MESSAGES[code] : undefined) ??
          'Không hủy được hợp đồng. Vui lòng thử lại.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      data-testid="cancel-contract-card"
      className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5"
    >
      <h3 className="text-xs font-bold text-[var(--fg)]">Hủy hợp đồng</h3>
      <p className="text-[11px] leading-relaxed text-[var(--muted)]">
        Hợp đồng chưa có hiệu lực vì tiền cọc chưa được ghi nhận. Mỗi bên có thể
        hủy; căn hộ được mở lại cho thuê và không bên nào chịu chế tài cọc.
      </p>
      {confirming ? (
        <div className="space-y-2">
          <label
            htmlFor="cancel-contract-reason"
            className="text-[11px] font-semibold text-[var(--fg)]"
          >
            Lý do hủy (gửi cho bên kia)
          </label>
          <Textarea
            id="cancel-contract-reason"
            data-testid="cancel-contract-reason"
            value={reason}
            maxLength={500}
            onChange={event => setReason(event.target.value)}
            className="min-h-20 text-xs"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-11 flex-1 text-xs"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              Không hủy
            </Button>
            <Button
              type="button"
              data-testid="confirm-cancel-contract-btn"
              className="h-11 min-h-11 flex-1 bg-[var(--danger)] text-xs font-semibold text-white hover:opacity-90"
              disabled={busy || !trimmed}
              onClick={() => void cancel()}
            >
              {busy ? 'Đang hủy...' : 'Xác nhận hủy'}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          data-testid="open-cancel-contract-btn"
          variant="outline"
          className="h-11 min-h-11 w-full text-xs font-semibold text-[var(--muted)] hover:border-[var(--danger)]/50 hover:text-[var(--danger)]"
          onClick={() => setConfirming(true)}
        >
          <XCircle className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Hủy hợp đồng
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-[11px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
