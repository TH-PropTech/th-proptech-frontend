import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UseProfileReturn } from '../model/use-profile'
import { TabProgress } from './tab-progress'

const mockSearchParams = vi.hoisted(() => ({
  get: vi.fn<(key: string) => string | null>(() => null),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => mockSearchParams,
}))
vi.mock('@/features/move-out-settlement', () => ({
  MoveOutPanel: (props: {
    contractId: string
    role: string
    depositAmount: number
  }) => (
    <div data-testid="move-out-panel-stub">{`${props.contractId}|${props.role}|${props.depositAmount}`}</div>
  ),
}))

const makeProfile = (
  overrides: Record<string, unknown> = {}
): UseProfileReturn =>
  ({
    role: 'tenant',
    activePropertyId: 'p1',
    properties: [
      {
        id: 'p1',
        name: 'Căn A',
        code: 'C-1',
        status: 'Đang thuê',
        price: 10,
        contractId: 'c1',
      },
    ],
    activeProperty: {
      id: 'p1',
      name: 'Căn A',
      code: 'C-1',
      status: 'Đang thuê',
      price: 10,
      contractId: 'c1',
    },
    progressPercent: () => 100,
    depositPaid: true,
    contractSigned: true,
    firstMonthPaid: true,
    handoverSigned: true,
    leaseTerminated: false,
    appointments: [],
    portfolio: { isLive: false },
    tenantPortfolio: {
      isLive: true,
      isLoading: false,
      isError: false,
      contracts: [{ _id: 'c1', propertyId: 'p1', deposit: 9_000_000 }],
      activeContract: null,
    },
    setActiveTab: vi.fn(),
    ...overrides,
  }) as unknown as UseProfileReturn

describe('TabProgress move-out wiring', () => {
  it('mounts the real move-out flow once the lease is active and has no mock terminate button', () => {
    render(<TabProgress profile={makeProfile()} />)
    expect(screen.getByTestId('move-out-panel-stub').textContent).toBe(
      'c1|tenant|9000000'
    )
    expect(screen.queryByText(/Yêu cầu thanh lý hợp đồng/)).toBeNull()
    expect(screen.queryByText(/Xác nhận thanh lý/)).toBeNull()
  })

  it('does not mount the flow before the handover is signed', () => {
    render(<TabProgress profile={makeProfile({ handoverSigned: false })} />)
    expect(screen.queryByTestId('move-out-panel-stub')).toBeNull()
  })

  it('keeps the flow visible after the lease ended, with plain wording and no banned terms', () => {
    render(<TabProgress profile={makeProfile({ leaseTerminated: true })} />)
    expect(screen.getByTestId('move-out-panel-stub')).toBeDefined()
    expect(screen.getByText('Hợp đồng thuê nhà đã kết thúc')).toBeDefined()
    expect(document.body.textContent ?? '').not.toMatch(/escrow|ký quỹ/i)
  })

  it('hides the flow when the property has no real contract (demo data)', () => {
    render(
      <TabProgress
        profile={makeProfile({
          tenantPortfolio: {
            isLive: true,
            isLoading: false,
            isError: false,
            contracts: [],
            activeContract: null,
          },
          activeProperty: {
            id: 'p1',
            name: 'Căn A',
            code: 'C-1',
            status: 'Đang thuê',
            price: 10,
          },
        })}
      />
    )
    expect(screen.queryByTestId('move-out-panel-stub')).toBeNull()
  })
})

describe('TabProgress contract selection, amounts, and role filtering', () => {
  afterEach(() => {
    localStorage.clear()
    mockSearchParams.get.mockReturnValue(null)
  })

  it('supports two contracts sharing the same propertyId and preselects via ?contractId=', () => {
    mockSearchParams.get.mockImplementation(k =>
      k === 'contractId' ? 'c2' : null
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <TabProgress
        profile={makeProfile({
          properties: [
            {
              id: 'p1',
              name: 'Căn A',
              code: 'HD-1',
              status: 'Trống',
              price: 10_000_000,
              contractId: 'c1',
            },
            {
              id: 'p1',
              name: 'Căn A',
              code: 'HD-2',
              status: 'Đang thuê',
              price: 12_000_000,
              contractId: 'c2',
            },
          ],
          tenantPortfolio: {
            isLive: true,
            isLoading: false,
            isError: false,
            contracts: [
              {
                _id: 'c1',
                contractCode: 'HD-1',
                propertyId: 'p1',
                propertyTitle: 'Căn A',
                tenantId: 't1',
                landlordId: 'l1',
                status: 'terminated',
                deposit: 10_000_000,
                monthlyRent: 10_000_000,
              },
              {
                _id: 'c2',
                contractCode: 'HD-2',
                propertyId: 'p1',
                propertyTitle: 'Căn A',
                tenantId: 't1',
                landlordId: 'l1',
                status: 'active',
                deposit: 12_000_000,
                monthlyRent: 12_000_000,
              },
            ],
            activeContract: null,
          },
        })}
      />
    )

    expect(screen.getByText('Hợp đồng: HD-2')).toBeInTheDocument()
    const duplicateKeyCalls = errorSpy.mock.calls.filter(args =>
      String(args[0]).includes('Encountered two children with the same key')
    )
    expect(duplicateKeyCalls).toHaveLength(0)
    errorSpy.mockRestore()
  })

  it('shows "—" instead of hardcoded 18.000.000 when deposit is missing', () => {
    render(
      <TabProgress
        profile={makeProfile({
          depositPaid: false,
          handoverSigned: false,
          activeProperty: {
            id: 'p1',
            name: 'Căn A',
            code: 'C-1',
            status: 'Đang chờ cọc',
            price: 0,
            contractId: 'c1',
          },
          tenantPortfolio: {
            isLive: true,
            isLoading: false,
            isError: false,
            contracts: [
              {
                _id: 'c1',
                contractCode: 'C-1',
                propertyId: 'p1',
                deposit: null,
                monthlyRent: null,
              },
            ],
            activeContract: null,
          },
        })}
      />
    )

    expect(screen.getByText('Thanh toán cọc —')).toBeInTheDocument()
    expect(document.body.textContent ?? '').not.toContain('18.000.000')
  })

  it('excludes contracts where current user is landlord when viewing in tenant role', () => {
    localStorage.setItem('user', JSON.stringify({ _id: 'me-user' }))
    render(
      <TabProgress
        profile={makeProfile({
          role: 'tenant',
          tenantPortfolio: {
            isLive: true,
            isLoading: false,
            isError: false,
            contracts: [
              {
                _id: 'c-landlord-only',
                contractCode: 'HD-L1',
                propertyId: 'p1',
                tenantId: 'other-tenant',
                landlordId: 'me-user',
                status: 'active',
                deposit: 5_000_000,
              },
            ],
            activeContract: null,
          },
        })}
      />
    )

    expect(
      screen.getByText('Bạn chưa có hợp đồng thuê nào đang hoạt động')
    ).toBeInTheDocument()
    expect(screen.queryByText('Hợp đồng: HD-L1')).toBeNull()
  })
})
