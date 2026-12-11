'use client'

import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { ChevronDown, LogOut, User } from 'lucide-react'

interface AccountMenuUser {
  name: string
  email?: string
}

export interface AccountMenuProps {
  user: AccountMenuUser
  isLightHeader: boolean
  hasKycWarning?: boolean
  onNavigate: (href: string) => void
  onLogout: () => void
}

export function AccountMenu({
  user,
  isLightHeader,
  hasKycWarning = false,
  onNavigate,
  onLogout,
}: AccountMenuProps): React.ReactElement {
  const [isOpen, setIsOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const menuId = React.useId()

  React.useEffect(() => {
    if (!isOpen) return
    function handleMouseDown(event: MouseEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const displayName = user.name?.trim() || 'Tài khoản'

  return (
    <div className="relative hidden sm:block" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`Tài khoản ${displayName}`}
        title={displayName}
        className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
          isLightHeader
            ? 'border-border bg-white text-fg hover:bg-surface-muted'
            : 'border-white/25 bg-black/20 text-white hover:bg-black/40'
        }`}
      >
        <span
          className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            isLightHeader
              ? 'bg-primary-soft text-primary'
              : 'bg-white/15 text-white'
          }`}
        >
          <User className="h-4 w-4" aria-hidden="true" />
          {hasKycWarning && (
            <span
              aria-hidden="true"
              className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-white"
            />
          )}
        </span>
        <span className="hidden max-w-[140px] truncate md:inline-block">
          {displayName}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label="Menu tài khoản"
          className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-border bg-surface p-1.5 text-fg shadow-lg"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-bold text-fg">{displayName}</p>
            {user.email ? (
              <p className="truncate text-xs text-muted">{user.email}</p>
            ) : null}
          </div>

          <div className="py-1">
            <Link
              href={'/profile' as Route}
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onNavigate('/profile')
              }}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2.5">
                <User className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>Hồ sơ cá nhân</span>
              </span>
              {hasKycWarning && (
                <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">
                  Chưa xác minh
                </span>
              )}
            </Link>
          </div>

          <div className="my-1 h-px bg-border" role="separator" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false)
              onLogout()
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      )}
    </div>
  )
}
