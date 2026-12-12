import * as React from 'react'
import { toast } from 'sonner'
import { apiClient } from '@/shared/api/api-client'
import { Appointment, AppointmentStatusCounts } from './types'

export type AppointmentFilterStatus = 'all' | Appointment['status']

interface BookingItem {
  _id?: string
  id?: string
  tenantName?: string | null
  tenantPhone?: string | null
  landlordName?: string | null
  landlordPhone?: string | null
  apartmentId?: string
  apartmentTitle?: string
  visitAt?: string
  method?: 'onsite' | 'video'
  note?: string | null
  rejectedReason?: string | null
  status?: Appointment['status']
}

interface BookingResponse {
  items?: BookingItem[]
  statusCounts?: AppointmentStatusCounts
}

const EMPTY_COUNTS: AppointmentStatusCounts = {
  pending: 0,
  confirmed: 0,
  rejected: 0,
  cancelled: 0,
  completed: 0,
}

export function useProfileAppointments(role: 'tenant' | 'landlord' = 'tenant') {
  const [appointments, setAppointments] = React.useState<Appointment[]>([])
  const [statusCounts, setStatusCounts] =
    React.useState<AppointmentStatusCounts>(EMPTY_COUNTS)
  const [statusFilter, setStatusFilter] =
    React.useState<AppointmentFilterStatus>('all')
  const [loading, setLoading] = React.useState(false)

  const fetchAppointments = React.useCallback(async () => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!token) {
      setAppointments([])
      setStatusCounts(EMPTY_COUNTS)
      return
    }

    setLoading(true)
    try {
      const base = role === 'landlord' ? '/bookings/landlord' : '/bookings/my'
      const params = new URLSearchParams({ limit: '100' })
      if (statusFilter !== 'all') {
        params.set('status', statusFilter)
      }
      const response = await apiClient.get<BookingResponse>(
        `${base}?${params.toString()}`
      )
      const items = response?.items || []

      const mapped: Appointment[] = items.map((b: BookingItem) => ({
        id: b._id || b.id || '',
        guestName: b.tenantName || 'Ẩn danh',
        phone: b.tenantPhone || 'Chưa cập nhật',
        landlordName: b.landlordName ?? null,
        landlordPhone: b.landlordPhone ?? null,
        propertyId: b.apartmentId || '',
        propertyName: b.apartmentTitle || 'Căn hộ',
        date: b.visitAt ? new Date(b.visitAt).toLocaleDateString('vi-VN') : '',
        time: b.visitAt
          ? new Date(b.visitAt).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
        visitAt: b.visitAt,
        method: b.method,
        note: b.note ?? null,
        rejectedReason: b.rejectedReason ?? null,
        status: b.status || 'pending',
      }))
      setAppointments(mapped)

      if (response?.statusCounts) {
        setStatusCounts(response.statusCounts)
      } else {
        const computed: AppointmentStatusCounts = { ...EMPTY_COUNTS }
        for (const item of mapped) {
          computed[item.status] += 1
        }
        setStatusCounts(computed)
      }
    } catch (err) {
      console.error('Failed to fetch appointments:', err)
      setAppointments([])
    } finally {
      setLoading(false)
    }
  }, [role, statusFilter])

  React.useEffect(() => {
    const timer = setTimeout(() => {
      fetchAppointments()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchAppointments])

  const handleApproveAppointment = async (id: string): Promise<void> => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!token) {
      toast.error('Vui lòng đăng nhập để thực hiện thao tác')
      return
    }

    try {
      await apiClient.patch(`/bookings/${id}/status`, { status: 'confirmed' })
      toast.success('Đã xác nhận lịch hẹn xem nhà!')
      await fetchAppointments()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể xác nhận lịch hẹn'
      toast.error(message)
    }
  }

  const handleRejectAppointment = async (
    id: string,
    reason: string
  ): Promise<void> => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!token) {
      toast.error('Vui lòng đăng nhập để thực hiện thao tác')
      return
    }

    try {
      await apiClient.patch(`/bookings/${id}/status`, {
        status: 'rejected',
        rejectedReason: reason,
      })
      toast.info('Đã từ chối lịch hẹn xem nhà.')
      await fetchAppointments()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể từ chối lịch hẹn'
      toast.error(message)
    }
  }

  const handleCancelAppointment = async (id: string): Promise<void> => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!token) {
      toast.error('Vui lòng đăng nhập để thực hiện thao tác')
      return
    }

    try {
      await apiClient.patch(`/bookings/${id}/cancel`, {})
      toast.success('Đã hủy lịch hẹn xem nhà thành công!')
      await fetchAppointments()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể hủy lịch hẹn'
      toast.error(message)
    }
  }

  const handleCompleteAppointment = async (id: string): Promise<void> => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null
    if (!token) {
      toast.error('Vui lòng đăng nhập để thực hiện thao tác')
      return
    }

    try {
      await apiClient.patch(`/bookings/${id}/status`, { status: 'completed' })
      toast.success('Đã đánh dấu lịch hẹn xem nhà hoàn tất!')
      await fetchAppointments()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể cập nhật lịch hẹn'
      toast.error(message)
    }
  }

  return {
    appointments,
    statusCounts,
    statusFilter,
    setStatusFilter,
    loading,
    fetchAppointments,
    handleApproveAppointment,
    handleRejectAppointment,
    handleCancelAppointment,
    handleCompleteAppointment,
  }
}
