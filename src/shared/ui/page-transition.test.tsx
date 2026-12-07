import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageTransition } from './page-transition'

vi.mock('next/navigation', () => ({
  usePathname: () => '/contracts/1',
  useSearchParams: () => new URLSearchParams(),
}))

const OVERLAY = /Đang tải không gian/

function clickAnchor(attrs: Record<string, string>): void {
  const anchor = document.createElement('a')
  for (const [key, value] of Object.entries(attrs)) {
    anchor.setAttribute(key, value)
  }
  document.body.appendChild(anchor)
  act(() => {
    anchor.click()
  })
  anchor.remove()
}

describe('PageTransition', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows the overlay for an internal route change', () => {
    render(<PageTransition />)
    clickAnchor({ href: '/contracts/2' })
    expect(screen.getByText(OVERLAY)).toBeTruthy()
  })

  it('ignores file downloads that never change the route', () => {
    render(<PageTransition />)
    clickAnchor({
      href: 'blob:http://localhost/abc',
      download: 'bang-chung.zip',
    })
    clickAnchor({ href: '/files/x.pdf', download: 'x.pdf' })
    expect(screen.queryByText(OVERLAY)).toBeNull()
  })
})
