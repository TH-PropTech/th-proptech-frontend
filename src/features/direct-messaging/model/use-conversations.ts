'use client'

import { useEffect } from 'react'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { realtimeEvents } from '@/entities/notification'
import { listConversations, type ConversationSummary } from '../api/chat-api'

export const CONVERSATIONS_QUERY_KEY = ['conversations'] as const

/** Danh sách hội thoại; tải lại khi có tin mới hoặc bên kia đã đọc. */
export function useConversations(
  enabled = true
): UseQueryResult<ConversationSummary[]> {
  const query = useQuery({
    queryKey: CONVERSATIONS_QUERY_KEY,
    queryFn: listConversations,
    enabled,
    // Dự phòng khi socket chết ngầm: tải lại định kỳ lúc tab đang mở.
    refetchInterval: 30_000,
  })
  const { refetch } = query

  useEffect(() => {
    if (!enabled) return
    const reload = (): void => void refetch()
    const offMessage = realtimeEvents.on('chat:message', reload, reload)
    const offRead = realtimeEvents.on('chat:read', reload)
    return () => {
      offMessage()
      offRead()
    }
  }, [enabled, refetch])

  return query
}
