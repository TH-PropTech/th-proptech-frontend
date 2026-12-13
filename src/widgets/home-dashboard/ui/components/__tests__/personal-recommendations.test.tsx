import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import * as React from 'react'
import { PersonalRecommendations } from '../personal-recommendations'

const item = (
  id: string
): {
  id: string
  name: string
  district: string
  city: string
  ward: string
  rent_price: number
  rooms: number
  reasons: string[]
} => ({
  id,
  name: `Căn ${id}`,
  district: 'Phường Bến Nghé, Thành phố Hồ Chí Minh',
  city: 'Thành phố Hồ Chí Minh',
  ward: 'Phường Bến Nghé',
  rent_price: 5_500_000,
  rooms: 2,
  reasons: ['Trong ngân sách', 'Đúng khu vực'],
})

describe('PersonalRecommendations [uc_search_apartment]', () => {
  it('shows at most 3 cards with match badges and the edit link', () => {
    render(
      <PersonalRecommendations
        recommendations={{
          hasNeeds: true,
          relaxed: false,
          items: ['a', 'b', 'c', 'd', 'e'].map(item),
        }}
      />
    )

    expect(screen.getByRole('heading', { name: 'Gợi ý cho bạn' })).toBeTruthy()
    expect(screen.getByText('Dựa trên nhu cầu bạn đã lưu')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /chi tiết/i })).toHaveLength(3)
    expect(screen.getAllByText('Phù hợp với bạn')).toHaveLength(3)
    expect(
      screen.getByRole('link', { name: /chỉnh nhu cầu/i })
    ).toHaveAttribute('href', '/profile?tab=rental-needs')
    expect(screen.getAllByText('Trong ngân sách').length).toBe(3)
  })

  it('uses the relaxed subtitle when the cap was relaxed', () => {
    render(
      <PersonalRecommendations
        recommendations={{ hasNeeds: true, relaxed: true, items: [item('a')] }}
      />
    )
    expect(screen.getByText('Gần với nhu cầu của bạn')).toBeTruthy()
  })

  it('never shows scores or AI wording', () => {
    const { container } = render(
      <PersonalRecommendations
        recommendations={{ hasNeeds: true, relaxed: false, items: [item('a')] }}
      />
    )
    expect(container.textContent).not.toMatch(/\bAI\b|%|điểm/)
  })
})
