import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '@/shared/api'
import * as api from '../api/move-out-api'
import * as walletApi from '@/entities/wallet/api/wallet-api'
import {
  LandlordRefundViaMocbank,
  TenantRefundWallet,
} from './refund-via-mocbank'

vi.mock('../api/move-out-api', () => ({ initDepositRefundPayment: vi.fn() }))
vi.mock('@/entities/wallet/api/wallet-api', () => ({
  getWallet: vi.fn(),
  linkWallet: vi.fn(),
}))

const wrap = (node: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>
  )

describe('LandlordRefundViaMocbank', () => {
  beforeEach(() => vi.clearAllMocks())

  it('opens the Ví Mộc gateway for the remaining deposit', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    vi.mocked(api.initDepositRefundPayment).mockResolvedValue({
      deepLink: 'https://mocbank.test/pay/1',
      amount: 50_000,
      txRef: 'T1',
    })
    wrap(<LandlordRefundViaMocbank contractId="c1" remaining={50_000} />)
    fireEvent.click(screen.getByRole('button', { name: /qua Ví Mộc/ }))
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('https://mocbank.test/pay/1')
    )
    expect(api.initDepositRefundPayment).toHaveBeenCalledWith('c1')
    vi.unstubAllGlobals()
  })

  it('explains when the tenant has not linked Ví Mộc', async () => {
    vi.mocked(api.initDepositRefundPayment).mockRejectedValue(
      new ApiClientError('conflict', 409, {
        code: 'TENANT_WALLET_NOT_LINKED',
        message: 'conflict',
      } as never)
    )
    wrap(<LandlordRefundViaMocbank contractId="c1" remaining={50_000} />)
    fireEvent.click(screen.getByRole('button', { name: /qua Ví Mộc/ }))
    expect((await screen.findByRole('alert')).textContent).toContain(
      'chưa liên kết Ví Mộc'
    )
  })
})

describe('TenantRefundWallet', () => {
  it('shows the linked wallet', async () => {
    vi.mocked(walletApi.getWallet).mockResolvedValue({
      status: 'linked',
      accountNumberMasked: '••••8901',
    } as never)
    wrap(<TenantRefundWallet />)
    expect(await screen.findByText(/••••8901/)).toBeDefined()
  })

  it('links a Ví Mộc account when none is linked', async () => {
    vi.mocked(walletApi.getWallet).mockResolvedValue({
      status: 'unlinked',
    } as never)
    vi.mocked(walletApi.linkWallet).mockResolvedValue({} as never)
    wrap(<TenantRefundWallet />)
    fireEvent.change(await screen.findByLabelText(/Liên kết Ví Mộc để/), {
      target: { value: '812345678901' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Liên kết Ví Mộc' }))
    await waitFor(() =>
      expect(walletApi.linkWallet).toHaveBeenCalledWith(
        { accountNumber: '812345678901' },
        expect.anything()
      )
    )
  })
})
