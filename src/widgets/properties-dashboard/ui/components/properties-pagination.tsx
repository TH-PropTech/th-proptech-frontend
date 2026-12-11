'use client'

import * as React from 'react'

interface PropertiesPaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

/** Page numbers to show: first, last, and a window around the current page. */
export function getPageItems(
  page: number,
  totalPages: number
): Array<number | 'gap'> {
  const wanted = new Set<number>([1, totalPages, page - 1, page, page + 1])
  const pages = [...wanted]
    .filter(p => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b)
  const items: Array<number | 'gap'> = []
  pages.forEach((p, index) => {
    const previous = pages[index - 1]
    if (previous !== undefined && p - previous > 1) items.push('gap')
    items.push(p)
  })
  return items
}

const baseButton =
  'inline-flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-xs font-bold transition-all'

export function PropertiesPagination({
  page,
  totalPages,
  onPageChange,
}: PropertiesPaginationProps): React.ReactElement | null {
  if (totalPages <= 1) return null

  return (
    <nav
      aria-label="Phân trang danh sách căn hộ"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className={`${baseButton} border-border-strong text-fg hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40`}
      >
        Trước
      </button>
      {getPageItems(page, totalPages).map((item, index) =>
        item === 'gap' ? (
          <span
            key={`gap-${index}`}
            aria-hidden="true"
            className="px-1 text-xs text-muted"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-label={`Trang ${item}`}
            aria-current={item === page ? 'page' : undefined}
            className={
              item === page
                ? `${baseButton} border-primary bg-primary text-white`
                : `${baseButton} border-border-strong text-fg hover:bg-surface-muted`
            }
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={`${baseButton} border-border-strong text-fg hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40`}
      >
        Sau
      </button>
    </nav>
  )
}
