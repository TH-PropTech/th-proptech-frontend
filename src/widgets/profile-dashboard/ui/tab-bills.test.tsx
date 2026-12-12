import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import type { UseProfileReturn } from '../model/use-profile'
import { TabBills } from './tab-bills'

vi.mock('./landlord-wallet', () => ({
  LandlordWallet: () => <div />,
}))
vi.mock('./landlord-payout-history', () => ({
  LandlordPayoutHistory: () => <div />,
}))
const push = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))
vi.mock('./components/landlord-bills-chart', () => ({
  LandlordBillsChart: () => <div />,
}))
vi.mock('./components/landlord-revenue-chart', () => ({
  LandlordRevenueChart: () => <div />,
}))

describe('TabBills', () => {
  it('renders empty bills state with friendly message when tenant has no bills', () => {
    const profile = {
      role: 'tenant',
      bills: [],
      handleCopyText: vi.fn(),
      portfolio: {
        isLive: true,
        isLoading: false,
        isError: false,
        status: 'ready',
        retry: vi.fn(),
        properties: [],
        contractByProperty: {},
      },
    } as unknown as UseProfileReturn

    render(
      <QueryClientProvider client={new QueryClient()}>
        <TabBills profile={profile} />
      </QueryClientProvider>
    )

    expect(screen.getByText('Chưa có hóa đơn nào phát sinh')).toBeDefined()
  })

  it('renders list of bills when bills exist', () => {
    const profile = {
      role: 'tenant',
      bills: [
        {
          id: 'BILL-RENT-001',
          title: 'Tiền thuê nhà tháng 11',
          dueDate: '2026-11-05',
          amount: 15000000,
          status: 'paid',
          txHash: '0x12345678abcdef',
        },
      ],
      handleCopyText: vi.fn(),
      portfolio: {
        isLive: true,
        isLoading: false,
        isError: false,
        status: 'ready',
        retry: vi.fn(),
        properties: [],
        contractByProperty: {},
      },
    } as unknown as UseProfileReturn

    render(
      <QueryClientProvider client={new QueryClient()}>
        <TabBills profile={profile} />
      </QueryClientProvider>
    )

    expect(screen.getByText('Tiền thuê nhà tháng 11')).toBeDefined()
    expect(screen.getAllByText('15.000.000 ₫').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Đã thanh toán').length).toBeGreaterThan(0)
  })

  const tenantProfile = (bills: unknown[]): UseProfileReturn =>
    ({
      role: 'tenant',
      bills,
      handleCopyText: vi.fn(),
      portfolio: {
        isLive: true,
        isLoading: false,
        isError: false,
        status: 'ready',
        retry: vi.fn(),
        properties: [],
        contractByProperty: {},
      },
    }) as unknown as UseProfileReturn

  const renderTab = (profile: UseProfileReturn) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TabBills profile={profile} />
      </QueryClientProvider>
    )

  it('shows summary of unpaid bills and a Thanh toán button linking to the contract', () => {
    renderTab(
      tenantProfile([
        {
          id: 'PAY-rent-1',
          title: 'Tiền thuê tháng 3',
          dueDate: '2026-03-05',
          amount: 15000000,
          status: 'unpaid',
          contractId: 'abc',
        },
      ])
    )

    expect(screen.getByText('Cần thanh toán')).toBeDefined()
    expect(screen.getByText(/1 hóa đơn/)).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Thanh toán' }))
    expect(push).toHaveBeenCalledWith('/contracts/abc')
  })

  it('does not show a pay button for paid bills or a fake PDF export', () => {
    renderTab(
      tenantProfile([
        {
          id: 'b1',
          title: 'Tiền cọc',
          dueDate: '2026-03-01',
          amount: 1000,
          status: 'paid',
          contractId: 'abc',
        },
      ])
    )

    expect(screen.queryByRole('button', { name: 'Thanh toán' })).toBeNull()
    expect(screen.queryByText(/Xuất biên lai PDF/)).toBeNull()
  })

  it('lists unpaid bills before paid ones', () => {
    renderTab(
      tenantProfile([
        {
          id: 'p',
          title: 'Hóa đơn đã trả',
          dueDate: '2026-01-01',
          amount: 1,
          status: 'paid',
        },
        {
          id: 'u',
          title: 'Hóa đơn chưa trả',
          dueDate: '2026-03-01',
          amount: 2,
          status: 'unpaid',
        },
      ])
    )

    const rows = screen.getAllByRole('row').map(r => r.textContent ?? '')
    const unpaidIdx = rows.findIndex(t => t.includes('Hóa đơn chưa trả'))
    const paidIdx = rows.findIndex(t => t.includes('Hóa đơn đã trả'))
    expect(unpaidIdx).toBeGreaterThan(0)
    expect(unpaidIdx).toBeLessThan(paidIdx)
  })

  it('shows the contract code once and opens a receipt dialog for paid bills', () => {
    const handleCopyText = vi.fn()
    const profile = {
      ...tenantProfile([
        {
          id: 'p1',
          title: 'Tiền cọc',
          dueDate: '2026-03-01',
          amount: 1000,
          status: 'paid',
          contractCode: 'HD-APP-123456',
          txHash: '0xabcdef0123456789',
        },
        {
          id: 'u1',
          title: 'Tiền thuê tháng 3',
          dueDate: '2099-03-01',
          amount: 2000,
          status: 'unpaid',
          contractCode: 'HD-APP-123456',
          contractId: 'abc',
        },
      ]),
      handleCopyText,
    } as unknown as UseProfileReturn
    renderTab(profile)

    expect(screen.getAllByText('HD-APP-123456')).toHaveLength(1)
    expect(screen.queryByText('Mã tham chiếu')).toBeNull()
    expect(screen.queryByText('0xabcdef0123456789')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Biên nhận' }))
    expect(screen.getByText('Biên nhận thanh toán')).toBeDefined()
    expect(screen.getByText('0xabcdef0123456789')).toBeDefined()

    fireEvent.click(
      screen.getByRole('button', { name: 'Sao chép mã xác thực giao dịch' })
    )
    expect(handleCopyText).toHaveBeenCalledWith('0xabcdef0123456789')
  })

  it('does not offer a receipt for paid bills without a transaction hash', () => {
    renderTab(
      tenantProfile([
        {
          id: 'p2',
          title: 'Tiền thuê',
          dueDate: '2026-03-01',
          amount: 1,
          status: 'paid',
        },
      ])
    )
    expect(screen.queryByRole('button', { name: 'Biên nhận' })).toBeNull()
  })

  describe('nhiều hợp đồng', () => {
    const mk = (extra: Record<string, unknown> = {}) =>
      ({
        role: 'tenant',
        bills: [
          {
            id: 'a',
            title: 'Tiền thuê A',
            dueDate: '2026-03-05',
            amount: 10000000,
            status: 'unpaid',
            contractId: 'cA',
            contractCode: 'HD-A',
            propertyName: 'Căn Alpha',
          },
          {
            id: 'b',
            title: 'Tiền thuê B',
            dueDate: '2026-03-01',
            amount: 6000000,
            status: 'unpaid',
            contractId: 'cB',
            contractCode: 'HD-B',
            propertyName: 'Căn Beta',
          },
        ],
        handleCopyText: vi.fn(),
        portfolio: {
          isLive: true,
          isLoading: false,
          isError: false,
          status: 'ready',
          retry: vi.fn(),
          properties: [],
          contractByProperty: {},
        },
        ...extra,
      }) as unknown as UseProfileReturn
    const renderTab = (p: UseProfileReturn) =>
      render(
        <QueryClientProvider client={new QueryClient()}>
          <TabBills profile={p} />
        </QueryClientProvider>
      )

    it('gộp tổng, hiện tên căn, ẩn mã hợp đồng khi xem tất cả', () => {
      renderTab(mk())
      expect(screen.getByText('16.000.000 ₫')).toBeDefined()
      expect(screen.getByText(/Tổng của tất cả 2 căn/)).toBeDefined()
      expect(screen.getAllByText('Căn Alpha').length).toBeGreaterThan(0)
      expect(screen.queryByLabelText('Sao chép mã hợp đồng')).toBeNull()
    })

    it('lọc một căn: tổng theo căn, hiện mã hợp đồng, nút Thanh toán đúng căn', () => {
      renderTab(mk())
      fireEvent.click(screen.getByRole('tab', { name: 'Căn Beta' }))
      expect(screen.getAllByText('6.000.000 ₫').length).toBeGreaterThan(1)
      expect(screen.queryByText('Tiền thuê A')).toBeNull()
      expect(screen.getByText('HD-B')).toBeDefined()
      fireEvent.click(screen.getByRole('button', { name: 'Thanh toán' }))
      expect(push).toHaveBeenCalledWith('/contracts/cB')
    })

    it('không có chip lọc khi chỉ một hợp đồng', () => {
      const p = mk()
      p.bills = p.bills.slice(0, 1)
      renderTab(p)
      expect(screen.queryByRole('tab', { name: 'Tất cả' })).toBeNull()
    })

    it('báo căn không tải được kèm nút thử lại', () => {
      const retryBills = vi.fn()
      renderTab(
        mk({
          retryBills,
          billsFailedContracts: [{ id: 'cC', name: 'Căn Gamma' }],
        })
      )
      expect(screen.getByText(/Không tải được hóa đơn của/)).toBeDefined()
      expect(screen.getByText(/Chưa gồm Căn Gamma/)).toBeDefined()
      fireEvent.click(screen.getByRole('button', { name: /Thử lại/ }))
      expect(retryBills).toHaveBeenCalled()
    })
  })
})
