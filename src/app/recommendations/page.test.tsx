import { describe, expect, it, vi } from 'vitest'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

import RecommendationsPage from './page'

describe('/recommendations [uc_search_apartment]', () => {
  it('sends old links to the rental needs tab in the profile', () => {
    RecommendationsPage()
    expect(redirect).toHaveBeenCalledWith('/profile?tab=rental-needs')
  })
})
