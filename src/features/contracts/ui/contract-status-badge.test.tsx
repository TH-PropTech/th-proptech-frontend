import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ContractStatusBadge } from './contract-status-badge'

describe('ContractStatusBadge', () => {
  it('renders nothing when status is null or undefined', () => {
    const { container } = render(<ContractStatusBadge status={null} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders Vietnamese label and semantic tone classes', () => {
    render(<ContractStatusBadge status="active" />)
    const active = screen.getByText('Đang hiệu lực')
    expect(active.className).toContain('bg-success-soft')
    expect(active.className).toContain('text-success-strong')
    expect(active.className).toContain('whitespace-nowrap')
  })

  it('uses warning-strong on warning-soft for awaiting-signature', () => {
    render(<ContractStatusBadge status="awaiting-signature" />)
    const badge = screen.getByText('Chờ ký hợp đồng')
    expect(badge.className).toContain('bg-warning-soft')
    expect(badge.className).toContain('text-warning-strong')
  })

  it('uses neutral-muted for terminated and cancelled', () => {
    render(<ContractStatusBadge status="terminated" />)
    const badge = screen.getByText('Đã chấm dứt')
    expect(badge.className).toContain('bg-surface-muted')
    expect(badge.className).toContain('text-muted')
  })

  it('humanizes unknown status without leaking raw UPPER_SNAKE code', () => {
    render(<ContractStatusBadge status="SOME_NEW_STATUS" />)
    expect(screen.getByText('Some new status')).toBeInTheDocument()
  })
})
