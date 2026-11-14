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
import { ApiClientError } from '@/shared/api/api-client'
import type { ListingEditRequest } from '../api/listing-edit-requests-api'
import { ListingEditRequestDialog } from './listing-edit-request-dialog'
import { StaffListingEditRequestsView } from './staff-listing-edit-requests-view'

const api = vi.hoisted(() => ({
  createListingEditRequest: vi.fn(),
  listMyListingEditRequests: vi.fn(),
  listListingEditRequestQueue: vi.fn(),
  resolveListingEditRequest: vi.fn(),
}))
vi.mock('../api/listing-edit-requests-api', () => api)

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('@/shared/ui/app-toast', () => ({ appToast: toast }))

function request(
  overrides: Partial<ListingEditRequest> = {}
): ListingEditRequest {
  return {
    _id: 'req-1',
    apartmentId: 'apt-1',
    apartmentTitle: 'Căn hộ A',
    landlordId: 'u-1',
    note: 'Đổi giá thuê',
    status: 'open',
    resolvedBy: null,
    staffNote: null,
    resolvedAt: null,
    createdAt: '2026-11-14T00:00:00.000Z',
    updatedAt: '2026-11-14T00:00:00.000Z',
    ...overrides,
  }
}

function renderWithClient(ui: ReactElement): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  api.listMyListingEditRequests.mockResolvedValue([])
})
afterEach(cleanup)

describe('ListingEditRequestDialog', () => {
  const open = (): void => {
    fireEvent.click(
      screen.getByRole('button', { name: 'Gửi yêu cầu chỉnh sửa' })
    )
  }

  it('sends the trimmed note for the listing', async () => {
    api.createListingEditRequest.mockResolvedValue(request())
    renderWithClient(
      <ListingEditRequestDialog apartmentId="apt-1" apartmentTitle="Căn hộ A" />
    )
    open()
    fireEvent.change(await screen.findByLabelText('Nội dung cần chỉnh sửa'), {
      target: { value: '  Đổi giá thuê  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))

    await waitFor(() =>
      expect(api.createListingEditRequest).toHaveBeenCalledWith({
        apartmentId: 'apt-1',
        note: 'Đổi giá thuê',
      })
    )
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('blocks an empty note without calling the API', async () => {
    renderWithClient(
      <ListingEditRequestDialog apartmentId="apt-1" apartmentTitle="Căn hộ A" />
    )
    open()
    fireEvent.click(await screen.findByRole('button', { name: 'Gửi yêu cầu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vui lòng mô tả nội dung cần chỉnh sửa.'
    )
    expect(api.createListingEditRequest).not.toHaveBeenCalled()
  })

  it('shows the pending request instead of the form', async () => {
    api.listMyListingEditRequests.mockResolvedValue([request()])
    renderWithClient(
      <ListingEditRequestDialog apartmentId="apt-1" apartmentTitle="Căn hộ A" />
    )
    open()
    expect(await screen.findByTestId('open-request')).toHaveTextContent(
      'Đổi giá thuê'
    )
    expect(screen.queryByLabelText('Nội dung cần chỉnh sửa')).toBeNull()
  })

  it('maps a duplicate open request to a Vietnamese message', async () => {
    api.createListingEditRequest.mockRejectedValue(
      new ApiClientError('conflict', 409, {
        code: 'HTTP_409',
        message: 'LISTING_EDIT_REQUEST_OPEN_EXISTS',
      })
    )
    renderWithClient(
      <ListingEditRequestDialog apartmentId="apt-1" apartmentTitle="Căn hộ A" />
    )
    open()
    fireEvent.change(await screen.findByLabelText('Nội dung cần chỉnh sửa'), {
      target: { value: 'x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'đã có yêu cầu chỉnh sửa đang chờ'
    )
  })
})

describe('StaffListingEditRequestsView', () => {
  it('lists open requests and resolves one with a note', async () => {
    api.listListingEditRequestQueue.mockResolvedValue({
      items: [request()],
      total: 1,
      page: 1,
      limit: 20,
    })
    api.resolveListingEditRequest.mockResolvedValue(request({ status: 'done' }))
    renderWithClient(<StaffListingEditRequestsView />)

    expect(await screen.findByText('Căn hộ A')).toBeInTheDocument()
    expect(api.listListingEditRequestQueue).toHaveBeenCalledWith({
      status: 'open',
      page: 1,
      limit: 20,
    })

    fireEvent.change(screen.getByLabelText('Ghi chú gửi chủ nhà'), {
      target: { value: ' Đã cập nhật ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Đã chỉnh sửa' }))

    await waitFor(() =>
      expect(api.resolveListingEditRequest).toHaveBeenCalledWith('req-1', {
        resolution: 'done',
        staffNote: 'Đã cập nhật',
      })
    )
  })

  it('switches status tab and shows the empty state', async () => {
    api.listListingEditRequestQueue.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    })
    renderWithClient(<StaffListingEditRequestsView />)
    fireEvent.click(screen.getByRole('tab', { name: 'Đã từ chối' }))
    await waitFor(() =>
      expect(api.listListingEditRequestQueue).toHaveBeenLastCalledWith({
        status: 'declined',
        page: 1,
        limit: 20,
      })
    )
    expect(await screen.findByText('Không có yêu cầu nào.')).toBeInTheDocument()
  })
})
