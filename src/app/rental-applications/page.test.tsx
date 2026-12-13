import { describe, expect, it, vi } from 'vitest'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

import RentalApplicationsPage from './page'

describe('/rental-applications', () => {
  it('redirects to /profile?tab=rental-applications', () => {
    RentalApplicationsPage()
    expect(redirect).toHaveBeenCalledWith('/profile?tab=rental-applications')
  })
})
