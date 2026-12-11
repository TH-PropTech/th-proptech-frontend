'use client'

import type { ReactElement } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowLeft, X } from 'lucide-react'
import { useConversations } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'
import {
  closeChat,
  showConversation,
  useChatLauncherState,
} from '../model/chat-launcher-store'
import { ChatThread } from './chat-thread'
import { RoleBadge, initialOf } from './role-badge'

const HIDDEN_ROUTE = /^\/(login|register|forgot-password|messages)(\/|$)/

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

/**
 * Khung chat nhỏ nổi (góc dưới phải) khi người dùng mở từ header hoặc nút "Nhắn chủ nhà".
 */
export function ChatLauncher(): ReactElement | null {
  const pathname = usePathname() ?? ''
  const currentUserId = useCurrentUserId()
  const { open, conversationId } = useChatLauncherState()
  const hidden = !open || HIDDEN_ROUTE.test(pathname) || currentUserId === null
  const { data } = useConversations(!hidden)
  const conversations = data ?? []
  const active = conversations.find(item => item.id === conversationId) ?? null

  if (hidden) return null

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
