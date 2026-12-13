'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import {
  ArrowLeft,
  FileSignature,
  AlertCircle,
  History,
  Info,
  Landmark,
  Sparkles,
  X,
} from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  ContractDisputeCard,
  ContractDocumentViewer,
  ContractPdfPreview,
  ContractFlowGuide,
  PartyInfoCards,
  ContractGuideDialog,
  ContractStatusTimeline,
  HelpTip,
  SigningCeremonyModal,
  PublicServiceCitationPanel,
  BilateralSigningTimeline,
  FabricLedgerEvidenceCard,
  ContractChangeRequestsPanel,
  ContractSummaryCard,
  getContractStatusToneClasses,
  ContractTechnicalDetails,
  NextActionBanner,
  getContractStatusLabel,
  resolveContractActiveStep,
  resolvePanelActivity,
  TerminationWizard,
  TerminationStatusCard,
  CompleteContractCard,
  CancelContractCard,
  useContractTermination,
} from '@/features/contracts'
import { ledgerEventLabel } from '@/shared/lib/ledger-event-labels'
import { TransactionTimeline } from '@/features/rental-transactions'
import { DepositPaymentPanel } from '@/features/payments'
import { RailGroup } from './rail-group'
import { LandlordReceiptsPanel } from './landlord-receipts-panel'
import { useContractWorkspace } from './use-contract-workspace'

export interface ContractWorkspaceProps {
  contractId: string
  currentUserId?: string
}

type MobileTab = 'document' | 'parties' | 'actions' | 'public-service' | 'audit'

const MOBILE_TABS: readonly { key: MobileTab; label: string }[] = [
  { key: 'document', label: 'Hợp đồng' },
  { key: 'parties', label: 'Các bên' },
  { key: 'actions', label: 'Tiến trình' },
  { key: 'public-service', label: 'Pháp lý' },
  { key: 'audit', label: 'Bằng chứng' },
]

export function ContractWorkspace({
  contractId,
  currentUserId: currentUserIdProp,
}: ContractWorkspaceProps) {
  const {
    currentUserId,
    data,
    auditEvents,
    isLoading,
    error,
    isSigningModalOpen,
    isDownloadingPdf,
    isDownloadingDocx,
    isVerifyingIntegrity,
    integrityResult,
    noticeMessage,
    isTenant,
    signerName,
    signerRole,
    setIsSigningModalOpen,
    setNoticeMessage,
    refresh,
    handleDownloadPdf,
    handleDownloadDocx,
    handleVerifyIntegrity,
  } = useContractWorkspace({ contractId, currentUserId: currentUserIdProp })

  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('document')
  const tabRefs = useRef<Partial<Record<MobileTab, HTMLButtonElement | null>>>(
    {}
  )
  useEffect(() => {
    tabRefs.current[activeMobileTab]?.scrollIntoView?.({
      inline: 'nearest',
      block: 'nearest',
      behavior: 'smooth',
    })
  }, [activeMobileTab])
  const [isDocumentExpanded, setIsDocumentExpanded] = useState(false)
  const [isPdfOpen, setIsPdfOpen] = useState(false)
  const [pdfVariant, setPdfVariant] = useState<'canonical' | 'signed'>(
    'canonical'
  )
  const [isTerminationWizardOpen, setIsTerminationWizardOpen] = useState(false)
  const termination = useContractTermination(contractId, () => void refresh())

  if (isLoading) {
    return (
      <div
        data-testid="contract-workspace-loading"
        className="w-full max-w-7xl mx-auto px-4 py-16 text-center flex flex-col items-center justify-center gap-3"
      >
        <div className="w-8 h-8 rounded-full border-2 border-[var(--primary)] border-t-transparent animate-spin" />
        <span className="text-xs text-[var(--muted)]">
          Đang tải không gian làm việc hợp đồng...
        </span>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div
        data-testid="contract-workspace-error"
        className="w-full max-w-7xl mx-auto px-4 py-16 text-center flex flex-col items-center justify-center gap-4"
      >
        <AlertCircle className="w-10 h-10 text-[var(--danger)]" />
        <div className="max-w-md">
          <h3 className="text-base font-bold text-[var(--fg)]">
            Không thể tải hợp đồng
          </h3>
          <p className="text-xs text-[var(--muted)] mt-1">
            {error ||
              'Hợp đồng không tồn tại hoặc bạn không có quyền truy cập.'}
          </p>
        </div>
        <Link
          href={
            (signerRole === 'landlord'
              ? '/profile?tab=landlord-applications'
              : '/rental-applications') as Route
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách</span>
        </Link>
      </div>
    )
  }

  const { contract, document, parties, deposit, actions, ledger, flow } = data
  const { signingEligibility } = actions
  const isSimulation = ledger?.networkMode === 'simulation'
  const nextEnabledAction = flow?.nextActions.find(item => item.enabled)?.action
  const isSigningNextAction =
    signingEligibility.eligible &&
    (nextEnabledAction === 'SIGN_SMARTCA' ||
      nextEnabledAction === 'SIGN_ECONSENT')

  const hasAnySignature = parties.tenant.hasSigned || parties.landlord.hasSigned

  // Compute active step once — used by ContractFlowGuide, DepositPaymentPanel, BilateralSigningTimeline
  const activeStep = resolveContractActiveStep({
    status: contract.status,
    depositStatus: deposit?.status,
    signedByTenant: parties.tenant.hasSigned,
    signedByLandlord: parties.landlord.hasSigned,
    serverFlow: flow,
  })

  const getReasonMessage = (reason: string | null) => {
    const statusLabel = getContractStatusLabel(contract.status)
    if (!reason) return `Hợp đồng đang ở trạng thái ${statusLabel}.`
    switch (reason) {
      case 'DEPOSIT_NOT_PAID':
      case 'DEPOSIT_REQUIRED':
        return 'Vui lòng thanh toán khoản tiền đặt cọc bảo đảm trước khi mở quyền ký hợp đồng.'
      case 'KYC_NOT_VERIFIED':
        return 'Tài khoản của bạn chưa xác minh danh tính hoặc hồ sơ chưa được duyệt.'
      case 'CONTENT_NOT_LOCKED':
        return 'Nội dung hợp đồng đang trong giai đoạn soạn thảo, chưa chốt khóa phiên bản.'
      case 'ALREADY_SIGNED':
        return 'Bạn đã hoàn tất ký xác nhận VNPT SmartCA cho hợp đồng này. Đang chờ bên còn lại ký kết.'
      case 'NOT_PARTICIPANT':
        return 'Bạn không phải là bên tham gia (Chủ nhà hoặc Khách thuê) của hợp đồng này.'
      default:
        return `Hợp đồng đang ở trạng thái ${statusLabel}.`
    }
  }

  return (
    <div
      data-testid="contract-workspace"
      className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 flex flex-col gap-4 sm:gap-6"
    >
      {/* Top Breadcrumb & Metadata Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3 sm:pb-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            href={
              (signerRole === 'landlord'
                ? '/profile?tab=landlord-applications'
                : '/rental-applications') as Route
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Danh sách hồ sơ</span>
          </Link>
          <span className="text-[var(--border)] hidden sm:inline">|</span>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge
              variant="outline"
              className={`text-[11px] font-bold uppercase ${getContractStatusToneClasses(contract.status)}`}
            >
              {getContractStatusLabel(contract.status)}
            </Badge>
            {isSimulation ? (
              <Badge
                variant="outline"
                className="text-[11px] font-bold border-warning/30 bg-warning-soft text-warning-strong"
              >
                Chế độ thử nghiệm
              </Badge>
            ) : null}
          </div>
        </div>
        <ContractGuideDialog />
      </div>

      <ContractTechnicalDetails
        items={[
          { label: 'Mã hợp đồng', value: contract.code },
          { label: 'Bản sửa đổi', value: `v${document.revision}` },
          {
            label: 'Chế độ lưu vết',
            value: isSimulation ? 'Thử nghiệm' : 'Lưu vết thật',
          },
          ...(document.lockedHash
            ? [{ label: 'Mã xác thực nội dung', value: document.lockedHash }]
            : []),
        ]}
      />

      <ContractSummaryCard
        contract={contract}
        parties={parties}
        ledger={ledger}
        activeStage={activeStep}
        {...(data.financialSummary
          ? { financialSummary: data.financialSummary }
          : {})}
        viewerRole={signerRole}
      />
      {/* Hero ký bên dưới đã là việc cần làm tiếp theo nên không lặp banner. */}
      {isSigningNextAction ? null : (
        <NextActionBanner
          contractId={contractId}
          flow={flow}
          contractStatus={contract.status}
          payableAmount={deposit?.amount ?? contract.commercial.deposit}
        />
      )}

      {/* Notice Message Banner if present */}
      {noticeMessage && (
        <div
          data-testid="workspace-notice-banner"
          className="flex items-start justify-between gap-2 p-3 rounded-lg border border-[var(--warning)] bg-[var(--surface-muted)] text-xs text-[var(--fg)] animate-in fade-in duration-200"
        >
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
            <span className="leading-relaxed">{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="text-[var(--muted)] hover:text-[var(--fg)] p-0.5"
            aria-label="Đóng thông báo"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Prominent Signing Action Hero Banner */}
      {signingEligibility.eligible || !flow ? (
        <div
          data-testid="signing-eligibility-banner"
          className={`p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition-all ${
            signingEligibility.eligible
              ? 'sticky bottom-3 z-20 bg-[var(--surface)] border-[var(--primary)] shadow-lg lg:static lg:shadow-sm'
              : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--muted)]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                signingEligibility.eligible
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)]'
              }`}
            >
              <FileSignature className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
                {signingEligibility.eligible
                  ? 'Sẵn sàng ký hợp đồng điện tử'
                  : 'Trạng thái ký kết hợp đồng'}
              </h3>
              <p className="text-xs leading-relaxed mt-0.5 text-[var(--fg)]">
                {signingEligibility.eligible
                  ? 'Toàn bộ điều kiện tiên quyết đã hoàn tất. Bạn có thể xác thực sinh trắc học và Smart OTP để ký số VNPT SmartCA.'
                  : signingEligibility.message ||
                    getReasonMessage(signingEligibility.reasonCode)}
              </p>
            </div>
          </div>

          {signingEligibility.eligible && (
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsSigningModalOpen(true)}
              aria-label="Tiến hành ký hợp đồng điện tử"
              className="h-11 w-full sm:w-auto px-4 sm:px-5 text-xs font-bold shrink-0 shadow hover:scale-[1.02] transition-transform"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              <span>Ký số VNPT SmartCA ngay</span>
            </Button>
          )}
        </div>
      ) : null}

      {/* Mobile Tab Bar (hidden on desktop lg): sticky, 5 nhóm ngắn, cuộn ngang + fade */}
      <div className="sticky top-0 z-30 -mx-3 relative border-b border-[var(--border)] bg-[var(--bg)] sm:-mx-6 lg:hidden">
        <div
          role="tablist"
          aria-label="Các phần của hợp đồng"
          className="flex items-center gap-1 overflow-x-auto snap-x snap-mandatory px-3 py-2 pr-8 text-xs font-medium no-scrollbar sm:px-6"
        >
          {MOBILE_TABS.map(tab => (
            <button
              key={tab.key}
              ref={el => {
                tabRefs.current[tab.key] = el
              }}
              type="button"
              role="tab"
              id={`contract-tab-${tab.key}`}
              aria-selected={activeMobileTab === tab.key}
              onClick={() => setActiveMobileTab(tab.key)}
              className={`min-h-11 min-w-fit flex-1 shrink-0 snap-start whitespace-nowrap rounded-lg px-2.5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                activeMobileTab === tab.key
                  ? 'bg-control text-on-control font-semibold shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--bg)] to-transparent"
        />
      </div>

      {/* Responsive Workspace Grid (Supports 2-Column Split or Full-Width Reading Mode) */}
      <div
        className={`grid grid-cols-1 ${
          isDocumentExpanded ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
        } gap-6 items-start`}
      >
        {/* Left Column: A4 Document Viewer */}
        <div
          className={`${
            isDocumentExpanded ? 'lg:col-span-1' : 'lg:col-span-7 xl:col-span-8'
          } flex-col gap-6 ${
            activeMobileTab === 'document' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <ContractDocumentViewer
            document={document}
            contractCode={contract.code}
            status={contract.status}
            networkMode={ledger.networkMode}
            parties={parties}
            property={contract.property}
            commercial={contract.commercial}
            startDate={contract.startDate}
            endDate={contract.endDate}
            createdAt={document.lockedAt || contract.startDate}
            onViewPdf={() => setIsPdfOpen(true)}
            pdfAvailable={actions.canDownloadArtifact}
            onDownloadPdf={handleDownloadPdf}
            onDownloadDocx={handleDownloadDocx}
            isDownloading={isDownloadingPdf || isDownloadingDocx}
            isExpanded={isDocumentExpanded}
            onToggleExpand={() => setIsDocumentExpanded(!isDocumentExpanded)}
          />
        </div>

        <Dialog open={isPdfOpen} onOpenChange={setIsPdfOpen}>
          <DialogContent className="max-h-[92dvh] w-[calc(100vw-1rem)] max-w-5xl gap-3 overflow-y-auto p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle>Bản PDF hợp đồng {contract.code}</DialogTitle>
              <DialogDescription>
                Bản PDF chuẩn dùng để xem, tải xuống và ký số.
              </DialogDescription>
            </DialogHeader>
            {hasAnySignature ? (
              <div
                role="tablist"
                aria-label="Chọn bản PDF"
                className="flex gap-2"
              >
                {(
                  [
                    ['canonical', 'Bản gốc'],
                    ['signed', 'Bản đã ký'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={pdfVariant === id}
                    onClick={() => setPdfVariant(id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      pdfVariant === id
                        ? 'border-[var(--primary)] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
            {isPdfOpen && actions.canDownloadArtifact ? (
              <ContractPdfPreview
                contractId={contractId}
                contractCode={contract.code}
                variant={pdfVariant}
                compact
              />
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Right Column: Interactive Panes & Ledgers */}
        <aside
          aria-label="Tiến trình và bằng chứng hợp đồng"
          tabIndex={0}
          className={`${
            isDocumentExpanded
              ? 'lg:col-span-1'
              : 'lg:sticky lg:top-4 lg:col-span-5 lg:p-1 lg:pb-24 xl:col-span-4'
          } pb-24 flex-col gap-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
            activeMobileTab !== 'document' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <RailGroup
            title="Tiến trình hợp đồng"
            isMobileActive={activeMobileTab === 'actions'}
          >
            <ContractFlowGuide
              contractId={contractId}
              status={contract.status}
              depositStatus={deposit?.status}
              signedByTenant={parties.tenant.hasSigned}
              signedByLandlord={parties.landlord.hasSigned}
              serverFlow={flow}
            />

            {contract.executionPolicy ? (
              <section
                data-testid="contract-execution-policy"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4 sm:p-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <Landmark
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-xs">
                    <h3 className="font-bold text-[var(--fg)]">
                      Trình tự cọc và ký đã chốt
                    </h3>
                    <p className="font-semibold text-[var(--muted)]">
                      Ký hợp đồng trước, sau đó thanh toán cọc
                    </p>
                    <p className="leading-relaxed text-[var(--muted)]">
                      {contract.executionPolicy.nextAction}
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Hợp đồng đã hủy: không còn bước cọc, ký hay chỉnh sửa nên ẩn các khối đó (khớp mobile). */}
            {contract.status !== 'cancelled' ? (
              <DepositPaymentPanel
                deposit={deposit}
                isTenant={isTenant}
                contractId={contractId}
                onPaymentSuccess={() => void refresh()}
                onRefresh={() => void refresh()}
                isActiveStep={resolvePanelActivity('deposit', activeStep, flow)}
              />
            ) : null}

            <LandlordReceiptsPanel
              contractId={contractId}
              viewerRole={signerRole}
            />

            {contract.status !== 'cancelled' ? (
              <>
                <BilateralSigningTimeline
                  tenant={parties.tenant}
                  landlord={parties.landlord}
                  contractStatus={contract.status}
                  currentUserId={currentUserId}
                  userRole={signerRole}
                  isEligibleToSign={signingEligibility.eligible}
                  onSignClick={() => setIsSigningModalOpen(true)}
                  isActiveStep={resolvePanelActivity(
                    'signing',
                    activeStep,
                    flow
                  )}
                />

                <ContractStatusTimeline
                  status={contract.status}
                  depositStatus={deposit?.status}
                  signedByTenant={parties.tenant.hasSigned}
                  signedByLandlord={parties.landlord.hasSigned}
                  txHash={ledger.txHash}
                  serverFlow={flow}
                />

                <ContractChangeRequestsPanel
                  contractId={contractId}
                  viewerRole={data.access?.canSign ? signerRole : undefined}
                  currentUserId={currentUserId}
                  canModerate={Boolean(
                    data.actions.canEditContent && !data.access?.canSign
                  )}
                  onApplied={() => void refresh()}
                />
              </>
            ) : null}

            {/* Yêu cầu chấm dứt hợp đồng */}
            {termination.openRequest ? (
              <TerminationStatusCard
                contractId={contractId}
                request={termination.openRequest}
                viewerRole={signerRole}
                grounds={termination.grounds}
                onAccept={termination.accept}
                onReject={termination.reject}
                onCancel={termination.cancel}
                onAcknowledge={termination.acknowledge}
                onObject={termination.objectTo}
                busy={termination.busy}
              />
            ) : contract.status === 'active' &&
              flow?.moveOut?.phase === 'settled' &&
              signerRole ? (
              <CompleteContractCard
                contractId={contractId}
                isLandlord={signerRole === 'landlord'}
                onCompleted={() => void refresh()}
              />
            ) : (data.actions.canTerminate ?? contract.status === 'active') &&
              (data.access?.canSign || signerRole) ? (
              <div
                data-testid="contract-termination-trigger-card"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--surface-muted)] text-[var(--muted)] border border-[var(--border)] flex items-center justify-center shrink-0">
                    <FileSignature className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="flex items-center gap-1 text-xs font-bold text-[var(--fg)]">
                      Chấm dứt hợp đồng
                      <HelpTip term="termination" />
                    </h3>
                    <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                      Đề xuất thỏa thuận hoặc gửi thông báo đơn phương chấm dứt
                      hợp đồng theo quy định pháp luật.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  data-testid="open-termination-wizard-btn"
                  variant="outline"
                  onClick={() => setIsTerminationWizardOpen(true)}
                  className="h-11 min-h-11 w-full text-xs font-semibold text-[var(--muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/50"
                >
                  <FileSignature className="w-4 h-4 mr-1.5" />
                  <span>Chấm dứt hợp đồng</span>
                </Button>
              </div>
            ) : data.actions.canCancel && deposit?.agreementId ? (
              <CancelContractCard
                depositAgreementId={deposit.agreementId}
                onCancelled={() => void refresh()}
              />
            ) : null}
          </RailGroup>

          <RailGroup
            title="Các bên tham gia"
            isMobileActive={activeMobileTab === 'parties'}
          >
            <PartyInfoCards
              tenant={parties.tenant}
              landlord={parties.landlord}
              currentUserId={currentUserId}
            />
          </RailGroup>

          <RailGroup
            title="Pháp lý và dịch vụ công"
            defaultOpen={false}
            isMobileActive={activeMobileTab === 'public-service'}
          >
            <PublicServiceCitationPanel
              contractId={contractId}
              contractCode={contract.code}
            />
          </RailGroup>

          <RailGroup
            title="Bằng chứng và nhật ký"
            // Hợp đồng đã kết thúc là lúc người dùng cần đối soát blockchain: mở sẵn.
            defaultOpen={['completed', 'terminated', 'cancelled'].includes(
              contract.status
            )}
            isMobileActive={activeMobileTab === 'audit'}
          >
            <ContractDisputeCard
              contractId={contractId}
              moveOut={data.flow?.moveOut}
              canDownloadEvidence={
                data.actions.canDownloadArtifact &&
                data.parties.tenant.hasSigned &&
                data.parties.landlord.hasSigned
              }
            />

            <FabricLedgerEvidenceCard
              contractId={contractId}
              contractCode={contract.code}
              contractHash={document.lockedHash}
              connectionState={ledger.connectionState}
              blockNumber={ledger.blockNumber}
              txHash={ledger.txHash}
              verifiedAt={ledger.verifiedAt}
              networkMode={ledger.networkMode}
              status={ledger.status}
              onVerifyIntegrity={handleVerifyIntegrity}
              isVerifying={isVerifyingIntegrity}
              integrityResult={integrityResult}
            />

            {contract.applicationId ? (
              <TransactionTimeline applicationId={contract.applicationId} />
            ) : null}

            {auditEvents && auditEvents.length > 0 && (
              <div
                data-testid="audit-events-panel"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[var(--primary)]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
                    Nhật ký sự kiện lưu vết ({auditEvents.length})
                  </h4>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {auditEvents.map(evt => (
                    <div
                      key={evt.id}
                      className="p-2.5 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] text-xs flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold font-mono text-[var(--primary)]">
                          {ledgerEventLabel(evt.eventType)}
                        </span>
                        <span className="text-[var(--muted)]">
                          {new Date(evt.occurredAt).toLocaleTimeString('vi-VN')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--fg)]">
                        {evt.description}
                      </p>
                      {evt.txHash && (
                        <span className="font-mono text-[10px] text-[var(--muted)] truncate">
                          Mã giao dịch: {evt.txHash}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </RailGroup>
        </aside>
      </div>

      {/* Signing Ceremony Modal Wizard */}
      <SigningCeremonyModal
        isOpen={isSigningModalOpen}
        onClose={() => setIsSigningModalOpen(false)}
        contractId={contractId}
        contractCode={contract.code}
        signerName={signerName}
        signerRole={signerRole}
        onSigningSuccess={() => {
          setIsSigningModalOpen(false)
          void refresh()
        }}
      />

      {/* Termination Wizard Modal */}
      <TerminationWizard
        isOpen={isTerminationWizardOpen}
        onClose={() => setIsTerminationWizardOpen(false)}
        contractId={contractId}
        contractEndDate={contract.endDate}
        terminationNoticeDays={contract.commercial?.terminationNoticeDays}
        grounds={termination.grounds}
        depositRecorded={contract.status === 'active'}
        onSubmit={termination.create}
        isSubmitting={termination.busy}
        onSuccess={() => {
          setIsTerminationWizardOpen(false)
          void refresh()
        }}
      />
    </div>
  )
}
