import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { GuestOnly } from './guest-only'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}))

function setSession(user: unknown, token: string | null = 'tok'): void {
  if (token !== null) localStorage.setItem('accessToken', token)
  if (user !== undefined) {
    localStorage.setItem(
      'user',
      typeof user === 'string' ? user : JSON.stringify(user)
    )
  }
}

function renderGuard(): ReturnType<typeof render> {
  return render(
    <GuestOnly>
      <p>login form</p>
    </GuestOnly>
  )
}

describe('GuestOnly', () => {
  beforeEach(() => {
    localStorage.clear()
    replace.mockClear()
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    [['admin'], '/admin'],
    [['staff'], '/staff'],
    [['customer'], '/'],
  ])('session with roles %j redirects to %s', (roles, target) => {
    setSession({ roles })
    renderGuard()
    expect(replace).toHaveBeenCalledWith(target)
    expect(screen.queryByText('login form')).toBeNull()
  })

  it('treats missing roles as customer', () => {
    setSession({ name: 'x' })
    renderGuard()
    expect(replace).toHaveBeenCalledWith('/')
  })

  it('renders children without a session', () => {
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('renders children when accessToken is missing', () => {
    setSession({ roles: ['admin'] }, null)
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('renders children when user is missing', () => {
    setSession(undefined)
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('renders children when user JSON is corrupt', () => {
    setSession('{not json')
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it.each(['null', '"str"', '42'])(
    'renders children when user JSON is not an object (%s)',
    raw => {
      setSession(raw)
      renderGuard()
      expect(screen.getByText('login form')).toBeTruthy()
      expect(replace).not.toHaveBeenCalled()
    }
  )

  it('renders children and warns when localStorage throws', () => {
    const warn = vi.mocked(console.warn)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalled()
  })

  it('does not warn in production when localStorage throws', () => {
    const warn = vi.mocked(console.warn)
    vi.stubEnv('NODE_ENV', 'production')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    renderGuard()
    expect(screen.getByText('login form')).toBeTruthy()
    expect(warn).not.toHaveBeenCalled()
    vi.unstubAllEnvs()
  })

  it('renders nothing on the first render pass', () => {
    // Static markup = first pass only; effects never run.
    const html = renderToStaticMarkup(
      <GuestOnly>
        <p>login form</p>
      </GuestOnly>
    )
    expect(html).toBe('')
  })
})
