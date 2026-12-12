import * as React from 'react'
import { Badge } from '@/shared/ui/badge'
import { isBillOverdue } from '../../model/bills-summary'
import type { RentalBill } from '../../model/types'

type BillState = 'paid' | 'unpaid' | 'overdue'

// Nền nhạt + chữ đậm (fg): giữ tương phản AA; trạng thái luôn có chữ nên màu không là tín hiệu duy nhất.
const STATE_STYLE: Record<BillState, { label: string; box: string }> = {
  paid: {
    label: 'Đã thanh toán',
    box: 'border-success/30 bg-success-soft',
  },
  unpaid: {
    label: 'Chưa thanh toán',
    box: 'border-warning/40 bg-warning-soft',
  },
  overdue: {
    label: 'Quá hạn thanh toán',
    box: 'border-danger/30 bg-danger-soft',
  },
}

export function billState(bill: RentalBill): BillState {
  if (bill.status === 'paid') return 'paid'
  return isBillOverdue(bill) ? 'overdue' : 'unpaid'
}

export function BillStatusBadge({
  bill,
}: {
  bill: RentalBill
}): React.ReactElement {
  const style = STATE_STYLE[billState(bill)]
  return (
    <Badge
      variant="outline"
      className={`px-2.5 py-1 font-medium text-fg whitespace-nowrap ${style.box}`}
    >
      {style.label}
    </Badge>
  )
}
