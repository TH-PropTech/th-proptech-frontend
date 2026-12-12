'use client'

import * as React from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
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
  /** Hợp đồng không tải được hóa đơn (các hợp đồng còn lại vẫn hiển thị). */
  failedBillContracts: { id: string; name: string }[]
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
  failedBillContracts: [],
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
    propertyName: contractName(c),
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
      propertyName: contractName(c),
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
  contractId?: string,
  propertyName?: string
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
      ...(propertyName ? { propertyName } : {}),
      ...(p.txHash ? { txHash: p.txHash } : {}),
    }))
}

/** Hợp đồng đã hủy không tính vào hóa đơn, trừ khi người thuê chỉ có hợp đồng đã hủy. */
export function contractsForBills(contracts: ContractItem[]): ContractItem[] {
  const live = contracts.filter(c => c.status !== 'cancelled')
  return live.length > 0 ? live : contracts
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

  const billContracts = React.useMemo(
    () => (contractsData ? contractsForBills(contractsData) : []),
    [contractsData]
  )
  // shortcut: một request/hợp đồng, đủ cho vài căn; >10 hợp đồng thì cần endpoint gộp theo người thuê.
  const paymentQueries = useQueries({
    queries: billContracts.map(c => ({
      queryKey: ['contract-payments', c._id],
      queryFn: () => getPaymentsByContract(c._id),
      enabled: live && c.status !== 'draft',
    })),
  })

  const retry = React.useCallback(() => {
    void refetch()
    paymentQueries.forEach(q => {
      if (q.isError) void q.refetch()
    })
  }, [refetch, paymentQueries])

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
    const failedBillContracts: { id: string; name: string }[] = []
    const bills = billContracts.flatMap((c, i) => {
      const q = paymentQueries[i]
      if (q?.isError) {
        failedBillContracts.push({ id: c._id, name: contractName(c) })
        return []
      }
      // Ưu tiên hóa đơn thật; chưa có hóa đơn nào thì suy từ hợp đồng.
      return q?.data && q.data.length > 0
        ? paymentsToBills(q.data, c.contractCode, c._id, contractName(c))
        : contractToBills(c)
    })

    return {
      contracts,
      activeContract,
      properties,
      bills,
      failedBillContracts,
      isLive: true,
      isLoading: false,
      isError: false,
      status: 'ready',
      retry,
    }
  }, [
    live,
    contractsData,
    billContracts,
    paymentQueries,
    isLoading,
    isError,
    retry,
  ])
}
