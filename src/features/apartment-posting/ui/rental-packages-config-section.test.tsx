import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RentalPackagesConfigSection } from './rental-packages-config-section'
import type { ApartmentFormValues } from '../model/types'

const apiMocks = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('@/shared/api', async importOriginal => {
  const actual = await importOriginal<typeof import('@/shared/api')>()
  return { ...actual, apiClient: { ...actual.apiClient, post: apiMocks.post } }
})

const toastMocks = vi.hoisted(() => ({ info: vi.fn() }))
vi.mock('@/shared/ui/app-toast', () => ({
  appToast: { info: toastMocks.info, success: vi.fn(), error: vi.fn() },
}))

function TestHarness({
  initialValues,
}: {
  initialValues?: Partial<ApartmentFormValues>
}) {
  const form = useForm<ApartmentFormValues>({
    defaultValues: {
      title: 'Căn hộ cao cấp Masteri',
      category: 'apartment',
      description: 'Mô tả căn hộ',
      city: 'Hồ Chí Minh',
      district: 'Quận 2',
      ward: 'Thảo Điền',
      street: 'Xa lộ Hà Nội',
      address: 'Số 1 Xa lộ Hà Nội',
      priceMonthly: 12.5,
      area: 75,
      bedrooms: 2,
      bathrooms: 2,
      furniture: 'full',
      amenities: ['wifi'],
      rentalPackages: [],
      ...initialValues,
    } as unknown as ApartmentFormValues,
  })

  return (
    <form>
      <RentalPackagesConfigSection form={form} />
    </form>
  )
}

describe('RentalPackagesConfigSection', () => {
  beforeEach(() => {
    toastMocks.info.mockClear()
  })

  it('renders all duration options and fallback info message when no package is active', () => {
    render(<TestHarness />)

    expect(screen.getByTestId('rental-packages-config-section')).toBeDefined()
    expect(screen.getByTestId('package-card-12')).toBeDefined()
    expect(screen.getByTestId('package-card-6')).toBeDefined()
    expect(screen.getByTestId('package-card-3')).toBeDefined()
    expect(screen.getByTestId('package-card-24')).toBeDefined()

    expect(
      screen.getByText(/hệ thống sẽ tự động tạo một gói chuẩn/i)
    ).toBeDefined()
  })

  it('disables the commission info button until a package is enabled, then previews enabled packages', async () => {
    apiMocks.post.mockResolvedValue({
      scheduleAvailable: true,
      dueDaysAfterActivation: 7,
      vatRatePercent: 10,
      pricesIncludeVat: false,
      landlordText: null,
      packages: [],
    })
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={client}>
        <TestHarness initialValues={{ priceMonthly: 15 }} />
      </QueryClientProvider>
    )
    const info = screen.getByRole('button', { name: 'Xem phí hoa hồng' })
    expect((info as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByTestId('toggle-duration-12'))
    expect((info as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(info)

    expect(await screen.findByText('Phí hoa hồng nền tảng')).toBeDefined()
    expect(apiMocks.post).toHaveBeenCalledWith(
      '/platform-fees/landlord-commission/preview',
      { packages: [{ durationMonths: 12, monthlyRent: 15_000_000 }] }
    )
  })

  it('allows toggling on a 12-month package and calculates default price and deposit', () => {
    render(<TestHarness initialValues={{ priceMonthly: 15 }} />)

    const toggle12 = screen.getByTestId('toggle-duration-12')
    fireEvent.click(toggle12)

    // Price input should appear with 15 (million VND)
    const priceInput = screen.getByTestId('price-input-12') as HTMLInputElement
    expect(priceInput).toBeDefined()
    expect(priceInput.value).toBe('15.000.000')

    // Deposit preview should show 15.000.000 (1 month)
    expect(screen.getByText(/15\.000\.000 ₫ \(1 tháng\)/)).toBeDefined()
  })

  it('configures move-in settlement with a monthly first cycle and no payment-cycle choices', () => {
    render(<TestHarness initialValues={{ priceMonthly: 15 }} />)
    fireEvent.click(screen.getByTestId('toggle-duration-12'))
    const section = screen.getByTestId('settlement-policy-12')
    fireEvent.click(section.querySelector('button')!)

    expect(screen.getByText(/Kỳ đầu: 15.000.000 ₫/)).toBeInTheDocument()
    // Payment cycles and the first-payment offset are not written into the contract text, so they are not offered.
    expect(
      screen.queryByRole('combobox', { name: /Chu kỳ mặc định/ })
    ).toBeNull()
    expect(within(section).queryByText(/Hạn thanh toán trước/)).toBeNull()
    expect(within(section).queryByText('6 tháng')).toBeNull()
    expect(within(section).getByText(/Cọc giữ chỗ/)).toBeInTheDocument()
  })

  it('offers no prepaid-rent option because the contract text does not state it', () => {
    render(<TestHarness initialValues={{ priceMonthly: 15 }} />)
    fireEvent.click(screen.getByTestId('toggle-duration-6'))

    expect(screen.queryByTestId('prepaid-rent-6')).toBeNull()
    expect(screen.queryByText(/Tiền thuê trả trước/)).toBeNull()
  })

  it('allows editing monthly price for an active package', () => {
    render(
      <TestHarness
        initialValues={{
          rentalPackages: [
            {
              packageId: 'pkg-12',
              version: 1,
              durationMonths: 12,
              monthlyRent: 15000000,
              depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
              status: 'active',
            },
          ],
        }}
      />
    )

    const priceInput = screen.getByTestId('price-input-12') as HTMLInputElement
    fireEvent.change(priceInput, { target: { value: '18500000' } })
    expect(priceInput.value).toBe('18.500.000')
  })

  it('allows changing deposit value for active package', () => {
    render(
      <TestHarness
        initialValues={{
          rentalPackages: [
            {
              packageId: 'pkg-6',
              version: 1,
              durationMonths: 6,
              monthlyRent: 10000000,
              depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
              status: 'active',
            },
          ],
        }}
      />
    )

    const depositInput = screen.getByTestId('deposit-val-6') as HTMLInputElement
    expect(depositInput.value).toBe('1')

    fireEvent.change(depositInput, { target: { value: '2' } })
    expect(depositInput.value).toBe('2')
    expect(screen.getByText(/20\.000\.000/)).toBeDefined()
  })

  it('allows toggling off an active package', () => {
    render(
      <TestHarness
        initialValues={{
          rentalPackages: [
            {
              packageId: 'pkg-3',
              version: 1,
              durationMonths: 3,
              monthlyRent: 8000000,
              depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
              status: 'active',
            },
          ],
        }}
      />
    )

    expect(screen.queryByTestId('price-input-3')).not.toBeNull()

    const toggle3 = screen.getByTestId('toggle-duration-3')
    fireEvent.click(toggle3)

    // Should disappear
    expect(screen.queryByTestId('price-input-3')).toBeNull()
  })

  it('offers no execution strategy selector (sign-first is the only flow)', () => {
    render(
      <TestHarness
        initialValues={{
          rentalPackages: [
            {
              packageId: 'pkg-12',
              version: 1,
              durationMonths: 12,
              monthlyRent: 15000000,
              depositPolicy: { type: 'MONTHS_OF_RENT', months: 1 },
              status: 'active',
            },
          ],
        }}
      />
    )

    expect(screen.queryByTestId('execution-policy-config-12')).toBeNull()
  })

  describe('move-out response days', () => {
    const sixMonth = {
      packageId: 'pkg-6',
      version: 1,
      durationMonths: 6 as const,
      monthlyRent: 10_000_000,
      depositPolicy: { type: 'MONTHS_OF_RENT' as const, months: 1 },
      status: 'active' as const,
    }
    const renderSix = (extra: Record<string, unknown> = {}) =>
      render(
        <TestHarness
          initialValues={{ rentalPackages: [{ ...sixMonth, ...extra }] }}
        />
      )

    it('shows the default of 3 days with plain-Vietnamese help when the package has none', () => {
      renderSix()
      const input = screen.getByTestId(
        'move-out-response-days-6'
      ) as HTMLInputElement
      expect(input.value).toBe('3')
      expect(screen.getByText(/không phản hồi trong hạn/i)).toBeDefined()
    })

    it('shows the saved value and clamps edits to 1-15', () => {
      renderSix({ moveOutPolicy: { responseDays: 7 } })
      const input = screen.getByTestId(
        'move-out-response-days-6'
      ) as HTMLInputElement
      expect(input.value).toBe('7')
      fireEvent.change(input, { target: { value: '40' } })
      expect(input.value).toBe('15')
      fireEvent.change(input, { target: { value: '0' } })
      expect(input.value).toBe('1')
    })
  })

  describe('lease terms set by the landlord', () => {
    const sixMonth = {
      packageId: 'pkg-6',
      version: 1,
      durationMonths: 6 as const,
      monthlyRent: 10_000_000,
      depositPolicy: { type: 'MONTHS_OF_RENT' as const, months: 1 },
      status: 'active' as const,
    }
    const renderSix = (extra: Record<string, unknown> = {}) =>
      render(
        <TestHarness
          initialValues={{ rentalPackages: [{ ...sixMonth, ...extra }] }}
        />
      )

    it('shows the defaults as placeholders for a package without terms', () => {
      renderSix()
      const day = screen.getByTestId('payment-day-6') as HTMLInputElement
      expect(day.value).toBe('')
      expect(day.placeholder).toBe('1')
      expect(
        (screen.getByTestId('late-penalty-rate-6') as HTMLInputElement)
          .placeholder
      ).toBe('0')
      expect(
        (screen.getByTestId('termination-notice-days-6') as HTMLInputElement)
          .placeholder
      ).toBe('30')
    })

    it('shows saved terms and edits them', () => {
      renderSix({
        paymentDay: 5,
        latePenaltyRate: 10,
        terminationNoticeDays: 45,
      })
      const day = screen.getByTestId('payment-day-6') as HTMLInputElement
      expect(day.value).toBe('5')
      fireEvent.change(day, { target: { value: '12' } })
      expect(day.value).toBe('12')
      fireEvent.change(day, { target: { value: '' } })
      expect(day.value).toBe('')
    })

    it('counts down the remaining characters of the custom clauses', () => {
      renderSix({ customClauses: 'Không nuôi thú cưng.' })
      expect(
        screen.getByTestId('custom-clauses-remaining-6').textContent
      ).toContain('Còn 1980 ký tự')
      fireEvent.change(screen.getByTestId('custom-clauses-6'), {
        target: { value: 'a'.repeat(100) },
      })
      expect(
        screen.getByTestId('custom-clauses-remaining-6').textContent
      ).toContain('Còn 1900 ký tự')
    })

    it('limits the custom clauses to 2000 characters', () => {
      renderSix()
      expect(
        (screen.getByTestId('custom-clauses-6') as HTMLTextAreaElement)
          .maxLength
      ).toBe(2000)
    })
  })

  describe('rent and deposit guards', () => {
    function enable12(): void {
      fireEvent.click(screen.getByTestId('toggle-duration-12'))
    }

    it('shows the full amount under the package rent', () => {
      render(<TestHarness initialValues={{ priceMonthly: 0.3 }} />)
      enable12()

      expect(screen.getByTestId('price-preview-12')).toHaveTextContent(
        '= 300.000 ₫/tháng'
      )
    })

    it('accepts rents from a few hundred thousand to tens of millions without a warning', () => {
      render(<TestHarness initialValues={{ priceMonthly: 0.5 }} />)
      enable12()
      const input = screen.getByTestId('price-input-12')

      for (const value of ['300000', '500000', '12000000', '45000000']) {
        fireEvent.change(input, { target: { value } })
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.queryByText(/khá cao/)).not.toBeInTheDocument()
      }
    })

    it('stops a rent that cannot be real', () => {
      render(<TestHarness initialValues={{ priceMonthly: 10 }} />)
      enable12()

      fireEvent.change(screen.getByTestId('price-input-12'), {
        target: { value: '100000000000' },
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Giá thuê tối đa')
    })

    it('warns, without blocking, when a package is priced far from the listing', () => {
      render(<TestHarness initialValues={{ priceMonthly: 10 }} />)
      enable12()

      fireEvent.change(screen.getByTestId('price-input-12'), {
        target: { value: '60000000' },
      })

      expect(screen.getByText(/lệch nhiều/)).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('stops a fixed deposit above 12 months of rent and warns above 6', () => {
      render(
        <TestHarness
          initialValues={{
            priceMonthly: 10,
            rentalPackages: [
              {
                packageId: 'pkg-12m',
                version: 1,
                durationMonths: 12,
                monthlyRent: 10_000_000,
                depositPolicy: { type: 'FIXED_AMOUNT', amount: 80_000_000 },
                status: 'active',
              },
            ],
          }}
        />
      )
      const deposit = screen.getByTestId('deposit-val-12')

      // 80 million is 8 months of a 10 million rent: unusual, still allowed.
      expect(screen.getByText(/cao hơn thông thường/)).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      fireEvent.change(deposit, { target: { value: '300000000' } })
      expect(screen.getByRole('alert')).toHaveTextContent('tối đa 12 tháng')
    })

    it('explains what turning on a package gives while it is off', () => {
      render(<TestHarness initialValues={{ priceMonthly: 10 }} />)

      expect(
        within(screen.getByTestId('package-card-12')).getByText(
          /Bật gói này để đặt giá thuê/
        )
      ).toBeInTheDocument()
    })
  })
})
