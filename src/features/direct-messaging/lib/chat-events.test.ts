import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../api/chat-api'
import { mergeMessages, parseChatMessageEvent } from './chat-events'

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: 'm1',
  conversationId: 'c1',
  senderId: 'u1',
  content: 'Chào',
  clientMessageId: 'cid-1',
  createdAt: '2026-12-01T00:00:00.000Z',
  ...over,
})

describe('chat-events', () => {
  it('thay tin tạm bằng tin thật cùng clientMessageId, không nhân đôi', () => {
    const local = msg({ id: 'local-cid-1' })
    const saved = msg({ id: 'm1' })
    expect(mergeMessages([local], [saved])).toEqual([saved])
    expect(mergeMessages([saved], [saved])).toHaveLength(1)
  })

  it('giữ thứ tự theo thời điểm gửi', () => {
    const later = msg({
      id: 'm2',
      clientMessageId: 'cid-2',
      createdAt: '2026-12-02T00:00:00.000Z',
    })
    const earlier = msg({})
    expect(mergeMessages([later], [earlier]).map(m => m.id)).toEqual([
      'm1',
      'm2',
    ])
  })

  it('bỏ qua sự kiện sai dạng', () => {
    expect(parseChatMessageEvent({ conversationId: 'c1' })).toBeNull()
    expect(parseChatMessageEvent(null)).toBeNull()
    expect(
      parseChatMessageEvent({ conversationId: 'c1', message: msg({}) })
    ).toMatchObject({ conversationId: 'c1' })
  })
})
