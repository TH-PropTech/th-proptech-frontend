'use client'

import type { ReactElement } from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { MessageCircle } from 'lucide-react'
import { useConversations } from '@/features/direct-messaging'

const BADGE_MAX = 99

/** Lối vào hộp thư trên header, kèm tổng số tin chưa đọc. */
export function MessagesLink({
  isLightHeader,
}: {
  isLightHeader: boolean
}): ReactElement {
  const { data } = useConversations()
  const unread = (data ?? []).reduce((sum, item) => sum + item.unreadCount, 0)

  return (
    <Link
      href={'/messages' as Route}
      title="Tin nhắn"
      aria-label={unread > 0 ? `Tin nhắn, ${unread} chưa đọc` : 'Tin nhắn'}
      className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
        isLightHeader
          ? 'border-border bg-white text-primary hover:bg-surface-muted'
          : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
      }`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white shadow-sm"
        >
          {unread > BADGE_MAX ? `${BADGE_MAX}+` : unread}
        </span>
      ) : null}
    </Link>
  )
}
