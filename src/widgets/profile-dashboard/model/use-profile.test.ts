import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as React from 'react'
import {
  renderHook as baseRenderHook,
  act,
  waitFor,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useProfile } from './use-profile'

// useProfile đọc danh mục chủ nhà qua react-query nên cần QueryClientProvider
const renderHook = <T>(fn: () => T) =>
  baseRenderHook(fn, {
    wrapper: ({ children }: { children: React.ReactNode }) =>
      React.createElement(
        QueryClientProvider,
        {
          client: new QueryClient({
            defaultOptions: { queries: { retry: false } },
          }),
        },
        children
      ),
  })

const replaceMock = vi.fn()
const pushMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
  }),
}))

const getMyKycMock = vi.hoisted(() => vi.fn())
vi.mock('../api/kyc-api', () => ({ getMyKyc: getMyKycMock }))

describe('useProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMyKycMock.mockResolvedValue(null)
    localStorage.clear()
    window.history.replaceState({}, '', '/profile')
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('initializes with tenant role and rental-applications tab by default', () => {
    const { result } = renderHook(() => useProfile())
    expect(result.current.role).toBe('tenant')
    expect(result.current.activeTab).toBe('rental-applications')
  })

  it('synchronizes tab with URL when setActiveTab is called', () => {
    const { result } = renderHook(() => useProfile())

    act(() => {
      result.current.setActiveTab('wallet')
    })

    expect(result.current.activeTab).toBe('wallet')
    expect(replaceMock).toHaveBeenCalledWith(
      expect.stringContaining('tab=wallet'),
      { scroll: false }
    )
  })

  it('resolves functional updater and calls router once', () => {
    const { result } = renderHook(() => useProfile())

    act(() => {
      result.current.setActiveTab(prev =>
        prev === 'rental-applications' ? 'security' : prev
      )
    })

    expect(result.current.activeTab).toBe('security')
    expect(replaceMock).toHaveBeenCalledTimes(1)
    expect(replaceMock).toHaveBeenCalledWith(
      expect.stringContaining('tab=security'),
      { scroll: false }
    )
  })

  it('does not update URL when selected tab already matches', () => {
    window.history.replaceState({}, '', '/profile?tab=wallet')
    const { result } = renderHook(() => useProfile())
    replaceMock.mockClear()

    act(() => {
      result.current.setActiveTab('wallet')
    })

    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('does not emit setState-in-render warning when switching tab', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result } = renderHook(() => useProfile())

    act(() => {
      result.current.setActiveTab('wallet')
    })

    const messages = errorSpy.mock.calls.map(c => String(c[0]))
    expect(
      messages.some(m => m.includes('while rendering a different component'))
    ).toBe(false)
    errorSpy.mockRestore()
  })

  it('updates role and URL when handleRoleChange is called', () => {
    const { result } = renderHook(() => useProfile())

    act(() => {
      result.current.handleRoleChange('landlord')
    })

    expect(result.current.role).toBe('landlord')
    expect(replaceMock).toHaveBeenCalledWith(
      expect.stringContaining('role=landlord'),
      { scroll: false }
    )
  })

  it('keeps the verified KYC status when the role changes', async () => {
    localStorage.setItem('accessToken', 'token')
    getMyKycMock.mockResolvedValue({
      status: 'verified',
      idCardNumber: '054200000683',
    })
    const { result } = renderHook(() => useProfile())
    await waitFor(() => expect(result.current.isKycVerified).toBe(true))

    act(() => {
      result.current.handleRoleChange('landlord')
    })
    expect(result.current.isKycVerified).toBe(true)
    expect(result.current.kycForm.cccdNumber).toBe('054200000683')

    act(() => {
      result.current.handleRoleChange('tenant')
    })
    expect(result.current.isKycVerified).toBe(true)
  })

  it('reads URL query params on mount and applies them', async () => {
    window.history.replaceState({}, '', '/profile?tab=listings')

    const { result } = renderHook(() => useProfile())

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10))
    })

    expect(result.current.role).toBe('landlord')
    expect(result.current.activeTab).toBe('listings')
  })

  const waitForMount = async (): Promise<void> => {
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10))
    })
  }

  it('mở ở vai trò khách thuê khi tài khoản có cả hai vai trò (tenant + landlord)', async () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ roles: ['tenant', 'landlord'] })
    )
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.role).toBe('tenant')
  })

  it('mở ở vai trò chủ nhà khi tài khoản chỉ có vai trò landlord', async () => {
    localStorage.setItem('user', JSON.stringify({ roles: ['landlord'] }))
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.role).toBe('landlord')
  })

  it('tham số role trên URL ghi đè vai trò mặc định', async () => {
    localStorage.setItem('user', JSON.stringify({ roles: ['landlord'] }))
    window.history.replaceState({}, '', '/profile?role=tenant')
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.role).toBe('tenant')
  })

  it('mở lại vai đã chọn lần trước khi URL không có role (tab đơn thuê)', async () => {
    const first = renderHook(() => useProfile())
    await waitForMount()
    act(() => {
      first.result.current.handleRoleChange('landlord')
    })
    first.unmount()

    window.history.replaceState({}, '', '/profile?tab=rental-applications')
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.role).toBe('landlord')
    expect(result.current.activeTab).toBe('rental-applications')
  })

  it('tab landlord-applications mở ở vai chủ nhà, tab đơn thuê', async () => {
    window.history.replaceState({}, '', '/profile?tab=landlord-applications')
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.role).toBe('landlord')
    expect(result.current.activeTab).toBe('rental-applications')
  })

  it.each(['progress', 'bills', 'blockchain', 'khong-ton-tai'])(
    '?tab=%s rơi về tab Hồ sơ thuê',
    async tab => {
      window.history.replaceState({}, '', `/profile?tab=${tab}`)
      const { result } = renderHook(() => useProfile())
      await waitForMount()
      expect(result.current.activeTab).toBe('rental-applications')
    }
  )

  it('?tab=wallet vẫn mở tab Ví', async () => {
    window.history.replaceState({}, '', '/profile?tab=wallet')
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.activeTab).toBe('wallet')
  })

  it('tab chỉ của chủ nhà rơi về Hồ sơ thuê khi ở vai khách thuê', async () => {
    window.history.replaceState({}, '', '/profile?tab=maintenance&role=tenant')
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    expect(result.current.activeTab).toBe('rental-applications')
  })

  it('popstate tới ?tab=bills rơi về Hồ sơ thuê', async () => {
    const { result } = renderHook(() => useProfile())
    await waitForMount()
    act(() => {
      result.current.setActiveTab('wallet')
    })
    act(() => {
      window.history.replaceState({}, '', '/profile?tab=bills')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(result.current.activeTab).toBe('rental-applications')
  })
})
