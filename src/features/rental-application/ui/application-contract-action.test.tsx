import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ApplicationContractAction } from './application-contract-action'

describe('ApplicationContractAction', () => {
  it('renders nothing when there is no contractId', () => {
    const { container } = render(
      <ApplicationContractAction
        application={{ _id: 'app-1', contractId: null }}
        role="tenant"
      />
    )
    expect(container.firstChild).toBeNull()
  })

  it('shows "Ký hợp đồng" primary button for tenant when awaiting-signature and unsigned', () => {
    render(
      <ApplicationContractAction
        application={{
          _id: 'app-1',
          contractId: 'c-1',
          contractHandoff: {
            state: 'ready',
            contractId: 'c-1',
            href: '/contracts/c-1',
            reasonCode: null,
            contractStatus: 'awaiting-signature',
            signedByTenant: false,
          },
        }}
        role="tenant"
      />
    )
    expect(screen.getByText('Chờ ký hợp đồng')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /Ký hợp đồng/i })
    expect(link).toHaveAttribute('href', '/contracts/c-1')
  })

  it('shows "Thanh toán cọc" for tenant when fully-signed-pending-deposit', () => {
    render(
      <ApplicationContractAction
        application={{
          _id: 'app-1',
          contractId: 'c-1',
          contractHandoff: {
            state: 'ready',
            contractId: 'c-1',
            href: '/contracts/c-1',
            reasonCode: null,
            contractStatus: 'fully-signed-pending-deposit',
            signedByTenant: true,
          },
        }}
        role="tenant"
      />
    )
    expect(screen.getByText('Đã ký, chờ đặt cọc')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Thanh toán cọc/i })
    ).toHaveAttribute('href', '/contracts/c-1')
  })

  it('shows "Xem hợp đồng" outline button for landlord even when awaiting-signature', () => {
    render(
      <ApplicationContractAction
        application={{
          _id: 'app-1',
          contractId: 'c-1',
          contractHandoff: {
            state: 'ready',
            contractId: 'c-1',
            href: '/contracts/c-1',
            reasonCode: null,
            contractStatus: 'awaiting-signature',
            signedByTenant: false,
          },
        }}
        role="landlord"
      />
    )
    expect(screen.getByText('Chờ ký hợp đồng')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Xem hợp đồng/i })
    ).toBeInTheDocument()
  })

  it('shows only "Xem hợp đồng" and no guessed badge when contractStatus is missing', () => {
    render(
      <ApplicationContractAction
        application={{
          _id: 'app-1',
          contractId: 'c-1',
          contractHandoff: {
            state: 'ready',
            contractId: 'c-1',
            href: '/contracts/c-1',
            reasonCode: null,
          },
        }}
        role="tenant"
      />
    )
    expect(
      screen.getByRole('link', { name: /Xem hợp đồng/i })
    ).toBeInTheDocument()
    expect(screen.queryByText('Chờ ký hợp đồng')).toBeNull()
    expect(screen.queryByText('Cần ký ngay')).toBeNull()
  })
})
