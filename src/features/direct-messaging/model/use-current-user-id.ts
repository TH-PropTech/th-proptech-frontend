'use client'

import { useMemo, useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function readUser(): string | null {
  try {
    return window.localStorage.getItem('user')
  } catch {
    return null
  }
}

/** Id người dùng đăng nhập (từ `localStorage.user`); `null` khi chưa đăng nhập. */
export function useCurrentUserId(): string | null {
  const raw = useSyncExternalStore(subscribe, readUser, () => null)
  return useMemo(() => {
    if (!raw) return null
    try {
      const user = JSON.parse(raw) as { _id?: string; id?: string } | null
      return user?._id ?? user?.id ?? null
    } catch {
      return null
    }
  }, [raw])
}
