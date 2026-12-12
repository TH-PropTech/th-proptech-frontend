import * as React from 'react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ContractItem } from '@/features/contracts'
import {
  contractToProperty,
  pickActiveContract,
  useTenantPortfolio,
} from './use-tenant-portfolio'

const contractsMock = vi.hoisted(() => ({ getMyContracts: vi.fn() }))
const paymentsMock = vi.hoisted(() => ({ getPaymentsByContract: vi.fn() }))

vi.mock('@/features/contracts', async importOriginal => ({
  ...(await importOriginal<typeof import('@/features/contracts')>()),
  getMyContracts: contractsMock.getMyContracts,
}))
vi.mock('@/features/payments/api/payments-api', () => paymentsMock)

const mockContractActive: ContractItem = {
  _id: 'ctr-123',
  contractCode: 'CTR-2026-0001',
  propertyId: 'prop-123',
  propertyTitle: 'Căn hộ Landmark 81 - Tầng 25',
  tenantId: 'tenant-1',
  landlordId: 'landlord-1',
  startDate: '2026-03-01',
  endDate: '2027-03-01',
  monthlyRent: 15_000_000,
  deposit: 30_000_000,
  paymentDay: 5,
  status: 'active',
  contractHash: '0xabc123',
  blockchainAddress: '0x123',
  signedByTenant: true,
  signedByLandlord: true,
}

const mockContractPending: ContractItem = {
  _id: 'ctr-456',
  contractCode: 'CTR-2026-0002',
  propertyId: 'prop-456',
  propertyTitle: 'Căn hộ Vinhomes Central Park',
  tenantId: 'tenant-1',
  landlordId: 'landlord-2',
  startDate: '2026-04-01',
  endDate: '2027-04-01',
  monthlyRent: 12_000_000,
  deposit: 24_000_000,
  paymentDay: 10,
  status: 'deposit-pending',
  contractHash: null,
  blockchainAddress: null,
  signedByTenant: false,
  signedByLandlord: false,
}

describe('useTenantPortfolio utilities', () => {
  it('contractToProperty maps contract to Property structure correctly', () => {
    const prop = contractToProperty(mockContractActive)
    expect(prop.id).toBe('prop-123')
    expect(prop.name).toBe('Căn hộ Landmark 81 - Tầng 25')
    expect(prop.code).toBe('CTR-2026-0001')
    expect(prop.price).toBe(15_000_000)
    expect(prop.status).toBe('Đang thuê')
    expect(prop.contractId).toBe('ctr-123')
  })

  it('contractToProperty maps pending contract status to Đang chờ cọc', () => {
    const prop = contractToProperty(mockContractPending)
    expect(prop.status).toBe('Đang chờ cọc')
  })

  it('pickActiveContract prioritizes active contracts over pending contracts', () => {
    const active = pickActiveContract([mockContractPending, mockContractActive])
    expect(active?._id).toBe('ctr-123')
  })

  it('pickActiveContract returns pending contract if no active contract exists', () => {
    const pending = pickActiveContract([mockContractPending])
    expect(pending?._id).toBe('ctr-456')
  })

  it('pickActiveContract returns null for empty list', () => {
    expect(pickActiveContract([])).toBeNull()
  })
})

describe('useTenantPortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('accessToken', 'token')
  })

  it('tải hợp đồng nhưng không gọi /payments theo từng hợp đồng', async () => {
    contractsMock.getMyContracts.mockResolvedValue([
      mockContractActive,
      mockContractPending,
    ])
    const { result } = renderHook(() => useTenantPortfolio(true), {
      wrapper: ({ children }: { children: React.ReactNode }) =>
        React.createElement(
          QueryClientProvider,
          {
            client: new QueryClient({
              defaultOptions: { queries: { retry: false } },
            }),
          },
          children
        ),
    })

    await waitFor(() => expect(result.current.contracts).toHaveLength(2))

    expect(result.current.contracts).toHaveLength(2)
    expect(result.current.properties).toHaveLength(2)
    expect(result.current.activeContract?._id).toBe('ctr-123')
    expect(paymentsMock.getPaymentsByContract).not.toHaveBeenCalled()
  })
})
