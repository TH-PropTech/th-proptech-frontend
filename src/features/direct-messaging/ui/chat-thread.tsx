'use client'

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react'
import { Loader2, Send } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useChatThread } from '../model/use-chat-thread'

export interface ChatThreadProps {
  conversationId: string
  currentUserId: string | null
  className?: string
}

const MAX_LENGTH = 2000

/** Khung chat một hội thoại: danh sách tin (cũ trên, mới dưới) và ô nhập. */
export function ChatThread({
  conversationId,
  currentUserId,
  className = '',
}: ChatThreadProps): ReactElement {
  const { messages, pending, failed, isLoading, error, send, retry } =
    useChatThread(conversationId, currentUserId)
  const [text, setText] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' })
  }, [messages.length])

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()
    if (!text.trim()) return
    send(text)
    setText('')
  }

  return (
    <div
      data-testid="chat-thread"
      className={`flex min-h-0 min-w-0 flex-col ${className}`}
    >
      <div
        role="log"
        aria-live="polite"
        className="flex-1 space-y-2 overflow-y-auto bg-[var(--surface-muted)] p-3"
      >
        {isLoading ? (
          <p
            role="status"
            className="flex items-center gap-2 text-xs text-[var(--muted)]"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Đang tải tin nhắn...
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs text-[var(--danger)]">
            {error}
          </p>
        ) : null}
        {!isLoading && !error && messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--muted)]">
            Chưa có tin nhắn. Hãy gửi lời chào.
          </p>
        ) : null}
        {messages.map(message => {
          const mine = message.senderId === currentUserId
          const isFailed = failed.has(message.clientMessageId)
          const isPending = pending.has(message.clientMessageId)
          return (
            <div
              key={message.clientMessageId}
              data-testid="chat-message"
              className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`min-w-0 max-w-[80%] whitespace-pre-line [overflow-wrap:anywhere] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? 'rounded-br-none bg-[var(--primary)] text-white'
                    : 'rounded-bl-none border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]'
                } ${isPending ? 'opacity-60' : ''}`}
              >
                {message.content}
              </div>
              <span className="mt-0.5 text-[10px] text-[var(--muted)]">
                {isFailed ? (
                  <button
                    type="button"
                    className="font-semibold text-[var(--danger)] underline"
                    onClick={() => retry(message.clientMessageId)}
                  >
                    Gửi lỗi, thử lại
                  </button>
                ) : isPending ? (
                  'Đang gửi...'
                ) : (
                  new Date(message.createdAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                )}
              </span>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-2"
      >
        <label className="sr-only" htmlFor={`chat-input-${conversationId}`}>
          Nội dung tin nhắn
        </label>
        <input
          id={`chat-input-${conversationId}`}
          value={text}
          maxLength={MAX_LENGTH}
          onChange={event => setText(event.target.value)}
          placeholder="Nhập tin nhắn..."
          className="min-h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm focus:border-[var(--primary)] focus:outline-none"
        />
        <Button
          type="submit"
          className="min-h-10"
          disabled={!text.trim() || !currentUserId}
          aria-label="Gửi tin nhắn"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  )
}
