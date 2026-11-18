import { apiClient } from '@/shared/api'

export type ContractLayoutBlock = {
  blockId: string
  order: number
  title: string
  visible: boolean
}

export type ContractLayoutProfile = {
  profileKey: string
  version: number
  draftRevision?: number
  status: 'draft' | 'published' | 'archived'
  legalProfile:
    | 'PRIVATE_CIVIL_APARTMENT_LEASE'
    | 'REAL_ESTATE_BUSINESS_STANDARD'
  templateKey?: string | null
  blocks: ContractLayoutBlock[]
  supplementaryClauses: Array<{
    id: string
    title: string
    content: string
    enabled: boolean
  }>
}

export type ContractLayoutDraftInput = Pick<
  ContractLayoutProfile,
  'legalProfile' | 'templateKey' | 'blocks' | 'supplementaryClauses'
> & { expectedRevision: number }

export async function previewContractLayout(
  profileKey: string
): Promise<ContractLayoutProfile> {
  return apiClient.post<ContractLayoutProfile>(
    `/contract-layouts/admin/${encodeURIComponent(profileKey)}/preview`,
    {}
  )
}

export async function saveContractLayoutDraft(
  profileKey: string,
  input: ContractLayoutDraftInput
): Promise<ContractLayoutProfile> {
  return apiClient.post<ContractLayoutProfile>(
    `/contract-layouts/admin/${encodeURIComponent(profileKey)}/draft`,
    input
  )
}

/** Phát hành bản nháp đã lưu thành phiên bản mới; hợp đồng đã khóa giữ nguyên bố cục cũ. */
export async function publishContractLayout(
  profileKey: string,
  reason?: string
): Promise<ContractLayoutProfile> {
  return apiClient.post<ContractLayoutProfile>(
    `/contract-layouts/admin/${encodeURIComponent(profileKey)}/publish`,
    reason ? { reason } : {}
  )
}
