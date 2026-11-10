import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProfileFeatureHub } from './profile-feature-hub'

vi.mock('@/features/saved-searches', () => ({
  SavedSearchesList: () => <div>saved-searches-content</div>,
  AlertList: () => <div>alerts-content</div>,
}))
vi.mock('@/features/safety-reports', () => ({
  MyReportsList: () => <div>reports-content</div>,
}))

describe('ProfileFeatureHub', () => {
  it('shows saved searches and alerts together', () => {
    render(<ProfileFeatureHub feature="saved-searches" />)

    expect(screen.getByText('saved-searches-content')).toBeInTheDocument()
    expect(screen.getByText('alerts-content')).toBeInTheDocument()
  })
})
