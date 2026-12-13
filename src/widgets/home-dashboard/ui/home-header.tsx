'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { usePathname } from 'next/navigation'
import { Logo } from '@/shared/ui/logo'
import { Button } from '@/shared/ui/button'
import { useFavorites } from '@/shared/lib/use-favorites'
import { WelcomeModal } from '@/features/auth/ui/auth-modals'
import { AuthRequiredModal } from '@/widgets/community-dashboard/ui/components/auth-required-modal'
import { MessagesHeaderButton } from '@/features/direct-messaging'
import { AccountMenu } from './components/account-menu'
import { NotificationBell } from './components/notification-bell'
import { Heart, Menu, X } from 'lucide-react'
import { toast } from 'sonner'

interface UserStored {
  name: string
  email: string
  roles?: string[]
  kycStatus?: string
}

/** Chỉ người thuê nhắn tin trực tiếp; chủ nhà và nhân viên không dùng kênh này. */
function canUseMessaging(roles: string[] | undefined): boolean {
  return !roles || roles.includes('tenant')
}

export function HomeHeader(): React.ReactElement {
  const [isScrolled, setIsScrolled] = React.useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)
  const [user, setUser] = React.useState<UserStored | null>(null)
  const [showWelcome, setShowWelcome] = React.useState(false)
  const [showAuthModal, setShowAuthModal] = React.useState(false)
  const pathname = usePathname()
  const { favorites } = useFavorites()

  React.useEffect(() => {
    const handleScroll = (): void => {
      if (window.scrollY > 40) {
        setIsScrolled(true)
      } else {
        setIsScrolled(false)
      }
    }
    const handleResize = (): void => {
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false)
      }
    }
    window.addEventListener('scroll', handleScroll)
    window.addEventListener('resize', handleResize)
    return (): void => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  React.useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const token = localStorage.getItem('accessToken')
    if (storedUser && token) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser(JSON.parse(storedUser))

        // Check if welcome modal needs to be shown
        const isNewUser = localStorage.getItem('showWelcomeModal')
        if (isNewUser === 'true') {
          setShowWelcome(true)
          localStorage.removeItem('showWelcomeModal')
        }
      } catch (e) {
        console.error(e)
      }
    }

    // Check if logout toast needs to be shown
    const showLogout = localStorage.getItem('showLogoutToast')
    if (showLogout === 'true') {
      toast.success('Đăng xuất tài khoản thành công!')
      localStorage.removeItem('showLogoutToast')
    }
  }, [])

  const navItems = [
    { name: 'Trang chủ', href: '/' },
    { name: 'Căn hộ', href: '/properties' },
    { name: 'Cộng đồng', href: '/community' },
    { name: 'Cẩm nang', href: '/process' },
  ]

  const isLightHeader = pathname !== '/' || isScrolled

  const hasKycWarning = user && user.kycStatus !== 'verified'

  const handleTabClick = (targetHref: string): void => {
    if (pathname !== targetHref && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('start-page-transition'))
    }
  }

  const handleLogout = (): void => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    localStorage.setItem('showLogoutToast', 'true')
    setUser(null)
    setIsMobileMenuOpen(false)
    window.location.href = '/'
  }

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
        isLightHeader
          ? 'border-b border-border bg-surface/95 py-3 shadow-sm backdrop-blur-md'
          : 'bg-gradient-to-b from-black/55 via-black/20 to-transparent py-5 text-white'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 md:px-10 lg:gap-6">
        <Link
          href="/"
          onClick={() => handleTabClick('/')}
          className="shrink-0 transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <Logo size="md" variant={isLightHeader ? 'default' : 'white'} />
        </Link>

        <nav
          className="hidden shrink-0 items-center gap-5 text-sm font-semibold lg:flex xl:gap-7"
          aria-label="Điều hướng chính"
        >
          {navItems.map(item => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href as Route}
                onClick={() => handleTabClick(item.href)}
                className={`relative whitespace-nowrap py-1 transition-all duration-200 ${
                  isActive
                    ? isLightHeader
                      ? 'text-primary font-bold border-b-2 border-primary'
                      : 'text-white font-bold border-b-2 border-white'
                    : isLightHeader
                      ? 'text-muted hover:text-primary'
                      : 'text-white/85 drop-shadow-sm hover:text-white'
                }`}
              >
                {item.name}
              </Link>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2.5">
          {user ? (
            <Link
              href={'/properties/favorites' as Route}
              onClick={() => handleTabClick('/properties/favorites')}
              className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all hover:scale-105 active:scale-95 relative ${
                isLightHeader
                  ? 'border-border bg-white text-primary hover:bg-surface-muted'
                  : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
              }`}
              title="Danh sách yêu thích"
              aria-label="Danh sách yêu thích"
            >
              <svg
                className="h-5 w-5 fill-current"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
              {favorites.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[11px] font-bold text-white shadow-sm animate-pulse-subtle">
                  {favorites.length}
                </span>
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all hover:scale-105 active:scale-95 relative ${
                isLightHeader
                  ? 'border-border bg-white text-primary hover:bg-surface-muted'
                  : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
              }`}
              title="Danh sách yêu thích"
              aria-label="Danh sách yêu thích"
            >
              <svg
                className="h-5 w-5 fill-current"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
            </button>
          )}

          {user && canUseMessaging(user.roles) ? (
            <MessagesHeaderButton isLightHeader={isLightHeader} />
          ) : null}

          {user && <NotificationBell isLightHeader={isLightHeader} />}

          <span
            aria-hidden="true"
            className={`hidden sm:block h-5 w-px mx-0.5 ${
              isLightHeader ? 'bg-border' : 'bg-white/25'
            }`}
          />

          {user ? (
            <AccountMenu
              user={user}
              isLightHeader={isLightHeader}
              hasKycWarning={Boolean(hasKycWarning)}
              onNavigate={handleTabClick}
              onLogout={handleLogout}
            />
          ) : (
            <Link
              href={'/login' as Route}
              onClick={() => handleTabClick('/login')}
              className="hidden sm:inline-flex"
            >
              <Button
                className={`h-[44px] whitespace-nowrap rounded-full px-4 sm:px-5 py-2.5 text-sm font-bold shadow-[0_12px_32px_rgba(43,33,30,0.15)] transition-all hover:-translate-y-0.5 active:translate-y-0 ${
                  isLightHeader
                    ? 'bg-control text-on-control hover:bg-primary-hover active:bg-primary-hover'
                    : 'bg-control text-on-control border border-white/15 hover:bg-primary-hover active:bg-primary-hover'
                }`}
              >
                Đăng nhập
              </Button>
            </Link>
          )}

          {/* Mobile & Tablet Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all hover:scale-105 active:scale-95 lg:hidden ${
              isLightHeader
                ? 'border-border bg-white text-fg hover:bg-surface-muted'
                : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
            }`}
            aria-label={
              isMobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'
            }
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div
          className={`fixed inset-0 ${
            isLightHeader ? 'top-[68px]' : 'top-[84px]'
          } z-50 flex flex-col justify-between bg-surface p-6 shadow-2xl lg:hidden overflow-y-auto animate-in fade-in slide-in-from-top-4 duration-200`}
        >
          <nav className="flex flex-col gap-2" aria-label="Điều hướng di động">
            {navItems.map(item => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`)
              return (
                <Link
                  key={item.href}
                  href={item.href as Route}
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    handleTabClick(item.href)
                  }}
                  className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-base font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'text-fg hover:bg-surface-muted'
                  }`}
                >
                  <span>{item.name}</span>
                  {isActive && (
                    <span className="h-2 w-2 rounded-full bg-primary" />
                  )}
                </Link>
              )
            })}

            {user ? (
              <Link
                href={'/properties/favorites' as Route}
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  handleTabClick('/properties/favorites')
                }}
                className="flex items-center justify-between rounded-xl px-4 py-3.5 text-base font-semibold text-fg transition-colors hover:bg-surface-muted sm:hidden"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Căn hộ yêu thích</span>
                </span>
                {favorites.length > 0 && (
                  <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
                    {favorites.length}
                  </span>
                )}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  setShowAuthModal(true)
                }}
                className="flex items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-semibold text-fg transition-colors hover:bg-surface-muted sm:hidden"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Căn hộ yêu thích</span>
                </span>
              </button>
            )}
          </nav>
          <div className="mt-6 pt-6 border-t border-border flex flex-col gap-3">
            {user ? (
              <>
                <Link
                  href={'/profile' as Route}
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    handleTabClick('/profile')
                  }}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-fg hover:bg-surface-muted"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                      />
                    </svg>
                  </div>
                  <span>Hồ sơ cá nhân ({user.name?.trim() ?? ''})</span>
                </Link>
                <Button
                  onClick={handleLogout}
                  className="h-11 w-full rounded-xl bg-surface-muted text-muted font-bold hover:bg-danger-soft hover:text-danger"
                >
                  Đăng xuất
                </Button>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                <Link
                  href={'/login' as Route}
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    handleTabClick('/login')
                  }}
                >
                  <Button className="h-12 w-full rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md text-sm">
                    Đăng nhập
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <WelcomeModal
        isOpen={showWelcome}
        onClose={() => setShowWelcome(false)}
      />

      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="Yêu cầu đăng nhập"
        description={
          <>
            Vui lòng đăng nhập để xem danh sách căn hộ yêu thích.
            <br />
            <span className="text-xs text-subtle">
              Bạn có thể lưu tin, theo dõi biến động giá và đặt lịch xem nhà sau
              khi đăng nhập.
            </span>
          </>
        }
      />
    </header>
  )
}
