import {
  render,
  screen,
  waitFor,
  fireEvent,
  within,
} from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApartmentItem } from '@/entities/properties'
import { PropertyDetail } from './property-detail'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  useParams: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useParams: mocks.useParams }))
vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: mocks.get },
}))
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ isLoading: false, isError: false, data: null }),
}))
vi.mock('@/widgets/home-dashboard/ui/home-header', () => ({
  HomeHeader: () => null,
}))
vi.mock('@/shared/ui/footer', () => ({ Footer: () => null }))
vi.mock('./components/property-detail-hero', () => ({
  PropertyDetailHero: () => null,
}))
vi.mock('./components/booking-widget', () => ({
  BookingWidget: ({ propertyId }: { propertyId: string }) => (
    <div data-testid="booking-id">{propertyId}</div>
  ),
}))
vi.mock('./components/property-gallery', () => ({
  PropertyGallery: () => null,
}))
vi.mock('./components/property-360-modal', () => ({
  Property360Modal: () => null,
}))
vi.mock('./components/property-reviews', () => ({
  PropertyReviews: () => null,
}))
vi.mock('./components/landlord-chat-modal', () => ({
  LandlordChatModal: () => null,
}))
vi.mock('./components/property-decision-actions', () => ({
  PropertyDecisionActions: ({ propertyId }: { propertyId: string }) => (
    <div data-testid="decision-id">{propertyId}</div>
  ),
}))
vi.mock('@/features/listing-freshness', () => ({
  FreshnessBadge: ({ listingId }: { listingId: string }) => (
    <div data-testid="freshness-id">{listingId}</div>
  ),
}))
vi.mock('@/features/price-benchmark', () => ({
  PriceBenchmarkCard: () => null,
}))
vi.mock('@/features/listing-quality', () => ({
  getListingQualityScore: vi.fn(),
  ImprovementChecklist: () => null,
  QualityScoreCard: () => null,
}))

vi.mock('@/features/apartment-floorplan', () => ({
  ApartmentFloorplanSection: () => null,
}))

const property = {
  id: 'PROP-CAR-102',
  title: 'Demo apartment',
  category: 'Apartment',
  tag: 'empty',
  tagText: 'Available',
  description: 'Description',
  location: 'District 1',
  price: '14.5 million/month',
  priceNum: 14.5,
  area: '65 m2',
  areaNum: 65,
  rooms: '2 bedrooms',
  city: 'HCMC',
  district: 'District 1',
  ward: 'Ward 1',
  street: 'Main street',
  projectName: '',
  bedrooms: 2,
  bathrooms: 1,
  direction: 'East',
  balconyDirection: 'East',
  furniture: 'Full',
  moveInTime: 'Now',
  electricityPriceType: 'State rate',
  waterPriceType: 'State rate',
  internetPriceType: 'Included',
  amenities: [],
  isVerified: true,
  hasMedia: false,
  gallery: [],
  images360: [],
  landlord: null,
} satisfies ApartmentItem

describe('PropertyDetail backend resource identity', () => {
  beforeEach(() => {
    window.localStorage.clear()
    mocks.useParams.mockReturnValue({ id: '6a811b784cb8ecf7051f5e8d' })
    mocks.get.mockResolvedValue(property)
  })

  it('uses the route MongoDB id for apartment-scoped API widgets', async () => {
    render(<PropertyDetail />)

    await waitFor(() => {
      expect(screen.getByTestId('freshness-id')).toHaveTextContent(
        '6a811b784cb8ecf7051f5e8d'
      )
    })
    expect(screen.getByTestId('booking-id')).toHaveTextContent(
      '6a811b784cb8ecf7051f5e8d'
    )
    expect(screen.getByTestId('decision-id')).toHaveTextContent(
      '6a811b784cb8ecf7051f5e8d'
    )
  })

  it('renders apply button link to /properties/:id/apply when user is a tenant', async () => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
    )

    render(<PropertyDetail />)

    const applyLinks = await screen.findAllByRole('link', {
      name: /Đăng ký thuê/i,
    })
    expect(applyLinks).toHaveLength(2)
    for (const applyLink of applyLinks) {
      expect(applyLink).toBeInTheDocument()
      expect(applyLink).toHaveAttribute(
        'href',
        '/properties/6a811b784cb8ecf7051f5e8d/apply'
      )
    }

    const desktopCard = screen.getByTestId('rental-cta-card')
    expect(desktopCard).toHaveClass('hidden', 'lg:block')

    const bottomBar = screen.getByTestId('rental-cta-bottom-bar')
    expect(bottomBar).toHaveClass('lg:hidden')

    const toolbar = screen.getByTestId('property-toolbar')
    expect(
      within(toolbar).queryByRole('link', { name: /Đăng ký thuê/i })
    ).not.toBeInTheDocument()
  })

  it('disables the tenant application action when the availability projection is not available', async () => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
    )
    mocks.get.mockResolvedValue({
      ...property,
      rentalAvailabilityStatus: 'deposit-paid',
      rentalAvailabilityLabel: 'Đã đặt cọc',
    })

    render(<PropertyDetail />)

    const unavailableButtons = await screen.findAllByTestId(
      'rental-application-unavailable'
    )
    expect(unavailableButtons).toHaveLength(2)
    for (const btn of unavailableButtons) {
      expect(btn).toBeDisabled()
      expect(btn).toHaveTextContent('Chưa nhận hồ sơ')
    }
    expect(screen.getAllByText('Đã đặt cọc').length).toBeGreaterThan(0)
    expect(
      screen.queryByRole('link', { name: /Đăng ký thuê/i })
    ).not.toBeInTheDocument()
  })

  it('uses the newest availability projection after the detail fetch refreshes', async () => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
    )
    mocks.useParams.mockReturnValue({ id: 'apt-1' })
    mocks.get.mockResolvedValueOnce({
      ...property,
      id: 'apt-1',
      rentalAvailabilityStatus: 'reserved',
      rentalAvailabilityLabel: 'Có người giữ chỗ',
    })

    const view = render(<PropertyDetail />)
    const unavailableButtons = await screen.findAllByTestId(
      'rental-application-unavailable'
    )
    expect(unavailableButtons[0]).toBeDisabled()
    expect(unavailableButtons[0]).toHaveTextContent('Chưa nhận hồ sơ')

    mocks.useParams.mockReturnValue({ id: 'apt-2' })
    mocks.get.mockResolvedValueOnce({
      ...property,
      id: 'apt-2',
      rentalAvailabilityStatus: 'available',
      rentalAvailabilityLabel: 'Đang trống',
    })
    view.rerender(<PropertyDetail />)

    await waitFor(() => {
      const links = screen.getAllByRole('link', { name: /Đăng ký thuê/i })
      expect(links[0]).toHaveAttribute('href', '/properties/apt-2/apply')
    })
  })

  it.each([
    ['reserved', 'Có người giữ chỗ'],
    ['deposit-paid', 'Đã đặt cọc'],
    ['rented', 'Đang cho thuê'],
  ] as const)(
    'thay form đặt lịch bằng thông báo khi căn hộ %s',
    async (status, label) => {
      mocks.get.mockResolvedValue({
        ...property,
        rentalAvailabilityStatus: status,
        rentalAvailabilityLabel: label,
      })

      render(<PropertyDetail />)

      expect(
        await screen.findByText('Căn hộ này hiện không nhận lịch xem.')
      ).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(label)
      expect(screen.queryByTestId('booking-id')).not.toBeInTheDocument()
    }
  )

  describe('listing owner viewing own listing', () => {
    const landlord = {
      id: 'owner-1',
      fullName: 'Owner',
      email: 'owner@example.com',
      phone: '0900000000',
      avatar: '',
      kycStatus: 'verified',
    }
    const ownedProperty: ApartmentItem = { ...property, landlord }

    it.each([
      ['available', {}],
      [
        'unavailable',
        {
          rentalAvailabilityStatus: 'deposit-paid',
          rentalAvailabilityLabel: 'Đã đặt cọc',
        },
      ],
    ])('hides the rent action for the owner (%s)', async (_n, extra) => {
      window.localStorage.setItem(
        'user',
        JSON.stringify({ id: 'owner-1', roles: ['tenant'] })
      )
      mocks.get.mockResolvedValue({ ...ownedProperty, ...extra })

      render(<PropertyDetail />)

      // Căn đã cọc không còn form đặt lịch, nên chờ thanh công cụ thay vì booking-id
      await screen.findByTestId('decision-id')
      expect(
        screen.queryByRole('link', { name: /Đăng ký thuê/i })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('rental-application-unavailable')
      ).not.toBeInTheDocument()
      expect(screen.queryByTestId('rental-cta-card')).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('rental-cta-bottom-bar')
      ).not.toBeInTheDocument()
    })

    it('hides the rent action when the owner id comes from _id', async () => {
      window.localStorage.setItem(
        'user',
        JSON.stringify({ _id: 'owner-1', roles: ['tenant'] })
      )
      mocks.get.mockResolvedValue(ownedProperty)

      render(<PropertyDetail />)

      await screen.findByTestId('booking-id')
      expect(
        screen.queryByRole('link', { name: /Đăng ký thuê/i })
      ).not.toBeInTheDocument()
      expect(screen.queryByTestId('rental-cta-card')).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('rental-cta-bottom-bar')
      ).not.toBeInTheDocument()
    })

    it('still shows the rent action to a different tenant', async () => {
      window.localStorage.setItem(
        'user',
        JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
      )
      mocks.get.mockResolvedValue(ownedProperty)

      render(<PropertyDetail />)

      const links = await screen.findAllByRole('link', {
        name: /Đăng ký thuê/i,
      })
      expect(links.length).toBeGreaterThan(0)
    })

    it('still shows the rent action when the viewer has no id', async () => {
      window.localStorage.setItem('user', JSON.stringify({ roles: ['tenant'] }))
      mocks.get.mockResolvedValue({
        ...property,
        landlord: { ...landlord, id: undefined },
      })

      render(<PropertyDetail />)

      const links = await screen.findAllByRole('link', {
        name: /Đăng ký thuê/i,
      })
      expect(links.length).toBeGreaterThan(0)
    })
  })

  it('does not leak forbidden copy or raw uppercase enum codes in rendered text', async () => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ id: 'tenant-1', roles: ['tenant'] })
    )
    const { container } = render(<PropertyDetail />)
    await screen.findByTestId('booking-id')

    expect(container.textContent).not.toMatch(/Đặt thuê căn hộ/i)
    expect(container.textContent).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){2,}/)
  })

  it('renders the finance and reviews tabs and handles tab switching', async () => {
    render(<PropertyDetail />)

    const financeTab = await screen.findByRole('tab', {
      name: /Tài chính & Chi phí/i,
    })
    const reviewsTab = screen.getByRole('tab', { name: /Đánh giá/i })

    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(financeTab).toHaveAttribute('aria-selected', 'true')
    expect(reviewsTab).toHaveAttribute('aria-selected', 'false')

    fireEvent.click(reviewsTab)
    expect(reviewsTab).toHaveAttribute('aria-selected', 'true')
    expect(financeTab).toHaveAttribute('aria-selected', 'false')
  })

  it('renders an explicit error instead of substituting mock data for a missing API property', async () => {
    mocks.useParams.mockReturnValue({ id: 'PROP-CAR-102' })
    mocks.get.mockRejectedValue(new Error('Property not found'))
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    render(<PropertyDetail />)

    expect(
      await screen.findByText('Không thể tải thông tin căn hộ này từ máy chủ.')
    ).toBeInTheDocument()
    expect(screen.queryByTestId('booking-id')).not.toBeInTheDocument()
    errorSpy.mockRestore()
  })
})
