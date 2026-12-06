'use client'

import type { ReactElement } from 'react'
import type { ConversationSummary } from '../api/chat-api'
import { RoleBadge } from './role-badge'

export interface ConversationListProps {
  conversations: ConversationSummary[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
}: ConversationListProps): ReactElement {
  if (conversations.length === 0) {
    return (
      <p className="p-4 text-xs text-[var(--muted)]">
        Chưa có hội thoại. Mở trang căn hộ và bấm &quot;Nhắn chủ nhà&quot; để
        bắt đầu.
      </p>
    )
  }
  return (
    <ul
      aria-label="Danh sách hội thoại"
      className="divide-y divide-[var(--border)]"
    >
      {conversations.map(conversation => {
        const active = conversation.id === selectedId
        return (
          <li key={conversation.id}>
            <button
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => onSelect(conversation.id)}
              className={`flex w-full items-start gap-3 p-3 text-left ${
                active
                  ? 'bg-[var(--primary-soft)]'
                  : 'hover:bg-[var(--surface-muted)]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-bold text-[var(--fg)]">
                      {conversation.otherUserName}
                    </span>
                    <RoleBadge myRole={conversation.myRole} />
                  </span>
                  {conversation.unreadCount > 0 ? (
                    <span
                      aria-label={`${conversation.unreadCount} tin chưa đọc`}
                      className="rounded-full bg-[var(--primary)] px-2 text-[10px] font-bold text-white"
                    >
                      {conversation.unreadCount}
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-[11px] text-[var(--muted)]">
                  {conversation.apartmentTitle}
                </p>
                <p className="truncate text-xs text-[var(--fg)]">
                  {conversation.lastMessage?.content ?? 'Chưa có tin nhắn'}
                </p>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
