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
}

describe('FeaturedApartments Component - API data & AI survey entry', () => {
  it('renders apartments from the API and links the AI survey to its own page', () => {
    render(<FeaturedApartments {...defaultProps} />)

    expect(screen.getByText(/căn hộ nổi bật & minh bạch/i)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /bắt đầu khảo sát/i })
    ).toHaveAttribute('href', '/recommendations')
    expect(
      screen.getByRole('link', { name: /gợi ý theo ngân sách/i })
    ).toHaveAttribute('href', '/recommendations')
    expect(
      screen.getByRole('heading', { name: /căn hộ thật quận 2/i })
    ).toBeInTheDocument()
    expect(screen.getByText('Dự án Masteri')).toBeInTheDocument()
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
