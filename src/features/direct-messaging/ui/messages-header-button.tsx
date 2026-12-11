'use client'

import type { ReactElement } from 'react'
import { usePathname } from 'next/navigation'
import { MessageCircle } from 'lucide-react'
import { useConversations } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'
import { openChat } from '../model/chat-launcher-store'

const BADGE_MAX = 99
const MESSAGES_ROUTE = /^\/messages(\/|$)/

export interface MessagesHeaderButtonProps {
  isLightHeader?: boolean
  className?: string
}

/**
 * Nút mở khung tin nhắn trực tiếp trên thanh điều hướng, kèm badge số tin chưa đọc.
 */
export function MessagesHeaderButton({
  isLightHeader = true,
  className = '',
}: MessagesHeaderButtonProps): ReactElement | null {
  const pathname = usePathname() ?? ''
  const currentUserId = useCurrentUserId()
  const isMessagesPage = MESSAGES_ROUTE.test(pathname)
  const { data } = useConversations(currentUserId !== null)

  if (currentUserId === null) return null

  const unread = (data ?? []).reduce((sum, item) => sum + item.unreadCount, 0)

  return (
    <button
      type="button"
      onClick={() => {
        if (!isMessagesPage) openChat(null)
      }}
      title="Tin nhắn"
      aria-label={unread > 0 ? `Tin nhắn, ${unread} chưa đọc` : 'Tin nhắn'}
      aria-current={isMessagesPage ? 'page' : undefined}
      className={`relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-95 ${
        isLightHeader
          ? 'border-border bg-white text-primary hover:bg-surface-muted'
          : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
      } ${className}`.trim()}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="animate-pulse-subtle absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white shadow-sm"
        >
          {unread > BADGE_MAX ? `${BADGE_MAX}+` : unread}
        </span>
      ) : null}
    </button>
  )
}
