import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../api/chat-api'
import { formatDateDivider, groupMessages } from './message-grouping'

const makeMessage = (
  id: string,
  senderId: string,
  createdAt: string,
  clientMessageId = `cid-${id}`
): ChatMessage => ({
  id,
  conversationId: 'c1',
  senderId,
  content: `Msg ${id}`,
  clientMessageId,
  createdAt,
})

describe('message-grouping', () => {
  const now = new Date(2026, 11, 12, 16, 0, 0) // 12/12/2026 16:00 local

  it('định dạng nhãn ngày Hôm nay, Hôm qua và dd/MM/yyyy', () => {
    const today = new Date(2026, 11, 12, 9, 30, 0).toISOString()
    const yesterday = new Date(2026, 11, 11, 21, 0, 0).toISOString()
    const older = new Date(2026, 10, 5, 14, 0, 0).toISOString()

    expect(formatDateDivider(today, now)).toBe('Hôm nay')
    expect(formatDateDivider(yesterday, now)).toBe('Hôm qua')
    expect(formatDateDivider(older, now)).toBe('05/11/2026')
    expect(formatDateDivider('invalid', now)).toBe('')
  })

  it('gom nhóm các tin liên tiếp cùng người gửi trong cùng phút và chỉ hiện giờ ở tin cuối', () => {
    const t1 = new Date(2026, 11, 12, 13, 28, 5).toISOString()
    const t2 = new Date(2026, 11, 12, 13, 28, 25).toISOString()
    const t3 = new Date(2026, 11, 12, 13, 28, 55).toISOString()
    const t4 = new Date(2026, 11, 12, 13, 29, 10).toISOString()

    const result = groupMessages(
      [
        makeMessage('1', 'u1', t1),
        makeMessage('2', 'u1', t2),
        makeMessage('3', 'u1', t3),
        makeMessage('4', 'u1', t4),
      ],
      { now }
    )

    expect(result.map(r => r.isGroupStart)).toEqual([true, false, false, true])
    expect(result.map(r => r.showTimestamp)).toEqual([false, false, true, true])
    expect(result.map(r => r.showDateDivider)).toEqual([
      true,
      false,
      false,
      false,
    ])
  })

  it('luôn hiện trạng thái cho tin đang gửi hoặc gửi lỗi kể cả ở giữa cụm', () => {
    const t1 = new Date(2026, 11, 12, 13, 28, 5).toISOString()
    const t2 = new Date(2026, 11, 12, 13, 28, 25).toISOString()

    const result = groupMessages(
      [
        makeMessage('1', 'u1', t1, 'cid-1'),
        makeMessage('2', 'u1', t2, 'cid-2'),
      ],
      { pending: new Set(['cid-1']), now }
    )

    expect(result.map(r => r.showTimestamp)).toEqual([true, true])
  })

  it('tách nhóm khi đổi người gửi và chèn nhãn phân tách khi qua ngày mới', () => {
    const yesterday = new Date(2026, 11, 11, 23, 59, 0).toISOString()
    const today1 = new Date(2026, 11, 12, 8, 0, 0).toISOString()
    const today2 = new Date(2026, 11, 12, 8, 0, 30).toISOString()

    const result = groupMessages(
      [
        makeMessage('1', 'u1', yesterday),
        makeMessage('2', 'u1', today1),
        makeMessage('3', 'u2', today2),
      ],
      { now }
    )

    expect(result.map(r => r.showDateDivider)).toEqual([true, true, false])
    expect(result.map(r => r.dateLabel)).toEqual(['Hôm qua', 'Hôm nay', ''])
    expect(result.map(r => r.isGroupStart)).toEqual([true, true, true])
    expect(result.map(r => r.showTimestamp)).toEqual([true, true, true])
  })
})
