import { needsTenantAction } from '@/features/contracts'
import type { RentalApplicationItem } from '../api/rental-application-api'

export type ApplicationFilterStatus =
  | 'all'
  | 'pending'
  | 'accepted'
  | 'has-contract'
  | 'rejected'

export function parseApplicationFilter(
  value: string | null | undefined
): ApplicationFilterStatus {
  if (
    value === 'pending' ||
    value === 'accepted' ||
    value === 'has-contract' ||
    value === 'rejected'
  ) {
    return value
  }
  return 'all'
}

export function getApplicationContractId(
  app: Pick<RentalApplicationItem, 'contractId' | 'contractHandoff'>
): string | null {
  if (app.contractHandoff) {
    return app.contractHandoff.state === 'ready'
      ? app.contractHandoff.contractId
      : null
  }
  return app.contractId ?? null
}

export function isClosedContractStatus(
  status: string | null | undefined
): boolean {
  return (
    status === 'completed' || status === 'terminated' || status === 'cancelled'
  )
}

export function isOpenContractStatus(
  status: string | null | undefined
): boolean {
  return (
    status === 'draft' ||
    status === 'deposit-pending' ||
    status === 'deposit-paid' ||
    status === 'awaiting-signature' ||
    status === 'fully-signed-pending-deposit' ||
    status === 'active'
  )
}

export function isClosedApplication(app: RentalApplicationItem): boolean {
  if (app.status === 'rejected') return true
  return isClosedContractStatus(app.contractHandoff?.contractStatus)
}

function getSortPriority(
  app: RentalApplicationItem,
  role: 'tenant' | 'landlord'
): number {
  const contractId = getApplicationContractId(app)
  const contractStatus = app.contractHandoff?.contractStatus

  if (
    role === 'tenant' &&
    contractId &&
    needsTenantAction(contractStatus, app.contractHandoff?.signedByTenant)
  ) {
    return 0
  }

  if (
    contractId &&
    (isOpenContractStatus(contractStatus) ||
      (!contractStatus && app.status === 'accepted'))
  ) {
    return 1
  }

  return 2
}

export function sortApplications(
  items: RentalApplicationItem[],
  role: 'tenant' | 'landlord' = 'tenant'
): RentalApplicationItem[] {
  return [...items].sort((a, b) => {
    const priorityDiff = getSortPriority(a, role) - getSortPriority(b, role)
    if (priorityDiff !== 0) return priorityDiff
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  })
}

export function filterApplications(
  items: RentalApplicationItem[],
  filter: ApplicationFilterStatus
): RentalApplicationItem[] {
  if (filter === 'all') return items
  if (filter === 'has-contract') {
    return items.filter(app => Boolean(getApplicationContractId(app)))
  }
  return items.filter(app => app.status === filter)
}

export function countApplicationsByFilter(
  items: RentalApplicationItem[]
): Record<ApplicationFilterStatus, number> {
  return {
    all: items.length,
    pending: items.filter(app => app.status === 'pending').length,
    accepted: items.filter(app => app.status === 'accepted').length,
    'has-contract': items.filter(app => Boolean(getApplicationContractId(app)))
      .length,
    rejected: items.filter(app => app.status === 'rejected').length,
  }
}
