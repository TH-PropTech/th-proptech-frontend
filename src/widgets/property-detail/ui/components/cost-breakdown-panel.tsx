'use client'

import * as React from 'react'
import type { ApartmentItem } from '@/entities/properties'
import {
  buildEstimatedCost,
  buildPackageCost,
  type CostSegment,
  type InitialCost,
} from '../../lib/initial-cost'

interface CostBreakdownPanelProps {
  property: ApartmentItem
  /** Giá thuê/tháng (VND) từ tin đăng, dùng khi tin không có gói thuê. */
  monthlyRent: number
  formatCurrency: (val: number) => string
}

const SEGMENT_COLOR: Record<CostSegment['key'], string> = {
  holding: 'bg-warning',
  security: 'bg-primary',
  deposit: 'bg-primary',
  prepaid: 'bg-success',
}

export function CostBreakdownPanel({
  property,
  monthlyRent,
  formatCurrency,
}: CostBreakdownPanelProps): React.ReactElement {
  const packages = React.useMemo(
    () =>
      (property.rentalPackages ?? [])
        .filter(pkg => pkg.status === 'active')
        .sort((a, b) => a.durationMonths - b.durationMonths),
    [property.rentalPackages]
  )
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const selected =
    packages.find(pkg => pkg.packageId === selectedId) ?? packages[0] ?? null

  const cost: InitialCost = selected
    ? buildPackageCost(selected)
    : buildEstimatedCost(monthlyRent)

  return (
    <div className="space-y-3 rounded-3xl border border-border bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 text-left">
        <div className="min-w-0 space-y-0.5">
          <h3 className="flex items-center gap-2 font-marketing text-lg font-bold text-fg">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Tiền cần chuẩn bị khi thuê
          </h3>
          <p className="font-body text-xs font-medium text-muted-foreground">
            {cost.estimated
              ? 'Ước tính từ giá niêm yết vì tin chưa có gói thuê.'
              : 'Theo gói thuê đã chọn. Tiền cọc được hoàn lại khi kết thúc hợp đồng theo điều khoản.'}
          </p>
        </div>
        {packages.length > 1 && (
          <div
            role="radiogroup"
            aria-label="Chọn gói thuê"
            className="flex flex-wrap gap-1.5"
          >
            {packages.map(pkg => {
              const active = pkg.packageId === selected?.packageId
              return (
                <button
                  key={pkg.packageId}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(pkg.packageId)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-white text-fg hover:border-primary/50'
                  }`}
                >
                  {pkg.durationMonths} tháng
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-surface-muted/20 p-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full border border-border bg-white">
          {cost.segments.map(segment => (
            <div
              key={segment.key}
              style={{ width: `${(segment.amount / cost.total) * 100}%` }}
              className={`h-full ${SEGMENT_COLOR[segment.key]}`}
            />
          ))}
        </div>

        <ul className="space-y-1.5 text-left">
          {cost.segments.map(segment => (
            <li
              key={segment.key}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2 text-fg">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${SEGMENT_COLOR[segment.key]}`}
                />
                <span className="truncate font-medium">{segment.label}</span>
                <span className="text-xs text-muted-foreground">
                  {Math.round((segment.amount / cost.total) * 100)}%
                </span>
              </span>
              <span className="font-mono font-bold text-fg">
                {formatCurrency(segment.amount)}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-left">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Tổng cần chuẩn bị
          </span>
          <span className="font-display text-2xl font-black text-primary">
            {formatCurrency(cost.total)}
          </span>
        </div>
      </div>
    </div>
  )
}
