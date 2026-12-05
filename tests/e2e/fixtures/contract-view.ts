/** Dựng view hợp đồng giả cho các spec e2e mock backend (dùng chung). */

export const CONTRACT_ID = 'contract-1'
export const TENANT_ID = 'tenant-1'
export const LANDLORD_ID = 'landlord-1'
export const AGREEMENT_ID = 'agreement-1'

export interface ContractDepositView {
  agreementId: string | null
  agreementCode?: string | null
  amount: number
  currency?: string
  status: 'draft' | 'pending' | 'paid' | 'transferred'
  consentGiven?: boolean
  contentRevision?: number | null
  contentHash?: string | null
  paidAt: string | null
  txHash: string | null
}

export interface FlowAction {
  action: string
  actorRole: 'tenant' | 'landlord' | 'staff'
  enabled: boolean
  reasonCode: string | null
  stage: string
}

export interface FlowStage {
  key: string
  status: 'done' | 'active' | 'upcoming' | 'blocked' | 'skipped'
  blockers: unknown[]
  completedAt: string | null
}

/** Trạng thái view hợp đồng tối giản nhưng đủ field để render workspace & step move-in. */
export function buildContractView(overrides: {
  depositStatus: ContractDepositView['status']
  consentGiven: boolean
  depositPaidAt?: string | null
  depositTxHash?: string | null
  contractStatus: string
  tenantSigned: boolean
  landlordSigned: boolean
  ledgerStatus: string
  ledgerTxHash: string | null
  stages: FlowStage[]
  activeStage: string
  nextActions: FlowAction[]
  settlement?: Record<string, unknown> | null
}) {
  return {
    contract: {
      id: CONTRACT_ID,
      code: 'HD-2030-001',
      status: overrides.contractStatus,
      property: {
        id: 'prop-1',
        title: 'Căn hộ Sunrise City',
        address: '23 Nguyễn Hữu Thọ, Q7',
        area: 70,
        furniture: 'Đầy đủ',
        value: 20000000,
      },
      commercial: {
        monthlyRent: 10000000,
        deposit: 20000000,
        paymentDay: 5,
        latePenaltyRate: 0.05,
        terminationNoticeDays: 30,
      },
      startDate: '2030-02-01T00:00:00Z',
      endDate: '2031-02-01T00:00:00Z',
      executionMethod: 'POC_ECONSENT',
      notarizationStatus: 'not-requested',
      executionPolicy: {
        policyId: 'policy-deposit-first',
        version: 1,
        strategy: 'DEPOSIT_FIRST' as const,
        depositConfirmed: overrides.depositStatus === 'paid',
        activationReady: false,
        nextAction: 'Hoàn tất đặt cọc trước khi ký hợp đồng.',
      },
    },
    document: {
      mode: 'locked' as const,
      revision: 1,
      lockedAt: '2030-01-15T00:00:00Z',
      lockedHash: '0xlockedhash',
      hashSchemaVersion: 1,
      legalProfile: null,
      templateVersion: '1.0',
      sections: [
        {
          id: 'sec-1',
          number: 1,
          title: 'Đối tượng hợp đồng',
          content: 'Bên A cho Bên B thuê căn hộ Sunrise City.',
          protected: true,
          hash: 'h-1',
        },
      ],
      annexes: [],
      integrity: 'valid' as const,
    },
    parties: {
      tenant: {
        id: TENANT_ID,
        name: 'Trần Văn Thuê',
        role: 'tenant' as const,
        maskedCccd: '079***111',
        address: 'Hà Nội',
        kycStatus: 'verified' as const,
        hasSigned: overrides.tenantSigned,
      },
      landlord: {
        id: LANDLORD_ID,
        name: 'Lê Thị Chủ',
        role: 'landlord' as const,
        maskedCccd: '079***222',
        address: 'TP.HCM',
        kycStatus: 'verified' as const,
        hasSigned: overrides.landlordSigned,
      },
    },
    deposit: {
      agreementId: AGREEMENT_ID,
      agreementCode: 'DA-1',
      amount: 20000000,
      currency: 'VND',
      status: overrides.depositStatus,
      consentGiven: overrides.consentGiven,
      contentRevision: 1,
      contentHash: 'deposit-hash-1',
      paidAt: overrides.depositPaidAt ?? null,
      txHash: overrides.depositTxHash ?? null,
    } satisfies ContractDepositView,
    actions: {
      canPayDeposit: overrides.depositStatus === 'pending',
      paymentReasonCode: null,
      signingEligibility: {
        eligible: false,
        reasonCode: 'DEPOSIT_REQUIRED',
        message: null,
      },
      canDownloadArtifact: true,
      artifactReasonCode: null,
      canEditContent: false,
      canLockContent: false,
    },
    ledger: {
      networkMode: 'simulation' as const,
      status: overrides.ledgerStatus,
      txHash: overrides.ledgerTxHash,
      blockNumber: null,
      verifiedAt: overrides.ledgerTxHash ? '2030-02-05T00:00:00Z' : null,
      onChainValid: overrides.ledgerTxHash ? true : null,
    },
    flow: {
      version: 1,
      strategy: 'DEPOSIT_FIRST' as const,
      stages: overrides.stages,
      activeStage: overrides.activeStage,
      nextActions: overrides.nextActions,
    },
    settlement: overrides.settlement ?? null,
  }
}

export function stage(key: string, status: FlowStage['status']): FlowStage {
  return { key, status, blockers: [], completedAt: null }
}
