import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../api/chat-api'
import { ChatThread } from './chat-thread'

const mockSend = vi.fn()
const mockRetry = vi.fn()
const mockUseChatThread = vi.fn()

vi.mock('../model/use-chat-thread', () => ({
  useChatThread: () => mockUseChatThread(),
}))

const makeMsg = (
  id: string,
  senderId: string,
  content: string,
  createdAt: string
): ChatMessage => ({
  id,
  conversationId: 'c1',
  senderId,
  content,
  clientMessageId: `cid-${id}`,
  createdAt,
})

describe('ChatThread', () => {
  beforeEach(() => {
    mockSend.mockReset()
    mockRetry.mockReset()
    mockUseChatThread.mockReturnValue({
      messages: [],
      pending: new Set<string>(),
      failed: new Set<string>(),
      isLoading: false,
      error: null,
      send: mockSend,
      retry: mockRetry,
    })
  })

  it('hiển thị gợi ý câu hỏi nhanh khi hội thoại trống và điền vào ô nhập khi bấm', () => {
    render(<ChatThread conversationId="c1" currentUserId="u1" />)

    const chip = screen.getByRole('button', {
      name: 'Căn này còn trống không ạ?',
    })
    fireEvent.click(chip)

    const textarea = screen.getByLabelText('Nội dung tin nhắn')
    expect(textarea).toHaveValue('Căn này còn trống không ạ?')
    expect(document.activeElement).toBe(textarea)
  })

  it('cho phép Shift+Enter xuống dòng không gửi và Enter gửi tin nhắn', () => {
    render(<ChatThread conversationId="c1" currentUserId="u1" />)
    const textarea = screen.getByLabelText('Nội dung tin nhắn')

    fireEvent.change(textarea, { target: { value: 'Xin chào' } })
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true })
    expect(mockSend).not.toHaveBeenCalled()

    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false })
    expect(mockSend).toHaveBeenCalledWith('Xin chào')
  })

  it('gom nhóm tin nhắn liên tiếp cùng phút và hiển thị nhãn ngày Hôm qua / Hôm nay', () => {
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    yesterday.setHours(20, 15, 0, 0)

    const t1 = new Date(now)
    t1.setHours(13, 28, 10, 0)
    const t2 = new Date(now)
    t2.setHours(13, 28, 20, 0)
    const t3 = new Date(now)
    t3.setHours(13, 28, 45, 0)

    mockUseChatThread.mockReturnValue({
      messages: [
        makeMsg('1', 'u2', 'Tin hôm qua', yesterday.toISOString()),
        makeMsg('2', 'u1', 'Alo?', t1.toISOString()),
        makeMsg('3', 'u1', 'Sao', t2.toISOString()),
        makeMsg('4', 'u1', 'Chào anh', t3.toISOString()),
      ],
      pending: new Set<string>(),
      failed: new Set<string>(),
      isLoading: false,
      error: null,
      send: mockSend,
      retry: mockRetry,
    })

    render(<ChatThread conversationId="c1" currentUserId="u1" />)

    const dividers = screen.getAllByTestId('chat-date-divider')
    expect(dividers.map(d => d.textContent)).toEqual(['Hôm qua', 'Hôm nay'])

    // 1 timestamp for yesterday's message + 1 timestamp for the 3-message group today = 2
    expect(screen.getAllByTestId('chat-message-meta')).toHaveLength(2)
  })

  it('hiện nút Cuộn xuống tin mới nhất khi cuộn lên quá 120px', () => {
    render(<ChatThread conversationId="c1" currentUserId="u1" />)
    const log = screen.getByRole('log')

    Object.defineProperty(log, 'scrollHeight', {
      value: 1000,
      configurable: true,
    })
    Object.defineProperty(log, 'clientHeight', {
      value: 400,
      configurable: true,
    })
    Object.defineProperty(log, 'scrollTop', { value: 300, configurable: true })

    fireEvent.scroll(log)
    expect(
      screen.getByRole('button', { name: 'Cuộn xuống tin mới nhất' })
    ).toBeInTheDocument()
  })
})
