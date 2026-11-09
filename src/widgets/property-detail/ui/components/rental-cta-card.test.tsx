import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RentalCtaCard } from './rental-cta-card'

describe('RentalCtaCard', () => {
  const defaultAvailability = {
    status: 'available' as const,
    label: 'Đang trống',
    isApplicationAllowed: true,
  }

  it('renders desktop card and mobile bottom bar with "Đăng ký thuê" when application is allowed', () => {
    render(
      <RentalCtaCard
        propertyId="prop-123"
        priceNum={14.5}
        priceText="14.5 triệu/tháng"
        availability={defaultAvailability}
      />
    )

    const desktopCard = screen.getByTestId('rental-cta-card')
    expect(desktopCard).toHaveClass(
      'hidden',
      'lg:block',
      'lg:sticky',
      'lg:top-4'
    )

    const bottomBar = screen.getByTestId('rental-cta-bottom-bar')
    expect(bottomBar).toHaveClass('lg:hidden', 'fixed', 'inset-x-0', 'bottom-0')

    const links = screen.getAllByRole('link', { name: /Đăng ký thuê/i })
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/properties/prop-123/apply')
    }

    expect(screen.getAllByText(/14\.500\.000/i).length).toBeGreaterThanOrEqual(
      1
    )
  })

  it('renders disabled "Chưa nhận hồ sơ" button with reason note when application is not allowed', () => {
    render(
      <RentalCtaCard
        propertyId="prop-123"
        priceNum={14.5}
        priceText="14.5 triệu/tháng"
        availability={{
          status: 'deposit-paid',
          label: 'Đã đặt cọc',
          isApplicationAllowed: false,
        }}
      />
    )

    expect(
      screen.queryByRole('link', { name: /Đăng ký thuê/i })
    ).not.toBeInTheDocument()

    const unavailableButtons = screen.getAllByTestId(
      'rental-application-unavailable'
    )
    expect(unavailableButtons).toHaveLength(2)
    for (const button of unavailableButtons) {
      expect(button).toBeDisabled()
      expect(button).toHaveTextContent('Chưa nhận hồ sơ')
    }

    expect(screen.getAllByText('Đã đặt cọc').length).toBeGreaterThanOrEqual(1)
  })
})
