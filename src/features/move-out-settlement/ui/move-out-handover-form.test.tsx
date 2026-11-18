import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { MoveOutHandoverForm } from './move-out-handover-form'

const renderForm = (moveInHandedOverAt?: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MoveOutHandoverForm
        busy={false}
        moveInHandedOverAt={moveInHandedOverAt}
        onSubmit={vi.fn()}
      />
    </QueryClientProvider>
  )

const dateInput = (): HTMLInputElement =>
  screen.getByLabelText('Thời gian trả nhà') as HTMLInputElement

describe('MoveOutHandoverForm handed-back date', () => {
  it('limits the date from the move-in day to the end of today', () => {
    renderForm('2030-01-10T03:00:00.000Z')
    const local = new Date('2030-01-10T03:00:00.000Z')
    const pad = (n: number): string => String(n).padStart(2, '0')
    expect(dateInput().min).toBe(
      `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}T00:00`
    )
    expect(dateInput().max).toMatch(/T23:59$/)
  })

  it('has no lower bound when the move-in time is unknown', () => {
    renderForm()
    expect(dateInput().min).toBe('')
  })
})
