'use client'

import type { ReactElement } from 'react'
import Image from 'next/image'
import { Building2 } from 'lucide-react'
import type { ConversationSummary } from '../api/chat-api'
import { formatConversationTime } from '../lib/format-conversation-time'
import { RoleBadge } from './role-badge'

export interface ConversationListProps {
  conversations: ConversationSummary[]
  selectedId: string | null
  onSelect: (id: string) => void
  isFiltered?: boolean
  onResetFilter?: () => void
}

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  isFiltered = false,
  onResetFilter,
}: ConversationListProps): ReactElement {
  if (conversations.length === 0) {
    if (isFiltered) {
      return (
        <div className="p-4 text-center text-xs text-[var(--muted)]">
          <p>Không tìm thấy hội thoại phù hợp.</p>
          {onResetFilter ? (
            <button
              type="button"
              onClick={onResetFilter}
              className="mt-2 font-semibold text-[var(--primary)] underline"
            >
              Xóa bộ lọc
            </button>
          ) : null}
        </div>
      )
    }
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
        const timeLabel = formatConversationTime(
          conversation.lastMessage?.createdAt ?? conversation.updatedAt
        )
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
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-muted)]">
                {conversation.apartmentImage ? (
                  <Image
                    src={conversation.apartmentImage}
                    alt={conversation.apartmentTitle}
                    width={40}
                    height={40}
                    unoptimized
                    className="h-10 w-10 object-cover"
                  />
                ) : (
                  <div
                    className="flex h-10 w-10 items-center justify-center text-[var(--muted)]"
                    aria-hidden="true"
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-[var(--fg)]">
                      {conversation.otherUserName}
                    </span>
                    <RoleBadge myRole={conversation.myRole} />
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {timeLabel ? (
                      <span className="text-[10px] text-[var(--muted)]">
                        {timeLabel}
                      </span>
                    ) : null}
                    {conversation.unreadCount > 0 ? (
                      <span
                        aria-label={`${conversation.unreadCount} tin chưa đọc`}
                        className="rounded-full bg-[var(--primary)] px-2 text-[10px] font-bold text-white"
                      >
                        {conversation.unreadCount}
                      </span>
                    ) : null}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--muted)]">
                  {conversation.apartmentTitle}
                </p>
                <p
                  className={`truncate text-xs ${
                    conversation.unreadCount > 0
                      ? 'font-semibold text-[var(--fg)]'
                      : 'text-[var(--fg)]'
                  }`}
                >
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
