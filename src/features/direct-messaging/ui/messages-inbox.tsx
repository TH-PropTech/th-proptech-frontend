'use client'

import { useState, type ReactElement } from 'react'
import { MessageCircle } from 'lucide-react'
import { useConversations } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'
import { ChatThread } from './chat-thread'
import { ConversationList } from './conversation-list'
import { RoleBadge } from './role-badge'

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
  const conversations = query.data ?? []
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
      className="grid h-[70vh] min-h-[480px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:grid-cols-[320px_1fr]"
    >
      <aside
        className={`overflow-y-auto border-r border-[var(--border)] ${activeId ? 'hidden md:block' : ''}`}
      >
        <h1 className="flex items-center gap-2 border-b border-[var(--border)] p-3 text-sm font-bold">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Tin nhắn
        </h1>
        {query.isLoading ? (
          <p role="status" className="p-4 text-xs text-[var(--muted)]">
            Đang tải hội thoại...
          </p>
        ) : query.isError ? (
          <p role="alert" className="p-4 text-xs text-[var(--danger)]">
            Không tải được danh sách hội thoại. Vui lòng thử lại.
          </p>
        ) : (
          <ConversationList
            conversations={conversations}
            selectedId={activeId}
            onSelect={setSelectedId}
          />
        )}
      </aside>
      {activeId ? (
        <section className="flex min-h-0 flex-col">
          <header className="flex items-center gap-2 border-b border-[var(--border)] p-3">
            <button
              type="button"
              className="text-xs font-semibold text-[var(--primary)] md:hidden"
              onClick={() => setSelectedId(null)}
            >
              Quay lại
            </button>
            <div className="min-w-0">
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
          </header>
          <ChatThread
            key={activeId}
            conversationId={activeId}
            currentUserId={currentUserId}
            className="flex-1"
          />
        </section>
      ) : (
        <section className="hidden items-center justify-center p-6 text-sm text-[var(--muted)] md:flex">
          Chọn một hội thoại để bắt đầu nhắn tin.
        </section>
      )}
    </div>
  )
}
