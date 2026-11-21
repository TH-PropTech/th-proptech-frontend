import { describe, expect, it } from 'vitest'
import type { LandlordApartmentItem } from '@/features/apartment-posting'
import { groupListings } from './group-listings'

function listing(
  id: string,
  status: LandlordApartmentItem['status'],
  submittedAt: string,
  address = '12 Nguyễn Xiển'
): LandlordApartmentItem {
  return { id, status, submittedAt, address } as LandlordApartmentItem
}

describe('groupListings', () => {
  it('merges listings with the same address into one apartment', () => {
    const groups = groupListings([
      listing('a', 'rejected', '2026-11-01T00:00:00Z'),
      listing('b', 'pending', '2026-11-05T00:00:00Z', ' 12  nguyễn xiển '),
      listing('c', 'available', '2026-11-03T00:00:00Z', '99 Lê Lợi'),
    ])

    expect(groups).toHaveLength(2)
    const merged = groups.find(g => g.history.length === 2)!
    expect(merged.item.id).toBe('b')
    expect(merged.history.map(h => h.id)).toEqual(['b', 'a'])
  })

  it('prefers the live listing over a newer rejected one', () => {
    const [group] = groupListings([
      listing('live', 'available', '2026-10-01T00:00:00Z'),
      listing('new', 'rejected', '2026-11-01T00:00:00Z'),
    ])

    expect(group!.item.id).toBe('live')
    expect(group!.history).toHaveLength(2)
  })
})
