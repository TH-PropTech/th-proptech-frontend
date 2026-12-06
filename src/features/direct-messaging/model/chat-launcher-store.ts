'use client'

import { useSyncExternalStore } from 'react'

export interface ChatLauncherState {
  open: boolean
  /** Hội thoại đang mở; `null` là màn danh sách. */
  conversationId: string | null
}

let state: ChatLauncherState = { open: false, conversationId: null }
const listeners = new Set<() => void>()

function set(next: ChatLauncherState): void {
  state = next
  listeners.forEach(listener => listener())
}

/** Mở bong bóng chat, tùy chọn vào thẳng một hội thoại. */
export function openChat(conversationId: string | null = null): void {
  set({ open: true, conversationId })
}

export function showConversation(conversationId: string | null): void {
  set({ open: true, conversationId })
}

export function closeChat(): void {
  set({ open: false, conversationId: state.conversationId })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useChatLauncherState(): ChatLauncherState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  )
}
