import { apiClient } from '@/shared/api'

export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  content: string
  clientMessageId: string
  createdAt: string
}

export interface ConversationSummary {
  id: string
  apartmentId: string
  apartmentTitle: string
  apartmentImage: string | null
  otherUserId: string
  otherUserName: string
  myRole: 'tenant' | 'landlord'
  lastMessage: { content: string; senderId: string; createdAt: string } | null
  unreadCount: number
  updatedAt: string
}

export interface ChatMessageEvent {
  conversationId: string
  message: ChatMessage
}

const base = '/conversations'
const path = (id: string): string => `${base}/${encodeURIComponent(id)}`

export const openConversation = (
  apartmentId: string
): Promise<ConversationSummary> =>
  apiClient.post<ConversationSummary>(base, { apartmentId })

export const listConversations = (): Promise<ConversationSummary[]> =>
  apiClient.get<ConversationSummary[]>(base)

export const listMessages = (
  conversationId: string,
  cursor: { before?: string; after?: string } = {}
): Promise<ChatMessage[]> => {
  const params = new URLSearchParams()
  if (cursor.before) params.set('before', cursor.before)
  if (cursor.after) params.set('after', cursor.after)
  const query = params.toString()
  return apiClient.get<ChatMessage[]>(
    `${path(conversationId)}/messages${query ? `?${query}` : ''}`
  )
}

export const sendMessage = (
  conversationId: string,
  content: string,
  clientMessageId: string
): Promise<ChatMessage> =>
  apiClient.post<ChatMessage>(`${path(conversationId)}/messages`, {
    content,
    clientMessageId,
  })

export const markConversationRead = (conversationId: string): Promise<void> =>
  apiClient.patch<void>(`${path(conversationId)}/read`, {})
