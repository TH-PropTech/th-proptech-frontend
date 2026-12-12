'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { Card } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  Calendar,
  Clock,
  User,
  Phone,
  Check,
  X,
  CheckCircle2,
  RotateCw,
  Video,
  MapPin,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import type { UseProfileReturn } from '../model/use-profile'
import type { Appointment } from '../model/types'
import type { AppointmentFilterStatus } from '../model/use-profile-appointments'

interface TabAppointmentsProps {
  profile: UseProfileReturn
}

const FILTER_TABS: { id: AppointmentFilterStatus; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ duyệt' },
  { id: 'confirmed', label: 'Đã xác nhận' },
  { id: 'rejected', label: 'Bị từ chối' },
  { id: 'cancelled', label: 'Đã hủy' },
  { id: 'completed', label: 'Hoàn thành' },
]

const STATUS_BADGE: Record<
  Appointment['status'],
  { label: string; className: string }
> = {
  pending: {
    label: 'Chờ duyệt',
    className: 'bg-warning-soft text-warning border-warning/20',
  },
  confirmed: {
    label: 'Đã xác nhận',
    className: 'bg-success-soft text-success border-success/20',
  },
  rejected: {
    label: 'Bị từ chối',
    className: 'bg-danger-soft text-danger border-danger/20',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'bg-surface-muted text-muted border-border',
  },
  completed: {
    label: 'Hoàn thành',
    className: 'bg-primary-soft text-primary border-primary/20',
  },
}

const METHOD_LABEL: Record<NonNullable<Appointment['method']>, string> = {
  onsite: 'Trực tiếp',
  video: 'Video call',
}

export function TabAppointments({
  profile,
}: TabAppointmentsProps): React.ReactElement {
  const {
    role,
    appointments,
    appointmentStatusCounts,
    appointmentFilter,
    setAppointmentFilter,
    appointmentsLoading,
    refreshAppointments,
    handleApproveAppointment,
    handleRejectAppointment,
    handleCancelAppointment,
    handleCompleteAppointment,
  } = profile

  const [rejectingId, setRejectingId] = React.useState<string | null>(null)
  const [rejectReason, setRejectReason] = React.useState('')

  const totalCount =
    appointmentStatusCounts.pending +
    appointmentStatusCounts.confirmed +
    appointmentStatusCounts.rejected +
    appointmentStatusCounts.cancelled +
    appointmentStatusCounts.completed

  const getTabCount = (id: AppointmentFilterStatus): number =>
    id === 'all' ? totalCount : appointmentStatusCounts[id]

  const submitReject = () => {
    const trimmed = rejectReason.trim()
    if (!trimmed) {
      toast.error('Vui lòng nhập lý do từ chối lịch hẹn.')
      return
    }
    if (rejectingId) {
      void handleRejectAppointment(rejectingId, trimmed)
      setRejectingId(null)
      setRejectReason('')
    }
  }

  return (
    <div className="space-y-5">
      <Card className="bg-white border border-border rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-primary shrink-0" />
            <div>
              <h3 className="font-marketing text-base font-bold text-fg">
                {role === 'landlord'
                  ? 'Lịch hẹn xem nhà từ khách'
                  : 'Lịch hẹn xem nhà của bạn'}
              </h3>
              <p className="text-xs text-muted">
                {role === 'landlord'
                  ? 'Theo dõi, xác nhận hoặc đánh dấu hoàn thành các lịch hẹn xem căn hộ.'
                  : 'Theo dõi trạng thái lịch hẹn đã đặt, thông tin liên hệ chủ nhà và hủy lịch khi cần.'}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => void refreshAppointments()}
            disabled={appointmentsLoading}
            className="h-9 px-3.5 rounded-full text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${appointmentsLoading ? 'animate-spin' : ''}`}
            />
            Làm mới
          </Button>
        </div>

        {/* 6 Status Filter Tabs */}
        <div
          role="tablist"
          aria-label="Lọc lịch hẹn theo trạng thái"
          className="flex flex-wrap gap-2"
        >
          {FILTER_TABS.map(tab => {
            const active = appointmentFilter === tab.id
            const count = getTabCount(tab.id)
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setAppointmentFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-fg border-border hover:bg-surface-muted'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-surface-muted text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Content */}
        {appointmentsLoading ? (
          <div className="space-y-3 py-4" aria-busy="true">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-surface-muted/70 animate-pulse border border-border/40"
              />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="py-10 text-center space-y-2 border border-dashed border-border rounded-2xl bg-surface/30">
            <Calendar className="h-8 w-8 text-subtle mx-auto" />
            <p className="text-sm font-semibold text-fg">
              Chưa có lịch hẹn nào
            </p>
            <p className="text-xs text-muted">
              {role === 'landlord'
                ? 'Khi khách đặt lịch xem căn hộ của bạn, yêu cầu sẽ hiển thị tại đây.'
                : 'Bạn có thể đặt lịch xem phòng trực tiếp từ trang chi tiết căn hộ.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map(apt => {
              const badge = STATUS_BADGE[apt.status]
              const methodText = apt.method
                ? METHOD_LABEL[apt.method]
                : 'Trực tiếp'
              const counterpartyLabel =
                role === 'landlord' ? 'Khách thuê' : 'Chủ nhà'
              const counterpartyName =
                role === 'landlord'
                  ? apt.guestName || 'Chưa cập nhật'
                  : apt.landlordName || 'Chưa cập nhật'
              const counterpartyPhone =
                role === 'landlord'
                  ? apt.phone || 'Chưa cập nhật'
                  : apt.landlordPhone || 'Chưa cập nhật'

              return (
                <div
                  key={apt.id}
                  className="border border-border/70 rounded-2xl p-4 bg-surface/30 flex flex-col md:flex-row md:items-start justify-between gap-4 text-xs"
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {apt.propertyId ? (
                        <Link
                          href={`/properties/${apt.propertyId}` as Route}
                          className="font-display font-bold text-sm text-fg hover:text-primary inline-flex items-center gap-1"
                        >
                          <span>{apt.propertyName}</span>
                          <ExternalLink className="h-3.5 w-3.5 text-subtle" />
                        </Link>
                      ) : (
                        <span className="font-display font-bold text-sm text-fg">
                          {apt.propertyName}
                        </span>
                      )}

                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold gap-1 bg-white whitespace-nowrap shrink-0"
                      >
                        {apt.method === 'video' ? (
                          <Video className="h-3 w-3 text-primary" />
                        ) : (
                          <MapPin className="h-3 w-3 text-primary" />
                        )}
                        {methodText}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-x-5 gap-y-1.5 text-muted">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-subtle shrink-0" />
                        <span>
                          {counterpartyLabel}:{' '}
                          <strong className="text-fg">
                            {counterpartyName}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-subtle shrink-0" />
                        <span>
                          SĐT:{' '}
                          <strong className="text-fg">
                            {counterpartyPhone}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-subtle shrink-0" />
                        <span>
                          Ngày:{' '}
                          <strong className="text-fg">
                            {apt.date || 'Chưa cập nhật'}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-subtle shrink-0" />
                        <span>
                          Giờ:{' '}
                          <strong className="text-fg">
                            {apt.time || 'Chưa cập nhật'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {apt.note ? (
                      <div className="flex items-start gap-1.5 text-xs text-muted bg-white/80 p-2 rounded-xl border border-border/50">
                        <FileText className="h-3.5 w-3.5 mt-0.5 text-subtle shrink-0" />
                        <span>
                          Ghi chú: <span className="text-fg">{apt.note}</span>
                        </span>
                      </div>
                    ) : null}

                    {apt.status === 'rejected' ? (
                      <div className="flex items-start gap-1.5 text-xs text-danger bg-danger-soft/20 p-2 rounded-xl border border-danger/20">
                        <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                          Lý do từ chối:{' '}
                          <strong>
                            {apt.rejectedReason?.trim() ||
                              'Không có lý do cụ thể'}
                          </strong>
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-bold px-3 py-1 rounded-full border whitespace-nowrap shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>

                    {role === 'tenant' &&
                      (apt.status === 'pending' ||
                        apt.status === 'confirmed') && (
                        <Button
                          type="button"
                          onClick={() => void handleCancelAppointment(apt.id)}
                          variant="outline"
                          className="border border-danger/30 hover:bg-danger-soft/20 text-danger text-xs font-bold rounded-full h-8 px-3.5 flex items-center gap-1 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Hủy lịch
                        </Button>
                      )}

                    {role === 'landlord' && apt.status === 'pending' && (
                      <>
                        <Button
                          type="button"
                          onClick={() => void handleApproveAppointment(apt.id)}
                          className="bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-full h-8 px-3.5 flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Xác nhận
                        </Button>
                        <Button
                          type="button"
                          onClick={() => setRejectingId(apt.id)}
                          variant="outline"
                          className="border border-border hover:bg-surface-muted text-fg text-xs font-bold rounded-full h-8 px-3.5 flex items-center gap-1 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Từ chối
                        </Button>
                      </>
                    )}

                    {role === 'landlord' && apt.status === 'confirmed' && (
                      <Button
                        type="button"
                        onClick={() => void handleCompleteAppointment(apt.id)}
                        className="bg-success hover:bg-success/90 text-white text-xs font-bold rounded-full h-8 px-3.5 flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã xem phòng
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Dialog
        open={Boolean(rejectingId)}
        onOpenChange={open => {
          if (!open) {
            setRejectingId(null)
            setRejectReason('')
          }
        }}
      >
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-base">
              Từ chối lịch hẹn xem nhà
            </DialogTitle>
            <DialogDescription className="text-xs text-muted">
              Vui lòng nhập lý do từ chối để khách thuê nắm được thông tin và
              đặt lại lịch phù hợp hơn.
            </DialogDescription>
          </DialogHeader>

          <textarea
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            rows={3}
            placeholder="Ví dụ: Khung giờ này tôi bận đột xuất, bạn vui lòng chọn khung giờ khác..."
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRejectingId(null)
                setRejectReason('')
              }}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={submitReject}
              className="bg-danger hover:bg-danger/90 text-white"
            >
              Xác nhận từ chối
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
