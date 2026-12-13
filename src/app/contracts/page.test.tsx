import { describe, expect, it, vi } from 'vitest'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

import ContractsIndexPage from './page'

describe('/contracts', () => {
  it('redirects to /profile?tab=rental-applications&filter=has-contract', () => {
    ContractsIndexPage()
    expect(redirect).toHaveBeenCalledWith(
      '/profile?tab=rental-applications&filter=has-contract'
    )
  })
})
