import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { UseProfileReturn } from '../model/use-profile'
import type { Appointment } from '../model/types'
import { TabAppointments } from './tab-appointments'

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}))

const sampleAppointments: Appointment[] = [
  {
    id: 'apt-1',
    guestName: 'Nguyễn Văn A',
    phone: '0901234567',
    landlordName: 'Trần Chủ Nhà',
    landlordPhone: '0909888777',
    propertyId: 'prop-1',
    propertyName: 'Masteri Thảo Điền 2PN',
    date: '15/12/2026',
    time: '09:30',
    method: 'onsite',
    note: 'Xem ban công',
    rejectedReason: null,
    status: 'pending',
  },
  {
    id: 'apt-2',
    guestName: 'Lê Thị B',
    phone: '0912345678',
    landlordName: 'Trần Chủ Nhà',
    landlordPhone: '0909888777',
    propertyId: 'prop-2',
    propertyName: 'Vinhomes Central Park',
    date: '16/12/2026',
    time: '14:00',
    method: 'video',
    note: null,
    rejectedReason: 'Khung giờ này đã có khách khác',
    status: 'rejected',
  },
]

const makeProfile = (
  overrides: Partial<UseProfileReturn> = {}
): UseProfileReturn =>
  ({
    role: 'tenant',
    appointments: sampleAppointments,
    appointmentStatusCounts: {
      pending: 1,
      confirmed: 0,
      rejected: 1,
      cancelled: 0,
      completed: 0,
    },
    appointmentFilter: 'all',
    setAppointmentFilter: vi.fn(),
    appointmentsLoading: false,
    refreshAppointments: vi.fn(),
    handleApproveAppointment: vi.fn(),
    handleRejectAppointment: vi.fn(),
    handleCancelAppointment: vi.fn(),
    handleCompleteAppointment: vi.fn(),
    ...overrides,
  }) as unknown as UseProfileReturn

describe('TabAppointments', () => {
  it('renders 6 status filter tabs with counts and Vietnamese appointment details for tenant', () => {
    render(<TabAppointments profile={makeProfile()} />)

    expect(screen.getByRole('tab', { name: /Tất cả\s*2/ })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Chờ duyệt\s*1/ })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Bị từ chối\s*1/ })).toBeDefined()

    expect(screen.getByText('Masteri Thảo Điền 2PN')).toBeDefined()
    expect(screen.getByText('Trực tiếp')).toBeDefined()
    expect(screen.getByText('Video call')).toBeDefined()
    expect(screen.getByText('Xem ban công')).toBeDefined()
    expect(screen.getByText('Khung giờ này đã có khách khác')).toBeDefined()
    expect(screen.getAllByText('Trần Chủ Nhà').length).toBeGreaterThan(0)

    // No raw backend identifiers leaked
    expect(document.body.textContent ?? '').not.toMatch(
      /\b(onsite|pending|rejected|cancelled|completed)\b/
    )
  })

  it('calls setAppointmentFilter when clicking a status tab and onCancel for tenant', () => {
    const setAppointmentFilter = vi.fn()
    const handleCancelAppointment = vi.fn()
    render(
      <TabAppointments
        profile={makeProfile({
          setAppointmentFilter,
          handleCancelAppointment,
        })}
      />
    )

    fireEvent.click(screen.getByRole('tab', { name: /Chờ duyệt/ }))
    expect(setAppointmentFilter).toHaveBeenCalledWith('pending')

    fireEvent.click(screen.getByRole('button', { name: /Hủy lịch/ }))
    expect(handleCancelAppointment).toHaveBeenCalledWith('apt-1')
  })

  it('allows landlord to approve pending and complete confirmed appointments', () => {
    const handleApproveAppointment = vi.fn()
    const handleCompleteAppointment = vi.fn()
    render(
      <TabAppointments
        profile={makeProfile({
          role: 'landlord',
          appointments: [
            sampleAppointments[0]!,
            { ...sampleAppointments[1]!, id: 'apt-3', status: 'confirmed' },
          ],
          handleApproveAppointment,
          handleCompleteAppointment,
        })}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận/ }))
    expect(handleApproveAppointment).toHaveBeenCalledWith('apt-1')

    fireEvent.click(screen.getByRole('button', { name: /Đã xem phòng/ }))
    expect(handleCompleteAppointment).toHaveBeenCalledWith('apt-3')
  })
})
