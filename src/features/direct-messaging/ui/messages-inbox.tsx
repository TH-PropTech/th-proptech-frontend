'use client'

import { useState, type ReactElement } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Building2, ExternalLink, MessageCircle, Search, X } from 'lucide-react'
import { useConversations } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'
import { ChatThread } from './chat-thread'
import { ConversationList } from './conversation-list'
import { RoleBadge } from './role-badge'

type ConversationFilter = 'all' | 'unread'

/** Hộp thư: danh sách hội thoại bên trái, khung chat bên phải. */
export function MessagesInbox({
  initialConversationId = null,
}: {
  initialConversationId?: string | null
}): ReactElement {
  const currentUserId = useCurrentUserId()
  const query = useConversations(currentUserId !== null)
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConversationId
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<ConversationFilter>('all')

  const conversations = query.data ?? []
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredConversations = conversations.filter(item => {
    if (filter === 'unread' && item.unreadCount === 0) return false
    if (!normalizedSearch) return true
    return (
      item.otherUserName.toLowerCase().includes(normalizedSearch) ||
      item.apartmentTitle.toLowerCase().includes(normalizedSearch)
    )
  })
  const isFiltered = filter === 'unread' || normalizedSearch.length > 0

  const activeId = selectedId ?? conversations[0]?.id ?? null
  const active = conversations.find(item => item.id === activeId) ?? null

  if (!currentUserId) {
    return (
      <p className="p-6 text-sm text-[var(--muted)]">
        Vui lòng đăng nhập để xem tin nhắn.
      </p>
    )
  }

  return (
    <div
      data-testid="messages-inbox"
      className="grid h-[calc(100dvh-9rem)] min-h-[520px] max-h-[820px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:grid-cols-[320px_1fr]"
    >
      <aside
        className={`min-h-0 flex-col border-r border-[var(--border)] ${
          activeId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="border-b border-[var(--border)] p-3">
          <h1 className="flex items-center gap-2 text-sm font-bold">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Tin nhắn
          </h1>
          <div className="relative mt-2.5">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder="Tìm tên hoặc căn hộ..."
              aria-label="Tìm kiếm hội thoại"
              className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] pl-8 pr-7 text-xs text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:bg-[var(--surface)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div
            role="group"
            aria-label="Lọc hội thoại"
            className="mt-2 flex items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              aria-pressed={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                filter === 'unread'
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              Chưa đọc
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ConversationList
            conversations={filteredConversations}
            selectedId={activeId}
            onSelect={setSelectedId}
            isFiltered={isFiltered}
            onResetFilter={() => {
              setSearchQuery('')
              setFilter('all')
            }}
          />
        </div>
      </aside>
      {activeId ? (
        <section className="flex min-h-0 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] p-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                className="shrink-0 text-xs font-semibold text-[var(--primary)] md:hidden"
                onClick={() => setSelectedId(null)}
              >
                Quay lại
              </button>
              {active ? (
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[var(--surface-muted)]">
                  {active.apartmentImage ? (
                    <Image
                      src={active.apartmentImage}
                      alt={active.apartmentTitle}
                      width={36}
                      height={36}
                      unoptimized
                      className="h-9 w-9 object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-9 w-9 items-center justify-center text-[var(--muted)]"
                      aria-hidden="true"
                    >
                      <Building2 className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-bold">
                    {active?.otherUserName ?? 'Hội thoại'}
                  </p>
                  {active ? <RoleBadge myRole={active.myRole} /> : null}
                </div>
                <p className="truncate text-[11px] text-[var(--muted)]">
                  {active?.apartmentTitle}
                </p>
              </div>
            </div>
            {active ? (
              <Link
                href={`/properties/${active.apartmentId}`}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                Xem căn hộ
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </header>
          <ChatThread
            key={activeId}
            conversationId={activeId}
            currentUserId={currentUserId}
            className="flex-1"
          />
        </section>
      ) : (
        <div className="hidden items-center justify-center p-6 text-sm text-[var(--muted)] md:flex">
          Chọn một hội thoại để bắt đầu.
        </div>
      )}
    </div>
  )
}
