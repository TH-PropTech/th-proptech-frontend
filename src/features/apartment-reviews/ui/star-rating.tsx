import type { ReactElement } from 'react'
import { Star } from 'lucide-react'

export function StarRating({
  value,
  size = 'h-4 w-4',
}: {
  value: number
  size?: string
}): ReactElement {
  const rounded = Math.round(value)
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} trên 5 sao`}
    >
      {[1, 2, 3, 4, 5].map(star => (
        <Star
          key={star}
          aria-hidden="true"
          className={`${size} ${
            star <= rounded
              ? 'fill-amber-500 text-amber-500'
              : 'text-[var(--border)]'
          }`}
        />
      ))}
    </span>
  )
}
