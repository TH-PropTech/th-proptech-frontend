import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { ChatLauncher } from './chat-launcher'

const mockState = { open: false, conversationId: null as string | null }

vi.mock('next/navigation', () => ({
  usePathname: () => '/properties',
}))

vi.mock('../model/use-current-user-id', () => ({
  useCurrentUserId: () => 'user-1',
}))

vi.mock('../model/use-conversations', () => ({
  useConversations: () => ({ data: [] }),
}))

vi.mock('../model/chat-launcher-store', () => ({
  closeChat: vi.fn(),
  showConversation: vi.fn(),
  useChatLauncherState: () => mockState,
}))

vi.mock('./chat-thread', () => ({
  ChatThread: () => <div data-testid="chat-thread" />,
}))

describe('ChatLauncher', () => {
  beforeEach(() => {
    mockState.open = false
    mockState.conversationId = null
  })

  it('không render nút nổi ở góc dưới phải khi đang đóng', () => {
    const { container } = render(<ChatLauncher />)
    expect(container.firstChild).toBeNull()
    expect(screen.queryByRole('button', { name: /Tin nhắn/ })).toBeNull()
  })

  it('vẫn render khung hội thoại khi được mở từ header hoặc nút nhắn tin', () => {
    mockState.open = true
    render(<ChatLauncher />)
    expect(screen.getByRole('dialog', { name: 'Tin nhắn' })).toBeTruthy()
  })
})
