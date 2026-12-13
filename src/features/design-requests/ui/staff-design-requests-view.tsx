'use client'

import * as React from 'react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import type { DesignRequestStatus } from '../api/design-requests-api'
import {
  STAFF_KIND_LABELS,
  STAFF_STATUS_LABELS,
  STAFF_STATUS_ORDER,
  STAFF_STATUS_TONE,
  defaultQueueStatuses,
  isOverdue,
} from '../model/staff-design-request-labels'
import { useDesignRequestQueue } from '../model/staff-design-requests'
import { StaffDesignRequestDetail } from './staff-design-request-detail'
import { AdminCard } from '@/shared/ui/admin-card'

const PAGE_SIZE = 20

/** Mỗi tab lọc một nhóm trạng thái; "Cần xử lý" gom mọi việc nhân viên còn phải làm. */
const FILTER_TABS: {
  key: string
  label: string
  statuses: DesignRequestStatus[]
}[] = [
  { key: 'queue', label: 'Cần xử lý', statuses: defaultQueueStatuses() },
  {
    key: 'delivered',
    label: STAFF_STATUS_LABELS.delivered,
    statuses: ['delivered'],
  },
  {
    key: 'approved',
    label: STAFF_STATUS_LABELS.approved,
    statuses: ['approved'],
  },
  {
    key: 'rejected',
    label: STAFF_STATUS_LABELS.rejected,
    statuses: ['rejected'],
  },
  {
    key: 'cancelled',
    label: STAFF_STATUS_LABELS.cancelled,
    statuses: ['cancelled'],
  },
  { key: 'all', label: 'Tất cả', statuses: STAFF_STATUS_ORDER },
]

const dateTime = (iso: string): string => new Date(iso).toLocaleString('vi-VN')

/** Hàng đợi yêu cầu thiết kế 3D: nhân viên nhận yêu cầu, tự dựng thiết kế 3D và giao cho chủ nhà duyệt. */
export function StaffDesignRequestsView(): React.ReactElement {
  const [tabKey, setTabKey] = React.useState('queue')
  const [page, setPage] = React.useState(1)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const statuses =
    FILTER_TABS.find(tab => tab.key === tabKey)?.statuses ??
    defaultQueueStatuses()
  const queue = useDesignRequestQueue({ statuses, page, limit: PAGE_SIZE })

  const selectTab = (key: string): void => {
    setTabKey(key)
    setPage(1)
  }

  const items = queue.data?.items ?? []
  const total = queue.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold font-marketing text-fg">
          Yêu cầu thiết kế 3D
        </h2>
        <p className="mt-1 text-xs text-muted">
          Nhận yêu cầu của chủ nhà, dựng thiết kế 3D rồi giao cho chủ nhà duyệt.
          Căn hộ không có yêu cầu vẫn hiển thị 3D mặc định.
        </p>
      </div>

      <div
        role="group"
        aria-label="Lọc theo trạng thái"
        className="flex flex-wrap gap-2"
      >
        {FILTER_TABS.map(tab => {
          const active = tab.key === tabKey
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => selectTab(tab.key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'border-primary bg-primary text-on-control'
                  : 'border-line text-muted hover:bg-surface-muted'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {queue.isPending ? (
        <p role="status" className="text-sm text-muted">
          Đang tải...
        </p>
      ) : queue.isError ? (
        <p role="alert" className="text-sm text-danger">
          Không tải được hàng đợi yêu cầu.
        </p>
      ) : items.length === 0 ? (
        <p role="status" className="text-sm text-muted">
          Không có yêu cầu nào khớp bộ lọc.
        </p>
      ) : (
        <AdminCard className="overflow-hidden">
          <Table data-testid="design-request-table">
            <TableHeader>
              <TableRow>
                <TableHead>Tạo lúc</TableHead>
                <TableHead>Cập nhật</TableHead>
                <TableHead>Căn hộ</TableHead>
                <TableHead>Chủ nhà</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Vòng</TableHead>
                <TableHead aria-label="Hành động" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(item => (
                <TableRow
                  key={item.id}
                  data-testid={`design-request-${item.id}`}
                >
                  <TableCell>{dateTime(item.createdAt)}</TableCell>
                  <TableCell>
                    {dateTime(item.updatedAt)}
                    {isOverdue(item) ? (
                      <Badge
                        variant="outline"
                        className="ml-2 bg-red-100 text-red-800"
                      >
                        Quá hạn
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>{item.apartment?.title ?? '—'}</TableCell>
                  <TableCell>{item.landlord?.name ?? '—'}</TableCell>
                  <TableCell>{STAFF_KIND_LABELS[item.kind]}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STAFF_STATUS_TONE[item.status]}
                    >
                      {STAFF_STATUS_LABELS[item.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.revision}</TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelectedId(item.id)}
                    >
                      Xem
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AdminCard>
      )}

      {!queue.isPending && items.length > 0 ? (
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Trang {page}/{totalPages} · {total} yêu cầu
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(current => Math.max(1, current - 1))}
            >
              Trước
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(current => current + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog
        open={selectedId !== null}
        onOpenChange={open => {
          if (!open) setSelectedId(null)
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chi tiết yêu cầu thiết kế 3D</DialogTitle>
            <DialogDescription>
              Xem nội dung, lịch sử và xử lý yêu cầu.
            </DialogDescription>
          </DialogHeader>
          {selectedId ? (
            <StaffDesignRequestDetail requestId={selectedId} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
