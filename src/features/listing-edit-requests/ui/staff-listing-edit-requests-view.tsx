'use client'

import * as React from 'react'
import { AdminCard } from '@/shared/ui/admin-card'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'
import { appToast } from '@/shared/ui/app-toast'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import type {
  ListingEditRequest,
  ListingEditRequestStatus,
} from '../api/listing-edit-requests-api'
import {
  listingEditRequestErrorMessage,
  useListingEditRequestQueue,
  useResolveListingEditRequest,
} from '../model/use-listing-edit-requests'

const PAGE_SIZE = 20

const STATUS_TABS: { id: ListingEditRequestStatus; label: string }[] = [
  { id: 'open', label: 'Chờ xử lý' },
  { id: 'done', label: 'Đã chỉnh sửa' },
  { id: 'declined', label: 'Đã từ chối' },
]

const dateTime = (iso: string): string => new Date(iso).toLocaleString('vi-VN')

function RequestRow({
  request,
}: {
  request: ListingEditRequest
}): React.ReactElement {
  const [staffNote, setStaffNote] = React.useState('')
  const resolve = useResolveListingEditRequest()

  const act = (resolution: 'done' | 'declined'): void => {
    resolve.mutate(
      { id: request._id, resolution, staffNote: staffNote.trim() || undefined },
      {
        onSuccess: () =>
          appToast.success(
            resolution === 'done'
              ? 'Đã đánh dấu đã chỉnh sửa.'
              : 'Đã từ chối yêu cầu.'
          ),
        onError: err => appToast.error(listingEditRequestErrorMessage(err)),
      }
    )
  }

  return (
    <TableRow>
      <TableCell className="max-w-48 font-medium">
        {request.apartmentTitle}
      </TableCell>
      <TableCell className="max-w-80 whitespace-pre-wrap text-sm">
        {request.note}
      </TableCell>
      <TableCell className="whitespace-nowrap text-xs text-muted">
        {dateTime(request.createdAt)}
      </TableCell>
      <TableCell className="min-w-56">
        {request.status === 'open' ? (
          <div className="space-y-2">
            <Textarea
              value={staffNote}
              maxLength={1000}
              onChange={event => setStaffNote(event.target.value)}
              placeholder="Ghi chú gửi chủ nhà (không bắt buộc)"
              aria-label="Ghi chú gửi chủ nhà"
              className="min-h-16"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                disabled={resolve.isPending}
                onClick={() => act('done')}
              >
                Đã chỉnh sửa
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={resolve.isPending}
                onClick={() => act('declined')}
              >
                Từ chối
              </Button>
            </div>
          </div>
        ) : (
          <span className="text-xs text-muted">{request.staffNote ?? '—'}</span>
        )}
      </TableCell>
    </TableRow>
  )
}

/** Hàng đợi yêu cầu chỉnh sửa tin đang hiển thị: nhân viên sửa tin rồi đóng yêu cầu. */
export function StaffListingEditRequestsView(): React.ReactElement {
  const [status, setStatus] = React.useState<ListingEditRequestStatus>('open')
  const [page, setPage] = React.useState(1)
  const queue = useListingEditRequestQueue(status, page, PAGE_SIZE)

  const items = queue.data?.items ?? []
  const total = queue.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <AdminCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-fg">Yêu cầu chỉnh sửa tin</h2>
        <div className="flex gap-2" role="tablist">
          {STATUS_TABS.map(tab => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              role="tab"
              aria-selected={status === tab.id}
              variant={status === tab.id ? 'default' : 'outline'}
              onClick={() => {
                setStatus(tab.id)
                setPage(1)
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {queue.isError ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          Không tải được danh sách yêu cầu.
        </p>
      ) : queue.isLoading ? (
        <p className="mt-4 text-sm text-muted">Đang tải...</p>
      ) : items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Không có yêu cầu nào.</p>
      ) : (
        <Table className="mt-4">
          <TableHeader>
            <TableRow>
              <TableHead>Tin đăng</TableHead>
              <TableHead>Nội dung cần sửa</TableHead>
              <TableHead>Gửi lúc</TableHead>
              <TableHead>Xử lý</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map(request => (
              <RequestRow key={request._id} request={request} />
            ))}
          </TableBody>
        </Table>
      )}

      {totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            Trước
          </Button>
          <span>
            {page}/{totalPages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            Sau
          </Button>
        </div>
      ) : null}
    </AdminCard>
  )
}
