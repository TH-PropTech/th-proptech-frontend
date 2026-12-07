'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { ExternalLink, ImageIcon, ScanLine } from 'lucide-react'
import { apiClient } from '@/shared/api/api-client'
import { ImageGallery } from './image-gallery'
import type { StaffApartment } from './types'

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
  { empty: string; upload: string; noun: string }
> = {
  gallery: {
    empty: 'Chưa có ảnh thường',
    upload: 'Tải ảnh thường để thay thế',
    noun: 'ảnh thường',
  },
  images360: {
    empty: 'Chưa có ảnh 360°',
    upload: 'Tải ảnh 360° để thay thế',
    noun: 'ảnh 360°',
  },
}

/** Xem, tải lên và thay thế ảnh thường / ảnh 360° của một căn hộ. */
export function ApartmentMediaPanel({
  apartmentId,
  gallery,
  images360,
  vrUrl,
  onMediaChange,
}: ApartmentMediaPanelProps): React.ReactElement {
  const [mediaType, setMediaType] = React.useState<MediaType>('gallery')
  const [isUploading, setIsUploading] = React.useState(false)

  const images = mediaType === 'gallery' ? gallery : images360
  const labels = LABELS[mediaType]

  const handleUpload = async (files: FileList): Promise<void> => {
    setIsUploading(true)
    try {
      const formData = new FormData()
      Array.from(files).forEach(f => formData.append('images', f))
      const res = await apiClient.post<{ urls: string[] }>(
        '/apartments/upload',
        formData
      )
      const updated = await apiClient.patch<StaffApartment>(
        `/apartments/${apartmentId}/media`,
        { [mediaType]: res.urls }
      )
      onMediaChange(updated)
      toast.success(`Đã thay thế ${res.urls.length} ${labels.noun} thành công!`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload ảnh thất bại')
    } finally {
      setIsUploading(false)
    }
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
        onUpload={handleUpload}
        isUploading={isUploading}
        emptyLabel={labels.empty}
        uploadLabel={labels.upload}
      />
    </div>
  )
}
