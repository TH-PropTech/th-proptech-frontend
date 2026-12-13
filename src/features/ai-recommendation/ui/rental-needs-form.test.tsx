import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RentalNeedsForm } from './rental-needs-form'

const mocks = vi.hoisted(() => ({
  getNeeds: vi.fn(),
  saveNeeds: vi.fn(),
  getLocations: vi.fn(),
}))

vi.mock('../api/rental-needs-api', () => ({
  rentalNeedsApi: { get: mocks.getNeeds, save: mocks.saveNeeds },
}))
vi.mock('../api/recommendation-api', () => ({
  recommendationApi: {
    getLocations: mocks.getLocations,
    getMyRecommendations: vi.fn(),
  },
}))

const LOCATIONS = [
  {
    city: 'Thành phố Hồ Chí Minh',
    count: 19,
    wards: [{ name: 'Phường Bến Nghé', count: 3 }],
  },
  { city: 'Thành phố Hà Nội', count: 4, wards: [] },
]

function renderForm(): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(<RentalNeedsForm />, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
}

const budgetInput = (): HTMLInputElement =>
  screen.getByLabelText('Ngân sách thuê mỗi tháng (VND)')

describe('RentalNeedsForm [uc_search_apartment]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getLocations.mockResolvedValue(LOCATIONS)
  })

  it('uses defaults and the city with most listings when never saved', async () => {
    mocks.getNeeds.mockResolvedValue(null)
    renderForm()

    await waitFor(() => expect(budgetInput().value).toBe('5000000'))
    expect(
      screen.getAllByText(/Thành phố Hồ Chí Minh \(19 căn\)/).length
    ).toBeGreaterThan(0)
    expect(screen.queryByText(/Cập nhật lần cuối/)).toBeNull()
  })

  it('prefills saved needs and shows the last update time', async () => {
    mocks.getNeeds.mockResolvedValue({
      monthlyBudget: 8_000_000,
      city: 'Thành phố Hà Nội',
      ward: '',
      bedrooms: 2,
      needsGym: true,
      needsParking: false,
      updatedAt: '2026-12-13T08:00:00.000Z',
    })
    renderForm()

    await waitFor(() => expect(budgetInput().value).toBe('8000000'))
    expect(screen.getByText(/Cập nhật lần cuối/)).toBeTruthy()
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  it('saves the whole form and links to the recommendations', async () => {
    mocks.getNeeds.mockResolvedValue(null)
    mocks.saveNeeds.mockImplementation((input: object) =>
      Promise.resolve({ ...input, updatedAt: '2026-12-13T09:00:00.000Z' })
    )
    renderForm()
    await waitFor(() => expect(budgetInput().value).toBe('5000000'))

    fireEvent.click(screen.getByRole('button', { name: '12 Tr' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nhu cầu' }))

    await waitFor(() =>
      expect(mocks.saveNeeds).toHaveBeenCalledWith({
        monthlyBudget: 12_000_000,
        city: 'Thành phố Hồ Chí Minh',
        ward: '',
        bedrooms: 1,
        needsGym: false,
        needsParking: false,
      })
    )
    expect(
      await screen.findByRole('link', { name: 'Xem gợi ý' })
    ).toHaveAttribute('href', '/#goi-y-cho-ban')
  })

  it('keeps the typed values and shows an error when saving fails', async () => {
    mocks.getNeeds.mockResolvedValue(null)
    mocks.saveNeeds.mockRejectedValue(new Error('Máy chủ lỗi'))
    renderForm()
    await waitFor(() => expect(budgetInput().value).toBe('5000000'))

    fireEvent.change(budgetInput(), { target: { value: '7500000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nhu cầu' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Máy chủ lỗi')
    expect(budgetInput().value).toBe('7500000')
  })

  it('blocks saving a budget below the minimum', async () => {
    mocks.getNeeds.mockResolvedValue(null)
    renderForm()
    await waitFor(() => expect(budgetInput().value).toBe('5000000'))

    fireEvent.change(budgetInput(), { target: { value: '100000' } })
    expect(screen.getByRole('button', { name: 'Lưu nhu cầu' })).toBeDisabled()
  })

  it('never mentions AI or scores', async () => {
    mocks.getNeeds.mockResolvedValue(null)
    renderForm()
    await waitFor(() => expect(budgetInput().value).toBe('5000000'))
    expect(document.body.textContent).not.toMatch(/\bAI\b|điểm|Naive/i)
  })
})
