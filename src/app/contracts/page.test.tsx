import { describe, expect, it, vi } from 'vitest'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

import ContractsIndexPage from './page'

describe('/contracts', () => {
  it('sends the user to the contract list in the profile instead of a 404', () => {
    ContractsIndexPage()
    expect(redirect).toHaveBeenCalledWith('/profile?tab=progress')
  })
})
