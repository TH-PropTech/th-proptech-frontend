import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { MessageLandlordButton } from './message-landlord-button'

const mockPush = vi.fn()
const mockInvalidateQueries = vi.fn().mockResolvedValue(undefined)
const mockOpenConversation = vi.fn()
const mockUseCurrentUserId = vi.fn<() => string | null>(() => 'user-1')

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}))

vi.mock('../api/chat-api', () => ({
  openConversation: (apartmentId: string) => mockOpenConversation(apartmentId),
}))

vi.mock('../model/use-current-user-id', () => ({
  useCurrentUserId: () => mockUseCurrentUserId(),
}))

describe('MessageLandlordButton', () => {
  beforeEach(() => {
    mockPush.mockReset()
    mockInvalidateQueries.mockClear()
    mockOpenConversation.mockReset()
    mockUseCurrentUserId.mockReturnValue('user-1')
  })

  it('không render khi người xem là chủ nhà', () => {
    const { container } = render(
      <MessageLandlordButton apartmentId="apt-1" isOwner />
    )
    expect(container.firstChild).toBeNull()
  })

  it('chuyển sang /login khi chưa đăng nhập', () => {
    mockUseCurrentUserId.mockReturnValue(null)
    render(<MessageLandlordButton apartmentId="apt-1" isOwner={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Nhắn chủ nhà' }))
    expect(mockPush).toHaveBeenCalledWith('/login')
    expect(mockOpenConversation).not.toHaveBeenCalled()
  })

  it('mở hội thoại và điều hướng cùng tab tới /messages?c=<id>', async () => {
    mockOpenConversation.mockResolvedValue({ id: 'conv-42' })
    render(<MessageLandlordButton apartmentId="apt-1" isOwner={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Nhắn chủ nhà' }))

    await waitFor(() => {
      expect(mockOpenConversation).toHaveBeenCalledWith('apt-1')
      expect(mockInvalidateQueries).toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalledWith('/messages?c=conv-42')
    })
  })

  it('hiển thị thông báo lỗi khi không mở được hội thoại', async () => {
    mockOpenConversation.mockRejectedValue(new Error('network error'))
    render(<MessageLandlordButton apartmentId="apt-1" isOwner={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Nhắn chủ nhà' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Không mở được hội thoại'
      )
    })
    expect(mockPush).not.toHaveBeenCalled()
  })
})
