import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as React from 'react'
import { HomeDashboard } from './home-dashboard'

const mocks = vi.hoisted(() => ({
  useMyRecommendations: vi.fn(),
  useCurrentUserId: vi.fn(),
}))

vi.mock('@/features/ai-recommendation', () => ({
  useMyRecommendations: mocks.useMyRecommendations,
}))
vi.mock('@/features/direct-messaging', () => ({
  useCurrentUserId: mocks.useCurrentUserId,
}))
vi.mock('../model/use-home-apartments', () => ({
  useHomeApartments: () => ({ apartments: [], isLoading: false }),
}))
vi.mock('./components/featured-apartments', () => ({
  FeaturedApartments: (props: {
    isAuthenticated: boolean
    isApartmentsLoading: boolean
  }) => (
    <div
      data-testid="featured"
      data-auth={String(props.isAuthenticated)}
      data-loading={String(props.isApartmentsLoading)}
    />
  ),
}))
vi.mock('./components/personal-recommendations', () => ({
  PersonalRecommendations: () => <div data-testid="personal" />,
}))

const { empty } = vi.hoisted(() => ({ empty: (): null => null }))
vi.mock('./home-header', () => ({ HomeHeader: empty }))
vi.mock('@/shared/ui/footer', () => ({ Footer: empty }))
vi.mock('./components/hero-section', () => ({ HeroSection: empty }))
vi.mock('./components/platform-overview', () => ({ PlatformOverview: empty }))
vi.mock('./components/comparison-section', () => ({
  ComparisonSection: empty,
}))
vi.mock('./components/apartment-types', () => ({ ApartmentTypes: empty }))
vi.mock('./components/rental-process-timeline', () => ({
  RentalProcessTimeline: empty,
}))
vi.mock('./components/landlord-section', () => ({ LandlordSection: empty }))
vi.mock('./components/technology-deep-dive', () => ({
  TechnologyDeepDive: empty,
}))
vi.mock('./components/stats-section', () => ({ StatsSection: empty }))
vi.mock('./components/featured-locations', () => ({
  FeaturedLocations: empty,
}))
vi.mock('./components/why-choose-us', () => ({ WhyChooseUs: empty }))
vi.mock('./components/faq-section', () => ({ FaqSection: empty }))
vi.mock('./components/security-commitments-section', () => ({
  SecurityCommitmentsSection: empty,
}))
vi.mock('./components/final-cta-banner', () => ({ FinalCtaBanner: empty }))

const ITEM = {
  id: 'a',
  name: 'Căn a',
  district: 'Phường Bến Nghé',
  city: 'Thành phố Hồ Chí Minh',
  ward: 'Phường Bến Nghé',
  rent_price: 5_000_000,
  rooms: 1,
  reasons: [],
}

describe('HomeDashboard recommendations [uc_search_apartment]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useCurrentUserId.mockReturnValue('user-1')
  })

  it('shows "Gợi ý cho bạn" when there are personal recommendations', () => {
    mocks.useMyRecommendations.mockReturnValue({
      recommendations: { hasNeeds: true, relaxed: false, items: [ITEM] },
      isLoading: false,
    })
    render(<HomeDashboard />)
    expect(screen.getByTestId('personal')).toBeTruthy()
    expect(screen.queryByTestId('featured')).toBeNull()
    expect(mocks.useMyRecommendations).toHaveBeenCalledWith({ enabled: true })
  })

  it('falls back to featured apartments when the list is empty', () => {
    mocks.useMyRecommendations.mockReturnValue({
      recommendations: { hasNeeds: true, relaxed: true, items: [] },
      isLoading: false,
    })
    render(<HomeDashboard />)
    expect(screen.getByTestId('featured').dataset.auth).toBe('true')
    expect(screen.queryByTestId('personal')).toBeNull()
  })

  it('falls back to featured apartments when the request failed', () => {
    mocks.useMyRecommendations.mockReturnValue({
      recommendations: null,
      isLoading: false,
    })
    render(<HomeDashboard />)
    expect(screen.getByTestId('featured')).toBeTruthy()
  })

  it('keeps the skeleton while recommendations load', () => {
    mocks.useMyRecommendations.mockReturnValue({
      recommendations: null,
      isLoading: true,
    })
    render(<HomeDashboard />)
    expect(screen.getByTestId('featured').dataset.loading).toBe('true')
  })

  it('does not request recommendations for guests', () => {
    mocks.useCurrentUserId.mockReturnValue(null)
    mocks.useMyRecommendations.mockReturnValue({
      recommendations: null,
      isLoading: false,
    })
    render(<HomeDashboard />)
    expect(mocks.useMyRecommendations).toHaveBeenCalledWith({ enabled: false })
    expect(screen.getByTestId('featured').dataset.auth).toBe('false')
  })
})
