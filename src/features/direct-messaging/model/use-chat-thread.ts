'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { realtimeEvents } from '@/entities/notification'
import {
  listMessages,
  markConversationRead,
  sendMessage,
  type ChatMessage,
} from '../api/chat-api'
import {
  mergeMessages,
  newClientMessageId,
  parseChatMessageEvent,
} from '../lib/chat-events'

const CATCH_UP_INTERVAL_MS = 10_000

export interface ChatThreadState {
  messages: ChatMessage[]
  /** clientMessageId của tin đang gửi hoặc gửi lỗi. */
  pending: ReadonlySet<string>
  failed: ReadonlySet<string>
  isLoading: boolean
  error: string | null
  send: (content: string) => void
  retry: (clientMessageId: string) => void
}

/**
 * Một hội thoại: tải trang mới nhất, nghe `chat:message` qua socket dùng chung, lấy bù
 * bằng `after` khi kết nối lại, gửi lạc quan theo `clientMessageId` (201 là ack).
 */
export function useChatThread(
  conversationId: string,
  currentUserId: string | null
): ChatThreadState {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const messagesRef = useRef<ChatMessage[]>([])
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  const queryClient = useQueryClient()
  const markRead = useCallback(() => {
    void markConversationRead(conversationId)
      .then(() =>
        queryClient.invalidateQueries({ queryKey: ['conversations'] })
      )
      .catch(() => undefined)
  }, [conversationId, queryClient])

  // Mỗi hội thoại một instance (component cha đặt `key` theo conversationId) nên
  // không cần reset state khi đổi hội thoại.
  useEffect(() => {
    let cancelled = false
    listMessages(conversationId)
      .then(items => {
        if (cancelled) return
        setMessages(items)
        markRead()
      })
      .catch(() => {
        if (!cancelled) setError('Không tải được tin nhắn.')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [conversationId, markRead])

  useEffect(() => {
    const catchUp = (): void => {
      const last = [...messagesRef.current]
        .reverse()
        .find(item => !item.id.startsWith('local-'))
      void listMessages(conversationId, last ? { after: last.id } : {})
        .then(items => setMessages(current => mergeMessages(current, items)))
        .catch(() => undefined)
    }
    // Dự phòng khi socket chết ngầm (token hết hạn, mạng chập chờn): lấy bù định kỳ.
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') catchUp()
    }, CATCH_UP_INTERVAL_MS)
    const off = realtimeEvents.on(
      'chat:message',
      data => {
        const event = parseChatMessageEvent(data)
        if (!event || event.conversationId !== conversationId) return
        setMessages(current => mergeMessages(current, [event.message]))
        if (event.message.senderId !== currentUserId) markRead()
      },
      catchUp
    )
    return () => {
      window.clearInterval(timer)
      off()
    }
  }, [conversationId, currentUserId, markRead])

  const deliver = useCallback(
    (content: string, clientMessageId: string) => {
      setPending(current => new Set(current).add(clientMessageId))
      setFailed(current => {
        const next = new Set(current)
        next.delete(clientMessageId)
        return next
      })
      sendMessage(conversationId, content, clientMessageId)
        .then(saved => setMessages(current => mergeMessages(current, [saved])))
        .catch(() =>
          setFailed(current => new Set(current).add(clientMessageId))
        )
        .finally(() =>
          setPending(current => {
            const next = new Set(current)
            next.delete(clientMessageId)
            return next
          })
        )
    },
    [conversationId]
  )

  const send = useCallback(
    (raw: string) => {
      const content = raw.trim()
      if (!content || !currentUserId) return
      const clientMessageId = newClientMessageId()
      setMessages(current =>
        mergeMessages(current, [
          {
            id: `local-${clientMessageId}`,
            conversationId,
            senderId: currentUserId,
            content,
            clientMessageId,
            createdAt: new Date().toISOString(),
          },
        ])
      )
      deliver(content, clientMessageId)
    },
    [conversationId, currentUserId, deliver]
  )

  const retry = useCallback(
    (clientMessageId: string) => {
      const message = messagesRef.current.find(
        item => item.clientMessageId === clientMessageId
      )
      if (message) deliver(message.content, clientMessageId)
    },
    [deliver]
  )

  return { messages, pending, failed, isLoading, error, send, retry }
}
