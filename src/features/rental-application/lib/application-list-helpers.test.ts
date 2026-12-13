import { describe, expect, it } from 'vitest'
import type { RentalApplicationItem } from '../api/rental-application-api'
import {
  countApplicationsByFilter,
  filterApplications,
  isClosedApplication,
  parseApplicationFilter,
  sortApplications,
} from './application-list-helpers'

const baseApp: RentalApplicationItem = {
  _id: 'app-1',
  apartmentId: 'apt-1',
  tenantId: 't-1',
  landlordId: 'l-1',
  status: 'pending',
  reasonCode: null,
  actorId: null,
  actorTimestamp: null,
  createdAt: '2026-09-01T00:00:00Z',
  updatedAt: '2026-09-01T00:00:00Z',
  occupants: 1,
  moveInDate: '2026-10-01',
  occupation: 'Engineer',
  hasPets: false,
}

describe('application-list-helpers', () => {
  it('parses filter query param safely', () => {
    expect(parseApplicationFilter('has-contract')).toBe('has-contract')
    expect(parseApplicationFilter('pending')).toBe('pending')
    expect(parseApplicationFilter('invalid')).toBe('all')
    expect(parseApplicationFilter(null)).toBe('all')
  })

  it('sorts needsTenantAction first, then open contracts, then updatedAt desc', () => {
    const pendingApp: RentalApplicationItem = {
      ...baseApp,
      _id: 'pending-new',
      status: 'pending',
      updatedAt: '2026-09-10T00:00:00Z',
    }
    const activeApp: RentalApplicationItem = {
      ...baseApp,
      _id: 'active-old',
      status: 'accepted',
      updatedAt: '2026-09-02T00:00:00Z',
      contractHandoff: {
        state: 'ready',
        contractId: 'c-active',
        href: '/contracts/c-active',
        reasonCode: null,
        contractStatus: 'active',
        signedByTenant: true,
      },
    }
    const actionApp: RentalApplicationItem = {
      ...baseApp,
      _id: 'action-oldest',
      status: 'accepted',
      updatedAt: '2026-09-01T00:00:00Z',
      contractHandoff: {
        state: 'ready',
        contractId: 'c-deposit',
        href: '/contracts/c-deposit',
        reasonCode: null,
        contractStatus: 'fully-signed-pending-deposit',
        signedByTenant: true,
      },
    }
    const completedApp: RentalApplicationItem = {
      ...baseApp,
      _id: 'completed',
      status: 'accepted',
      updatedAt: '2026-09-05T00:00:00Z',
      contractHandoff: {
        state: 'ready',
        contractId: 'c-done',
        href: '/contracts/c-done',
        reasonCode: null,
        contractStatus: 'completed',
        signedByTenant: true,
      },
    }

    const sorted = sortApplications(
      [pendingApp, completedApp, activeApp, actionApp],
      'tenant'
    )
    expect(sorted.map(i => i._id)).toEqual([
      'action-oldest',
      'active-old',
      'pending-new',
      'completed',
    ])
  })

  it('identifies closed applications (rejected or closed contract)', () => {
    expect(isClosedApplication({ ...baseApp, status: 'rejected' })).toBe(true)
    expect(
      isClosedApplication({
        ...baseApp,
        status: 'accepted',
        contractHandoff: {
          state: 'ready',
          contractId: 'c-1',
          href: '/contracts/c-1',
          reasonCode: null,
          contractStatus: 'completed',
        },
      })
    ).toBe(true)
    expect(
      isClosedApplication({
        ...baseApp,
        status: 'accepted',
        contractHandoff: {
          state: 'ready',
          contractId: 'c-2',
          href: '/contracts/c-2',
          reasonCode: null,
          contractStatus: 'active',
        },
      })
    ).toBe(false)
  })

  it('filters and counts applications including has-contract', () => {
    const items: RentalApplicationItem[] = [
      { ...baseApp, _id: '1', status: 'pending' },
      { ...baseApp, _id: '2', status: 'rejected' },
      {
        ...baseApp,
        _id: '3',
        status: 'accepted',
        contractId: 'c-1',
        contractHandoff: {
          state: 'ready',
          contractId: 'c-1',
          href: '/contracts/c-1',
          reasonCode: null,
          contractStatus: 'active',
        },
      },
    ]

    expect(countApplicationsByFilter(items)).toEqual({
      all: 3,
      pending: 1,
      accepted: 1,
      'has-contract': 1,
      rejected: 1,
    })
    expect(filterApplications(items, 'has-contract').map(i => i._id)).toEqual([
      '3',
    ])
  })
})
