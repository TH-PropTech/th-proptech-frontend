import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as contracts from '@/features/contracts'
import { ActiveTemplateTab } from './active-template-tab'

vi.mock('@/features/contracts', async importOriginal => ({
  ...(await importOriginal<typeof import('@/features/contracts')>()),
  getPublishedContractTemplate: vi.fn(),
  getContractTemplateAudits: vi.fn(),
  publishContractTemplateRelease: vi.fn(),
  getContractTemplateSamplePdf: vi.fn().mockResolvedValue(new Blob(['%PDF-'])),
}))

URL.createObjectURL = vi.fn(() => 'blob:sample')
URL.revokeObjectURL = vi.fn()

const template = {
  templateKey: 'VN_INDIVIDUAL_RESIDENTIAL_LEASE',
  version: 7,
  status: 'published' as const,
  legalProfile: 'PRIVATE_CIVIL_APARTMENT_LEASE' as const,
  clauses: [],
  schemaVersion: 1,
  reviewReference: 'PROP-321-LEGAL-DRAFT-PENDING-COUNSEL-REVIEW',
  annexDefinitions: [
    {
      id: 'HANDOVER_RECORD',
      title: 'Phụ lục 1: Biên bản bàn giao',
      required: true,
    },
  ],
  allowedVariables: [],
  addenda: [],
  citationIds: [],
  contentHash: 'h',
  publishedAt: '2026-10-01T00:00:00.000Z',
}

describe('ActiveTemplateTab', () => {
  afterEach(cleanup)

  it('shows the active version, annexes, audits and the counsel warning', async () => {
    vi.mocked(contracts.getPublishedContractTemplate).mockResolvedValue(
      template
    )
    vi.mocked(contracts.getContractTemplateAudits).mockResolvedValue([
      {
        _id: 'a1',
        templateKey: template.templateKey,
        version: 7,
        action: 'PUBLISHED',
        actorId: 'admin',
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ])

    render(<ActiveTemplateTab />)

    expect(await screen.findByText('v7')).toBeTruthy()
    expect(screen.getByText('Đang áp dụng')).toBeTruthy()
    expect(screen.getByTestId('counsel-warning')).toBeTruthy()
    expect(screen.getByText('Phụ lục 1: Biên bản bàn giao')).toBeTruthy()
    expect(screen.getByTestId('audit-list').textContent).toContain('PUBLISHED')
  })

  it('shows an error when the template cannot be loaded', async () => {
    vi.mocked(contracts.getPublishedContractTemplate).mockRejectedValue(
      new Error('boom')
    )
    vi.mocked(contracts.getContractTemplateAudits).mockResolvedValue([])

    render(<ActiveTemplateTab />)

    expect((await screen.findByRole('alert')).textContent).toBe('boom')
  })

  it('lists clauses, locks protected ones and publishes an edited clause', async () => {
    const withClauses = {
      ...template,
      allowedVariables: ['tenant'],
      clauses: [
        {
          number: 1,
          heading: 'Các bên',
          content: 'Bên thuê: {{tenant}}',
          contentHash: 'c1',
          citationIds: [],
          protected: true,
        },
        {
          number: 2,
          heading: 'Giá thuê',
          content: 'Giá thuê theo thỏa thuận.',
          contentHash: 'c2',
          citationIds: [],
          protected: false,
        },
      ],
    }
    vi.mocked(contracts.getPublishedContractTemplate).mockResolvedValue(
      withClauses
    )
    vi.mocked(contracts.getContractTemplateAudits).mockResolvedValue([])
    vi.mocked(contracts.publishContractTemplateRelease).mockResolvedValue({
      ...withClauses,
      version: 8,
    })

    render(<ActiveTemplateTab />)
    await screen.findByTestId('clause-list')
    fireEvent.click(screen.getByText('Chỉnh sửa'))

    expect(screen.queryByLabelText(/Nội dung điều 1/)).toBeNull()
    fireEvent.change(screen.getByLabelText(/Nội dung điều 2/), {
      target: { value: 'Giá thuê 10 triệu.' },
    })
    const publish = screen.getByRole('button', {
      name: /Phát hành phiên bản mới/,
    })
    expect((publish as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(/Tham chiếu rà soát/), {
      target: { value: 'Luật sư A' },
    })
    fireEvent.click(publish)

    await waitFor(() =>
      expect(contracts.publishContractTemplateRelease).toHaveBeenCalledTimes(1)
    )
    expect(await screen.findByText(/Đã phát hành v8/)).toBeTruthy()
  })

  it('embeds the sample PDF of the active version', async () => {
    vi.mocked(contracts.getPublishedContractTemplate).mockResolvedValue(
      template
    )
    vi.mocked(contracts.getContractTemplateAudits).mockResolvedValue([])

    render(<ActiveTemplateTab />)

    const frame = await screen.findByTitle('PDF mẫu hợp đồng v7')
    expect(frame.getAttribute('src')).toContain('blob:sample')
    expect(contracts.getContractTemplateSamplePdf).toHaveBeenCalledWith(
      template.templateKey,
      7
    )
  })

  it('hides the edit button when every clause is a protected legal clause', async () => {
    vi.mocked(contracts.getPublishedContractTemplate).mockResolvedValue({
      ...template,
      clauses: [
        {
          number: 1,
          heading: 'Các bên',
          content: 'Bên thuê',
          contentHash: 'c1',
          citationIds: [],
          protected: true,
        },
      ],
    })
    vi.mocked(contracts.getContractTemplateAudits).mockResolvedValue([])

    render(<ActiveTemplateTab />)

    expect(await screen.findByTestId('clauses-locked-note')).toBeTruthy()
    expect(screen.queryByText('Chỉnh sửa')).toBeNull()
  })
})
