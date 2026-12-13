import * as React from 'react'
import { Heart } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface MatchBadgeProps {
  className?: string
}

/** Đánh dấu căn hộ nằm trong danh sách gợi ý theo nhu cầu đã lưu. */
export function MatchBadge({ className }: MatchBadgeProps): React.ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-[#6B8E4E] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm',
        className
      )}
    >
      <Heart className="h-3 w-3 fill-white" aria-hidden />
      Phù hợp với bạn
    </span>
  )
}
