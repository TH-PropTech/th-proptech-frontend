'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { Eye } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { ContractStatusBadge, type ContractItem } from '@/features/contracts'

export type ContractWithOptionalAppId = ContractItem & {
  rentalApplicationId?: string | null
}

export function readCurrentUserId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    const parsed = JSON.parse(raw) as { _id?: string; id?: string }
    return parsed._id ?? parsed.id ?? null
  } catch {
    return null
  }
}

export function filterOtherContracts(
  contracts: ContractWithOptionalAppId[],
  role: 'tenant' | 'landlord',
  currentUserId: string | null
): ContractWithOptionalAppId[] {
  return contracts.filter(c => {
    if (c.rentalApplicationId) return false
    if (!currentUserId) return true
    return role === 'tenant'
      ? c.tenantId === currentUserId
      : c.landlordId === currentUserId
  })
}

export interface OtherContractsSectionProps {
  contracts: ContractWithOptionalAppId[]
}

export function OtherContractsSection({
  contracts,
}: OtherContractsSectionProps): React.ReactElement | null {
  if (contracts.length === 0) return null

  return (
    <section
      data-testid="other-contracts-section"
      className="space-y-3 pt-2"
      aria-label="Hợp đồng khác"
    >
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
        Hợp đồng khác
      </h3>
      <div className="space-y-2.5">
        {contracts.map(contract => (
          <div
            key={contract._id}
            data-testid={`other-contract-item-${contract._id}`}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm md:flex-row md:items-center"
          >
            <div className="min-w-0 space-y-1">
              <p className="truncate font-semibold text-sm text-fg">
                {contract.propertyTitle || 'Chưa cập nhật'}
              </p>
              <p className="font-mono text-xs text-muted">
                {contract.contractCode}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ContractStatusBadge status={contract.status} />
              <Button
                asChild
                size="sm"
                variant="outline"
                className="min-h-11 md:min-h-0 whitespace-nowrap shrink-0 border-border text-xs"
              >
                <Link href={`/contracts/${contract._id}` as Route}>
                  <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Xem hợp đồng</span>
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
