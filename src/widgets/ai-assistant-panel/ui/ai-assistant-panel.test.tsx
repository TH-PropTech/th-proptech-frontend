import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { AiAssistantPanel } from './ai-assistant-panel'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

const CARD = {
  id: 'apt-1',
  title: 'Căn hộ Sunrise',
  price: 9000000,
  image: 'https://cdn.example.com/apt-1.jpg',
  location: 'Quận 7',
}

function mockHistory(metadata: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          messages: [{ role: 'assistant', content: 'Gợi ý', metadata }],
        },
      }),
    })
  )
}

async function openPanelAndFindImage(alt: string) {
  render(<AiAssistantPanel />)
  fireEvent.click(screen.getByLabelText('Mở Trợ lý ảo TH-PropTech'))
  return screen.findByAltText(alt)
}

describe('AiAssistantPanel property card images', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('fills a fixed-height frame for suggested cards', async () => {
    mockHistory({ propertyCards: [CARD] })
    const img = await openPanelAndFindImage(CARD.title)
    expect(img.hasAttribute('width')).toBe(false)
    expect(img.hasAttribute('height')).toBe(false)
    expect(img.className).toContain('object-cover')
    expect(img.parentElement?.className).toContain('relative')
    expect(img.parentElement?.className).toContain('h-24')
    expect(img.parentElement?.className).toContain('w-full')
  })

  it('fills a fixed-height frame for a single property card', async () => {
    mockHistory({ propertyCard: CARD })
    const img = await openPanelAndFindImage(CARD.title)
    expect(img.hasAttribute('width')).toBe(false)
    expect(img.hasAttribute('height')).toBe(false)
    expect(img.className).toContain('object-cover')
    expect(img.parentElement?.className).toContain('relative')
    expect(img.parentElement?.className).toContain('h-28')
    expect(img.parentElement?.className).toContain('w-full')
  })

  it('always renders the mascot trigger without a collapse button', () => {
    render(<AiAssistantPanel />)
    expect(screen.queryByLabelText('Thu gọn Trợ lý ảo')).toBeNull()
    expect(
      screen.getByLabelText('Mở Trợ lý ảo TH-PropTech')
    ).toBeInTheDocument()
  })
})
