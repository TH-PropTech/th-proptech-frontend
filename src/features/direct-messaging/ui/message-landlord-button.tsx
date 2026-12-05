'use client'

import { useState, type ReactElement } from 'react'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { MessageCircle, X } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { openConversation, type ConversationSummary } from '../api/chat-api'
import { useCurrentUserId } from '../model/use-current-user-id'
import { ChatThread } from './chat-thread'

export interface MessageLandlordButtonProps {
  apartmentId: string
  landlordName: string
  /** Chủ nhà xem căn hộ của mình: không hiện nút. */
  isOwner: boolean
}

/** Nút "Nhắn chủ nhà" trên trang căn hộ, mở khung chat nổi với hội thoại thật. */
export function MessageLandlordButton({
  apartmentId,
  landlordName,
  isOwner,
}: MessageLandlordButtonProps): ReactElement | null {
  const router = useRouter()
  const currentUserId = useCurrentUserId()
  const [conversation, setConversation] = useState<ConversationSummary | null>(
    null
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isOwner) return null

  const handleOpen = async (): Promise<void> => {
    if (!currentUserId) {
      router.push('/login' as Route)
      return
    }
    setBusy(true)
    setError(null)
    try {
      setConversation(await openConversation(apartmentId))
    } catch {
      setError('Không mở được hội thoại. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="min-h-10 w-full"
        disabled={busy}
        onClick={() => void handleOpen()}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        Nhắn chủ nhà
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      {conversation ? (
        <div
          role="dialog"
          aria-label={`Trò chuyện với ${landlordName}`}
          className="fixed bottom-4 right-4 z-50 flex h-[28rem] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[var(--primary)] p-3 text-white">
            <span className="truncate text-sm font-bold">{landlordName}</span>
            <button
              type="button"
              aria-label="Đóng khung chat"
              onClick={() => setConversation(null)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>
          <ChatThread
            key={conversation.id}
            conversationId={conversation.id}
            currentUserId={currentUserId}
            className="flex-1"
          />
        </div>
      ) : null}
    </>
  )
}
