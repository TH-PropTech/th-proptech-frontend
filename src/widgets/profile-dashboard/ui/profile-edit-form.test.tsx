import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import * as React from 'react'
import { ProfileEditForm } from './profile-edit-form'
import { ApiClientError } from '@/shared/api/api-client'

const patch = vi.fn()

vi.mock('@/shared/api/api-client', async importOriginal => {
  const actual =
    await importOriginal<typeof import('@/shared/api/api-client')>()
  return { ...actual, apiClient: { patch: (...a: unknown[]) => patch(...a) } }
})
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

function setup(initialFullName = 'Ngô Nhựt Huy', initialPhone = '0912345678') {
  const onClose = vi.fn()
  const onSuccess = vi.fn()
  render(
    <ProfileEditForm
      initialFullName={initialFullName}
      initialPhone={initialPhone}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  )
  return { onClose, onSuccess }
}

const nameInput = () => screen.getByLabelText('Tên hiển thị')
const phoneInput = () => screen.getByLabelText('Số điện thoại')
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))
const type = (el: HTMLElement, value: string) =>
  fireEvent.change(el, { target: { value } })

function badRequest(details: unknown, message = 'lỗi') {
  return new ApiClientError(message, 400, {
    code: 'HTTP_400',
    message,
    details,
  })
}

describe('ProfileEditForm', () => {
  beforeEach(() => {
    patch.mockReset()
    localStorage.clear()
  })

  it('hiện ghi chú họ tên hợp đồng theo CCCD', () => {
    setup()
    expect(
      screen.getByText('Họ tên trên hợp đồng lấy theo CCCD đã xác minh.')
    ).toBeDefined()
  })

  it.each([
    ['', 'trống'],
    ['   ', 'toàn khoảng trắng'],
    ['a', '1 ký tự'],
    ['a'.repeat(101), '101 ký tự'],
  ])('chặn họ tên %j (%s) và không gọi API', value => {
    setup()
    type(nameInput(), value)
    submit()
    expect(screen.getByRole('alert').textContent).toMatch(/từ 2 đến 100 ký tự/)
    expect(patch).not.toHaveBeenCalled()
  })

  it.each(['ab', 'a'.repeat(100)])(
    'chấp nhận họ tên biên hợp lệ (%s)',
    async value => {
      patch.mockResolvedValue({})
      const { onSuccess } = setup()
      type(nameInput(), value)
      submit()
      await waitFor(() => expect(onSuccess).toHaveBeenCalled())
      expect(patch).toHaveBeenCalledWith('/users/me', { fullName: value })
    }
  )

  it('báo lỗi khi xóa trống SĐT đang có, không gọi API', () => {
    setup()
    type(phoneInput(), '  ')
    submit()
    expect(screen.getByText('Không thể để trống số điện thoại')).toBeDefined()
    expect(patch).not.toHaveBeenCalled()
  })

  it('SĐT rỗng khi tài khoản chưa có số thì không gửi phone', async () => {
    patch.mockResolvedValue({})
    setup('Ngô Nhựt Huy', '')
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() => expect(patch).toHaveBeenCalled())
    expect(patch).toHaveBeenCalledWith('/users/me', { fullName: 'Huy Ngô' })
  })

  it('SĐT sai định dạng báo lỗi dưới ô SĐT', () => {
    setup()
    type(phoneInput(), '12345')
    submit()
    expect(
      screen.getByText('Số điện thoại không đúng định dạng Việt Nam')
    ).toBeDefined()
    expect(patch).not.toHaveBeenCalled()
  })

  it('không thay đổi gì thì đóng form và không gọi API', () => {
    const { onClose } = setup()
    submit()
    expect(onClose).toHaveBeenCalled()
    expect(patch).not.toHaveBeenCalled()
  })

  it('chỉ gửi trường thay đổi, cắt khoảng trắng và lưu localStorage', async () => {
    localStorage.setItem('user', JSON.stringify({ name: 'Ngô Nhựt Huy' }))
    patch.mockResolvedValue({})
    const { onSuccess, onClose } = setup()
    type(phoneInput(), ' 0987654321 ')
    submit()
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(patch).toHaveBeenCalledWith('/users/me', { phone: '0987654321' })
    expect(onSuccess).toHaveBeenCalledWith({
      fullName: 'Ngô Nhựt Huy',
      phone: '0987654321',
    })
    expect(JSON.parse(localStorage.getItem('user') ?? '{}').phone).toBe(
      '0987654321'
    )
  })

  it('gán lỗi server theo field phone, ô họ tên không lỗi', async () => {
    patch.mockRejectedValue(
      badRequest({
        errors: [
          {
            field: 'phone',
            message: 'Số điện thoại đã được sử dụng bởi tài khoản khác',
          },
        ],
      })
    )
    setup()
    type(phoneInput(), '0987654321')
    submit()
    await waitFor(() =>
      expect(
        screen.getByText('Số điện thoại đã được sử dụng bởi tài khoản khác')
      ).toBeDefined()
    )
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(nameInput().getAttribute('aria-invalid')).toBeNull()
    expect(phoneInput().getAttribute('aria-invalid')).toBe('true')
  })

  it('gán lỗi server theo field fullName', async () => {
    patch.mockRejectedValue(
      badRequest({
        errors: [{ field: 'fullName', message: 'Họ tên không hợp lệ' }],
      })
    )
    setup()
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() =>
      expect(screen.getByText('Họ tên không hợp lệ')).toBeDefined()
    )
    expect(nameInput().getAttribute('aria-invalid')).toBe('true')
  })

  it('400 không có field thì hiện lỗi chung và giữ dữ liệu', async () => {
    patch.mockRejectedValue(badRequest(undefined, 'Dữ liệu sai'))
    setup()
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() => expect(screen.getByText('Dữ liệu sai')).toBeDefined())
    expect((nameInput() as HTMLInputElement).value).toBe('Huy Ngô')
  })

  it('400 field lạ (email) rơi về lỗi chung', async () => {
    patch.mockRejectedValue(
      badRequest(
        { errors: [{ field: 'email', message: 'x' }] },
        'Không được sửa email'
      )
    )
    setup()
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() =>
      expect(screen.getByText('Không được sửa email')).toBeDefined()
    )
  })

  it('lỗi 500 hiện lỗi chung, giữ dữ liệu, cho thử lại', async () => {
    patch.mockRejectedValue(new ApiClientError('Lỗi máy chủ', 500, null))
    const { onClose } = setup()
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() => expect(screen.getByText('Lỗi máy chủ')).toBeDefined())
    expect(onClose).not.toHaveBeenCalled()
    expect((nameInput() as HTMLInputElement).value).toBe('Huy Ngô')
  })

  it('lỗi mạng (Error thường) hiện lỗi chung', async () => {
    patch.mockRejectedValue(new Error('Network down'))
    setup()
    type(nameInput(), 'Huy Ngô')
    submit()
    await waitFor(() => expect(screen.getByText('Network down')).toBeDefined())
  })

  it('xóa lỗi trường khi người dùng gõ lại', () => {
    setup()
    type(nameInput(), '')
    submit()
    expect(screen.getByRole('alert')).toBeDefined()
    type(nameInput(), 'Huy')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
