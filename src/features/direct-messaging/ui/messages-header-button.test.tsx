import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { MessagesHeaderButton } from './messages-header-button'

const mockUsePathname = vi.fn(() => '/properties')
const mockUseCurrentUserId = vi.fn<() => string | null>(() => 'user-1')
const mockUseConversations = vi.fn(() => ({
  data: [
    { id: 'c1', unreadCount: 2 },
    { id: 'c2', unreadCount: 1 },
  ],
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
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

describe('MessagesHeaderButton', () => {
  beforeEach(() => {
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

  it('hiển thị badge số tin chưa đọc và trỏ tới trang /messages', () => {
    render(<MessagesHeaderButton isLightHeader />)
    const link = screen.getByRole('link', { name: 'Tin nhắn, 3 chưa đọc' })
    expect(link.textContent).toContain('3')
    expect(link.getAttribute('href')).toBe('/messages')
    expect(link.getAttribute('aria-current')).toBeNull()
  })

  it('giới hạn badge tối đa 99+', () => {
    mockUseConversations.mockReturnValue({
      data: [{ id: 'c1', unreadCount: 120 }],
    })
    render(<MessagesHeaderButton />)
    const link = screen.getByRole('link', {
      name: 'Tin nhắn, 120 chưa đọc',
    })
    expect(link.textContent).toContain('99+')
  })

  it('đánh dấu aria-current=page khi đang ở /messages', () => {
    mockUsePathname.mockReturnValue('/messages')
    render(<MessagesHeaderButton />)
    const link = screen.getByRole('link', { name: 'Tin nhắn, 3 chưa đọc' })
    expect(link.getAttribute('aria-current')).toBe('page')
    expect(link.getAttribute('href')).toBe('/messages')
  })
})
