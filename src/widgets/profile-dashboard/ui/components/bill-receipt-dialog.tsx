'use client'

import * as React from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import type { RentalBill } from '../../model/types'

interface BillReceiptDialogProps {
  bill: RentalBill | null
  onClose: () => void
  onCopy: (text: string) => void
}

function CodeRow({
  label,
  value,
  onCopy,
}: {
  label: string
  value: string
  onCopy: (text: string) => void
}): React.ReactElement {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
        {label}
      </p>
      <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-muted/40 p-3">
        <span className="min-w-0 flex-1 break-all font-mono text-xs tabular-nums text-fg select-all">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onCopy(value)}
          className="shrink-0 rounded-md p-1.5 text-muted transition-colors hover:text-primary"
          aria-label={`Sao chép ${label.toLowerCase()}`}
        >
          <Copy className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

/** Biên nhận của hóa đơn đã thanh toán: mã xác thực đầy đủ để sao chép/đối chiếu. */
export function BillReceiptDialog({
  bill,
  onClose,
  onCopy,
}: BillReceiptDialogProps): React.ReactElement {
  return (
    <Dialog open={bill !== null} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {bill && (
          <>
            <DialogHeader>
              <DialogTitle>Biên nhận thanh toán</DialogTitle>
              <DialogDescription>
                {bill.title} • {bill.amount.toLocaleString('vi-VN')} ₫
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {bill.txHash && (
                <CodeRow
                  label="Mã xác thực giao dịch"
                  value={bill.txHash}
                  onCopy={onCopy}
                />
              )}
              {bill.contractCode && (
                <CodeRow
                  label="Mã hợp đồng"
                  value={bill.contractCode}
                  onCopy={onCopy}
                />
              )}
              <div className="flex justify-end">
                <Button type="button" variant="secondary" onClick={onClose}>
                  Đóng
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
