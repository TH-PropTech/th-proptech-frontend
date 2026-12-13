import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as React from 'react'
import { RecommendationWorkspace } from './recommendation-workspace'

const mocks = vi.hoisted(() => ({
  getLocations: vi.fn(),
  getRecommendations: vi.fn(),
  sendFeedback: vi.fn(),
}))
vi.mock('../api/recommendation-api', () => ({ recommendationApi: mocks }))

const RESULT = {
  id: 'apt-1',
  name: 'Căn hộ Thảo Điền',
  district: 'Phường Thảo Điền, TP. Hồ Chí Minh',
  rent_price: 8_000_000,
  rooms: 2,
  has_gym: false,
  has_parking: true,
  match_score: 90.9,
  reasons: ['Giá thuê chỉ chiếm 20% thu nhập'],
  confidence: 'Cao' as const,
  contributions: {
    finance: 85,
    location: 100,
    demographics: 80,
    amenities: 29,
  },
}

describe('RecommendationWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getLocations.mockResolvedValue([
      {
        city: 'Thành phố Hồ Chí Minh',
        count: 2,
        wards: [{ name: 'Phường Thảo Điền', count: 2 }],
      },
    ])
    mocks.getRecommendations.mockResolvedValue([RESULT])
  })

  it('preselects the city, submits the survey and renders the result card', async () => {
    render(<RecommendationWorkspace isAuthenticated={false} />)

    await waitFor(() =>
      expect(screen.getByLabelText('Tỉnh/Thành phố')).toHaveValue(
        'Thành phố Hồ Chí Minh'
      )
    )
    expect(screen.getByText('Sẵn sàng phân tích')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /đề xuất ngay/i }))

    expect(await screen.findByText('Căn hộ Thảo Điền')).toBeInTheDocument()
    expect(mocks.getRecommendations).toHaveBeenCalledWith(
      expect.objectContaining({ preferred_city: 'Thành phố Hồ Chí Minh' })
    )
    expect(screen.getByText('90.9% Hợp')).toBeInTheDocument()
    expect(screen.getByText('Top 1 Recommendation')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /thích gợi ý này/i })
    ).not.toBeInTheDocument()
  })

  it('shows feedback buttons for signed-in users and an empty state for no matches', async () => {
    mocks.getRecommendations.mockResolvedValueOnce([])
    render(<RecommendationWorkspace isAuthenticated />)
    await screen.findByRole('option', { name: /Phường Thảo Điền/ })

    fireEvent.click(screen.getByRole('button', { name: /đề xuất ngay/i }))
    expect(
      await screen.findByText('Không tìm thấy căn hộ phù hợp')
    ).toBeInTheDocument()

    mocks.getRecommendations.mockResolvedValueOnce([RESULT])
    fireEvent.click(screen.getByRole('button', { name: /đề xuất ngay/i }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /thích gợi ý này/i })
      ).toBeInTheDocument()
    )
  })
})
