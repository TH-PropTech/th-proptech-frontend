import { fireEvent, render, screen, within } from '@testing-library/react'
import * as React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConversationSummary } from '../api/chat-api'
import { MessagesInbox } from './messages-inbox'

const mockUseCurrentUserId = vi.fn<() => string | null>(() => 'user-1')
const mockUseConversations = vi.fn()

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

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    className,
  }: {
    src: string
    alt: string
    className?: string
  }) => (
    <span role="img" aria-label={alt} data-src={src} className={className} />
  ),
}))

vi.mock('../model/use-current-user-id', () => ({
  useCurrentUserId: () => mockUseCurrentUserId(),
}))

vi.mock('../model/use-conversations', () => ({
  useConversations: () => mockUseConversations(),
}))

vi.mock('./chat-thread', () => ({
  ChatThread: ({ conversationId }: { conversationId: string }) => (
    <div data-testid="mock-chat-thread">{conversationId}</div>
  ),
}))

const sampleConversations: ConversationSummary[] = [
  {
    id: 'c1',
    apartmentId: 'apt-1',
    apartmentTitle: 'Căn hộ An Nhơn',
    apartmentImage: 'https://cdn.example.com/1.jpg',
    otherUserId: 'u2',
    otherUserName: 'Thạch chủ nhà',
    myRole: 'tenant',
    lastMessage: {
      content: 'chào anh',
      senderId: 'u2',
      createdAt: new Date().toISOString(),
    },
    unreadCount: 0,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'c2',
    apartmentId: 'apt-2',
    apartmentTitle: '151 An Phú Đông',
    apartmentImage: null,
    otherUserId: 'u3',
    otherUserName: 'Lan quản lý',
    myRole: 'tenant',
    lastMessage: {
      content: 'Phòng còn trống',
      senderId: 'u3',
      createdAt: new Date().toISOString(),
    },
    unreadCount: 3,
    updatedAt: new Date().toISOString(),
  },
]

describe('MessagesInbox', () => {
  beforeEach(() => {
    mockUseCurrentUserId.mockReturnValue('user-1')
    mockUseConversations.mockReturnValue({ data: sampleConversations })
  })

  it('hiển thị khung hộp thư theo viewport và link Xem căn hộ trên header', () => {
    render(<MessagesInbox />)
    const inbox = screen.getByTestId('messages-inbox')
    expect(inbox.className).toContain('min-h-[520px]')

    const viewLink = screen.getByRole('link', { name: /Xem căn hộ/i })
    expect(viewLink).toHaveAttribute('href', '/properties/apt-1')
  })

  it('tìm kiếm theo tên/căn hộ, lọc Chưa đọc và xóa bộ lọc', () => {
    render(<MessagesInbox />)

    const searchInput = screen.getByRole('searchbox', {
      name: 'Tìm kiếm hội thoại',
    })
    fireEvent.change(searchInput, { target: { value: 'Phú Đông' } })

    const list = screen.getByRole('list', { name: 'Danh sách hội thoại' })
    expect(within(list).getByText('151 An Phú Đông')).toBeInTheDocument()
    expect(within(list).getByText('Lan quản lý')).toBeInTheDocument()
    expect(within(list).queryByText('Thạch chủ nhà')).toBeNull()

    fireEvent.change(searchInput, { target: { value: 'không tồn tại' } })
    expect(
      screen.getByText('Không tìm thấy hội thoại phù hợp.')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
    const restoredList = screen.getByRole('list', {
      name: 'Danh sách hội thoại',
    })
    expect(within(restoredList).getByText('Thạch chủ nhà')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Chưa đọc' }))
    const unreadList = screen.getByRole('list', { name: 'Danh sách hội thoại' })
    expect(within(unreadList).getByText('Lan quản lý')).toBeInTheDocument()
    expect(within(unreadList).queryByText('Thạch chủ nhà')).toBeNull()
  })
})
