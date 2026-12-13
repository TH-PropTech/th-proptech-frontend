import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { HomeHeader } from './home-header'

vi.mock('next/navigation', () => ({ usePathname: () => '/properties' }))
vi.mock('@/shared/lib/use-favorites', () => ({
  useFavorites: () => ({ favorites: [] }),
}))
vi.mock('@/features/auth/ui/auth-modals', () => ({
  WelcomeModal: () => null,
}))
vi.mock(
  '@/widgets/community-dashboard/ui/components/auth-required-modal',
  () => ({
    AuthRequiredModal: () => null,
  })
)
vi.mock('./components/notification-bell', () => ({
  NotificationBell: () => <div data-testid="bell" />,
}))
vi.mock('@/features/direct-messaging', () => ({
  MessagesHeaderButton: () => <div data-testid="messages-button" />,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

describe('HomeHeader (layout, account menu & responsive contract)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('gộp profile và Đăng xuất vào AccountMenu dropdown khi đã đăng nhập', () => {
    localStorage.setItem('accessToken', 't')
    localStorage.setItem(
      'user',
      JSON.stringify({
        name: 'Nguyễn Văn A Rất Dài Để Kiểm Tra',
        email: 'a@b.c',
      })
    )
    render(<HomeHeader />)

    expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull()

    const trigger = screen.getByRole('button', {
      name: 'Tài khoản Nguyễn Văn A Rất Dài Để Kiểm Tra',
    })
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.parentElement?.className).toContain('hidden')
    expect(trigger.parentElement?.className).toContain('sm:block')

    const nameSpan = screen.getByText('Nguyễn Văn A Rất Dài Để Kiểm Tra')
    expect(nameSpan.className).toContain('truncate')
    expect(nameSpan.className).toContain('max-w-[140px]')

    fireEvent.click(trigger)
    expect(screen.getByRole('menu', { name: 'Menu tài khoản' })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /Hồ sơ cá nhân/ })).toBeTruthy()
    expect(
      screen.queryByRole('menuitem', { name: 'Căn hộ yêu thích' })
    ).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Đăng xuất' })).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu', { name: 'Menu tài khoản' })).toBeNull()
  })

  it.each([
    [['tenant'], true],
    [['tenant', 'landlord'], true],
    [['landlord'], false],
    [['staff'], false],
    [['admin'], false],
  ])('nút tin nhắn với vai trò %j: hiện = %s', (roles, shown) => {
    localStorage.setItem('accessToken', 't')
    localStorage.setItem(
      'user',
      JSON.stringify({ name: 'A', email: 'a@b.c', roles })
    )
    render(<HomeHeader />)

    expect(screen.queryByTestId('messages-button') !== null).toBe(shown)
  })

  it('logo và nút yêu thích có shrink-0, nút yêu thích ẩn dưới sm trên topbar', () => {
    render(<HomeHeader />)
    const logoLink = screen.getAllByRole('link')[0]!
    expect(logoLink.className).toContain('shrink-0')

    const favBtn = screen.getByRole('button', { name: 'Danh sách yêu thích' })
    expect(favBtn.className).toContain('shrink-0')
    expect(favBtn.className).toContain('hidden')
    expect(favBtn.className).toContain('sm:flex')
  })

  it('chưa đăng nhập thì không có AccountMenu và nút Đăng xuất', () => {
    render(<HomeHeader />)
    expect(screen.queryByRole('button', { name: /Tài khoản/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull()
  })

  it('desktop dùng flex justify-between với shrink-0 để nav không đè lên icon và mobile drawer dùng bg-surface + top-[68px]', () => {
    const { container } = render(<HomeHeader />)
    const inner = container.querySelector('header > div')!
    expect(inner.className).toContain('flex')
    expect(inner.className).toContain('justify-between')
    expect(inner.className).not.toContain('lg:grid-cols-[1fr_auto_1fr]')

    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' })
    expect(nav.className).toContain('shrink-0')
    expect(screen.getByRole('link', { name: 'Cẩm nang' }).className).toContain(
      'whitespace-nowrap'
    )

    const menuToggle = screen.getByRole('button', {
      name: 'Mở menu điều hướng',
    })
    fireEvent.click(menuToggle)

    const mobileNav = screen.getByRole('navigation', {
      name: 'Điều hướng di động',
    })
    const drawer = mobileNav.parentElement!
    expect(drawer.className).toContain('bg-surface')
    expect(drawer.className).not.toContain('dark:bg-zinc-950')
    expect(drawer.className).toContain('top-[68px]')
    expect(
      screen.getByRole('button', { name: 'Căn hộ yêu thích' })
    ).toBeTruthy()
  })
})
