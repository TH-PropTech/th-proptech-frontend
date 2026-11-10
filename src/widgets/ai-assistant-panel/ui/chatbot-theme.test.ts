import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Source-level contract: panel must use design tokens, not ad-hoc palette
// classes (jsdom does not apply CSS, so a visual check is still required).
const read = (name: string): string =>
  readFileSync(join(__dirname, name), 'utf8')

const FILES = ['ai-assistant-panel.tsx', 'chat-markdown.tsx']

describe('chatbot panel theming', () => {
  it.each(FILES)('%s uses no raw palette colors or dark: variants', file => {
    const src = read(file)
    expect(src).not.toMatch(/\b(?:bg|text|border|ring)-zinc-/)
    expect(src).not.toMatch(/-\[#[0-9a-fA-F]{3,6}\]/)
    expect(src).not.toMatch(/\bdark:/)
    expect(src).not.toMatch(/emerald-|orange-500/)
  })

  it.each(FILES)('%s has no text smaller than 11px', file => {
    expect(read(file)).not.toMatch(/text-\[(?:[0-9]|10)px\]/)
  })

  it('bot bubble differs from the panel background token', () => {
    const src = read('ai-assistant-panel.tsx')
    // panel shell = --bg, bot bubble = --surface (+ border) so they never merge
    expect(src).toContain('bg-[var(--bg)] border border-[var(--border-strong)]')
    expect(src).toContain(
      "'bg-[var(--surface)] text-[var(--fg)] rounded-bl-none border border-[var(--border)] shadow-sm'"
    )
  })

  it('property card buttons keep a >=40px touch target', () => {
    const src = read('ai-assistant-panel.tsx')
    expect(src.match(/flex-1 min-h-10/g)?.length).toBeGreaterThanOrEqual(4)
  })
})

describe('chatbot panel message bubbles', () => {
  it('links a citation only when its url is http(s) (regex is not commented out)', () => {
    const src = read('ai-assistant-panel.tsx')
    const match =
      /const isHttpUrl =\s*!!citation\.url && (\/.+\/i)\.test\(citation\.url\)/.exec(
        src
      )
    expect(match).not.toBeNull()
    const pattern = match?.[1] ?? ''
    expect(pattern).toBe(String.raw`/^https?:\/\//i`)
    const re = new RegExp(pattern.slice(1, -2), 'i')
    expect(re.test('https://thuvienphapluat.vn/a')).toBe(true)
    expect(re.test('HTTP://x.vn')).toBe(true)
    expect(re.test('javascript:alert(1)')).toBe(false)
    expect(re.test('/relative/path')).toBe(false)
    expect(re.test('https:no-slashes')).toBe(false)
  })

  it('bubbles wrap long unbroken strings', () => {
    const src = read('ai-assistant-panel.tsx')
    expect(src).toContain('max-w-[85%] break-words')
    expect(src).toContain('[overflow-wrap:anywhere]')
  })
})
