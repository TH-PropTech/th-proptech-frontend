'use client'

import * as React from 'react'
import { CheckCircle2, Wallet } from 'lucide-react'
import type { BillsSummary } from '../../model/bills-summary'
import { formatDate } from '../../lib/format-date'

interface BillsSummaryCardsProps {
  summary: BillsSummary
  /** Ghi chú phạm vi (ví dụ tổng của nhiều căn, hoặc căn chưa tải được). */
  note?: string
}

const vnd = (amount: number): string => `${amount.toLocaleString('vi-VN')} ₫`

export function BillsSummaryCards({
  summary,
  note,
}: BillsSummaryCardsProps): React.ReactElement | null {
  const { unpaidTotal, unpaidCount, nextDueDate, paidTotal, paidCount } =
    summary

  if (unpaidCount === 0 && paidCount === 0) return null

  return (
    <div className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-border bg-white p-5 shadow-sm text-left space-y-1">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
            <Wallet className="h-4 w-4 text-primary" />
            Cần thanh toán
          </p>
          {unpaidCount > 0 ? (
            <>
              <p className="text-2xl font-bold text-fg">{vnd(unpaidTotal)}</p>
              <p className="text-xs text-muted">
                {unpaidCount} hóa đơn
                {nextDueDate
                  ? ` • Hạn gần nhất ${formatDate(nextDueDate)}`
                  : ''}
              </p>
            </>
          ) : (
            <p className="text-sm font-medium text-fg pt-1">
              Không có khoản cần thanh toán
            </p>
          )}
        </div>
        <div className="rounded-3xl border border-border bg-white p-5 shadow-sm text-left space-y-1">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted">
            <CheckCircle2 className="h-4 w-4 text-success" />
            Đã thanh toán
          </p>
          <p className="text-2xl font-bold text-fg">{vnd(paidTotal)}</p>
          <p className="text-xs text-muted">{paidCount} hóa đơn</p>
        </div>
      </div>
      {note && <p className="px-1 text-xs text-muted">{note}</p>}
    </div>
  )
}
