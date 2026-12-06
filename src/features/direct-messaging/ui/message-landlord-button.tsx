'use client'

import { useState, type ReactElement } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { MessageCircle } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { openConversation } from '../api/chat-api'
import { openChat } from '../model/chat-launcher-store'
import { CONVERSATIONS_QUERY_KEY } from '../model/use-conversations'
import { useCurrentUserId } from '../model/use-current-user-id'

export interface MessageLandlordButtonProps {
  apartmentId: string
  /** Chủ nhà xem căn hộ của mình: không hiện nút. */
  isOwner: boolean
}

/** Nút "Nhắn chủ nhà" trên trang căn hộ: mở bong bóng chat nổi vào đúng hội thoại. */
export function MessageLandlordButton({
  apartmentId,
  isOwner,
}: MessageLandlordButtonProps): ReactElement | null {
  const router = useRouter()
  const currentUserId = useCurrentUserId()
  const queryClient = useQueryClient()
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
      const conversation = await openConversation(apartmentId)
      await queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY })
      openChat(conversation.id)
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
    </>
  )
}
