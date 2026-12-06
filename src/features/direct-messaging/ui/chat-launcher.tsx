'use client'

import { useEffect, useRef, useState, type ReactElement } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowLeft, MessageCircle, X } from 'lucide-react'
import { useConversations } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'
import {
  closeChat,
  openChat,
  showConversation,
  useChatLauncherState,
} from '../model/chat-launcher-store'
import type { ConversationSummary } from '../api/chat-api'
import { ChatThread } from './chat-thread'
import { RoleBadge, initialOf } from './role-badge'

const BADGE_MAX = 99
const PREVIEW_MS = 6000
const HIDDEN_ROUTE = /^\/(login|register|forgot-password|messages)(\/|$)/
const CONTRACT_ROUTE = /^\/contracts(\/|$)/

function Avatar({ name }: { name: string }): ReactElement {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-sm font-bold text-[var(--primary)]"
    >
      {initialOf(name)}
    </span>
  )
}

function latestUnread(
  conversations: ConversationSummary[]
): ConversationSummary | null {
  return (
    conversations
      .filter(item => item.unreadCount > 0 && item.lastMessage)
      .sort((a, b) =>
        (b.lastMessage?.createdAt ?? '').localeCompare(
          a.lastMessage?.createdAt ?? ''
        )
      )[0] ?? null
  )
}

/**
 * Bong bóng chat nổi (góc phải, trên nút trợ lý): chấm đỏ + số tin chưa đọc,
 * thẻ xem nhanh khi có tin mới lúc đang thu gọn, bấm mở khung chat nhỏ.
 */
export function ChatLauncher(): ReactElement | null {
  const pathname = usePathname() ?? ''
  const currentUserId = useCurrentUserId()
  const hidden = HIDDEN_ROUTE.test(pathname) || currentUserId === null
  const { open, conversationId } = useChatLauncherState()
  const { data } = useConversations(!hidden)
  const conversations = data ?? []
  const unread = conversations.reduce((sum, item) => sum + item.unreadCount, 0)
  const active = conversations.find(item => item.id === conversationId) ?? null

  const [preview, setPreview] = useState<ConversationSummary | null>(null)
  const previousUnread = useRef<number | null>(null)
  useEffect(() => {
    if (data === undefined) return
    const before = previousUnread.current
    previousUnread.current = unread
    if (before === null || unread <= before || open) return
    setPreview(latestUnread(data))
  }, [data, unread, open])
  useEffect(() => {
    if (!preview) return
    const timer = window.setTimeout(() => setPreview(null), PREVIEW_MS)
    return () => window.clearTimeout(timer)
  }, [preview])
  if (hidden) return null
  const shownPreview = open ? null : preview

  const bubbleOffset = CONTRACT_ROUTE.test(pathname)
    ? 'bottom-44 sm:bottom-32'
    : 'bottom-28 sm:bottom-32'

  if (!open) {
    return (
      <div
        className={`fixed right-4 z-50 flex flex-col items-end gap-2 sm:right-6 ${bubbleOffset}`}
      >
        {shownPreview?.lastMessage ? (
          <div
            role="status"
            className="flex w-64 max-w-[calc(100vw-2rem)] items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left shadow-lg"
          >
            <button
              type="button"
              aria-label={`Mở tin nhắn của ${shownPreview.otherUserName}`}
              className="flex min-w-0 flex-1 items-start gap-2 text-left"
              onClick={() => openChat(shownPreview.id)}
            >
              <Avatar name={shownPreview.otherUserName} />
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-[var(--fg)]">
                  {shownPreview.otherUserName}
                </span>
                <span className="line-clamp-2 break-words text-xs text-[var(--muted)]">
                  {shownPreview.lastMessage.content}
                </span>
              </span>
            </button>
            <button
              type="button"
              aria-label="Ẩn thông báo tin nhắn"
              onClick={() => setPreview(null)}
            >
              <X
                className="h-3.5 w-3.5 text-[var(--muted)]"
                aria-hidden="true"
              />
            </button>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => openChat(null)}
          title="Tin nhắn"
          aria-label={unread > 0 ? `Tin nhắn, ${unread} chưa đọc` : 'Tin nhắn'}
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[11px] font-bold text-white ring-2 ring-white"
            >
              {unread > BADGE_MAX ? `${BADGE_MAX}+` : unread}
            </span>
          ) : null}
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Tin nhắn"
      className="fixed bottom-4 right-4 z-[60] flex h-[32rem] max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:bottom-6 sm:right-6 sm:w-[22rem]"
    >
      <header className="flex items-center gap-2 bg-[var(--primary)] p-3 text-white">
        {conversationId ? (
          <button
            type="button"
            aria-label="Quay lại danh sách"
            onClick={() => showConversation(null)}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          {conversationId ? (
            <>
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold">
                  {active?.otherUserName ?? 'Hội thoại'}
                </span>
                {active ? <RoleBadge myRole={active.myRole} /> : null}
              </div>
              <p className="truncate text-[11px] text-white/80">
                {active?.apartmentTitle}
              </p>
            </>
          ) : (
            <span className="text-sm font-bold">Tin nhắn</span>
          )}
        </div>
        <button
          type="button"
          aria-label="Thu nhỏ khung chat"
          onClick={() => closeChat()}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>
      {conversationId ? (
        <ChatThread
          key={conversationId}
          conversationId={conversationId}
          currentUserId={currentUserId}
          className="flex-1"
        />
      ) : (
        <ul
          aria-label="Danh sách hội thoại"
          className="flex-1 divide-y divide-[var(--border)] overflow-y-auto"
        >
          {conversations.length === 0 ? (
            <li className="p-4 text-xs text-[var(--muted)]">
              Chưa có hội thoại. Mở trang căn hộ và bấm &quot;Nhắn chủ nhà&quot;
              để bắt đầu.
            </li>
          ) : null}
          {conversations.map(item => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => showConversation(item.id)}
                className="flex w-full items-start gap-3 p-3 text-left hover:bg-[var(--surface-muted)]"
              >
                <Avatar name={item.otherUserName} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-[var(--fg)]">
                      {item.otherUserName}
                    </span>
                    <RoleBadge myRole={item.myRole} />
                  </span>
                  <span className="block truncate text-[11px] text-[var(--muted)]">
                    {item.apartmentTitle}
                  </span>
                  <span
                    className={`block truncate text-xs ${
                      item.unreadCount > 0
                        ? 'font-bold text-[var(--fg)]'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {item.lastMessage?.content ?? 'Chưa có tin nhắn'}
                  </span>
                </span>
                {item.unreadCount > 0 ? (
                  <span
                    aria-label={`${item.unreadCount} tin chưa đọc`}
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--danger)]"
                  />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
