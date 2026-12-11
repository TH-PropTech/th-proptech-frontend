import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getPageItems, PropertiesPagination } from './properties-pagination'

describe('getPageItems', () => {
  it('shows every page when there are few', () => {
    expect(getPageItems(1, 3)).toEqual([1, 2, 3])
  })

  it('collapses distant pages into gaps around the current page', () => {
    expect(getPageItems(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10])
    expect(getPageItems(1, 10)).toEqual([1, 2, 'gap', 10])
    expect(getPageItems(10, 10)).toEqual([1, 'gap', 9, 10])
  })
})

describe('PropertiesPagination', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(
      <PropertiesPagination page={1} totalPages={1} onPageChange={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('marks the current page and navigates with the buttons', () => {
    const onPageChange = vi.fn()
    render(
      <PropertiesPagination
        page={2}
        totalPages={4}
        onPageChange={onPageChange}
      />
    )

    expect(screen.getByRole('button', { name: 'Trang 2' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trước' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trang 4' }))

    expect(onPageChange.mock.calls.map(call => call[0])).toEqual([3, 1, 4])
  })

  it('disables Trước on the first page and Sau on the last', () => {
    const { rerender } = render(
      <PropertiesPagination page={1} totalPages={3} onPageChange={vi.fn()} />
    )
    expect(screen.getByRole('button', { name: 'Trước' })).toBeDisabled()

    rerender(
      <PropertiesPagination page={3} totalPages={3} onPageChange={vi.fn()} />
    )
    expect(screen.getByRole('button', { name: 'Sau' })).toBeDisabled()
  })
})
