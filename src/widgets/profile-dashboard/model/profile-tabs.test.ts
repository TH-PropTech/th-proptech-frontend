import { describe, expect, it } from 'vitest'
import { resolveProfileTab } from './profile-tabs'

describe('resolveProfileTab', () => {
  it.each(['tenant', 'landlord'] as const)(
    'opens rental-needs for %s [uc_search_apartment]',
    role => {
      expect(resolveProfileTab('rental-needs', role)).toBe('rental-needs')
    }
  )

  it('falls back to the default tab for unknown values', () => {
    expect(resolveProfileTab('bills', 'tenant')).toBe('progress')
  })
})
