import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useChatThread } from './use-chat-thread'

const handlers = vi.hoisted(
  () =>
    new Map<
      string,
      { handler: (data: unknown) => void; reconnect?: (() => void) | undefined }
    >()
)
vi.mock('@/entities/notification', () => ({
  realtimeEvents: {
    on: (
      event: string,
      handler: (data: unknown) => void,
      reconnect?: () => void
    ) => {
      handlers.set(event, { handler, reconnect })
      return () => handlers.delete(event)
    },
  },
}))

const api = vi.hoisted(() => ({
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
  markConversationRead: vi.fn(),
}))
vi.mock('../api/chat-api', () => api)

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
)

const message = (
  id: string,
  senderId: string,
  clientMessageId = `cid-${id}`
) => ({
  id,
  conversationId: 'c1',
  senderId,
  content: `tin ${id}`,
  clientMessageId,
  createdAt: `2026-12-01T00:00:0${id.slice(-1)}.000Z`,
})

describe('useChatThread', () => {
  afterEach(() => {
    vi.clearAllMocks()
    handlers.clear()
  })

  it('tải tin, nhận chat:message của hội thoại và đánh dấu đã đọc', async () => {
    api.listMessages.mockResolvedValue([message('m1', 'other')])
    api.markConversationRead.mockResolvedValue(undefined)
    const { result } = renderHook(() => useChatThread('c1', 'me'), { wrapper })
    await waitFor(() => expect(result.current.messages).toHaveLength(1))

    act(() => {
      handlers
        .get('chat:message')
        ?.handler({ conversationId: 'c1', message: message('m2', 'other') })
      handlers
        .get('chat:message')
        ?.handler({ conversationId: 'c9', message: message('m3', 'other') })
    })
    expect(result.current.messages.map(m => m.id)).toEqual(['m1', 'm2'])
    expect(api.markConversationRead).toHaveBeenCalledTimes(2)
  })

  it('gửi lạc quan rồi thay bằng tin đã lưu; socket báo lại không nhân đôi', async () => {
    api.listMessages.mockResolvedValue([])
    api.markConversationRead.mockResolvedValue(undefined)
    api.sendMessage.mockImplementation(
      (_c: string, content: string, cid: string) =>
        Promise.resolve({ ...message('m5', 'me', cid), content })
    )
    const { result } = renderHook(() => useChatThread('c1', 'me'), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.send('  Căn còn trống không?  '))
    expect(result.current.messages[0]?.id.startsWith('local-')).toBe(true)
    await waitFor(() => expect(result.current.messages[0]?.id).toBe('m5'))

    const saved = result.current.messages[0]
    act(() =>
      handlers
        .get('chat:message')
        ?.handler({ conversationId: 'c1', message: saved })
    )
    expect(result.current.messages).toHaveLength(1)
    expect(api.sendMessage.mock.calls[0]?.[1]).toBe('Căn còn trống không?')
  })

  it('gửi lỗi thì đánh dấu failed và thử lại với cùng clientMessageId', async () => {
    api.listMessages.mockResolvedValue([])
    api.markConversationRead.mockResolvedValue(undefined)
    api.sendMessage.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useChatThread('c1', 'me'), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.send('Xin chào'))
    await waitFor(() => expect(result.current.failed.size).toBe(1))
    const cid = [...result.current.failed][0] ?? ''

    api.sendMessage.mockResolvedValueOnce(message('m7', 'me', cid))
    act(() => result.current.retry(cid))
    await waitFor(() => expect(result.current.failed.size).toBe(0))
    expect(api.sendMessage.mock.calls[1]?.[2]).toBe(cid)
  })

  it('kết nối lại thì lấy bù bằng after', async () => {
    api.listMessages.mockResolvedValueOnce([message('m1', 'other')])
    api.markConversationRead.mockResolvedValue(undefined)
    const { result } = renderHook(() => useChatThread('c1', 'me'), { wrapper })
    await waitFor(() => expect(result.current.messages).toHaveLength(1))

    api.listMessages.mockResolvedValueOnce([message('m2', 'other')])
    act(() => handlers.get('chat:message')?.reconnect?.())
    await waitFor(() => expect(result.current.messages).toHaveLength(2))
    expect(api.listMessages).toHaveBeenLastCalledWith('c1', { after: 'm1' })
  })
})
