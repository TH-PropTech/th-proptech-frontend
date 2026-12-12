'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getMyContracts,
  type ContractItem,
  type ContractStatus,
} from '@/features/contracts'
import {
  getPaymentsByContract,
  type PaymentItem,
  type PaymentType,
} from '@/features/payments/api/payments-api'
import type { Property, RentalBill, ProfileDataStatus } from './types'

export interface TenantPortfolio {
  contracts: ContractItem[]
  activeContract: ContractItem | null
  properties: Property[]
  bills: RentalBill[]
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
  bills: [],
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

export function contractToProperty(c: ContractItem): Property {
  return {
    id: c.propertyId || c._id,
    name: c.propertyTitle || `Căn hộ ${c.contractCode}`,
    code: c.contractCode,
    price: c.monthlyRent,
    contractId: c._id,
    status: mapContractStatus(c.status),
  }
}

export function contractToBills(c: ContractItem): RentalBill[] {
  const bills: RentalBill[] = []

  const depositPaid = [
    'deposit-paid',
    'awaiting-signature',
    'active',
    'completed',
    'terminated',
  ].includes(c.status)

  bills.push({
    id: `BILL-DEP-${c.contractCode}`,
    title: 'Tiền đặt cọc giữ chỗ căn hộ',
    dueDate: c.startDate || new Date().toISOString().split('T')[0] || '',
    amount: c.deposit,
    status: depositPaid ? 'paid' : 'unpaid',
    contractCode: c.contractCode,
    contractId: c._id,
    ...(c.contractHash ? { txHash: c.contractHash } : {}),
  })

  if (['active', 'completed', 'terminated'].includes(c.status)) {
    const paymentDay = c.paymentDay || 1
    bills.push({
      id: `BILL-RENT-${c.contractCode}`,
      title: 'Tiền thuê nhà định kỳ',
      dueDate: `Ngày ${paymentDay} hàng tháng`,
      amount: c.monthlyRent,
      status: 'paid',
      contractCode: c.contractCode,
      contractId: c._id,
      ...(c.contractHash ? { txHash: c.contractHash } : {}),
    })
  }

  return bills
}

const PAYMENT_TITLES: Record<PaymentType, string> = {
  deposit: 'Tiền đặt cọc giữ chỗ căn hộ',
  rent: 'Tiền thuê nhà định kỳ',
  penalty: 'Lãi chậm trả tiền thuê',
  'deposit-topup': 'Bổ sung tiền đặt cọc',
  'platform-fee': 'Phí dịch vụ nền tảng',
}

/** Hóa đơn thật từ `/payments?contractId=`; `waived` (được miễn) không tính là khoản phải trả. */
export function paymentsToBills(
  payments: PaymentItem[],
  contractCode: string,
  contractId?: string
): RentalBill[] {
  return payments
    .filter(p => p.status !== 'waived')
    .map(p => ({
      id: `PAY-${p.type}-${p._id}`,
      title: p.description || PAYMENT_TITLES[p.type],
      dueDate: p.dueDate,
      amount: p.amount,
      status: p.status === 'paid' ? ('paid' as const) : ('unpaid' as const),
      contractCode,
      ...(contractId ? { contractId } : {}),
      ...(p.txHash ? { txHash: p.txHash } : {}),
    }))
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

  const activeContractId = contractsData
    ? (pickActiveContract(contractsData)?._id ?? null)
    : null
  const { data: paymentsData } = useQuery({
    queryKey: ['contract-payments', activeContractId],
    queryFn: () => getPaymentsByContract(activeContractId as string),
    enabled: live && activeContractId !== null,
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
    // Ưu tiên hóa đơn thật; chưa có hóa đơn nào thì suy từ hợp đồng.
    const bills = !activeContract
      ? []
      : paymentsData && paymentsData.length > 0
        ? paymentsToBills(
            paymentsData,
            activeContract.contractCode,
            activeContract._id
          )
        : contractToBills(activeContract)

    return {
      contracts,
      activeContract,
      properties,
      bills,
      isLive: true,
      isLoading: false,
      isError: false,
      status: 'ready',
      retry,
    }
  }, [live, contractsData, paymentsData, isLoading, isError, retry])
}
