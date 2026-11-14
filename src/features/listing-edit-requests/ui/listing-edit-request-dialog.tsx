'use client'

import * as React from 'react'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { Textarea } from '@/shared/ui/textarea'
import { appToast } from '@/shared/ui/app-toast'
import {
  listingEditRequestErrorMessage,
  useCreateListingEditRequest,
  useMyListingEditRequests,
} from '../model/use-listing-edit-requests'

const NOTE_MAX = 2000

export interface ListingEditRequestDialogProps {
  apartmentId: string
  apartmentTitle: string
}

/** Chủ nhà không sửa trực tiếp tin đang hiển thị: gửi nội dung cần đổi, nhân viên sửa giúp. */
export function ListingEditRequestDialog({
  apartmentId,
  apartmentTitle,
}: ListingEditRequestDialogProps): React.ReactElement {
  const [open, setOpen] = React.useState(false)
  const [note, setNote] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const mine = useMyListingEditRequests(apartmentId, open)
  const create = useCreateListingEditRequest()

  const pending = mine.data?.find(item => item.status === 'open')
  const latestClosed = mine.data?.find(item => item.status !== 'open')

  const submit = (event: React.FormEvent): void => {
    event.preventDefault()
    const trimmed = note.trim()
    if (!trimmed) {
      setError('Vui lòng mô tả nội dung cần chỉnh sửa.')
      return
    }
    setError(null)
    create.mutate(
      { apartmentId, note: trimmed },
      {
        onSuccess: () => {
          appToast.success('Đã gửi yêu cầu chỉnh sửa cho nhân viên.')
          setNote('')
          setOpen(false)
        },
        onError: err => setError(listingEditRequestErrorMessage(err)),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="w-full">
          Gửi yêu cầu chỉnh sửa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Yêu cầu chỉnh sửa tin</DialogTitle>
          <DialogDescription>{apartmentTitle}</DialogDescription>
        </DialogHeader>

        {pending ? (
          <div className="space-y-1 text-sm" data-testid="open-request">
            <p className="font-bold text-fg">Đang chờ nhân viên xử lý</p>
            <p className="whitespace-pre-wrap text-muted">{pending.note}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {latestClosed ? (
              <p className="text-xs text-muted">
                Yêu cầu gần nhất:{' '}
                {latestClosed.status === 'done' ? 'đã chỉnh sửa' : 'bị từ chối'}
                {latestClosed.staffNote ? ` - ${latestClosed.staffNote}` : ''}
              </p>
            ) : null}
            <div>
              <label
                htmlFor="listing-edit-note"
                className="text-xs font-bold text-fg"
              >
                Nội dung cần chỉnh sửa
              </label>
              <Textarea
                id="listing-edit-note"
                value={note}
                maxLength={NOTE_MAX}
                onChange={event => setNote(event.target.value)}
                placeholder="Ví dụ: đổi giá thuê thành 12 triệu, cập nhật số điện thoại liên hệ..."
                className="mt-1 min-h-28"
              />
              <p className="mt-1 text-right text-[11px] text-muted">
                {note.length}/{NOTE_MAX}
              </p>
            </div>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={create.isPending}
              className="w-full"
            >
              {create.isPending ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
