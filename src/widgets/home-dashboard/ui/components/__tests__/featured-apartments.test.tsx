import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import * as React from 'react'
import { FeaturedApartments } from '../featured-apartments'
import type { FeaturedCard } from '../../../model/home-apartment-stats'

const CARD: FeaturedCard = {
  id: 'apt-1',
  name: 'Căn hộ Thật Quận 2',
  district: 'Quận 2',
  rent_price: 14_000_000,
  rooms: 2,
  reasons: ['Dự án Masteri'],
  match_score: 0,
  isVerified: false,
  hasVr: false,
}

const defaultProps = {
  apartments: [CARD],
  isApartmentsLoading: false,
  isAuthenticated: true,
}

describe('FeaturedApartments Component - API data & rental needs invite', () => {
  it('renders apartments from the API with a single rental needs invite', () => {
    render(<FeaturedApartments {...defaultProps} />)

    expect(screen.getByText(/căn hộ nổi bật & minh bạch/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Thêm nhu cầu' })).toHaveAttribute(
      'href',
      '/profile?tab=rental-needs'
    )
    expect(screen.getAllByRole('link', { name: /thêm nhu cầu/i })).toHaveLength(
      1
    )
    expect(
      screen.getByRole('heading', { name: /căn hộ thật quận 2/i })
    ).toBeInTheDocument()
    expect(screen.getByText('Dự án Masteri')).toBeInTheDocument()
  })

  it('sends guests to login from the invite [uc_search_apartment]', () => {
    render(<FeaturedApartments {...defaultProps} isAuthenticated={false} />)
    expect(screen.getByRole('link', { name: 'Thêm nhu cầu' })).toHaveAttribute(
      'href',
      '/login'
    )
  })

  it('has no survey link, budget button or AI wording', () => {
    const { container } = render(<FeaturedApartments {...defaultProps} />)
    expect(container.querySelector('a[href="/recommendations"]')).toBeNull()
    expect(screen.queryByText(/gợi ý theo ngân sách/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/bắt đầu khảo sát/i)).not.toBeInTheDocument()
    expect(container.textContent).not.toMatch(/\bAI\b/)
  })

  it('shows VR and verified badges only when the apartment really has them', () => {
    const { rerender } = render(<FeaturedApartments {...defaultProps} />)
    expect(screen.queryByText(/vr 360°/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/đã kiểm duyệt/i)).not.toBeInTheDocument()

    rerender(
      <FeaturedApartments
        {...defaultProps}
        apartments={[{ ...CARD, hasVr: true, isVerified: true }]}
      />
    )
    expect(screen.getByText(/vr 360°/i)).toBeInTheDocument()
    expect(screen.getByText(/đã kiểm duyệt/i)).toBeInTheDocument()
  })

  it('shows at most 3 apartments', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({
      ...CARD,
      id: `apt-${i}`,
      name: `Căn hộ ${i}`,
    }))
    render(<FeaturedApartments {...defaultProps} apartments={many} />)

    expect(screen.getAllByRole('link', { name: /chi tiết/i })).toHaveLength(3)
  })

  it('shows an empty state instead of invented apartments when the API returns none', () => {
    render(<FeaturedApartments {...defaultProps} apartments={[]} />)

    expect(
      screen.getByText(/chưa có căn hộ nào để hiển thị/i)
    ).toBeInTheDocument()
    expect(screen.queryByText(/landmark 81/i)).not.toBeInTheDocument()
  })

  it('shows skeleton placeholders, not the empty state, while apartments load', () => {
    const { container } = render(
      <FeaturedApartments
        {...defaultProps}
        apartments={[]}
        isApartmentsLoading={true}
      />
    )

    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
    expect(
      screen.queryByText(/chưa có căn hộ nào để hiển thị/i)
    ).not.toBeInTheDocument()
  })
})
