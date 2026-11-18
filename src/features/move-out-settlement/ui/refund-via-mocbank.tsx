'use client'

import { useState, type FormEvent, type ReactElement } from 'react'
import { Wallet as WalletIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useLinkWallet, useWallet } from '@/entities/wallet'
import { initDepositRefundPayment } from '../api/move-out-api'
import { formatMoney, getMoveOutErrorMessage } from '../lib/move-out-labels'
import { FIELD_CLASS } from './note-action'

/** Chủ nhà hoàn phần cọc còn lại qua Ví Mộc: mở cổng, tiền đi thẳng tới ví của khách. */
export function LandlordRefundViaMocbank({
  contractId,
  remaining,
}: {
  contractId: string
  remaining: number
}): ReactElement {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pay = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const { deepLink } = await initDepositRefundPayment(contractId)
      window.location.assign(deepLink)
    } catch (cause) {
      setError(
        getMoveOutErrorMessage(cause, 'Không mở được cổng Ví Mộc. Hãy thử lại.')
      )
      setBusy(false)
    }
  }

  return (
    <div data-testid="refund-via-mocbank" className="space-y-2">
      <Button
        type="button"
        className="min-h-11 w-full"
        disabled={busy}
        onClick={() => void pay()}
      >
        <WalletIcon className="h-4 w-4" aria-hidden="true" />
        Hoàn {formatMoney(remaining)} qua Ví Mộc
      </Button>
      <p className="text-[var(--muted)]">
        Tiền chuyển thẳng từ ví của bạn sang Ví Mộc của khách thuê. Cổng thanh
        toán xác nhận xong thì khoản hoàn được ghi tự động.
      </p>
      {error ? (
        <p role="alert" className="text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Khách thuê liên kết Ví Mộc để chủ nhà hoàn cọc thẳng vào ví. */
export function TenantRefundWallet(): ReactElement | null {
  const wallet = useWallet()
  const link = useLinkWallet()
  const [accountNumber, setAccountNumber] = useState('')

  if (wallet.isLoading) return null
  if (wallet.data?.status === 'linked') {
    return (
      <p data-testid="tenant-refund-wallet" className="text-[var(--muted)]">
        Ví Mộc nhận hoàn cọc: {wallet.data.accountNumberMasked}
      </p>
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    link.mutate({ accountNumber: accountNumber.trim() })
  }

  return (
    <form
      data-testid="tenant-refund-wallet"
      aria-label="Liên kết Ví Mộc nhận hoàn cọc"
      onSubmit={handleSubmit}
      className="space-y-2"
    >
      <label className="block">
        Liên kết Ví Mộc để chủ nhà hoàn cọc thẳng vào ví (12 chữ số)
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{12}"
          value={accountNumber}
          onChange={event => setAccountNumber(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      <Button type="submit" className="min-h-11" disabled={link.isPending}>
        Liên kết Ví Mộc
      </Button>
      {link.error ? (
        <p role="alert" className="text-[var(--danger)]">
          {getMoveOutErrorMessage(link.error, 'Không liên kết được Ví Mộc.')}
        </p>
      ) : null}
    </form>
  )
}
