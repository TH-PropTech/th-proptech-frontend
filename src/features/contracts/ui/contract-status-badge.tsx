import * as React from 'react'
import { Badge } from '@/shared/ui/badge'
import { cn } from '@/shared/lib/utils'
import {
  getContractStatusMeta,
  humanizeCode,
  type ContractStatusTone,
} from '../lib/contract-labels'

const TONE_CLASSES: Record<ContractStatusTone, string> = {
  success: 'bg-success-soft text-success-strong border-success/30',
  warning: 'bg-warning-soft text-warning-strong border-warning/30',
  danger: 'bg-danger-soft text-danger-strong border-danger/30',
  neutral: 'bg-surface-muted text-fg border-border',
  'neutral-muted': 'bg-surface-muted text-muted border-border',
}

export interface ContractStatusBadgeProps {
  status: string | null | undefined
  className?: string
}

export function ContractStatusBadge({
  status,
  className,
}: ContractStatusBadgeProps): React.ReactElement | null {
  if (!status) return null
  const meta = getContractStatusMeta(status)
  const label = meta?.label ?? humanizeCode(status)
  const toneClass = meta ? TONE_CLASSES[meta.tone] : TONE_CLASSES.neutral

  return (
    <Badge
      variant="outline"
      className={cn(
        'whitespace-nowrap shrink-0 text-[11px] font-semibold',
        toneClass,
        className
      )}
    >
      {label}
    </Badge>
  )
}
