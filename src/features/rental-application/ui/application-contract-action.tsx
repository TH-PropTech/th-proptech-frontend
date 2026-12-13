'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { ArrowRight, CreditCard, Eye, FileSignature } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { ContractStatusBadge } from '@/features/contracts'
import type { RentalApplicationItem } from '../api/rental-application-api'

export interface ApplicationContractActionProps {
  application: Pick<
    RentalApplicationItem,
    '_id' | 'contractId' | 'contractHandoff'
  >
  role: 'tenant' | 'landlord'
}

export function resolveApplicationContractAction(
  application: Pick<
    RentalApplicationItem,
    '_id' | 'contractId' | 'contractHandoff'
  >,
  role: 'tenant' | 'landlord'
): {
  contractId: string
  href: string
  contractStatus: string | null
  label: string
  isPrimary: boolean
} | null {
  const handoff = application.contractHandoff
  const contractId = handoff
    ? handoff.state === 'ready'
      ? handoff.contractId
      : null
    : (application.contractId ?? null)

  if (!contractId) return null

  const href = handoff?.href ?? `/contracts/${contractId}`
  const contractStatus = handoff?.contractStatus ?? null
  const signedByTenant = handoff?.signedByTenant

  if (
    role === 'tenant' &&
    contractStatus === 'awaiting-signature' &&
    signedByTenant !== true
  ) {
    return {
      contractId,
      href,
      contractStatus,
      label: 'Ký hợp đồng',
      isPrimary: true,
    }
  }

  if (role === 'tenant' && contractStatus === 'fully-signed-pending-deposit') {
    return {
      contractId,
      href,
      contractStatus,
      label: 'Thanh toán cọc',
      isPrimary: true,
    }
  }

  return {
    contractId,
    href,
    contractStatus,
    label: 'Xem hợp đồng',
    isPrimary: false,
  }
}

export function ApplicationContractAction({
  application,
  role,
}: ApplicationContractActionProps): React.ReactElement | null {
  const action = resolveApplicationContractAction(application, role)
  if (!action) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ContractStatusBadge status={action.contractStatus} />
      <Button
        asChild
        size="sm"
        variant={action.isPrimary ? 'default' : 'outline'}
        className={
          action.isPrimary
            ? 'min-h-11 md:min-h-0 whitespace-nowrap shrink-0 shadow-sm'
            : 'min-h-11 md:min-h-0 whitespace-nowrap shrink-0 border-border text-xs'
        }
      >
        <Link href={action.href as Route}>
          {action.label === 'Ký hợp đồng' ? (
            <FileSignature aria-hidden="true" className="h-4 w-4" />
          ) : action.label === 'Thanh toán cọc' ? (
            <CreditCard aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          <span>{action.label}</span>
          {action.isPrimary ? (
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          ) : null}
        </Link>
      </Button>
    </div>
  )
}
