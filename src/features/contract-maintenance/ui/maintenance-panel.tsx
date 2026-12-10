'use client'

import { useRef, useState, type FormEvent, type ReactElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Loader2, Wrench, X } from 'lucide-react'
import { uploadImages } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import {
  createMaintenanceRequest,
  getMaintenanceRequests,
  resolveMaintenanceRequest,
  type MaintenanceRequest,
} from '../api/maintenance-api'
import {
  MAINTENANCE_DESCRIPTION_MAX,
  MAINTENANCE_DESCRIPTION_MIN,
  MAINTENANCE_MAX_IMAGES,
  MAINTENANCE_STATUS_LABELS,
  formatDateTime,
  getMaintenanceErrorMessage,
} from '../lib/maintenance-labels'

export interface MaintenancePanelProps {
  contractId: string
  role: 'tenant' | 'landlord'
  /** Hợp đồng `active`: khách thuê mới gửi được yêu cầu mới. */
  contractActive: boolean
}

const FIELD_CLASS =
  'mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-xs'

function RequestItem({
  request,
  canResolve,
  busy,
  onResolve,
}: {
  request: MaintenanceRequest
  canResolve: boolean
  busy: boolean
  onResolve: () => void
}): ReactElement {
  const resolved = request.status === 'resolved'
  return (
    <li
      data-testid="maintenance-request"
      className="space-y-1 rounded-lg border border-[var(--border)] p-3 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[var(--muted)]">
          {formatDateTime(request.createdAt)}
        </span>
        <span
          className={`rounded-full px-2.5 py-1 font-semibold ${
            resolved
              ? 'bg-[var(--success-soft)] text-[var(--success)]'
              : 'bg-[var(--surface-muted)] text-[var(--warning)]'
          }`}
        >
          {MAINTENANCE_STATUS_LABELS[request.status]}
        </span>
      </div>
      <p className="whitespace-pre-line text-[var(--fg)]">
        {request.description}
      </p>
      {request.images.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {request.images.map(url => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              <img
                src={url}
                alt="Ảnh hiện trạng"
                className="h-16 w-16 rounded-md object-cover"
              />
            </a>
          ))}
        </div>
      ) : null}
      {resolved && request.resolvedAt ? (
        <p className="text-[var(--muted)]">
          Xử lý lúc {formatDateTime(request.resolvedAt)}
          {request.resolutionNote ? `: ${request.resolutionNote}` : ''}
        </p>
      ) : null}
      {canResolve && !resolved ? (
        <Button
          type="button"
          className="min-h-10"
          disabled={busy}
          onClick={onResolve}
        >
          Đã xử lý
        </Button>
      ) : null}
    </li>
  )
}

/** Mục nhỏ "Bảo trì" trong bước nhận nhà: khách thuê gửi, chủ nhà đánh dấu đã xử lý. */
export function MaintenancePanel({
  contractId,
  role,
  contractActive,
}: MaintenancePanelProps): ReactElement {
  const query = useQuery({
    queryKey: ['maintenance-requests', contractId],
    queryFn: () => getMaintenanceRequests(contractId),
  })
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (
    action: () => Promise<unknown>,
    fallback: string
  ): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      await action()
      await query.refetch()
      return true
    } catch (actionError) {
      setError(getMaintenanceErrorMessage(actionError, fallback))
      return false
    } finally {
      setBusy(false)
    }
  }

  const trimmed = description.trim()
  const canSubmit =
    trimmed.length >= MAINTENANCE_DESCRIPTION_MIN &&
    files.length <= MAINTENANCE_MAX_IMAGES &&
    !busy

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()
    if (!canSubmit) return
    void run(async () => {
      const images = files.length > 0 ? await uploadImages(files) : []
      await createMaintenanceRequest(contractId, {
        description: trimmed,
        images,
      })
    }, 'Không gửi được yêu cầu bảo trì. Vui lòng thử lại.').then(ok => {
      if (!ok) return
      setDescription('')
      setFiles([])
    })
  }

  const requests = query.data ?? []

  return (
    <section
      data-testid="maintenance-panel"
      aria-labelledby="maintenance-title"
      className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h2
        id="maintenance-title"
        className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]"
      >
        <Wrench className="h-4 w-4" aria-hidden="true" />
        Yêu cầu bảo trì
      </h2>

      {role === 'tenant' && contractActive ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-2"
          data-testid="maintenance-form"
        >
          <label className="block text-xs">
            Mô tả sự cố
            <textarea
              value={description}
              onChange={event => setDescription(event.target.value)}
              maxLength={MAINTENANCE_DESCRIPTION_MAX}
              rows={3}
              placeholder="Ví dụ: Vòi nước bồn rửa bị rỉ từ hôm qua"
              className={FIELD_CLASS}
            />
          </label>
          <div className="space-y-1.5 text-xs">
            <label
              htmlFor="maintenance-images-input"
              className="block font-medium text-[var(--fg)]"
            >
              Ảnh hiện trạng (tối đa {MAINTENANCE_MAX_IMAGES})
            </label>
            <input
              ref={fileInputRef}
              id="maintenance-images-input"
              type="file"
              accept="image/jpeg,image/png"
              multiple
              onChange={event => {
                setFiles(Array.from(event.target.files ?? []))
                event.target.value = ''
              }}
              className="sr-only"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="min-h-10 gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm ảnh</span>
              </Button>
              <span className="text-[var(--muted)]">
                {files.length > 0
                  ? `Đã chọn ${files.length} ảnh`
                  : 'Chưa chọn ảnh nào'}
              </span>
            </div>
            {files.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5 pt-1">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] text-[var(--fg)]"
                  >
                    <span className="max-w-[160px] truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles(prev => prev.filter((_, i) => i !== index))
                      }
                      aria-label={`Xóa ${file.name}`}
                      className="rounded-full p-0.5 text-[var(--muted)] hover:text-[var(--danger)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {files.length > MAINTENANCE_MAX_IMAGES ? (
            <p className="text-xs text-[var(--danger)]">
              Chỉ chọn tối đa {MAINTENANCE_MAX_IMAGES} ảnh.
            </p>
          ) : null}
          <Button type="submit" className="min-h-10" disabled={!canSubmit}>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            Gửi yêu cầu
          </Button>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      {query.isLoading ? (
        <p role="status" className="text-xs text-[var(--muted)]">
          Đang tải yêu cầu bảo trì...
        </p>
      ) : null}
      {query.isError ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          Không tải được yêu cầu bảo trì.
        </p>
      ) : null}
      {query.isSuccess && requests.length === 0 ? (
        <p className="text-xs text-[var(--muted)]">
          Chưa có yêu cầu bảo trì nào.
        </p>
      ) : null}
      {requests.length > 0 ? (
        <ul className="space-y-2">
          {requests.map(request => (
            <RequestItem
              key={request.id}
              request={request}
              canResolve={role === 'landlord'}
              busy={busy}
              onResolve={() =>
                void run(
                  () => resolveMaintenanceRequest(contractId, request.id),
                  'Không cập nhật được yêu cầu. Vui lòng thử lại.'
                )
              }
            />
          ))}
        </ul>
      ) : null}
    </section>
  )
}
