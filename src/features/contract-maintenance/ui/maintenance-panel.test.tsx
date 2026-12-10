import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MaintenanceRequest } from '../api/maintenance-api'
import {
  MaintenancePanel,
  type MaintenancePanelProps,
} from './maintenance-panel'

const api = vi.hoisted(() => ({
  getMaintenanceRequests: vi.fn(),
  createMaintenanceRequest: vi.fn(),
  resolveMaintenanceRequest: vi.fn(),
}))
vi.mock('../api/maintenance-api', () => api)
vi.mock('@/shared/api', () => ({
  uploadImages: vi.fn(),
  readApiErrorCode: () => null,
}))

const pending: MaintenanceRequest = {
  id: 'm1',
  description: 'Vòi nước bồn rửa bị rỉ',
  images: [],
  status: 'pending',
  resolutionNote: null,
  createdAt: '2026-12-01T03:00:00.000Z',
  resolvedAt: null,
}

function renderPanel(props: Partial<MaintenancePanelProps> = {}): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const ui: ReactElement = (
    <QueryClientProvider client={client}>
      <MaintenancePanel
        contractId="c1"
        role="tenant"
        contractActive
        {...props}
      />
    </QueryClientProvider>
  )
  render(ui)
}

describe('MaintenancePanel', () => {
  beforeEach(() => {
    api.getMaintenanceRequests.mockResolvedValue([pending])
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('khách thuê gửi mô tả hợp lệ', async () => {
    api.createMaintenanceRequest.mockResolvedValue(pending)
    renderPanel()
    const submit = screen.getByRole('button', { name: 'Gửi yêu cầu' })
    expect(submit).toHaveProperty('disabled', true)

    fireEvent.change(screen.getByLabelText('Mô tả sự cố'), {
      target: { value: 'Điều hòa phòng ngủ không lạnh' },
    })
    fireEvent.click(submit)

    await waitFor(() =>
      expect(api.createMaintenanceRequest).toHaveBeenCalledWith('c1', {
        description: 'Điều hòa phòng ngủ không lạnh',
        images: [],
      })
    )
  })

  it('hợp đồng chưa hiệu lực: không hiện form gửi', async () => {
    renderPanel({ contractActive: false })
    await screen.findByText('Vòi nước bồn rửa bị rỉ')
    expect(screen.queryByTestId('maintenance-form')).toBeNull()
  })

  it('chủ nhà thấy nút Đã xử lý và gọi resolve', async () => {
    api.resolveMaintenanceRequest.mockResolvedValue({
      ...pending,
      status: 'resolved',
    })
    renderPanel({ role: 'landlord' })
    expect(screen.queryByTestId('maintenance-form')).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: 'Đã xử lý' }))
    await waitFor(() =>
      expect(api.resolveMaintenanceRequest).toHaveBeenCalledWith('c1', 'm1')
    )
  })

  it('renders a styled upload button instead of a visible native file input', async () => {
    renderPanel()
    const uploadButton = await screen.findByRole('button', {
      name: /Thêm ảnh/i,
    })
    expect(uploadButton).toBeInTheDocument()
    const fileInput = screen.getByLabelText(/Ảnh hiện trạng/i)
    expect(fileInput).toHaveClass('sr-only')
  })
})
