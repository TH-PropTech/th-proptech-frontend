import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom does not apply CSS: this only proves the class contract
// (labels >= 11px; 10px reserved for monospace hash/txid and zoom readout).
const UI_DIR = __dirname
const sources = readdirSync(UI_DIR)
  .filter(name => name.endsWith('.tsx') && !name.includes('.test.'))
  .map(name => ({ name, text: readFileSync(join(UI_DIR, name), 'utf8') }))

describe('contract ui text size', () => {
  it('scans the contract ui sources', () => {
    expect(sources.length).toBeGreaterThan(10)
  })

  it('uses text-[10px] only on font-mono lines', () => {
    const offenders = sources.flatMap(({ name, text }) =>
      text
        .split('\n')
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(
          ({ line }) =>
            line.includes('text-[10px]') && !line.includes('font-mono')
        )
        .map(({ n }) => `${name}:${n}`)
    )
    expect(offenders).toEqual([])
  })

  it('keeps labels at 11px in the key components', () => {
    for (const name of [
      'contract-summary-card.tsx',
      'bilateral-signing-timeline.tsx',
      'contract-flow-guide.tsx',
      'fabric-ledger-evidence-card.tsx',
      'contract-document-viewer.tsx',
    ]) {
      expect(sources.find(s => s.name === name)?.text).toContain('text-[11px]')
    }
  })
})
