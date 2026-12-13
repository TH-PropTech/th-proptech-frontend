'use client'

import * as React from 'react'
import type { ApplicationFilterStatus } from '../lib/application-list-helpers'

export interface ApplicationStatusFilterProps {
  filter: ApplicationFilterStatus
  counts: {
    all: number
    pending: number
    accepted: number
    rejected: number
    'has-contract'?: number
  }
  onChange: (next: ApplicationFilterStatus) => void
}

const FILTER_LABELS: Array<{ key: ApplicationFilterStatus; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'accepted', label: 'Đã chấp thuận' },
  { key: 'has-contract', label: 'Có hợp đồng' },
  { key: 'rejected', label: 'Đã từ chối' },
]

export function ApplicationStatusFilter({
  filter,
  counts,
  onChange,
}: ApplicationStatusFilterProps): React.ReactElement {
  return (
    <div
      role="tablist"
      aria-label="Lọc hồ sơ"
      className="flex flex-wrap gap-2 border-b border-border pb-3"
    >
      {FILTER_LABELS.map(tab => {
        const isActive = filter === tab.key
        return (
          <button
            key={tab.key}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`inline-flex min-h-11 md:min-h-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-control text-on-control shadow-sm'
                : 'bg-surface-muted text-muted hover:bg-surface-raised hover:text-fg'
            }`}
            data-testid={`filter-tab-${tab.key}`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                isActive
                  ? 'bg-black/20 text-on-control'
                  : 'bg-border text-muted'
              }`}
            >
              {counts[tab.key] ?? 0}
            </span>
          </button>
        )
      })}
    </div>
  )
}
