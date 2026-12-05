import type { ChatMessage, ChatMessageEvent } from '../api/chat-api'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Kiểm tra dữ liệu sự kiện `chat:message` từ socket trước khi dùng. */
export function parseChatMessageEvent(data: unknown): ChatMessageEvent | null {
  if (!isRecord(data) || typeof data.conversationId !== 'string') return null
  const message = data.message
  if (
    !isRecord(message) ||
    typeof message.id !== 'string' ||
    typeof message.senderId !== 'string' ||
    typeof message.content !== 'string' ||
    typeof message.clientMessageId !== 'string' ||
    typeof message.createdAt !== 'string'
  ) {
    return null
  }
  return {
    conversationId: data.conversationId,
    message: message as unknown as ChatMessage,
  }
}

/** Gộp tin mới vào danh sách: bỏ trùng theo `id` hoặc `clientMessageId`, giữ thứ tự gửi. */
export function mergeMessages(
  current: readonly ChatMessage[],
  incoming: readonly ChatMessage[]
): ChatMessage[] {
  const result = [...current]
  for (const message of incoming) {
    const index = result.findIndex(
      item =>
        item.id === message.id ||
        item.clientMessageId === message.clientMessageId
    )
    if (index >= 0) result[index] = message
    else result.push(message)
  }
  return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function newClientMessageId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
