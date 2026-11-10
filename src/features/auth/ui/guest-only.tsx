'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { getHomeForRoles } from '../model/get-home-for-roles'

type GuardState = 'checking' | 'guest' | 'redirecting'

/** Trả về roles của phiên đang lưu, hoặc null nếu không có phiên hợp lệ. */
function readSessionRoles(): string[] | null {
  try {
    const token = localStorage.getItem('accessToken')
    const rawUser = localStorage.getItem('user')
    if (!token || !rawUser) return null
    const user: unknown = JSON.parse(rawUser)
    if (typeof user !== 'object' || user === null) return null
    const roles = (user as { roles?: unknown }).roles
    return Array.isArray(roles)
      ? roles.filter((r): r is string => typeof r === 'string')
      : []
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('GuestOnly: cannot read stored session', err)
    }
    return null
  }
}

const noopSubscribe = (): (() => void) => () => undefined

/** Chuyển người dùng đã đăng nhập khỏi các trang xác thực. */
export function GuestOnly({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactElement | null {
  const router = useRouter()
  // Server/hydration snapshot is 'checking' so the form never flashes.
  const state = React.useSyncExternalStore<GuardState>(
    noopSubscribe,
    () => {
      const roles = readSessionRoles()
      return roles === null ? 'guest' : 'redirecting'
    },
    () => 'checking'
  )

  React.useEffect(() => {
    if (state !== 'redirecting') return
    router.replace(getHomeForRoles(readSessionRoles() ?? []))
  }, [state, router])

  return state === 'guest' ? <>{children}</> : null
}
