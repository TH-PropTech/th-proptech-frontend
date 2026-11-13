import { describe, expect, it } from 'vitest'
import AdminSectionPage from './page'

describe('Admin section route', () => {
  it('keeps unknown admin sections unchanged', async () => {
    expect(
      await AdminSectionPage({
        params: Promise.resolve({ section: 'overview' }),
      })
    ).toBeNull()
  })
})
