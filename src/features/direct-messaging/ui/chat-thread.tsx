'use client'

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactElement,
} from 'react'
import { ArrowDown, Loader2, Send } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { groupMessages } from '../lib/message-grouping'
import { useChatThread } from '../model/use-chat-thread'

export interface ChatThreadProps {
  conversationId: string
  currentUserId: string | null
  className?: string
}

const MAX_LENGTH = 2000
const SCROLL_THRESHOLD_PX = 120
const MAX_TEXTAREA_HEIGHT_PX = 128

const QUICK_REPLIES = [
  'Căn này còn trống không ạ?',
  'Cho em đặt lịch xem phòng',
  'Chi phí điện nước tính thế nào?',
] as const

/** Khung chat một hội thoại: danh sách tin (cũ trên, mới dưới) và ô nhập. */
export function ChatThread({
  conversationId,
  currentUserId,
  className = '',
}: ChatThreadProps): ReactElement {
  const { messages, pending, failed, isLoading, error, send, retry } =
    useChatThread(conversationId, currentUserId)
  const [text, setText] = useState('')
  const [showScrollBottom, setShowScrollBottom] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const adjustTextareaHeight = (el: HTMLTextAreaElement | null): void => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`
  }

  useEffect(() => {
    if (!showScrollBottom) {
      bottomRef.current?.scrollIntoView?.({ block: 'end' })
    }
  }, [messages.length, showScrollBottom])

  const submitMessage = (): void => {
    if (!text.trim() || !currentUserId) return
    send(text)
    setText('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()
    submitMessage()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      submitMessage()
    }
  }

  const handleScroll = (): void => {
    const el = logRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollBottom(distanceFromBottom > SCROLL_THRESHOLD_PX)
  }

  const handleQuickReply = (reply: string): void => {
    setText(reply)
    const textarea = textareaRef.current
    if (textarea) {
      textarea.focus()
      requestAnimationFrame(() => adjustTextareaHeight(textarea))
    }
  }

  const groupedMessages = groupMessages(messages, { pending, failed })

  return (
    <div
      data-testid="chat-thread"
      className={`flex min-h-0 min-w-0 flex-col ${className}`}
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto bg-[var(--surface-muted)] p-3"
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
            <div className="py-8 text-center">
              <p className="text-xs text-[var(--muted)]">
                Chưa có tin nhắn. Hãy gửi lời chào hoặc chọn gợi ý nhanh:
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {QUICK_REPLIES.map(reply => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => handleQuickReply(reply)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {groupedMessages.map(
            ({
              message,
              showDateDivider,
              dateLabel,
              isGroupStart,
              showTimestamp,
            }) => {
              const mine = message.senderId === currentUserId
              const isFailed = failed.has(message.clientMessageId)
              const isPending = pending.has(message.clientMessageId)
              return (
                <div key={message.clientMessageId}>
                  {showDateDivider && dateLabel ? (
                    <div
                      data-testid="chat-date-divider"
                      className="my-3 flex items-center justify-center"
                    >
                      <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                        {dateLabel}
                      </span>
                    </div>
                  ) : null}
                  <div
                    data-testid="chat-message"
                    className={`flex flex-col ${
                      mine ? 'items-end' : 'items-start'
                    } ${isGroupStart ? 'mt-2.5' : 'mt-0.5'}`}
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
                    {showTimestamp ? (
                      <span
                        data-testid="chat-message-meta"
                        className="mt-0.5 text-[10px] text-[var(--muted)]"
                      >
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
                          new Date(message.createdAt).toLocaleTimeString(
                            'vi-VN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            }
                          )
                        )}
                      </span>
                    ) : null}
                  </div>
                </div>
              )
            }
          )}
          <div ref={bottomRef} />
        </div>
        {showScrollBottom ? (
          <button
            type="button"
            onClick={() =>
              bottomRef.current?.scrollIntoView?.({
                behavior: 'smooth',
                block: 'end',
              })
            }
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] shadow-md transition-colors hover:bg-[var(--surface-muted)]"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Cuộn xuống tin mới nhất
          </button>
        ) : null}
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-2"
      >
        <label className="sr-only" htmlFor={`chat-input-${conversationId}`}>
          Nội dung tin nhắn
        </label>
        <textarea
          ref={textareaRef}
          id={`chat-input-${conversationId}`}
          rows={1}
          value={text}
          maxLength={MAX_LENGTH}
          onChange={event => {
            setText(event.target.value)
            adjustTextareaHeight(event.target)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Nhập tin nhắn..."
          className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm leading-5 focus:border-[var(--primary)] focus:outline-none"
        />
        <Button
          type="submit"
          className="min-h-10 shrink-0"
          disabled={!text.trim() || !currentUserId}
          aria-label="Gửi tin nhắn"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  )
}
