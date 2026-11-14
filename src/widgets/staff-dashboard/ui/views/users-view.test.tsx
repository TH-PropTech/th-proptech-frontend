import * as React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { UsersView } from './users-view'
import * as api from '@/features/admin-users/api/admin-users-api'

vi.mock('@/features/admin-users/api/admin-users-api', () => ({
  fetchUsers: vi.fn(),
  updateUserRole: vi.fn(),
  updateUserStatus: vi.fn(),
  createStaffUser: vi.fn(),
}))

describe('UsersView [uc_manage_users]', () => {
  const mockUsers = [
    {
      _id: 'user-1',
      fullName: 'Nguyễn Văn A',
      email: 'a@example.com',
      phone: '0912345678',
      roles: ['tenant', 'landlord'],
      status: 'active' as const,
      kycStatus: 'verified' as const,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      _id: 'user-2',
      fullName: 'Trần Thị B',
      email: 'staff@example.com',
      phone: '0901234567',
      roles: ['staff'],
      status: 'suspended' as const,
      kycStatus: 'not-started' as const,
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.fetchUsers).mockResolvedValue({
      items: mockUsers,
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    })
  })

  it('renders heading, description and user list', async () => {
    render(<UsersView />)

    expect(screen.getByText('Quản lý người dùng')).toBeInTheDocument()
    expect(
      screen.getByText(/Theo dõi tài khoản khách hàng, phân quyền vai trò/i)
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument()
      expect(screen.getByText('a@example.com')).toBeInTheDocument()
      expect(screen.getByText('Trần Thị B')).toBeInTheDocument()
      expect(screen.getByText('staff@example.com')).toBeInTheDocument()
    })
  })

  it('opens create staff dialog when clicking "Thêm nhân viên"', async () => {
    render(<UsersView />)

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument()
    })

    const addButton = screen.getByRole('button', { name: /Thêm nhân viên/i })
    fireEvent.click(addButton)

    expect(
      screen.getByText('Tạo nhanh tài khoản nhân viên')
    ).toBeInTheDocument()
  })

  it('opens detail drawer when clicking "Chi tiết"', async () => {
    render(<UsersView />)

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument()
    })

    const detailButtons = screen.getAllByRole('button', { name: /Chi tiết/i })
    fireEvent.click(detailButtons[0]!)

    expect(screen.getByText('Thông tin liên hệ & Hồ sơ')).toBeInTheDocument()
    expect(screen.getByText('Bảo mật & Định danh')).toBeInTheDocument()
  })

  it('renders error state when fetchUsers fails', async () => {
    vi.mocked(api.fetchUsers).mockRejectedValue(new Error('Mạng không ổn định'))

    render(<UsersView />)

    await waitFor(() => {
      expect(
        screen.getByText('Không thể tải danh sách người dùng')
      ).toBeInTheDocument()
      expect(screen.getByText('Mạng không ổn định')).toBeInTheDocument()
    })
  })
})
