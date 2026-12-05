import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { IntegrityLayersResult } from './integrity-layers-result'

const layer = (status: string, reason: string | null = null) => ({
  status,
  hash: null,
  reason,
})

const signature = (index: number, valid: boolean) => ({
  index,
  signerSerial: `0${index}`,
  signerSubjectCN: `Signer ${index}`,
  signingTime: null,
  valid,
})

describe('IntegrityLayersResult', () => {
  it('shows each layer separately and the overall mismatch verdict', () => {
    render(
      <IntegrityLayersResult
        result={{
          verificationStatus: 'invalid',
          layers: {
            offChain: layer('mismatch', 'SEMANTIC_HASH_MISMATCH'),
            artifact: layer('valid'),
            onChain: layer('valid'),
          },
          signatureIntegrity: 'valid',
          padesSignatures: [signature(0, true), signature(1, true)],
        }}
      />
    )
    expect(screen.getByTestId('integrity-layer-offChain')).toHaveTextContent(
      'Không khớp'
    )
    expect(screen.getByTestId('integrity-layer-artifact')).toHaveTextContent(
      'Khớp'
    )
    expect(
      screen.getByTestId('integrity-layer-artifact')
    ).not.toHaveTextContent('Không khớp')
    expect(screen.getByTestId('integrity-layer-onChain')).toHaveTextContent(
      'Khớp'
    )
    expect(screen.getByTestId('integrity-overall')).toHaveTextContent(
      'Phát hiện sai lệch'
    )
    expect(screen.getByTestId('integrity-signatures')).toHaveTextContent(
      '2 chữ ký hợp lệ'
    )
    expect(screen.getByText('SEMANTIC_HASH_MISMATCH')).toBeInTheDocument()
  })

  it('never shows not-available or unavailable as valid', () => {
    render(
      <IntegrityLayersResult
        result={{
          verificationStatus: 'unavailable',
          layers: {
            offChain: layer('valid'),
            artifact: layer('unavailable'),
            onChain: layer('future-state'),
          },
          signatureIntegrity: 'not-available',
          padesSignatures: [],
        }}
      />
    )
    expect(screen.getByTestId('integrity-layer-artifact')).toHaveTextContent(
      'Không kiểm tra được'
    )
    expect(screen.getByTestId('integrity-layer-onChain')).toHaveTextContent(
      'Không kiểm tra được'
    )
    expect(screen.getByTestId('integrity-signatures')).toHaveTextContent(
      'Không kiểm tra được (chưa có bản ký số)'
    )
    expect(screen.getByTestId('integrity-overall')).toHaveTextContent(
      'Không kiểm tra được'
    )
  })

  it('reports an invalid signature with the valid count out of the total', () => {
    render(
      <IntegrityLayersResult
        result={{
          verificationStatus: 'invalid',
          signatureIntegrity: 'invalid',
          padesSignatures: [signature(0, true), signature(1, false)],
        }}
      />
    )
    expect(screen.getByTestId('integrity-signatures')).toHaveTextContent(
      'Không hợp lệ (1/2 chữ ký hợp lệ)'
    )
  })

  it('treats a missing signature result as not checked', () => {
    render(<IntegrityLayersResult result={{ verificationStatus: 'valid' }} />)
    expect(screen.getByTestId('integrity-signatures')).toHaveTextContent(
      'Không kiểm tra được'
    )
    expect(screen.getByTestId('integrity-layer-offChain')).toHaveTextContent(
      'Không kiểm tra được'
    )
  })
})
