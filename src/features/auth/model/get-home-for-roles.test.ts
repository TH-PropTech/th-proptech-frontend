import { describe, it, expect } from 'vitest'
import { getHomeForRoles } from './get-home-for-roles'

describe('getHomeForRoles', () => {
  it.each([
    [['admin'], '/admin'],
    [['staff'], '/staff'],
    [['admin', 'staff'], '/admin'],
    [['customer'], '/'],
    [['landlord'], '/'],
    [[], '/'],
  ])('roles %j -> %s', (roles, expected) => {
    expect(getHomeForRoles(roles)).toBe(expected)
  })
})
