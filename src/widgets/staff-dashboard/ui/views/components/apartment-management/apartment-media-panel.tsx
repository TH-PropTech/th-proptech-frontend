'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { ExternalLink, ImageIcon, ScanLine } from 'lucide-react'
import { apiClient } from '@/shared/api/api-client'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { ImageGallery } from './image-gallery'
import type { StaffApartment } from './types'

/** Khớp giới hạn của backend (UpdateApartmentMediaDto). */
const MAX_IMAGES = 20

type MediaType = 'gallery' | 'images360'

export interface ApartmentMediaPanelProps {
  apartmentId: string
  gallery: string[]
  images360: string[]
  vrUrl?: string
  onMediaChange: (updated: StaffApartment) => void
}

const LABELS: Record<
  MediaType,
  { empty: string; replace: string; add: string; noun: string }
> = {
  gallery: {
    empty: 'Chưa có ảnh thường',
    replace: 'Thay ảnh {n}',
    add: 'Thêm ảnh thường',
    noun: 'ảnh thường',
  },
  images360: {
    empty: 'Chưa có ảnh 360°',
    replace: 'Thay ảnh {n}',
    add: 'Thêm ảnh 360°',
    noun: 'ảnh 360°',
  },
}

/** Xem, thêm, thay thế và xóa ảnh thường / ảnh 360° của một căn hộ. */
export function ApartmentMediaPanel({
  apartmentId,
  gallery,
  images360,
  vrUrl,
  onMediaChange,
}: ApartmentMediaPanelProps): React.ReactElement {
  const [mediaType, setMediaType] = React.useState<MediaType>('gallery')
  const [isUploading, setIsUploading] = React.useState(false)
  const [pendingDelete, setPendingDelete] = React.useState<number | null>(null)

  const images = mediaType === 'gallery' ? gallery : images360
  const labels = LABELS[mediaType]

  /** Tải file lên (nếu có) rồi ghi danh sách ảnh mới; `build` ghép URL mới vào danh sách cũ. */
  const saveMedia = async (
    files: File[],
    build: (urls: string[]) => string[],
    successMessage: string
  ): Promise<void> => {
    setIsUploading(true)
    try {
      let urls: string[] = []
      if (files.length > 0) {
        const formData = new FormData()
        files.forEach(f => formData.append('images', f))
        const res = await apiClient.post<{ urls: string[] }>(
          '/apartments/upload',
          formData
        )
        urls = res.urls
      }
      const updated = await apiClient.patch<StaffApartment>(
        `/apartments/${apartmentId}/media`,
        { [mediaType]: build(urls) }
      )
      onMediaChange(updated)
      toast.success(successMessage)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload ảnh thất bại')
    } finally {
      setIsUploading(false)
    }
  }

  const handleReplace = (index: number, file: File): Promise<void> =>
    saveMedia(
      [file],
      urls =>
        images.map((current, i) =>
          i === index ? (urls[0] ?? current) : current
        ),
      `Đã thay ảnh ${index + 1} thành công!`
    )

  const handleAdd = async (files: FileList): Promise<void> => {
    if (images.length + files.length > MAX_IMAGES) {
      toast.error(`Tối đa ${MAX_IMAGES} ${labels.noun} cho mỗi căn hộ`)
      return
    }
    await saveMedia(
      Array.from(files),
      urls => [...images, ...urls],
      `Đã thêm ${files.length} ${labels.noun} thành công!`
    )
  }

  const handleConfirmDelete = async (): Promise<void> => {
    if (pendingDelete === null) return
    const index = pendingDelete
    await saveMedia(
      [],
      () => images.filter((_, i) => i !== index),
      `Đã xóa ảnh ${index + 1}`
    )
  }

  const tabClass = (active: boolean): string =>
    `flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
      active
        ? 'bg-[color:var(--primary)] text-[color:var(--on-control)]'
        : 'text-[color:var(--muted)] hover:bg-[color:var(--surface-muted)]'
    }`

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div className="grid grid-cols-2 gap-1 p-2 border-b border-[color:var(--border)] bg-[color:var(--surface)]">
        <button
          type="button"
          onClick={() => setMediaType('gallery')}
          className={tabClass(mediaType === 'gallery')}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Ảnh thường ({gallery.length})
        </button>
        <button
          type="button"
          onClick={() => setMediaType('images360')}
          className={tabClass(mediaType === 'images360')}
        >
          <ScanLine className="h-3.5 w-3.5" />
          Ảnh 360° ({images360.length})
        </button>
      </div>
      {vrUrl ? (
        <a
          href={vrUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1.5 border-b border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-1.5 text-xs font-medium text-[color:var(--primary)] hover:underline"
        >
          Mở liên kết VR ngoài
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ) : null}
      <ImageGallery
        images={images}
        onReplace={handleReplace}
        onAdd={handleAdd}
        onDelete={setPendingDelete}
        isUploading={isUploading}
        emptyLabel={labels.empty}
        replaceLabel={labels.replace}
        addLabel={labels.add}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={open => !open && setPendingDelete(null)}
        title={`Xóa ảnh ${(pendingDelete ?? 0) + 1}`}
        description={`Ảnh này sẽ bị gỡ khỏi danh sách ${labels.noun} của căn hộ.`}
        confirmText="Xóa ảnh"
        variant="danger"
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
