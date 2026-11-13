import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/api'
import {
  readPaymentReturnParam,
  readPaymentReturnPurpose,
  stripPaymentReturnParam,
  getPaymentProviders,
  getGatewayPaymentResult,
  getPaymentsByContract,
  initDepositPayment,
  initInvoicePayment,
  initRentPayment,
  isExternalGateway,
} from './payments-api'

vi.mock('@/shared/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('payments API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uses read-only schedule and provider-link boundaries', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await getPaymentsByContract('contract-1')
    await initRentPayment('payment-1')
    await initInvoicePayment('invoice-1')

    expect(apiClient.get).toHaveBeenCalledWith(
      '/payments?contractId=contract-1'
    )
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/invoice/init', {
      paymentId: 'invoice-1',
      clientChannel: 'web',
    })
  })

  it('sends zalopayMethod only for zalopay', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initRentPayment('p1', { provider: 'zalopay', zalopayMethod: 'card' })
    await initRentPayment('p2', { provider: 'momo', zalopayMethod: 'card' })

    expect(apiClient.post).toHaveBeenNthCalledWith(1, '/bank/rent/init', {
      paymentId: 'p1',
      provider: 'zalopay',
      zalopayMethod: 'card',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(2, '/bank/rent/init', {
      paymentId: 'p2',
      provider: 'momo',
      clientChannel: 'web',
    })
  })

  it('sends brand only for mocbank when set', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initRentPayment('p1', { provider: 'mocbank', brand: 'momo' })
    await initRentPayment('p2', { provider: 'mocbank' })
    await initDepositPayment('d1', { provider: 'zalopay', brand: 'momo' })

    expect(apiClient.post).toHaveBeenNthCalledWith(1, '/bank/rent/init', {
      paymentId: 'p1',
      provider: 'mocbank',
      brand: 'momo',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(2, '/bank/rent/init', {
      paymentId: 'p2',
      provider: 'mocbank',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(3, '/bank/deposit/init', {
      depositAgreementId: 'd1',
      provider: 'zalopay',
      clientChannel: 'web',
    })
  })

  it('sends the chosen gateway with the web channel on every init', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initDepositPayment('deposit-1', { provider: 'zalopay' })
    await initRentPayment('payment-1', { provider: 'momo' })
    await initInvoicePayment('invoice-1', { provider: 'zalopay' })

    expect(apiClient.post).toHaveBeenCalledWith('/bank/deposit/init', {
      depositAgreementId: 'deposit-1',
      provider: 'zalopay',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
      provider: 'momo',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/invoice/init', {
      paymentId: 'invoice-1',
      provider: 'zalopay',
      clientChannel: 'web',
    })
  })

  it('sends momoMethod only for MoMo', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })

    await initRentPayment('payment-1', { provider: 'momo', momoMethod: 'card' })
    await initRentPayment('payment-2', {
      provider: 'zalopay',
      momoMethod: 'card',
    })

    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-1',
      provider: 'momo',
      momoMethod: 'card',
      clientChannel: 'web',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/bank/rent/init', {
      paymentId: 'payment-2',
      provider: 'zalopay',
      clientChannel: 'web',
    })
  })

  it('loads the enabled gateway list', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])

    await getPaymentProviders()

    expect(apiClient.get).toHaveBeenCalledWith('/bank/providers')
  })

  it('asks for the invoice-only gateway list when a purpose is given', async () => {
    vi.mocked(apiClient.get).mockResolvedValue([])

    await getPaymentProviders('invoice')

    expect(apiClient.get).toHaveBeenCalledWith(
      '/bank/providers?purpose=invoice'
    )
  })

  it('loads a gateway result by server reference', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ targetPaid: true })

    await getGatewayPaymentResult('MOMO-1')

    expect(apiClient.get).toHaveBeenCalledWith('/bank/attempts/MOMO-1/result')
  })

  it('treats mocbank as an external gateway but not mock-bank', () => {
    expect(isExternalGateway({ provider: 'mocbank' })).toBe(true)
    expect(isExternalGateway({ provider: 'mock-bank' })).toBe(false)
    expect(isExternalGateway({})).toBe(false)
  })

  it('reads the payment return hint and strips it from the URL', () => {
    window.history.replaceState(
      null,
      '',
      '/contracts/c-1?payment=succeeded&provider=momo&purpose=rent&txRef=TX-123&tab=1'
    )

    expect(readPaymentReturnParam()).toBe('succeeded')
    expect(readPaymentReturnPurpose()).toBe('rent')
    stripPaymentReturnParam()
    expect(window.location.search).toBe('?tab=1')
    expect(readPaymentReturnParam()).toBeNull()
    expect(readPaymentReturnPurpose()).toBeNull()
  })

  it('reads all valid payment return purposes and rejects invalid ones', () => {
    for (const purpose of [
      'deposit',
      'rent',
      'settlement',
      'invoice',
    ] as const) {
      window.history.replaceState(null, '', `/contracts/c-1?purpose=${purpose}`)
      expect(readPaymentReturnPurpose()).toBe(purpose)
    }

    window.history.replaceState(null, '', '/contracts/c-1?purpose=unknown')
    expect(readPaymentReturnPurpose()).toBeNull()

    window.history.replaceState(null, '', '/contracts/c-1')
    expect(readPaymentReturnPurpose()).toBeNull()
  })
})
