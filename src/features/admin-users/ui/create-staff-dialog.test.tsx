import * as React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { CreateStaffDialog } from './create-staff-dialog'
import * as api from '../api/admin-users-api'

vi.mock('../api/admin-users-api', () => ({
  createStaffUser: vi.fn(),
}))

describe('CreateStaffDialog [uc_manage_users]', () => {
  const onOpenChange = vi.fn()
  const onSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders form fields when dialog is open', () => {
    render(
      <CreateStaffDialog
        open={true}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />
    )

    expect(
      screen.getByText('Tạo nhanh tài khoản nhân viên')
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Họ và tên/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email công việc/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Số điện thoại/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Mật khẩu ban đầu/i)).toBeInTheDocument()
  })

  it('validates required fields on submit', async () => {
    render(
      <CreateStaffDialog
        open={true}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Tạo tài khoản/i }))

    await waitFor(() => {
      expect(
        screen.getByText('Họ và tên không được để trống')
      ).toBeInTheDocument()
      expect(screen.getByText('Email không được để trống')).toBeInTheDocument()
      expect(
        screen.getByText('Số điện thoại không được để trống')
      ).toBeInTheDocument()
      expect(
        screen.getByText('Mật khẩu không được để trống')
      ).toBeInTheDocument()
    })

    expect(api.createStaffUser).not.toHaveBeenCalled()
  })

  it('submits form successfully with valid data', async () => {
    vi.mocked(api.createStaffUser).mockResolvedValue({
      _id: 'new-staff-id',
      fullName: 'Nhân Viên Mới',
      email: 'staff@thproptech.vn',
      phone: '0912345678',
      roles: ['staff'],
      status: 'active',
    })

    render(
      <CreateStaffDialog
        open={true}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />
    )

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: 'Nhân Viên Mới' },
    })
    fireEvent.change(screen.getByLabelText(/Email công việc/i), {
      target: { value: 'staff@thproptech.vn' },
    })
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '0912345678' },
    })
    fireEvent.change(screen.getByLabelText(/Mật khẩu ban đầu/i), {
      target: { value: 'Password123' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Tạo tài khoản/i }))

    await waitFor(() => {
      expect(api.createStaffUser).toHaveBeenCalledWith({
        fullName: 'Nhân Viên Mới',
        email: 'staff@thproptech.vn',
        phone: '0912345678',
        password: 'Password123',
      })
      expect(onSuccess).toHaveBeenCalled()
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
