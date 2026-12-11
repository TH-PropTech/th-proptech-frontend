'use client'

import * as React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  Send,
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Building2,
  Video,
  CheckCircle2,
  User,
  Phone,
  Calendar,
  CalendarClock,
  ArrowRight,
} from 'lucide-react'
import { env } from '@/shared/config/env'

import { AiMascot } from './ai-mascot'
import { ChatMarkdown } from './chat-markdown'
import { formatRentPrice } from '@/entities/properties/model/format-rent-price'
import {
  getMascotPlacement,
  MASCOT_PLACEMENT_CLASSES,
} from './mascot-placement'
import {
  chatErrorFromCode,
  chatErrorFromStatus,
  type ChatErrorInfo,
} from './chat-errors'

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  /** Set on an error bubble: the message to send again, when retrying can help. */
  retryText?: string
  propertyCard?: {
    id: string
    title: string
    price: number
    image: string
    location: string
    landlordName?: string
    landlordPhone?: string
  }
  propertyCards?: Array<{
    id: string
    title: string
    price: number
    image: string
    location: string
    landlordName?: string
    landlordPhone?: string
  }>
  bookingRequest?: {
    apartmentId: string
    apartmentTitle: string
  }
  legalCitations?: {
    title: string
    heading?: string
    url?: string
    issuer?: string
    /** ISO time the cited text was last taken from the source. */
    fetchedAt?: string
  }[]
}

/** dd/mm/yyyy of a citation's source time, or undefined when missing/invalid. */
function formatCitationDate(iso?: string): string | undefined {
  if (!iso) return undefined
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? undefined
    : date.toLocaleDateString('vi-VN')
}

const QUICK_PROMPTS = [
  'Tìm căn hộ Vinhomes 2PN',
  'Quy trình thuê phòng?',
  'Tôi muốn đặt lịch xem nhà',
  'Luật thuê nhà quy định gì?',
]

// Impure helper functions defined outside the React component to satisfy purity rules
let messageCounter = 0
const generateMessageId = (prefix: string): string => {
  messageCounter++
  return `${prefix}-${Date.now()}-${messageCounter}`
}

const generateRandomDeviceId = (): string => {
  return 'web-device-' + Math.random().toString(36).substring(2, 15)
}

const GREETING =
  'Xin chào! Tôi là Trợ lý ảo TH-PropTech. Tôi có thể giúp gì cho bạn hôm nay? Bạn có thể nhờ tôi tìm kiếm căn hộ hoặc lên lịch đặt lịch hẹn xem phòng.'

interface HistoryChat {
  messages?: Array<{
    role: string
    content: string
    metadata?: ChatMetadata
  }>
}

type ChatMetadata = Pick<
  ChatMessage,
  'propertyCard' | 'propertyCards' | 'bookingRequest' | 'legalCitations'
>

export function AiAssistantPanel(): React.ReactElement {
  const [isOpen, setIsOpen] = React.useState(false)
  const placement = getMascotPlacement(usePathname())
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = React.useState('')
  const [isTyping, setIsTyping] = React.useState(false)
  const [deviceId, setDeviceId] = React.useState('')
  const [showClearConfirm, setShowClearConfirm] = React.useState(false)

  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const suggestionsRef = React.useRef<HTMLDivElement>(null)

  const scrollSuggestions = (direction: 'left' | 'right') => {
    if (suggestionsRef.current) {
      const scrollAmount = 150
      suggestionsRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      })
    }
  }

  // Initialize deviceId safely on client side
  React.useEffect(() => {
    let id = localStorage.getItem('ai_device_id')
    if (!id) {
      id = generateRandomDeviceId()
      localStorage.setItem('ai_device_id', id)
    }
    // Set state asynchronously to avoid warning of setState during effect execution
    const timer = setTimeout(() => {
      setDeviceId(id)
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  // Auto-scroll messages to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  React.useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isTyping, isOpen])

  // The backend takes the signed-in user from the JWT; a guest is identified by deviceId alone.
  const authHeaders = (): Record<string, string> => {
    if (typeof window === 'undefined') return {}
    try {
      const token = localStorage.getItem('accessToken')
      return token ? { Authorization: `Bearer ${token}` } : {}
    } catch {
      return {}
    }
  }

  // Load chat history over HTTP when the panel is first opened
  const historyLoadedRef = React.useRef(false)
  React.useEffect(() => {
    if (!isOpen || !deviceId || historyLoadedRef.current) return
    historyLoadedRef.current = true

    const params = new URLSearchParams({ deviceId })

    const greeting: ChatMessage = {
      id: generateMessageId('greeting'),
      sender: 'assistant',
      text: GREETING,
    }

    fetch(`${env.apiUrl}/ai-chats/history?${params.toString()}`, {
      headers: authHeaders(),
    })
      .then(res => (res.ok ? res.json() : null))
      .then(body => (body as { data?: HistoryChat } | null)?.data ?? null)
      .then((chat: HistoryChat | null) => {
        const restored: ChatMessage[] = (chat?.messages ?? [])
          .filter(m => m.role === 'user' || m.role === 'assistant')
          .map(m => ({
            id: generateMessageId('hist'),
            sender: m.role as 'user' | 'assistant',
            text: m.content,
            ...m.metadata,
          }))
        setMessages(prev =>
          prev.length > 0 ? prev : restored.length > 0 ? restored : [greeting]
        )
      })
      .catch(() => setMessages(prev => (prev.length > 0 ? prev : [greeting])))
  }, [isOpen, deviceId])

  const showChatError = (error: ChatErrorInfo, sentText: string): void => {
    setMessages(prev => [
      ...prev,
      {
        id: generateMessageId('err'),
        sender: 'assistant',
        text: error.message,
        ...(error.retryable ? { retryText: sentText } : {}),
      },
    ])
  }

  const handleRetry = (messageId: string, retryText: string): void => {
    setMessages(prev => prev.filter(m => m.id !== messageId))
    void handleSend(retryText)
  }

  const handleSend = async (text: string) => {
    if (!text.trim() || isTyping) return

    setMessages(prev => [
      ...prev,
      { id: generateMessageId('msg'), sender: 'user', text },
    ])
    setInputValue('')
    setIsTyping(true)

    try {
      const res = await fetch(`${env.apiUrl}/ai-chats/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ text, deviceId }),
      })
      if (!res.ok) {
        showChatError(chatErrorFromStatus(res.status), text)
        return
      }
      const { data } = (await res.json()) as {
        data: { text: string; metadata?: ChatMetadata; errorCode?: string }
      }
      const failure = chatErrorFromCode(data.errorCode)
      if (failure) {
        showChatError(failure, text)
        return
      }
      setMessages(prev => [
        ...prev,
        {
          id: generateMessageId('msg'),
          sender: 'assistant',
          text: data.text,
          ...data.metadata,
        },
      ])
    } catch {
      showChatError(chatErrorFromStatus(undefined), text)
    } finally {
      setIsTyping(false)
    }
  }

  const executeClearHistory = async () => {
    try {
      const queryParams = new URLSearchParams()
      if (deviceId) queryParams.append('deviceId', deviceId)

      await fetch(`${env.apiUrl}/ai-chats/history?${queryParams.toString()}`, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      setMessages([
        {
          id: generateMessageId('greeting'),
          sender: 'assistant',
          text: GREETING,
        },
      ])
    } catch (err) {
      console.error('Failed to clear chat history:', err)
      setMessages(prev => [
        ...prev,
        {
          id: generateMessageId('err'),
          sender: 'assistant',
          text: 'Chưa xóa được lịch sử trò chuyện. Bạn thử lại sau nhé.',
        },
      ])
    }
  }

  const handleClearHistory = () => {
    setShowClearConfirm(true)
  }

  // Removed getFontSizeClass to use static text-sm

  const formatPrice = (price: number) => {
    const inMillions = price >= 1_000 ? price / 1_000_000 : price
    return formatRentPrice(inMillions)
  }

  return (
    <div
      className={`fixed z-50 font-sans ${MASCOT_PLACEMENT_CLASSES[placement]}`}
    >
      {/* Toggle Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group flex items-end justify-center rounded-3xl bg-transparent transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
          title="Mở Trợ lý ảo TH-PropTech"
          aria-label="Mở Trợ lý ảo TH-PropTech"
        >
          <AiMascot
            size={84}
            isAnimated
            className="w-16 sm:w-20 h-auto drop-shadow-md"
          />
        </button>
      )}

      {/* Glassmorphism Chat Panel */}
      {isOpen && (
        <div className="flex flex-col w-[calc(100vw-2rem)] max-w-sm sm:w-96 h-[520px] sm:h-[550px] bg-[var(--bg)] border border-[var(--border-strong)] shadow-2xl rounded-2xl overflow-hidden transition-all duration-300 transform scale-100 origin-bottom-right">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[var(--primary)] text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative h-9 w-9 bg-white/10 rounded-xl flex items-center justify-center shadow-sm border border-white/20">
                <AiMascot size={28} headOnly />
                <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-[var(--success)] ring-2 ring-[var(--primary)]" />
              </div>
              <span className="font-semibold text-sm">
                Trợ lý ảo TH-PropTech
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Clear History */}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="flex h-10 w-10 items-center justify-center rounded hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                  title="Xóa lịch sử chat"
                  aria-label="Xóa lịch sử chat"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                aria-label="Đóng trợ lý ảo"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {messages.length === 0 && !isTyping && (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 text-[var(--muted)] space-y-3">
                <AiMascot size={110} isAnimated />
                <p className="text-xs">
                  Chưa có cuộc hội thoại nào. Hãy nhập tin nhắn bên dưới hoặc
                  chọn gợi ý để bắt đầu!
                </p>
              </div>
            )}

            {messages.map(msg => {
              const isUser = msg.sender === 'user'
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] break-words rounded-2xl px-4 py-2.5 text-sm [overflow-wrap:anywhere] ${
                      isUser
                        ? 'bg-[var(--primary)] text-white rounded-br-none'
                        : 'bg-[var(--surface)] text-[var(--fg)] rounded-bl-none border border-[var(--border)] shadow-sm'
                    }`}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-line leading-relaxed">
                        {msg.text}
                      </div>
                    ) : (
                      <ChatMarkdown text={msg.text} />
                    )}
                    {msg.retryText && (
                      <button
                        type="button"
                        onClick={() => handleRetry(msg.id, msg.retryText ?? '')}
                        disabled={isTyping}
                        className="mt-2 rounded-full border border-[var(--primary)] px-3 py-1 text-xs font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white disabled:opacity-50"
                      >
                        Thử lại
                      </button>
                    )}

                    {msg.legalCitations && msg.legalCitations.length > 0 && (
                      <div className="mt-2 space-y-1.5 border-t border-[var(--border)] pt-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                          Căn cứ trích dẫn
                        </p>
                        {msg.legalCitations.map((citation, idx) => {
                          const label = `${citation.title}${citation.heading ? ` · ${citation.heading}` : ''}`
                          const isHttpUrl =
                            !!citation.url && /^https?:\/\//i.test(citation.url)
                          const updated = formatCitationDate(citation.fetchedAt)
                          const detail = [
                            citation.issuer,
                            updated ? `cập nhật ${updated}` : undefined,
                          ]
                            .filter(Boolean)
                            .join(' · ')
                          return (
                            <div
                              key={`${citation.title}-${idx}`}
                              className="rounded-lg bg-[var(--primary-soft)] px-2.5 py-1.5"
                            >
                              {isHttpUrl ? (
                                <a
                                  href={citation.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={citation.url}
                                  className="text-[11px] font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                                >
                                  {label}
                                </a>
                              ) : (
                                <span className="text-[11px] font-medium text-[var(--primary)]">
                                  {label}
                                </span>
                              )}
                              {detail && (
                                <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                                  {detail}
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {msg.propertyCards && msg.propertyCards.length > 0 ? (
                      <div className="mt-3 flex gap-3 overflow-x-auto pb-2 snap-x scrollbar-none max-w-sm">
                        {msg.propertyCards.map((card, idx) => (
                          <div
                            key={card.id || idx}
                            className="snap-start shrink-0 w-56 bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl overflow-hidden shadow-md transition-shadow hover:shadow-lg"
                          >
                            <div className="relative h-24 w-full">
                              <Image
                                unoptimized
                                src={card.image}
                                alt={card.title}
                                fill
                                sizes="224px"
                                className="object-cover"
                              />
                            </div>
                            <div className="p-2.5 space-y-1">
                              <h4 className="font-semibold text-xs text-[var(--fg)] line-clamp-2 break-words">
                                {card.title}
                              </h4>
                              <p className="text-[11px] text-[var(--muted)] break-words">
                                {card.location}
                              </p>
                              {card.landlordName && (
                                <p className="text-[11px] text-[var(--primary)] font-semibold break-words">
                                  Chủ: {card.landlordName}
                                </p>
                              )}
                              <div className="flex flex-col gap-2 pt-1">
                                <span className="font-bold text-sm text-[var(--primary)]">
                                  {formatPrice(card.price)}
                                </span>
                                <div className="flex gap-2">
                                  <Link
                                    href={`/properties/${card.id}`}
                                    className="flex-1 min-h-10 justify-center text-[11px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white px-2 rounded-md transition-colors font-medium flex items-center"
                                  >
                                    Chi tiết
                                  </Link>
                                  <button
                                    onClick={() => {
                                      handleSend(
                                        `Đặt lịch xem căn hộ "${card.title}"`
                                      )
                                    }}
                                    className="flex-1 min-h-10 text-[11px] border border-[var(--primary)] hover:bg-[var(--primary-soft)] text-[var(--primary)] px-2 rounded-md transition-colors font-medium"
                                  >
                                    Đặt lịch
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      msg.propertyCard && (
                        <div className="mt-3 bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl overflow-hidden shadow-md max-w-xs transition-shadow hover:shadow-lg">
                          <div className="relative h-28 w-full">
                            <Image
                              unoptimized
                              src={msg.propertyCard.image}
                              alt={msg.propertyCard.title}
                              fill
                              sizes="320px"
                              className="object-cover"
                            />
                          </div>
                          <div className="p-3 space-y-1">
                            <h4 className="font-semibold text-xs text-[var(--fg)] line-clamp-2 break-words">
                              {msg.propertyCard.title}
                            </h4>
                            <p className="text-[11px] text-[var(--muted)]">
                              {msg.propertyCard.location}
                            </p>
                            {msg.propertyCard.landlordName && (
                              <p className="text-[11px] text-[var(--primary)] font-semibold mt-0.5">
                                Chủ: {msg.propertyCard.landlordName}
                              </p>
                            )}
                            <div className="flex flex-col gap-2 pt-1">
                              <span className="font-bold text-sm text-[var(--primary)]">
                                {formatPrice(msg.propertyCard.price)}
                              </span>
                              <div className="flex gap-2">
                                <Link
                                  href={`/properties/${msg.propertyCard.id}`}
                                  className="flex-1 min-h-10 justify-center text-[11px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white px-2 rounded-md transition-colors font-medium flex items-center"
                                >
                                  Chi tiết
                                </Link>
                                <button
                                  onClick={() => {
                                    if (msg.propertyCard) {
                                      handleSend(
                                        `Đặt lịch xem căn hộ "${msg.propertyCard.title}"`
                                      )
                                    }
                                  }}
                                  className="flex-1 min-h-10 text-[11px] border border-[var(--primary)] hover:bg-[var(--primary-soft)] text-[var(--primary)] px-2 rounded-md transition-colors font-medium"
                                >
                                  Đặt lịch
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    )}

                    {msg.bookingRequest && (
                      <BookingRequestCard
                        request={msg.bookingRequest}
                        onConfirm={({
                          date,
                          time,
                          method,
                          fullName,
                          phone,
                        }) => {
                          const methodText =
                            method === 'video'
                              ? ' [Video Call]'
                              : ' [Xem trực tiếp]'
                          const contactParts: string[] = []
                          if (fullName) contactParts.push(`Khách: ${fullName}`)
                          if (phone) contactParts.push(`SĐT: ${phone}`)
                          const contactText =
                            contactParts.length > 0
                              ? ` - ${contactParts.join(', ')}`
                              : ''
                          const formattedMessage = `Đặt lịch xem căn hộ "${msg.bookingRequest?.apartmentTitle || 'căn hộ'}" vào lúc ${time} ngày ${date}${methodText}${contactText}`
                          handleSend(formattedMessage)
                        }}
                      />
                    )}
                  </div>
                </div>
              )
            })}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-[var(--surface)] rounded-2xl rounded-bl-none px-4 py-2.5 text-[var(--muted)] text-xs flex items-center gap-1.5 border border-[var(--border)] shadow-sm">
                  <span
                    className="h-1.5 w-1.5 bg-[var(--subtle)] rounded-full animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="h-1.5 w-1.5 bg-[var(--subtle)] rounded-full animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="h-1.5 w-1.5 bg-[var(--subtle)] rounded-full animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="relative px-7 py-2 bg-[var(--surface)] border-t border-[var(--border)] group">
            {/* Slide Left Button */}
            <button
              type="button"
              onClick={() => scrollSuggestions('left')}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] shadow-sm hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
              title="Cuộn sang trái"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div
              ref={suggestionsRef}
              className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar py-1"
            >
              {QUICK_PROMPTS.map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="text-[11px] bg-[var(--primary-soft)] hover:bg-[var(--border)] text-[var(--primary)] font-medium px-3 py-2 rounded-full transition-colors focus:outline-none"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Slide Right Button */}
            <button
              type="button"
              onClick={() => scrollSuggestions('right')}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] shadow-sm hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
              title="Cuộn sang phải"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={e => {
              e.preventDefault()
              handleSend(inputValue)
            }}
            className="flex items-center gap-2 p-3 bg-[var(--surface)] border-t border-[var(--border)]"
          >
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="Hỏi trợ lý AI..."
              className="flex-1 px-3 py-2 bg-[var(--surface-muted)] border border-[var(--border)] rounded-xl text-sm placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--primary)] text-[var(--fg)]"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              aria-label="Gửi tin nhắn"
              className="flex items-center justify-center h-11 w-11 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:bg-[var(--border)] disabled:text-[var(--subtle)] text-white transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {/* Custom Confirmation Modal Overlay */}
          {showClearConfirm && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--fg)_40%,transparent)] backdrop-blur-sm p-6">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl p-5 w-full max-w-[280px] space-y-4 transform scale-100 transition-all duration-200">
                <div className="text-center space-y-1.5">
                  <h4 className="font-semibold text-sm text-[var(--fg)]">
                    Xóa lịch sử chat
                  </h4>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện? Hành
                    động này không thể hoàn tác.
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="flex-1 min-h-10 py-2 text-xs font-medium text-[var(--fg)] bg-[var(--surface-muted)] hover:bg-[var(--border)] rounded-xl transition-colors focus:outline-none"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowClearConfirm(false)
                      await executeClearHistory()
                    }}
                    className="flex-1 min-h-10 py-2 text-xs font-medium text-white bg-[var(--primary)] hover:bg-[var(--primary-hover)] active:scale-[0.98] rounded-xl transition-all focus:outline-none shadow-md"
                  >
                    Xóa sạch
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface BookingConfirmPayload {
  date: string
  time: string
  method: 'onsite' | 'video'
  fullName?: string | null | undefined
  phone?: string | null | undefined
}

interface BookingRequestCardProps {
  request: {
    apartmentId: string
    apartmentTitle: string
  }
  onConfirm: (payload: BookingConfirmPayload) => void
}

/** Khung giờ "DD/MM/YYYY" + "HH:mm" đã qua (chỉ xảy ra với "Hôm nay"); Backend cũng chặn. */
function isPastSlot(date: string, time: string): boolean {
  const [day, month, year] = date.split('/').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return (
    new Date(year!, month! - 1, day!, hour!, minute!).getTime() <= Date.now()
  )
}

function BookingRequestCard({
  request,
  onConfirm,
}: BookingRequestCardProps): React.ReactElement {
  // Generate the next 3 days with labels and short dates (DD/MM)
  const dates = React.useMemo(() => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const dayAfter = new Date(today)
    dayAfter.setDate(today.getDate() + 2)

    const formatDate = (d: Date) => {
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${day}/${month}/${year}`
    }

    const formatShort = (d: Date) => {
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      return `${day}/${month}`
    }

    return [
      {
        label: 'Hôm nay',
        shortDate: formatShort(today),
        value: formatDate(today),
      },
      {
        label: 'Ngày mai',
        shortDate: formatShort(tomorrow),
        value: formatDate(tomorrow),
      },
      {
        label: 'Ngày kia',
        shortDate: formatShort(dayAfter),
        value: formatDate(dayAfter),
      },
    ]
  }, [])

  const [selectedMethod, setSelectedMethod] = React.useState<
    'onsite' | 'video'
  >('onsite')
  const [selectedDate, setSelectedDate] = React.useState<string>(
    () => dates[0]?.value || ''
  )
  const [pickedTime, setSelectedTime] = React.useState<string>('')
  const [fullName, setFullName] = React.useState<string>('')
  const [phone, setPhone] = React.useState<string>('')
  const [isSubmitted, setIsSubmitted] = React.useState(false)

  const times = ['09:00', '10:30', '14:00', '15:30', '17:00']

  // Đổi ngày làm khung giờ đang chọn rơi vào quá khứ thì coi như chưa chọn
  const selectedTime =
    pickedTime && !isPastSlot(selectedDate, pickedTime) ? pickedTime : ''

  const isValidPhone = (p: string) => {
    const cleaned = p.replace(/\D/g, '')
    return /^0\d{9}$/.test(cleaned)
  }

  const isPhoneValid = phone.trim() === '' || isValidPhone(phone.trim())

  const handleSubmit = () => {
    if (selectedDate && selectedTime) {
      if (phone.trim() && !isValidPhone(phone.trim())) {
        return
      }
      setIsSubmitted(true)
      onConfirm({
        date: selectedDate,
        time: selectedTime,
        method: selectedMethod,
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
      })
    }
  }

  if (isSubmitted) {
    return (
      <div
        className="mt-3 rounded-2xl border shadow-xs overflow-hidden max-w-xs transition-all animate-in fade-in zoom-in-95 duration-200"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Header Ticket Ribbon */}
        <div
          className="px-3.5 py-2.5 border-b flex items-center justify-between"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center gap-1.5">
            <div
              className="flex h-5 w-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'var(--success-soft)',
                color: 'var(--success)',
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <span
              className="text-[11px] font-bold tracking-tight"
              style={{ color: 'var(--fg)' }}
            >
              Phiếu hẹn xem phòng
            </span>
          </div>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border"
            style={{
              backgroundColor: 'var(--success-soft)',
              borderColor: 'var(--success)',
              color: 'var(--success)',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: 'var(--success)' }}
            />
            Chờ xác nhận
          </span>
        </div>

        {/* Ticket Body */}
        <div className="p-3.5 space-y-3">
          <div>
            <span
              className="text-[11px] uppercase tracking-wider font-semibold"
              style={{ color: 'var(--subtle)' }}
            >
              Căn hộ
            </span>
            <h4
              className="text-xs font-bold line-clamp-1 mt-0.5"
              style={{ color: 'var(--fg)' }}
            >
              {request.apartmentTitle}
            </h4>
          </div>

          <div
            className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="space-y-0.5">
              <div
                className="flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--muted)' }}
              >
                <Calendar className="w-2.5 h-2.5" />
                <span>Thời gian</span>
              </div>
              <p
                className="text-[11px] font-bold"
                style={{ color: 'var(--fg)' }}
              >
                {selectedTime} • {selectedDate.slice(0, 5)}
              </p>
            </div>
            <div className="space-y-0.5">
              <div
                className="flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--muted)' }}
              >
                {selectedMethod === 'video' ? (
                  <Video
                    className="w-2.5 h-2.5"
                    style={{ color: 'var(--primary)' }}
                  />
                ) : (
                  <Building2
                    className="w-2.5 h-2.5"
                    style={{ color: 'var(--primary)' }}
                  />
                )}
                <span>Hình thức</span>
              </div>
              <p
                className="text-[11px] font-bold"
                style={{ color: 'var(--fg)' }}
              >
                {selectedMethod === 'video' ? 'Video Call' : 'Xem trực tiếp'}
              </p>
            </div>
          </div>

          {(fullName.trim() || phone.trim()) && (
            <div
              className="flex items-center justify-between text-[11px] px-0.5 border-t border-dashed pt-2"
              style={{ borderColor: 'var(--border)' }}
            >
              <span
                className="flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--muted)' }}
              >
                <User className="w-3 h-3" style={{ color: 'var(--subtle)' }} />
                {fullName.trim() || 'Khách xem'}
              </span>
              {phone.trim() && (
                <span
                  className="flex items-center gap-1 font-mono text-[11px] font-semibold"
                  style={{ color: 'var(--fg)' }}
                >
                  <Phone
                    className="w-2.5 h-2.5"
                    style={{ color: 'var(--subtle)' }}
                  />
                  {phone.trim()}
                </span>
              )}
            </div>
          )}

          <p
            className="text-[11px] text-center italic"
            style={{ color: 'var(--muted)' }}
          >
            Chủ nhà sẽ liên hệ trước giờ hẹn để xác nhận với bạn.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="mt-3 rounded-2xl border shadow-xs overflow-hidden max-w-xs transition-all"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      {/* Header */}
      <div
        className="px-3.5 py-2.5 border-b flex items-center gap-2"
        style={{
          backgroundColor: 'var(--surface-muted)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className="flex h-6 w-6 items-center justify-center rounded-lg flex-shrink-0"
          style={{
            backgroundColor: 'var(--primary-soft)',
            color: 'var(--primary)',
          }}
        >
          <CalendarClock className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <h4
            className="font-bold text-xs leading-tight"
            style={{ color: 'var(--fg)' }}
          >
            Lên lịch xem phòng
          </h4>
          <p
            className="text-[11px] line-clamp-1 font-medium"
            style={{ color: 'var(--muted)' }}
          >
            {request.apartmentTitle}
          </p>
        </div>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Method Switcher - Segmented Control */}
        <div className="space-y-1">
          <label
            className="text-[11px] font-semibold block"
            style={{ color: 'var(--muted)' }}
          >
            Hình thức xem phòng
          </label>
          <div
            className="grid grid-cols-2 p-1 rounded-xl gap-1"
            style={{ backgroundColor: 'var(--surface-muted)' }}
          >
            <button
              type="button"
              onClick={() => setSelectedMethod('onsite')}
              className="text-[11px] py-1.5 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              style={{
                backgroundColor:
                  selectedMethod === 'onsite'
                    ? 'var(--surface)'
                    : 'transparent',
                color:
                  selectedMethod === 'onsite'
                    ? 'var(--primary)'
                    : 'var(--muted)',
                boxShadow:
                  selectedMethod === 'onsite' ? 'var(--shadow-sm)' : 'none',
                fontWeight: selectedMethod === 'onsite' ? 600 : 500,
              }}
            >
              <Building2 className="w-3 h-3" />
              Xem trực tiếp
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod('video')}
              className="text-[11px] py-1.5 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              style={{
                backgroundColor:
                  selectedMethod === 'video' ? 'var(--surface)' : 'transparent',
                color:
                  selectedMethod === 'video'
                    ? 'var(--primary)'
                    : 'var(--muted)',
                boxShadow:
                  selectedMethod === 'video' ? 'var(--shadow-sm)' : 'none',
                fontWeight: selectedMethod === 'video' ? 600 : 500,
              }}
            >
              <Video className="w-3 h-3" />
              Video Call
            </button>
          </div>
        </div>

        {/* Date Selector */}
        <div className="space-y-1">
          <label
            className="text-[11px] font-semibold block"
            style={{ color: 'var(--muted)' }}
          >
            Chọn ngày
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {dates.map(d => {
              const isSelected = selectedDate === d.value
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setSelectedDate(d.value)}
                  className="py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--primary-soft)'
                      : 'var(--surface-muted)',
                    borderColor: isSelected
                      ? 'var(--primary)'
                      : 'var(--border)',
                    color: isSelected ? 'var(--primary)' : 'var(--fg)',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  <span className="block text-[11px] leading-tight">
                    {d.label}
                  </span>
                  <span
                    className="block text-[11px] font-mono leading-tight mt-0.5"
                    style={{
                      color: isSelected ? 'var(--primary)' : 'var(--muted)',
                    }}
                  >
                    {d.shortDate}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Time Selector */}
        <div className="space-y-1">
          <label
            className="text-[11px] font-semibold block"
            style={{ color: 'var(--muted)' }}
          >
            Chọn giờ
          </label>
          <div className="flex flex-wrap gap-1.5">
            {times.map(t => {
              const isSelected = selectedTime === t
              const isPast = isPastSlot(selectedDate, t)
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTime(t)}
                  disabled={isPast}
                  title={isPast ? 'Khung giờ đã qua' : undefined}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--primary)'
                      : 'var(--surface-muted)',
                    borderColor: isSelected
                      ? 'var(--primary)'
                      : 'var(--border)',
                    color: isSelected ? 'var(--surface)' : 'var(--fg)',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  {t}
                </button>
              )
            })}
          </div>
        </div>

        {/* Contact Inputs */}
        <div
          className="space-y-1.5 pt-2 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <label
            className="text-[11px] font-semibold block"
            style={{ color: 'var(--muted)' }}
          >
            Thông tin người xem
          </label>
          <div className="space-y-1.5">
            <div
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
              }}
            >
              <User
                className="w-3 h-3 flex-shrink-0"
                style={{ color: 'var(--subtle)' }}
              />
              <input
                type="text"
                placeholder="Họ và tên (tùy chọn)"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full bg-transparent outline-none text-[11px]"
                style={{ color: 'var(--fg)' }}
              />
            </div>
            <div
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: !isPhoneValid ? 'var(--danger)' : 'var(--border)',
              }}
            >
              <Phone
                className="w-3 h-3 flex-shrink-0"
                style={{ color: 'var(--subtle)' }}
              />
              <input
                type="tel"
                placeholder="Số điện thoại liên hệ"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-transparent outline-none text-[11px]"
                style={{ color: 'var(--fg)' }}
              />
            </div>
            {!isPhoneValid && (
              <span
                className="text-[11px] block px-1 font-medium"
                style={{ color: 'var(--danger)' }}
              >
                Số điện thoại phải gồm 10 chữ số (bắt đầu bằng 0)
              </span>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!selectedDate || !selectedTime || !isPhoneValid}
          className="w-full py-2 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            backgroundColor:
              !selectedDate || !selectedTime || !isPhoneValid
                ? 'var(--border)'
                : 'var(--primary)',
            color:
              !selectedDate || !selectedTime || !isPhoneValid
                ? 'var(--muted)'
                : 'var(--surface)',
          }}
        >
          <span>Xác nhận lịch xem</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
