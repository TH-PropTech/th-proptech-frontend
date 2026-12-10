import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import * as React from 'react'
import { BilateralSigningTimeline } from './bilateral-signing-timeline'

describe('BilateralSigningTimeline', () => {
  const tenantBase = {
    name: 'Nguyễn Văn Thuê',
    hasSigned: false,
    signedAt: null,
    signatureHash: null,
    maskedCccd: '079******123',
  }

  const landlordBase = {
    name: 'Trần Thị Chủ Nhà',
    hasSigned: false,
    signedAt: null,
    signatureHash: null,
    maskedCccd: '080******456',
  }

  it('renders neither signed state (0/2) correctly', () => {
    render(
      <BilateralSigningTimeline tenant={tenantBase} landlord={landlordBase} />
    )

    expect(screen.getByTestId('bilateral-signing-timeline')).toBeDefined()
    expect(
      screen.getByText('Tiến trình ký số song phương VNPT SmartCA')
    ).toBeDefined()
    expect(screen.getByText('Chưa ký (0/2)')).toBeDefined()
    expect(screen.getByTestId('tenant-signed-badge').textContent).toBe(
      'Chưa ký'
    )
    expect(screen.getByTestId('landlord-signed-badge').textContent).toBe(
      'Chưa ký'
    )
  })

  it('renders partial signed state (1/2) when only tenant signed', () => {
    render(
      <BilateralSigningTimeline
        tenant={{
          ...tenantBase,
          hasSigned: true,
          signedAt: '2026-09-18T10:30:00.000Z',
          signatureHash: '0xabc1234567890abcdef1234567890abcdef1234567890',
        }}
        landlord={landlordBase}
      />
    )

    expect(screen.getByText('Chờ đối ứng (1/2)')).toBeDefined()
    expect(screen.getByTestId('tenant-signed-badge').textContent).toBe(
      'Đã ký số'
    )
    expect(screen.getByTestId('landlord-signed-badge').textContent).toBe(
      'Chưa ký'
    )
    expect(screen.getByText(/0xabc123/)).toBeDefined()
  })

  it('renders both signed state (2/2) when both have signed', () => {
    render(
      <BilateralSigningTimeline
        tenant={{
          ...tenantBase,
          hasSigned: true,
          signedAt: '2026-09-18T10:30:00.000Z',
          signatureHash: '0xabc1234567890abcdef1234567890abcdef1234567890',
        }}
        landlord={{
          ...landlordBase,
          hasSigned: true,
          signedAt: '2026-09-18T11:00:00.000Z',
          signatureHash: '0xdef9876543210fedcba9876543210fedcba9876543210',
        }}
      />
    )

    expect(screen.getByText('Đã ký song phương (2/2)')).toBeDefined()
    expect(screen.getByTestId('tenant-signed-badge').textContent).toBe(
      'Đã ký số'
    )
    expect(screen.getByTestId('landlord-signed-badge').textContent).toBe(
      'Đã ký số'
    )
    expect(
      screen.getByText(/Hợp đồng đã hoàn tất ký số song phương pháp lý/i)
    ).toBeDefined()
  })

  it('renders signing action button for eligible tenant and triggers onSignClick', () => {
    const onSignMock = vi.fn()
    render(
      <BilateralSigningTimeline
        tenant={tenantBase}
        landlord={landlordBase}
        userRole="tenant"
        isEligibleToSign={true}
        onSignClick={onSignMock}
      />
    )

    const signBtn = screen.getByTestId('tenant-sign-now-btn')
    expect(signBtn).toBeDefined()
    expect(screen.getByText('Ký số VNPT SmartCA ngay')).toBeDefined()
    fireEvent.click(signBtn)
    expect(onSignMock).toHaveBeenCalledTimes(1)
  })

  it('renders signing action button for eligible landlord and triggers onSignClick', () => {
    const onSignMock = vi.fn()
    render(
      <BilateralSigningTimeline
        tenant={tenantBase}
        landlord={landlordBase}
        userRole="landlord"
        isEligibleToSign={true}
        onSignClick={onSignMock}
      />
    )

    const signBtn = screen.getByTestId('landlord-sign-now-btn')
    expect(signBtn).toBeDefined()
    fireEvent.click(signBtn)
    expect(onSignMock).toHaveBeenCalledTimes(1)
  })

  it('handles edge cases with null or empty optional strings gracefully', () => {
    render(
      <BilateralSigningTimeline
        tenant={{
          name: 'Anonymous Tenant',
          hasSigned: true,
          signedAt: null,
          signatureHash: null,
          maskedCccd: null,
        }}
        landlord={{
          name: 'Anonymous Landlord',
          hasSigned: false,
          signedAt: null,
          signatureHash: null,
          maskedCccd: null,
        }}
      />
    )

    expect(screen.getByTestId('bilateral-signing-timeline')).toBeDefined()
  })

  // ---------------------------------------------------------------------------
  // isActiveStep visual state tests
  // ---------------------------------------------------------------------------
  describe('isActiveStep prop', () => {
    it('adds no ring or dimming when isActiveStep=true', () => {
      render(
        <BilateralSigningTimeline
          tenant={tenantBase}
          landlord={landlordBase}
          isActiveStep={true}
        />
      )
      const wrapper = screen.getByTestId('bilateral-signing-timeline-wrapper')
      expect(wrapper.className).not.toContain('ring-2')
      expect(wrapper.className).not.toContain('opacity-50')
    })

    it('adds opacity-50 and pointer-events-none when isActiveStep=false', () => {
      render(
        <BilateralSigningTimeline
          tenant={tenantBase}
          landlord={landlordBase}
          isActiveStep={false}
        />
      )
      const wrapper = screen.getByTestId('bilateral-signing-timeline-wrapper')
      expect(wrapper.className).toContain('opacity-50')
      expect(wrapper.className).toContain('pointer-events-none')
    })

    it('adds no extra class when isActiveStep is undefined', () => {
      render(
        <BilateralSigningTimeline tenant={tenantBase} landlord={landlordBase} />
      )
      const wrapper = screen.getByTestId('bilateral-signing-timeline-wrapper')
      expect(wrapper.className).not.toContain('ring-2')
      expect(wrapper.className).not.toContain('opacity-50')
      expect(wrapper.className).not.toContain('pointer-events-none')
    })
  })
  it('uses Vietnamese-only role names and keeps status badges on one line', () => {
    render(
      <BilateralSigningTimeline tenant={tenantBase} landlord={landlordBase} />
    )

    expect(screen.queryByText(/(Tenant)|(Landlord)/)).toBeNull()
    expect(screen.getByTestId('tenant-signed-badge')).toHaveClass(
      'whitespace-nowrap'
    )
    expect(screen.getByTestId('signing-status-badge')).toHaveClass(
      'whitespace-nowrap'
    )
  })
  it('has no highlight ring when it is the active step', () => {
    render(
      <BilateralSigningTimeline
        tenant={tenantBase}
        landlord={landlordBase}
        isActiveStep
      />
    )

    expect(
      screen.getByTestId('bilateral-signing-timeline-wrapper')
    ).not.toHaveClass('ring-2')
    expect(screen.getByTestId('bilateral-signing-timeline')).toHaveClass(
      'border-[var(--border)]'
    )
  })

  it('labels a dev-test signature and never shows blank dashes for it', () => {
    render(
      <BilateralSigningTimeline
        tenant={{
          ...tenantBase,
          hasSigned: true,
          signedAt: '2026-10-11T04:00:00.000Z',
          provider: 'dev-test',
        }}
        landlord={landlordBase}
      />
    )

    expect(screen.getByTestId('signing-method-label')).toHaveTextContent(
      'Ký thử nghiệm (dev)'
    )
    expect(
      screen.getByText('Không áp dụng (ký thử nghiệm)')
    ).toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
  })

  it('shows valid digital signature label for a SmartCA signature and a fallback when the time is missing', () => {
    render(
      <BilateralSigningTimeline
        tenant={{
          ...tenantBase,
          hasSigned: true,
          signedAt: null,
          signatureHash: 'a'.repeat(64),
          provider: 'smartca',
          certificateSerial: 'SERIAL-001',
          providerTransactionId: 'contract-123-tenant-abcdef0123456789',
        }}
        landlord={landlordBase}
      />
    )

    expect(screen.getByTestId('signing-method-label')).toHaveTextContent(
      'VNPT SmartCA'
    )
    expect(screen.getByText('Chữ ký số hợp lệ')).toBeInTheDocument()
    expect(screen.queryByText('SERIAL-001')).not.toBeInTheDocument()
    expect(screen.getByText('Đã ghi nhận')).toBeInTheDocument()
  })
})
