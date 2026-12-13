'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  Eye,
  FileText,
  Home,
  PawPrint,
  RotateCcw,
  Users,
} from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { formatVnd } from '@/shared/lib/format-vnd'
import { getMyContracts } from '@/features/contracts'
import { getApplicationReasonLabel } from '../lib/application-labels'
import {
  getApplicationContractId,
  isClosedApplication,
} from '../lib/application-list-helpers'
import { ApplicationContractAction } from './application-contract-action'
import { ApplicationStatusBadge } from './application-status-badge'
import { ApplicationStatusFilter } from './application-status-filter'
import {
  filterOtherContracts,
  OtherContractsSection,
  readCurrentUserId,
} from './other-contracts-section'
import { useLandlordApplications } from '../model/use-landlord-applications'
import type { RentalApplicationItem } from '../api/rental-application-api'

export interface LandlordApplicationListProps {
  onSelectApplication?: (app: RentalApplicationItem) => void
}

export function LandlordApplicationList({
  onSelectApplication,
}: LandlordApplicationListProps): React.ReactElement {
  const {
    applications,
    counts,
    filter,
    setFilter,
    isLoading,
    isError,
    refetch,
    setSelectedApplication,
  } = useLandlordApplications()

  const myContracts = useQuery({
    queryKey: ['my-contracts'],
    queryFn: getMyContracts,
    enabled: filter === 'has-contract',
  })

  const currentUserId = React.useMemo(() => readCurrentUserId(), [])
  const otherContracts = React.useMemo(() => {
    if (filter !== 'has-contract' || !myContracts.data) return []
    return filterOtherContracts(myContracts.data, 'landlord', currentUserId)
  }, [filter, myContracts.data, currentUserId])

  const handleOpenDetail = (app: RentalApplicationItem) => {
    setSelectedApplication(app)
    onSelectApplication?.(app)
  }

  const renderCard = (item: RentalApplicationItem) => {
    const snapshot = item.packageSnapshot
    const duration = snapshot?.durationMonths ?? 12
    const rent = snapshot?.monthlyRent ?? 0
    const deposit = snapshot?.resolvedDepositAmount ?? 0

    const formattedDate = (() => {
      try {
        return new Date(item.moveInDate).toLocaleDateString('vi-VN')
      } catch {
        return item.moveInDate
      }
    })()

    const isPending = item.status === 'pending'
    const isRejected = item.status === 'rejected'
    const hasContract = Boolean(getApplicationContractId(item))

    return (
      <article
        key={item._id}
        data-testid={`landlord-application-item-${item._id}`}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:border-border-strong md:flex-row md:items-center"
      >
        <div className="min-w-0 space-y-2">
          <div className="space-y-1">
            <h3 className="truncate font-display text-sm font-bold text-fg">
              {item.tenantName || 'Người thuê chưa cập nhật tên'}
            </h3>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-fg">
              <Home aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
              <span className="truncate">
                {item.apartmentTitle || 'Chưa cập nhật'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-muted">
              #{item._id.slice(-8)}
            </span>
            <ApplicationStatusBadge status={item.status} />
            {item.occupation && (
              <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg">
                <Briefcase aria-hidden="true" className="h-3 w-3 text-muted" />
                <span>{item.occupation}</span>
              </span>
            )}
            {item.hasPets && (
              <span className="inline-flex items-center gap-1 rounded-md bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-strong">
                <PawPrint aria-hidden="true" className="h-3 w-3" />
                <span>Có thú cưng</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Calendar
                aria-hidden="true"
                className="h-3.5 w-3.5 text-primary"
              />
              Dọn vào: <strong className="text-fg">{formattedDate}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Users aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
              Số người: <strong className="text-fg">{item.occupants}</strong>
            </span>
            <span>
              Gói: <strong className="text-fg">{duration} tháng</strong>
            </span>
            {rent > 0 && (
              <span>
                Giá thuê:{' '}
                <strong className="text-fg">{formatVnd(rent)}/tháng</strong>
              </span>
            )}
            {deposit > 0 && (
              <span>
                Cọc: <strong className="text-fg">{formatVnd(deposit)}</strong>
              </span>
            )}
          </div>

          {item.notes && (
            <p className="text-xs text-muted italic line-clamp-1">
              &quot;{item.notes}&quot;
            </p>
          )}

          {isRejected && item.reasonCode && (
            <p className="text-xs text-danger-strong">
              Lý do từ chối:{' '}
              <strong>{getApplicationReasonLabel(item.reasonCode)}</strong>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isPending ? (
            <Button
              size="sm"
              onClick={() => handleOpenDetail(item)}
              className="min-h-11 md:min-h-0 whitespace-nowrap flex items-center gap-1.5 shadow-sm hover:opacity-90 cursor-pointer"
              data-testid={`review-btn-${item._id}`}
            >
              <Eye aria-hidden="true" className="h-4 w-4" />
              <span>Thẩm định hồ sơ</span>
            </Button>
          ) : hasContract ? (
            <ApplicationContractAction application={item} role="landlord" />
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOpenDetail(item)}
              className="min-h-11 md:min-h-0 whitespace-nowrap flex items-center gap-1.5 border-border text-xs cursor-pointer"
            >
              <Eye aria-hidden="true" className="h-4 w-4" />
              <span>Chi tiết</span>
            </Button>
          )}
        </div>
      </article>
    )
  }

  const openItems =
    filter === 'all'
      ? applications.filter(item => !isClosedApplication(item))
      : applications
  const closedItems =
    filter === 'all'
      ? applications.filter(item => isClosedApplication(item))
      : []

  const isHasContractEmpty =
    filter === 'has-contract' &&
    applications.length === 0 &&
    otherContracts.length === 0

  return (
    <div className="space-y-4">
      <ApplicationStatusFilter
        filter={filter}
        counts={counts}
        onChange={setFilter}
      />

      {/* Loading state */}
      {isLoading && (
        <div data-testid="landlord-application-loading" className="space-y-3">
          <div className="h-28 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-28 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div
          data-testid="landlord-application-error"
          className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger-strong"
        >
          <div className="flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <p>Không tải được danh sách hồ sơ thuê gửi tới bạn.</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 min-h-11 md:min-h-0 whitespace-nowrap border-danger/40 bg-surface"
            onClick={() => refetch()}
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            <span>Thử lại</span>
          </Button>
        </div>
      )}

      {/* Empty state for has-contract */}
      {!isLoading && !isError && isHasContractEmpty && (
        <div
          data-testid="landlord-has-contract-empty"
          className="rounded-2xl border border-border bg-surface p-8 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
            <FileText aria-hidden="true" className="h-6 w-6" />
          </div>
          <h3 className="mt-3 font-display text-base font-bold text-fg">
            Chưa có hợp đồng nào
          </h3>
          <div className="mt-5">
            <Button
              asChild
              size="sm"
              className="min-h-11 md:min-h-0 whitespace-nowrap shadow-sm"
            >
              <Link href={'/profile?tab=listings' as Route}>
                <span>Tin đăng của tôi</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Empty state for other filters */}
      {!isLoading &&
        !isError &&
        filter !== 'has-contract' &&
        applications.length === 0 && (
          <div
            data-testid="landlord-application-empty"
            className="rounded-2xl border border-border bg-surface p-8 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
              <FileText aria-hidden="true" className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-fg">
              Chưa có hồ sơ thuê nào
            </h3>
            <p className="mt-1 text-xs text-muted max-w-md mx-auto">
              {filter === 'all'
                ? 'Hiện tại chưa có khách thuê nào gửi hồ sơ cho các căn hộ của bạn. Hồ sơ mới sẽ hiển thị tại đây khi có người đăng ký.'
                : 'Không có hồ sơ nào trong trạng thái đã chọn.'}
            </p>
          </div>
        )}

      {/* Applications list */}
      {!isLoading && !isError && applications.length > 0 && (
        <div data-testid="landlord-application-list" className="space-y-3">
          {openItems.map(renderCard)}

          {closedItems.length > 0 && (
            <details
              data-testid="landlord-closed-applications-group"
              className="rounded-2xl border border-border bg-surface/60 p-4"
            >
              <summary className="cursor-pointer text-sm font-semibold text-muted select-none">
                Đã kết thúc ({closedItems.length})
              </summary>
              <div className="mt-3 space-y-3">
                {closedItems.map(renderCard)}
              </div>
            </details>
          )}
        </div>
      )}

      {!isLoading && !isError && filter === 'has-contract' && (
        <OtherContractsSection contracts={otherContracts} />
      )}
    </div>
  )
}
