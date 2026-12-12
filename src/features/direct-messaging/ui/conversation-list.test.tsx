import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ConversationSummary } from '../api/chat-api'
import { ConversationList } from './conversation-list'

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

const baseConversation = (
  over: Partial<ConversationSummary>
): ConversationSummary => ({
  id: 'c1',
  apartmentId: 'apt-1',
  apartmentTitle: 'Căn hộ An Nhơn',
  apartmentImage: 'https://cdn.example.com/apt-1.jpg',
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
  ...over,
})

describe('ConversationList', () => {
  it('hiển thị thumbnail căn hộ, thời gian cuối và fallback khi thiếu ảnh', () => {
    const items = [
      baseConversation({ id: 'c1', apartmentTitle: 'Căn hộ An Nhơn' }),
      baseConversation({
        id: 'c2',
        apartmentId: 'apt-2',
        apartmentTitle: '151 An Phú Đông',
        apartmentImage: null,
        unreadCount: 2,
      }),
    ]

    render(
      <ConversationList
        conversations={items}
        selectedId="c1"
        onSelect={vi.fn()}
      />
    )

    expect(screen.getByRole('img', { name: 'Căn hộ An Nhơn' })).toHaveAttribute(
      'data-src',
      'https://cdn.example.com/apt-1.jpg'
    )
    expect(screen.queryByRole('img', { name: '151 An Phú Đông' })).toBeNull()
    expect(screen.getByLabelText('2 tin chưa đọc')).toBeInTheDocument()
  })

  it('hiển thị trạng thái trống khi lọc không có kết quả và gọi onResetFilter', () => {
    const onResetFilter = vi.fn()
    render(
      <ConversationList
        conversations={[]}
        selectedId={null}
        onSelect={vi.fn()}
        isFiltered
        onResetFilter={onResetFilter}
      />
    )

    expect(
      screen.getByText('Không tìm thấy hội thoại phù hợp.')
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
    expect(onResetFilter).toHaveBeenCalledTimes(1)
  })
})
