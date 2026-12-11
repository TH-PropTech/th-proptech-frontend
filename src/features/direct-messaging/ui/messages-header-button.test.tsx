import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { MessagesHeaderButton } from './messages-header-button'

const mockOpenChat = vi.fn()
const mockUsePathname = vi.fn(() => '/properties')
const mockUseCurrentUserId = vi.fn<() => string | null>(() => 'user-1')
const mockUseConversations = vi.fn(() => ({
  data: [
    { id: 'c1', unreadCount: 2 },
    { id: 'c2', unreadCount: 1 },
  ],
}))

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}))

vi.mock('../model/use-current-user-id', () => ({
  useCurrentUserId: () => mockUseCurrentUserId(),
}))

vi.mock('../model/use-conversations', () => ({
  useConversations: () => mockUseConversations(),
}))

vi.mock('../model/chat-launcher-store', () => ({
  openChat: (id: string | null) => mockOpenChat(id),
}))

describe('MessagesHeaderButton', () => {
  beforeEach(() => {
    mockOpenChat.mockReset()
    mockUsePathname.mockReturnValue('/properties')
    mockUseCurrentUserId.mockReturnValue('user-1')
    mockUseConversations.mockReturnValue({
      data: [
        { id: 'c1', unreadCount: 2 },
        { id: 'c2', unreadCount: 1 },
      ],
    })
  })

  it('không render khi chưa đăng nhập', () => {
    mockUseCurrentUserId.mockReturnValue(null)
    const { container } = render(<MessagesHeaderButton />)
    expect(container.firstChild).toBeNull()
  })

  it('hiển thị badge số tin chưa đọc và mở hộp thoại chat khi bấm', () => {
    render(<MessagesHeaderButton isLightHeader />)
    const button = screen.getByRole('button', { name: 'Tin nhắn, 3 chưa đọc' })
    expect(button.textContent).toContain('3')

    fireEvent.click(button)
    expect(mockOpenChat).toHaveBeenCalledWith(null)
  })

  it('giới hạn badge tối đa 99+', () => {
    mockUseConversations.mockReturnValue({
      data: [{ id: 'c1', unreadCount: 120 }],
    })
    render(<MessagesHeaderButton />)
    const button = screen.getByRole('button', {
      name: 'Tin nhắn, 120 chưa đọc',
    })
    expect(button.textContent).toContain('99+')
  })

  it('đánh dấu aria-current=page trên /messages và không mở popup đè lên inbox', () => {
    mockUsePathname.mockReturnValue('/messages')
    render(<MessagesHeaderButton />)
    const button = screen.getByRole('button', { name: 'Tin nhắn, 3 chưa đọc' })
    expect(button.getAttribute('aria-current')).toBe('page')

    fireEvent.click(button)
    expect(mockOpenChat).not.toHaveBeenCalled()
  })
})
