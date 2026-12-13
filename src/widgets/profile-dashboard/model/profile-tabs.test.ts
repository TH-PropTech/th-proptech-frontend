import { describe, expect, it } from 'vitest'
import { resolveProfileTab } from './profile-tabs'

describe('resolveProfileTab', () => {
  it.each(['tenant', 'landlord'] as const)(
    'opens rental-needs for %s [uc_search_apartment]',
    role => {
      expect(resolveProfileTab('rental-needs', role)).toBe('rental-needs')
    }
  )

  it.each(['progress', '', 'bills', 'blockchain', 'khong-ton-tai'])(
    'falls back to rental-applications for %j',
    value => {
      expect(resolveProfileTab(value, 'tenant')).toBe('rental-applications')
      expect(resolveProfileTab(value, 'landlord')).toBe('rental-applications')
    }
  )

  it('falls back to rental-applications when tenant opens landlord-only tab', () => {
    expect(resolveProfileTab('listings', 'tenant')).toBe('rental-applications')
    expect(resolveProfileTab('listings', 'landlord')).toBe('listings')
  })

  it('maps legacy landlord-applications alias to rental-applications', () => {
    expect(resolveProfileTab('landlord-applications', 'tenant')).toBe(
      'rental-applications'
    )
    expect(resolveProfileTab('landlord-applications', 'landlord')).toBe(
      'rental-applications'
    )
  })
})
