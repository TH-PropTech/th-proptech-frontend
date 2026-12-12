'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getMyContracts,
  type ContractItem,
  type ContractStatus,
} from '@/features/contracts'
import type { Property, ProfileDataStatus } from './types'

export interface TenantPortfolio {
  contracts: ContractItem[]
  activeContract: ContractItem | null
  properties: Property[]
  isLive: boolean
  isLoading: boolean
  isError: boolean
  status: ProfileDataStatus
  retry: () => void
}

const NOOP_RETRY = () => {}

const EMPTY_PORTFOLIO: TenantPortfolio = {
  contracts: [],
  activeContract: null,
  properties: [],
  isLive: false,
  isLoading: false,
  isError: false,
  status: 'ready',
  retry: NOOP_RETRY,
}

function mapContractStatus(status: ContractStatus): Property['status'] {
  if (status === 'active') return 'Đang thuê'
  if (
    [
      'draft',
      'deposit-pending',
      'deposit-paid',
      'awaiting-signature',
      'fully-signed-pending-deposit',
    ].includes(status)
  ) {
    return 'Đang chờ cọc'
  }
  return 'Trống'
}

export function contractName(c: ContractItem): string {
  return c.propertyTitle || `Căn hộ ${c.contractCode}`
}

export function contractToProperty(c: ContractItem): Property {
  return {
    id: c.propertyId || c._id,
    name: contractName(c),
    code: c.contractCode,
    price: c.monthlyRent,
    contractId: c._id,
    status: mapContractStatus(c.status),
  }
}

export function pickActiveContract(
  contracts: ContractItem[]
): ContractItem | null {
  if (!contracts || contracts.length === 0) return null
  const active = contracts.find(c => c.status === 'active')
  if (active) return active

  const pending = contracts.find(c =>
    [
      'fully-signed-pending-deposit',
      'deposit-paid',
      'awaiting-signature',
      'deposit-pending',
      'draft',
    ].includes(c.status)
  )
  if (pending) return pending

  return contracts[0] || null
}

export function useTenantPortfolio(enabled: boolean): TenantPortfolio {
  const [hasToken, setHasToken] = React.useState(false)

  React.useEffect(() => {
    const timer = setTimeout(
      () => setHasToken(!!localStorage.getItem('accessToken')),
      0
    )
    return () => clearTimeout(timer)
  }, [])

  const live = enabled && hasToken

  const {
    data: contractsData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['my-contracts'],
    queryFn: getMyContracts,
    enabled: live,
    retry: 1,
  })

  const retry = React.useCallback(() => {
    void refetch()
  }, [refetch])

  return React.useMemo(() => {
    if (!live) {
      return EMPTY_PORTFOLIO
    }

    const status: ProfileDataStatus = isLoading
      ? 'loading'
      : isError
        ? 'error'
        : 'ready'

    if (isLoading || isError || !contractsData) {
      return {
        ...EMPTY_PORTFOLIO,
        isLive: true,
        isLoading,
        isError,
        status,
        retry,
      }
    }

    const contracts = contractsData
    const activeContract = pickActiveContract(contracts)
    const properties = contracts.map(contractToProperty)

    return {
      contracts,
      activeContract,
      properties,
      isLive: true,
      isLoading: false,
      isError: false,
      status: 'ready',
      retry,
    }
  }, [live, contractsData, isLoading, isError, retry])
}
