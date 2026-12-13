'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { Route } from 'next'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  FileSignature,
  FileText,
  Home,
  RotateCcw,
  Users,
} from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { formatVnd } from '@/shared/lib/format-vnd'
import { getMyContracts, needsTenantAction } from '@/features/contracts'
import { getMyRentalApplications } from '../api/rental-application-api'
import type { RentalApplicationItem } from '../api/rental-application-api'
import { getApplicationReasonLabel } from '../lib/application-labels'
import {
  countApplicationsByFilter,
  filterApplications,
  isClosedApplication,
  parseApplicationFilter,
  sortApplications,
  type ApplicationFilterStatus,
} from '../lib/application-list-helpers'
import { ApplicationContractAction } from './application-contract-action'
import { ApplicationDetailDialog } from './application-detail-dialog'
import { ApplicationStatusBadge } from './application-status-badge'
import { ApplicationStatusFilter } from './application-status-filter'
import {
  filterOtherContracts,
  OtherContractsSection,
  readCurrentUserId,
} from './other-contracts-section'

export function ApplicationList(): React.ReactElement {
  const searchParams = useSearchParams()
  const urlFilter = parseApplicationFilter(searchParams?.get('filter'))
  const [prevUrlFilter, setPrevUrlFilter] = React.useState(urlFilter)
  const [filter, setFilterState] =
    React.useState<ApplicationFilterStatus>(urlFilter)

  if (prevUrlFilter !== urlFilter) {
    setPrevUrlFilter(urlFilter)
    setFilterState(urlFilter)
  }

  const setFilter = React.useCallback((next: ApplicationFilterStatus) => {
    setFilterState(next)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (next === 'all') {
        params.delete('filter')
      } else {
        params.set('filter', next)
      }
      const query = params.toString()
      const nextUrl = query
        ? `${window.location.pathname}?${query}`
        : window.location.pathname
      window.history.replaceState(null, '', nextUrl)
    }
  }, [])

  const [detailApp, setDetailApp] =
    React.useState<RentalApplicationItem | null>(null)
  const applications = useQuery({
    queryKey: ['rental-applications', 'mine'],
    queryFn: getMyRentalApplications,
  })
  const myContracts = useQuery({
    queryKey: ['my-contracts'],
    queryFn: getMyContracts,
    enabled: filter === 'has-contract',
  })

  const items = React.useMemo(
    () => applications.data?.items ?? [],
    [applications.data?.items]
  )
  const counts = React.useMemo(() => countApplicationsByFilter(items), [items])
  const filteredItems = React.useMemo(
    () => sortApplications(filterApplications(items, filter), 'tenant'),
    [items, filter]
  )
  const currentUserId = React.useMemo(() => readCurrentUserId(), [])
  const otherContracts = React.useMemo(() => {
    if (filter !== 'has-contract' || !myContracts.data) return []
    return filterOtherContracts(myContracts.data, 'tenant', currentUserId)
  }, [filter, myContracts.data, currentUserId])

  if (applications.isLoading) {
    return (
      <div data-testid="application-list-loading" className="space-y-3">
        <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
      </div>
    )
  }

  if (applications.isError) {
    return (
      <div
        data-testid="application-list-error"
        className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger-strong"
      >
        <div className="flex items-center gap-2">
          <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <p>Không tải được danh sách hồ sơ thuê.</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="mt-3 min-h-11 md:min-h-0 whitespace-nowrap border-danger/40 bg-surface"
          onClick={() => applications.refetch()}
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          <span>Thử lại</span>
        </Button>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div
        data-testid="application-list-empty"
        className="rounded-2xl border border-border bg-surface p-8 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
          <FileText aria-hidden="true" className="h-6 w-6" />
        </div>
        <h3 className="mt-3 font-display text-base font-bold text-fg">
          Chưa có hồ sơ thuê nào
        </h3>
        <p className="mt-1 text-xs text-muted">
          Bạn chưa gửi hồ sơ thuê căn hộ nào. Hãy tìm kiếm căn hộ phù hợp và gửi
          hồ sơ thuê.
        </p>
        <div className="mt-5">
          <Button
            asChild
            size="sm"
            className="min-h-11 md:min-h-0 whitespace-nowrap shadow-sm"
          >
            <Link href={'/properties' as Route}>
              <span>Khám phá căn hộ cho thuê</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const renderCard = (item: RentalApplicationItem) => {
    const snapshot = item.packageSnapshot
    const duration = snapshot?.durationMonths ?? 12
    const rent = snapshot?.monthlyRent ?? 0

    const formattedDate = (() => {
      try {
        return new Date(item.moveInDate).toLocaleDateString('vi-VN')
      } catch {
        return item.moveInDate
      }
    })()

    const contractStatus = item.contractHandoff?.contractStatus ?? null
    const signedByTenant = item.contractHandoff?.signedByTenant
    const hasReadyContract = item.contractHandoff
      ? item.contractHandoff.state === 'ready' &&
        Boolean(item.contractHandoff.contractId)
      : Boolean(item.contractId)
    const isAccepted = item.status === 'accepted'
    const isRejected = item.status === 'rejected'
    const isProvisioningFailed =
      isAccepted &&
      (item.contractHandoff?.state === 'failed' ||
        item.provisioningStatus === 'failed')
    const isProvisioning =
      isAccepted &&
      (item.contractHandoff?.state === 'provisioning' ||
        (!item.contractId &&
          item.provisioningStatus !== 'failed' &&
          item.provisioningStatus !== 'not-started'))
    const needsSigning =
      isAccepted &&
      hasReadyContract &&
      contractStatus === 'awaiting-signature' &&
      signedByTenant !== true
    const hasActionHighlight =
      isAccepted &&
      hasReadyContract &&
      needsTenantAction(contractStatus, signedByTenant)

    return (
      <article
        key={item._id}
        data-testid={`application-item-${item._id}`}
        className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-sm md:flex-row md:items-center ${
          hasActionHighlight
            ? 'border-primary/40 bg-primary-soft/10 ring-1 ring-primary/20'
            : 'border-border bg-surface'
        }`}
      >
        <div className="flex min-w-0 items-start gap-3.5">
          {item.apartmentThumbnail ? (
            <Image
              src={item.apartmentThumbnail}
              alt={item.apartmentTitle || 'Căn hộ'}
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted text-muted">
              <Home aria-hidden="true" className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0 space-y-2">
            <div className="space-y-1">
              <h3 className="truncate font-display text-sm font-bold text-fg">
                {item.apartmentTitle || 'Chưa cập nhật'}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-muted">
                  #{item._id.slice(-8)}
                </span>
                <ApplicationStatusBadge status={item.status} />
                {needsSigning && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning-strong">
                    <FileSignature className="h-3 w-3" aria-hidden="true" />
                    Cần ký ngay
                  </span>
                )}
              </div>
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
                <Users
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-primary"
                />
                <strong className="text-fg">{item.occupants}</strong> người
              </span>
              <span>
                Gói: <strong className="text-fg">{duration} tháng</strong>
              </span>
              {rent > 0 ? (
                <span>
                  Giá thuê:{' '}
                  <strong className="text-fg">{formatVnd(rent)}/tháng</strong>
                </span>
              ) : null}
            </div>

            {isRejected && item.reasonCode ? (
              <p className="text-xs text-danger-strong">
                Lý do từ chối: {getApplicationReasonLabel(item.reasonCode)}
              </p>
            ) : null}

            {isProvisioning ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-info-soft px-2.5 py-1 text-[11px] font-medium text-info">
                <Clock aria-hidden="true" className="h-3 w-3 animate-spin" />
                <span>
                  Hệ thống đang chuẩn bị hợp đồng số, vui lòng chờ trong giây
                  lát…
                </span>
              </div>
            ) : null}

            {isProvisioningFailed ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning-strong">
                <AlertCircle aria-hidden="true" className="h-3 w-3" />
                <span>
                  Chuẩn bị hợp đồng số thất bại. Vui lòng liên hệ hỗ trợ hoặc
                  thử lại sau.
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11 md:min-h-0 whitespace-nowrap flex items-center gap-1 border-border text-xs"
            onClick={() => setDetailApp(item)}
          >
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Xem hồ sơ</span>
          </Button>

          {hasReadyContract ? (
            <ApplicationContractAction application={item} role="tenant" />
          ) : (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="min-h-11 md:min-h-0 whitespace-nowrap flex items-center gap-1 border-border text-xs"
            >
              <Link href={`/properties/${item.apartmentId}` as Route}>
                <span>Căn hộ</span>
              </Link>
            </Button>
          )}
        </div>
      </article>
    )
  }

  const openItems =
    filter === 'all'
      ? filteredItems.filter(item => !isClosedApplication(item))
      : filteredItems
  const closedItems =
    filter === 'all'
      ? filteredItems.filter(item => isClosedApplication(item))
      : []

  const isHasContractEmpty =
    filter === 'has-contract' &&
    filteredItems.length === 0 &&
    otherContracts.length === 0

  return (
    <div data-testid="application-list" className="space-y-4">
      <ApplicationStatusFilter
        filter={filter}
        counts={counts}
        onChange={setFilter}
      />

      {isHasContractEmpty ? (
        <div
          data-testid="application-has-contract-empty"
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
              <Link href={'/properties' as Route}>
                <span>Khám phá căn hộ</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      ) : filteredItems.length === 0 && filter !== 'has-contract' ? (
        <div
          data-testid="application-filter-empty"
          className="rounded-2xl border border-border bg-surface p-6 text-center text-xs text-muted"
        >
          Không có hồ sơ nào trong trạng thái đã chọn.
        </div>
      ) : (
        <div className="space-y-3">
          {openItems.map(renderCard)}

          {closedItems.length > 0 && (
            <details
              data-testid="closed-applications-group"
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

      {filter === 'has-contract' && (
        <OtherContractsSection contracts={otherContracts} />
      )}

      <ApplicationDetailDialog
        application={detailApp}
        open={!!detailApp}
        onOpenChange={open => !open && setDetailApp(null)}
      />
    </div>
  )
}
