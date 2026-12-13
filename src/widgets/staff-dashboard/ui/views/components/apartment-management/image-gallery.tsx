'use client'

import * as React from 'react'
import {
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import Image from 'next/image'

interface ImageGalleryProps {
  images: string[]
  /** Thay đúng ảnh đang chọn bằng một ảnh mới. */
  onReplace: (index: number, file: File) => void
  /** Thêm ảnh mới vào cuối, giữ nguyên các ảnh đang có. */
  onAdd: (files: FileList) => void
  /** Xin xóa ảnh đang chọn; bên ngoài chịu trách nhiệm xác nhận. */
  onDelete: (index: number) => void
  isUploading: boolean
  emptyLabel: string
  replaceLabel: string
  addLabel: string
}

const UPLOAD_BUTTON_CLASS =
  'flex-1 py-2 flex items-center justify-center gap-2 text-xs font-semibold border border-dashed border-[color:var(--border-strong)] rounded-lg text-[color:var(--muted)] hover:text-[color:var(--primary)] hover:border-[color:var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'

export function ImageGallery({
  images,
  onReplace,
  onAdd,
  onDelete,
  isUploading,
  emptyLabel,
  replaceLabel,
  addLabel,
}: ImageGalleryProps): React.ReactElement {
  const [activeIdx, setActiveIdx] = React.useState(0)
  const replaceInputRef = React.useRef<HTMLInputElement>(null)
  const addInputRef = React.useRef<HTMLInputElement>(null)

  const [prevLength, setPrevLength] = React.useState(images.length)
  if (prevLength !== images.length) {
    setPrevLength(images.length)
    setActiveIdx(0)
  }

  const goNext = (): void => setActiveIdx(prev => (prev + 1) % images.length)

  const goPrev = (): void =>
    setActiveIdx(prev => (prev - 1 + images.length) % images.length)

  const handleReplaceChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const file = e.target.files?.[0]
    if (file) onReplace(activeIdx, file)
    e.target.value = ''
  }

  const handleAddChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (e.target.files && e.target.files.length > 0) onAdd(e.target.files)
    e.target.value = ''
  }

  const activeImage = images[activeIdx]

  return (
    <div className="flex flex-col h-full bg-[color:var(--surface-muted)]/30">
      {/* Main image viewer */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center bg-[color:var(--fg)]/5 overflow-hidden">
        {activeImage ? (
          <>
            {}
            <Image
              src={activeImage}
              alt={`Ảnh căn hộ ${activeIdx + 1}`}
              fill
              unoptimized
              className="max-h-full max-w-full object-contain"
            />
            <button
              onClick={() => onDelete(activeIdx)}
              disabled={isUploading}
              aria-label={`Xóa ảnh ${activeIdx + 1}`}
              className="absolute right-2 top-2 w-8 h-8 flex items-center justify-center rounded-full bg-[color:var(--fg)]/40 hover:bg-red-600 text-white transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {images.length > 1 && (
              <>
                <button
                  onClick={goPrev}
                  aria-label="Ảnh trước"
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-[color:var(--fg)]/40 hover:bg-[color:var(--fg)]/60 text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={goNext}
                  aria-label="Ảnh tiếp theo"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-[color:var(--fg)]/40 hover:bg-[color:var(--fg)]/60 text-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-[color:var(--muted)]">
            <ImageIcon className="w-12 h-12 opacity-30" />
            <span className="text-xs">{emptyLabel}</span>
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {images.length > 0 && (
        <div className="flex gap-1.5 p-2 overflow-x-auto no-scrollbar border-t border-[color:var(--border)]">
          {images.map((src, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIdx(idx)}
              aria-label={`Chọn ảnh ${idx + 1}`}
              className={`relative shrink-0 w-14 h-10 rounded overflow-hidden border-2 transition-all ${
                idx === activeIdx
                  ? 'border-[color:var(--primary)]'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              {}
              <Image
                src={src}
                alt={`thumbnail ${idx + 1}`}
                fill
                unoptimized
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Upload zone */}
      <div className="flex gap-2 p-3 border-t border-[color:var(--border)] bg-[color:var(--surface)]">
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpg,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleReplaceChange}
          aria-label="Chọn ảnh thay thế"
        />
        <input
          ref={addInputRef}
          type="file"
          accept="image/jpg,image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={handleAddChange}
          aria-label="Tải lên ảnh căn hộ"
        />
        {images.length > 0 && (
          <button
            onClick={() => replaceInputRef.current?.click()}
            disabled={isUploading}
            className={UPLOAD_BUTTON_CLASS}
          >
            <Upload className="w-3.5 h-3.5" />
            {replaceLabel.replace('{n}', String(activeIdx + 1))}
          </button>
        )}
        <button
          onClick={() => addInputRef.current?.click()}
          disabled={isUploading}
          className={UPLOAD_BUTTON_CLASS}
        >
          {isUploading ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-[color:var(--primary)] border-t-transparent rounded-full animate-spin" />
              Đang tải lên...
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              {addLabel}
            </>
          )}
        </button>
      </div>
    </div>
  )
}
