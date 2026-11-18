import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KycRequiredDialog } from './kyc-required-dialog'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

describe('KycRequiredDialog', () => {
  beforeEach(() => push.mockClear())

  it('stays hidden when the viewer is not blocked by eKYC', () => {
    render(<KycRequiredDialog reasonCode="WRONG_STATE" />)
    expect(screen.queryByTestId('kyc-required-dialog')).toBeNull()
  })

  it('opens when the viewer has not verified eKYC and sends them to verify', () => {
    render(<KycRequiredDialog reasonCode="KYC_NOT_VERIFIED" />)
    expect(screen.getByTestId('kyc-required-dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('kyc-required-verify'))
    expect(push).toHaveBeenCalledWith('/profile?kyc=true')
  })

  it('closes for now without leaving the page', () => {
    render(<KycRequiredDialog reasonCode="KYC_NOT_VERIFIED" />)
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }))
    expect(screen.queryByTestId('kyc-required-dialog')).toBeNull()
    expect(push).not.toHaveBeenCalled()
  })
})
