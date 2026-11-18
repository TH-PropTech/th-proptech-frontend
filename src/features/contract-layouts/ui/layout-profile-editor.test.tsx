import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LayoutProfileEditor } from './layout-profile-editor'

const mocks = vi.hoisted(() => ({
  preview: vi.fn(),
  save: vi.fn(),
  publish: vi.fn(),
}))

vi.mock('../api/contract-layouts-api', () => ({
  previewContractLayout: mocks.preview,
  saveContractLayoutDraft: mocks.save,
  publishContractLayout: mocks.publish,
}))

const profile = {
  profileKey: 'default',
  version: 1,
  status: 'draft' as const,
  legalProfile: 'PRIVATE_CIVIL_APARTMENT_LEASE' as const,
  blocks: [
    { blockId: 'PARTIES', order: 1, title: 'Parties', visible: true },
    { blockId: 'SIGNATURES', order: 2, title: 'Signatures', visible: true },
  ],
  supplementaryClauses: [],
}

describe('LayoutProfileEditor', () => {
  it('does not allow hiding a mandatory block and calls preview endpoint', async () => {
    mocks.preview.mockResolvedValue(profile)
    render(
      <LayoutProfileEditor profileKey="default" initialProfile={profile} />
    )

    const requiredSwitch = screen.getByRole('switch', {
      name: 'Hiển thị Signatures',
    })
    expect(requiredSwitch).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /Xem trước/i }))

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledWith('default'))
  })

  it('publishes only after the edited draft is saved, using draftRevision', async () => {
    const draft = {
      ...profile,
      blocks: [
        { blockId: 'HEADER', order: 0, title: 'Header', visible: true },
        ...profile.blocks,
      ],
      draftRevision: 3,
    }
    mocks.save.mockResolvedValue({ ...draft, draftRevision: 4 })
    mocks.publish.mockResolvedValue({ ...draft, version: 2 })
    render(<LayoutProfileEditor profileKey="default" initialProfile={draft} />)

    const publish = screen.getByRole('button', { name: /Phát hành/ })
    expect(publish).not.toBeDisabled()

    fireEvent.click(screen.getByRole('switch', { name: 'Hiển thị Header' }))
    expect(publish).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /Lưu nháp/ }))
    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        'default',
        expect.objectContaining({ expectedRevision: 3 })
      )
    )
    await waitFor(() => expect(publish).not.toBeDisabled())

    fireEvent.click(publish)
    await waitFor(() => expect(mocks.publish).toHaveBeenCalledWith('default'))
    expect(await screen.findByText(/Đã phát hành bố cục v2/)).toBeTruthy()
  })
})
