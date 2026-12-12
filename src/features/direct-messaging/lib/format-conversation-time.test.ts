import { describe, expect, it } from 'vitest'
import { formatConversationTime } from './format-conversation-time'

describe('formatConversationTime', () => {
  const now = new Date(2026, 11, 12, 16, 0, 0)

  it('hiển thị HH:mm nếu trong ngày hôm nay', () => {
    const iso = new Date(2026, 11, 12, 9, 5, 0).toISOString()
    expect(formatConversationTime(iso, now)).toBe('09:05')
  })

  it('hiển thị Hôm qua nếu là ngày hôm trước', () => {
    const iso = new Date(2026, 11, 11, 22, 15, 0).toISOString()
    expect(formatConversationTime(iso, now)).toBe('Hôm qua')
  })

  it('hiển thị dd/MM nếu cũ hơn hôm qua', () => {
    const iso = new Date(2026, 10, 3, 10, 0, 0).toISOString()
    expect(formatConversationTime(iso, now)).toBe('03/11')
  })

  it('trả về chuỗi rỗng khi thiếu hoặc sai định dạng', () => {
    expect(formatConversationTime(null, now)).toBe('')
    expect(formatConversationTime(undefined, now)).toBe('')
    expect(formatConversationTime('not-a-date', now)).toBe('')
  })
})
