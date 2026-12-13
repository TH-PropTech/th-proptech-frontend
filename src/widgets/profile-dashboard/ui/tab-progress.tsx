'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { Route } from 'next'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { formatVnd } from '@/shared/lib/format-vnd'
import type { ContractItem, ContractStatus } from '@/features/contracts'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/shared/ui/select'
import { UseProfileReturn } from '../model/use-profile'
import type { Property } from '../model/types'
import {
  Sparkles,
  AlertTriangle,
  FileSignature,
  DollarSign,
  CheckSquare,
  CheckCircle2,
  ShieldCheck,
  Activity,
  Check,
  Compass,
  FileText,
} from 'lucide-react'
import { MoveOutPanel } from '@/features/move-out-settlement'
import { LandlordKpis } from './landlord-kpis'
import { LandlordAlerts } from './landlord-alerts'
import { LandlordTenantInfo } from './landlord-tenant-info'
import { LandlordContractSummary } from './landlord-contract-summary'

const PROPERTY_STATUS_STYLE: Record<Property['status'], string> = {
  'Đang thuê': 'bg-success-soft text-success-strong',
  'Đang chờ cọc': 'bg-warning-soft text-warning-strong',
  Trống: 'bg-surface-muted text-muted',
}

function readCurrentUserId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    const parsed = JSON.parse(raw) as { _id?: string; id?: string }
    return parsed._id ?? parsed.id ?? null
  } catch {
    return null
  }
}

function mapContractToPropertyStatus(
  status: ContractStatus
): Property['status'] {
  if (status === 'active') return 'Đang thuê'
  if (
    status === 'draft' ||
    status === 'deposit-pending' ||
    status === 'deposit-paid' ||
    status === 'awaiting-signature' ||
    status === 'fully-signed-pending-deposit'
  ) {
    return 'Đang chờ cọc'
  }
  return 'Trống'
}

function formatContractTerm(startDate?: string, endDate?: string): string {
  if (!startDate || !endDate) return ''
  try {
    const start = new Date(startDate).toLocaleDateString('vi-VN')
    const end = new Date(endDate).toLocaleDateString('vi-VN')
    return `${start} – ${end}`
  } catch {
    return ''
  }
}

interface ProgressOption {
  key: string
  propertyId: string
  name: string
  code: string
  status: Property['status']
  term: string
  contract: ContractItem | null
}

interface TabProgressProps {
  profile: UseProfileReturn
}

export function TabProgress({ profile }: TabProgressProps): React.ReactElement {
  const {
    role,
    activePropertyId,
    properties,
    handlePropertyChange,
    activeProperty,
    progressPercent,
    depositPaid,
    handlePayDeposit,
    contractSigned,
    handleOpenContractModal,
    firstMonthPaid,
    handlePayRent,
    setShowHandoverModal,
    handoverSigned,
    leaseTerminated,
    setShowHandoverArchiveModal,
    appointments,
    handleViewSignedContract,
    portfolio,
    tenantPortfolio,
    setActiveTab,
  } = profile
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlContractId = searchParams?.get('contractId') ?? null
  const currentUserId = React.useMemo(() => readCurrentUserId(), [])

  const roleFilteredTenantContracts = React.useMemo(() => {
    if (role !== 'tenant' || !tenantPortfolio.isLive) return []
    return tenantPortfolio.contracts.filter(c => {
      if (!currentUserId) return true
      if (c.tenantId) return c.tenantId === currentUserId
      if (c.landlordId && c.landlordId === currentUserId) return false
      return true
    })
  }, [role, tenantPortfolio.isLive, tenantPortfolio.contracts, currentUserId])

  const selectorOptions: ProgressOption[] = React.useMemo(() => {
    if (
      role === 'tenant' &&
      tenantPortfolio.isLive &&
      roleFilteredTenantContracts.length > 0
    ) {
      return roleFilteredTenantContracts.map(c => ({
        key: c._id,
        propertyId: c.propertyId || c._id,
        name: c.propertyTitle || `Căn hộ ${c.contractCode}`,
        code: c.contractCode || c._id.slice(-8),
        status: mapContractToPropertyStatus(c.status),
        term: formatContractTerm(c.startDate, c.endDate),
        contract: c,
      }))
    }

    return properties
      .filter(p => {
        if (role !== 'landlord' || !portfolio.isLive || !currentUserId) {
          return true
        }
        const contract = portfolio.contractByProperty?.[p.id]
        if (!contract?.landlordId) return true
        return contract.landlordId === currentUserId
      })
      .map(p => {
        const contract =
          role === 'landlord'
            ? (portfolio.contractByProperty?.[p.id] ?? null)
            : null
        return {
          key: contract?._id ?? p.contractId ?? p.id,
          propertyId: p.id,
          name: p.name,
          code: contract?.contractCode ?? p.code,
          status: p.status,
          term: formatContractTerm(contract?.startDate, contract?.endDate),
          contract,
        }
      })
  }, [
    role,
    tenantPortfolio.isLive,
    roleFilteredTenantContracts,
    properties,
    portfolio.isLive,
    portfolio.contractByProperty,
    currentUserId,
  ])

  const [prevUrlContractId, setPrevUrlContractId] =
    React.useState<string>(urlContractId)
  const [selectedKey, setSelectedKey] = React.useState<string>(urlContractId)

  if (prevUrlContractId !== urlContractId) {
    setPrevUrlContractId(urlContractId)
    if (
      urlContractId &&
      selectorOptions.some(opt => opt.key === urlContractId)
    ) {
      setSelectedKey(urlContractId)
    }
  }

  const selectedOption = React.useMemo(() => {
    if (selectedKey) {
      const matched = selectorOptions.find(opt => opt.key === selectedKey)
      if (matched) return matched
    }
    if (urlContractId) {
      const matched = selectorOptions.find(opt => opt.key === urlContractId)
      if (matched) return matched
    }
    return (
      selectorOptions.find(
        opt =>
          opt.key === activeProperty.contractId ||
          opt.propertyId === activePropertyId
      ) ??
      selectorOptions[0] ??
      null
    )
  }, [
    selectedKey,
    urlContractId,
    selectorOptions,
    activeProperty.contractId,
    activePropertyId,
  ])

  // Chủ nhà đã đăng nhập: chờ tải / lỗi / chưa có căn hộ thì chỉ hiện trạng thái, không hiện số liệu demo
  if (role === 'landlord' && portfolio.isLive) {
    const message = portfolio.isLoading
      ? 'Đang tải danh sách căn hộ và hợp đồng của bạn...'
      : portfolio.isError
        ? 'Không tải được dữ liệu căn hộ. Vui lòng tải lại trang sau ít phút.'
        : properties.length === 0
          ? 'Bạn chưa có căn hộ nào đang quản lý. Hãy đăng tin ở tab "Tin đăng của tôi" để bắt đầu.'
          : null
    if (message)
      return (
        <Card className="bg-white border border-border rounded-3xl p-6 shadow-sm text-center text-sm text-muted">
          {message}
        </Card>
      )
  }

  // Khách thuê đã đăng nhập: xử lý tải / lỗi / chưa có hợp đồng
  if (role === 'tenant' && tenantPortfolio.isLive) {
    if (tenantPortfolio.isLoading) {
      return (
        <Card className="bg-white border border-border rounded-3xl p-6 shadow-sm text-center text-sm text-muted">
          Đang tải thông tin hợp đồng thuê của bạn...
        </Card>
      )
    }
    if (tenantPortfolio.isError) {
      return (
        <Card className="bg-white border border-border rounded-3xl p-6 shadow-sm text-center text-sm text-muted">
          Không tải được dữ liệu hợp đồng thuê. Vui lòng tải lại trang sau ít
          phút.
        </Card>
      )
    }
    if (
      properties.length === 0 ||
      (tenantPortfolio.contracts.length > 0 &&
        roleFilteredTenantContracts.length === 0)
    ) {
      return (
        <Card className="bg-white border border-border rounded-3xl p-8 md:p-10 shadow-sm text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="font-display text-lg font-bold text-fg">
              Bạn chưa có hợp đồng thuê nào đang hoạt động
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              Sau khi bạn gửi đề nghị thuê và được chủ nhà chấp thuận tạo hợp
              đồng điện tử, toàn bộ tiến trình ký kết, đặt cọc và nhận nhà sẽ
              xuất hiện tại đây.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button
              onClick={() => router.push('/properties' as Route)}
              className="rounded-full px-6 text-xs font-bold gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              Khám phá căn hộ cho thuê
            </Button>
            <Button
              variant="outline"
              onClick={() => setActiveTab('rental-applications')}
              className="rounded-full px-5 text-xs font-bold gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Xem đơn thuê đã gửi
            </Button>
          </div>
        </Card>
      )
    }
  }

  const tenantContract =
    role === 'tenant' && tenantPortfolio.isLive
      ? (selectedOption?.contract ??
        roleFilteredTenantContracts.find(
          c =>
            c._id === activeProperty.contractId ||
            c.propertyId === activeProperty.id
        ) ??
        null)
      : null

  const liveContract =
    role === 'landlord'
      ? (selectedOption?.contract ??
        portfolio.contractByProperty?.[activeProperty.id] ??
        null)
      : tenantContract

  const moveOutContractId = liveContract?._id ?? activeProperty.contractId
  const depositAmount = liveContract
    ? liveContract.deposit
    : activeProperty.price > 0
      ? activeProperty.price
      : null
  const rentAmount = liveContract
    ? liveContract.monthlyRent
    : activeProperty.price > 0
      ? activeProperty.price
      : null
  const depositLabel =
    depositAmount != null && depositAmount > 0 ? formatVnd(depositAmount) : '—'
  const rentLabel =
    rentAmount != null && rentAmount > 0 ? formatVnd(rentAmount) : '—'

  const displayName =
    selectedOption?.name || activeProperty.name || 'Căn hộ thuê'
  const displayCode = selectedOption?.code || activeProperty.code || '—'

  return (
    <div className="space-y-5 mt-0 outline-none">
      {/* Contract/Property Selector for Landlord or Tenant with multiple items */}
      {(role === 'landlord' ||
        (role === 'tenant' && selectorOptions.length > 1)) && (
        <Card className="bg-white border border-border rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="space-y-1 text-left">
            <span className="text-xs text-muted font-bold uppercase tracking-wider block">
              {role === 'landlord'
                ? 'Chọn căn hộ quản lý'
                : 'Chọn hợp đồng căn hộ'}
            </span>
            <p className="text-xs text-muted">
              {role === 'landlord'
                ? 'Chuyển đổi căn hộ để theo dõi tiến trình và dòng tiền tương ứng.'
                : 'Chuyển đổi giữa các hợp đồng thuê để theo dõi tiến độ tương ứng.'}
            </p>
          </div>
          <div className="w-full sm:w-72">
            <Select
              value={selectedOption?.key ?? ''}
              onValueChange={nextKey => {
                setSelectedKey(nextKey)
                const matched = selectorOptions.find(opt => opt.key === nextKey)
                if (matched) {
                  handlePropertyChange(matched.propertyId)
                }
              }}
            >
              <SelectTrigger className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs font-semibold text-fg focus:ring-1 focus:ring-primary">
                <SelectValue placeholder="Chọn hợp đồng">
                  {displayName}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-white border border-border max-h-72 max-w-[min(32rem,calc(100vw-2rem))]">
                {selectorOptions.map(opt => (
                  <SelectItem key={opt.key} value={opt.key} className="text-xs">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="max-w-[14rem] truncate font-medium">
                        {opt.name}
                      </span>
                      {opt.code ? (
                        <span className="font-mono text-[10px] text-muted">
                          #{opt.code.slice(-8)}
                        </span>
                      ) : null}
                      {opt.term ? (
                        <span className="text-[10px] text-muted">
                          ({opt.term})
                        </span>
                      ) : null}
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${PROPERTY_STATUS_STYLE[opt.status]}`}
                      >
                        {opt.status}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>
      )}

      {/* Landlord KPI cards */}
      {role === 'landlord' && (
        <>
          <LandlordKpis
            stats={portfolio.stats}
            pendingIssues={portfolio.alerts?.length ?? null}
          />

          {/* Landlord alert notifications */}
          <LandlordAlerts
            appointments={appointments}
            alerts={portfolio.alerts}
          />
        </>
      )}

      {/* Progress Card */}
      <Card className="bg-white border border-border rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <h3 className="font-display text-lg font-bold text-fg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {displayName}
          </h3>
          <Badge
            variant="outline"
            className="font-mono text-[11px] bg-surface-muted text-muted border-border"
          >
            Hợp đồng: {displayCode}
          </Badge>
        </div>

        {/* Progress Line */}
        <div className="space-y-2.5">
          <div className="flex justify-between text-xs text-muted font-bold uppercase tracking-wider">
            <span>Tiến độ hoàn thành</span>
            <span className="text-primary font-mono">{progressPercent()}%</span>
          </div>
          <div className="h-2.5 w-full bg-surface-muted rounded-full overflow-hidden p-0.5 border border-border/40">
            <div
              className="h-full bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-700 shadow-[0_0_8px_rgba(198,90,58,0.3)]"
              style={{ width: `${progressPercent()}%` }}
            />
          </div>
        </div>

        {/* Actions & Alerts */}
        {!depositPaid && (
          <div className="bg-warning-soft/20 border border-warning/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse-subtle">
            <div className="space-y-1 text-left">
              <h4 className="font-display text-sm font-bold text-warning-strong flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
                {role === 'tenant'
                  ? 'Yêu cầu thanh toán đặt cọc'
                  : 'Chờ khách thuê đặt cọc'}
              </h4>
              <p className="font-body text-xs text-muted">
                {role === 'tenant'
                  ? 'Vui lòng thanh toán khoản tiền đặt cọc để khóa giữ chỗ căn hộ và bắt đầu ký kết hợp đồng.'
                  : `Khách thuê đang tiến hành thanh toán khoản tiền cọc ${depositLabel} để khóa giữ chỗ căn hộ và lưu vết an toàn.`}
              </p>
            </div>
            {role === 'tenant' ? (
              <Button
                onClick={handlePayDeposit}
                className="h-10 text-xs font-bold rounded-full px-6 shadow-md cursor-pointer shrink-0 self-start md:self-auto"
              >
                Thanh toán cọc {depositLabel}
              </Button>
            ) : (
              <Badge
                variant="secondary"
                className="px-4 py-2 text-muted font-bold rounded-full text-xs shrink-0 self-start md:self-auto"
              >
                Đang chờ đặt cọc...
              </Badge>
            )}
          </div>
        )}

        {depositPaid && !contractSigned && (
          <div className="bg-accent-soft/20 border border-accent/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-fg flex items-center gap-1.5">
                <FileSignature className="h-4 w-4 text-primary shrink-0" />
                {role === 'tenant'
                  ? 'Hợp đồng chờ ký kết'
                  : 'Hợp đồng chờ chủ nhà ký duyệt'}
              </h4>
              <p className="font-body text-xs text-muted">
                {role === 'tenant'
                  ? 'Tiền cọc đã được xác nhận an toàn qua hệ thống. Vui lòng đọc kỹ điều khoản và ký số hợp đồng điện tử.'
                  : 'Khách thuê đã nộp tiền cọc thành công. Vui lòng ký số duyệt hợp đồng điện tử để phê duyệt giao dịch.'}
              </p>
            </div>
            <Button
              onClick={() => {
                const targetId =
                  tenantContract?._id || activeProperty.contractId
                if (targetId) {
                  router.push(`/contracts/${targetId}` as Route)
                } else {
                  handleOpenContractModal()
                }
              }}
              className="h-10 text-xs font-bold rounded-full px-6 shadow-md cursor-pointer shrink-0 self-start md:self-auto"
            >
              {role === 'tenant' ? 'Ký hợp đồng số' : 'Ký duyệt hợp đồng'}
            </Button>
          </div>
        )}

        {contractSigned && !firstMonthPaid && (
          <div className="bg-success-soft/20 border border-success/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse-subtle text-left">
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-success-strong flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 shrink-0 text-success" />
                {role === 'tenant'
                  ? 'Thanh toán tiền nhà tháng đầu tiên'
                  : 'Chờ khách thanh toán tháng tiền nhà đầu tiên'}
              </h4>
              <p className="font-body text-xs text-muted">
                {role === 'tenant'
                  ? 'Hợp đồng đã được ký kết thành công bởi cả hai bên. Vui lòng thanh toán tiền nhà tháng đầu để bàn giao khóa phòng.'
                  : 'Hợp đồng đã được ký số an toàn. Hệ thống đang đợi khách đóng tiền nhà tháng đầu tiên để hoàn tất thủ tục bàn giao.'}
              </p>
            </div>
            {role === 'tenant' ? (
              <Button
                onClick={handlePayRent}
                className="h-10 bg-success hover:bg-success/90 text-white text-xs font-bold rounded-full px-6 shadow-md cursor-pointer shrink-0 self-start md:self-auto"
              >
                Thanh toán tháng đầu {rentLabel}
              </Button>
            ) : (
              <Badge
                variant="secondary"
                className="px-4 py-2 text-muted font-bold rounded-full text-xs shrink-0 self-start md:self-auto"
              >
                Đang chờ đóng tiền...
              </Badge>
            )}
          </div>
        )}

        {firstMonthPaid && !handoverSigned && (
          <div className="bg-primary-soft/30 border border-primary/20 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-primary flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 shrink-0" />
                {role === 'tenant'
                  ? 'Ký biên bản bàn giao căn hộ'
                  : 'Bàn giao căn hộ & Ký xác nhận'}
              </h4>
              <p className="font-body text-xs text-muted">
                {role === 'tenant'
                  ? 'Vui lòng kiểm tra hiện trạng thực tế căn hộ cùng chủ nhà và ký biên bản bàn giao điện tử để nhận nhà.'
                  : 'Khách thuê đã nộp tiền thuê tháng đầu tiên. Vui lòng cùng kiểm kê phòng và ký biên bản bàn giao căn hộ điện tử.'}
              </p>
            </div>
            <Button
              onClick={() => setShowHandoverModal(true)}
              className="h-10 text-xs font-bold rounded-full px-6 shadow-md cursor-pointer shrink-0 self-start md:self-auto"
            >
              {role === 'tenant'
                ? 'Xem & Ký biên bản bàn giao'
                : 'Kiểm kê & Bàn giao phòng'}
            </Button>
          </div>
        )}

        {handoverSigned && !leaseTerminated && (
          <div className="bg-success-soft/20 border border-success/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-success-strong flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                Hợp đồng thuê nhà đang hoạt động
              </h4>
              <p className="font-body text-xs text-muted leading-relaxed">
                {role === 'tenant'
                  ? 'Mọi thủ tục đã hoàn tất. Bạn đang cư trú tại căn hộ. Khi kết thúc kỳ thuê, hãy làm tiếp mục "Trả nhà và hoàn cọc" bên dưới để chốt biên bản và nhận lại tiền cọc.'
                  : 'Mọi thủ tục hoàn tất. Khách thuê đang ở trong căn hộ. Khi kết thúc kỳ thuê, bạn lập biên bản trả nhà và bảng khấu trừ cọc ở mục "Trả nhà và hoàn cọc" bên dưới.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0 self-start md:self-auto">
              <Button
                onClick={() => {
                  const targetId =
                    tenantContract?._id || activeProperty.contractId
                  if (targetId) {
                    router.push(`/contracts/${targetId}` as Route)
                  } else {
                    handleViewSignedContract()
                  }
                }}
                variant="secondary"
                className="h-10 text-xs font-bold rounded-full px-5 border border-primary/30 text-primary bg-primary-soft/20 hover:bg-primary-soft/40"
              >
                <FileSignature className="h-3.5 w-3.5 mr-1.5" />
                Xem hợp đồng đã ký
              </Button>
              <Button
                onClick={() => setShowHandoverArchiveModal(true)}
                variant="secondary"
                className="h-10 text-xs font-bold rounded-full px-5 border border-border text-fg"
              >
                Xem biên bản bàn giao đã ký
              </Button>
            </div>
          </div>
        )}

        {leaseTerminated && (
          <div className="bg-success-soft/20 border border-success/30 rounded-2xl p-5 flex items-start gap-3 text-left">
            <ShieldCheck className="h-5 w-5 text-success mt-0.5 shrink-0" />
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-success-strong">
                Hợp đồng thuê nhà đã kết thúc
              </h4>
              <p className="font-body text-xs text-muted leading-relaxed">
                Theo dõi biên bản trả nhà, bảng khấu trừ và việc hoàn cọc ở mục
                &quot;Trả nhà và hoàn cọc&quot; bên dưới.
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Trả nhà và hoàn cọc: dữ liệu thật từ hợp đồng */}
      {(handoverSigned || leaseTerminated) && moveOutContractId ? (
        <MoveOutPanel
          contractId={moveOutContractId}
          role={role}
          depositAmount={liveContract?.deposit ?? 0}
        />
      ) : null}

      {/* Progress Steps Timeline */}
      <Card className="bg-white border border-border rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
        <h3 className="font-display text-base font-bold text-fg flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          Các bước hành trình của bạn (
          {role === 'tenant' ? 'Khách thuê' : 'Chủ nhà'})
        </h3>
        <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
          {/* Step 1 */}
          <div className="flex gap-4 relative text-left">
            <div className="h-7 w-7 rounded-full bg-success text-white flex items-center justify-center text-xs font-bold z-10 shrink-0">
              <Check className="h-3.5 w-3.5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-fg">
                {role === 'tenant'
                  ? 'Đặt lịch hẹn xem nhà'
                  : 'Xác nhận lịch hẹn xem nhà'}
              </h4>
              <p className="font-body text-xs text-muted">
                Lịch hẹn xem nhà đã hoàn tất.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-4 relative text-left">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold z-10 shrink-0 ${
                depositPaid
                  ? 'bg-success text-white'
                  : 'bg-primary text-white animate-pulse'
              }`}
            >
              {depositPaid ? <Check className="h-3.5 w-3.5" /> : '2'}
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-fg">
                {role === 'tenant'
                  ? 'Thanh toán tiền đặt cọc giữ chỗ'
                  : 'Nhận tiền đặt cọc giữ chỗ'}
              </h4>
              <p className="font-body text-xs text-muted">
                {depositPaid
                  ? 'Đã ghi nhận khoản cọc và lưu vết chống sửa đổi.'
                  : 'Chờ khách thuê chuyển khoản tiền đặt cọc.'}
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-4 relative text-left">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold z-10 shrink-0 ${
                contractSigned
                  ? 'bg-success text-white'
                  : depositPaid
                    ? 'bg-primary text-white animate-pulse'
                    : 'bg-surface-muted text-muted border border-border'
              }`}
            >
              {contractSigned ? <Check className="h-3.5 w-3.5" /> : '3'}
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-fg">
                {role === 'tenant'
                  ? 'Ký kết Hợp đồng điện tử'
                  : 'Ký duyệt Hợp đồng điện tử'}
              </h4>
              <p className="font-body text-xs text-muted">
                {contractSigned
                  ? 'Hợp đồng đã được ký duyệt số bởi cả hai bên và lưu vết chống sửa đổi.'
                  : 'Đang chờ ký hợp đồng điện tử xác nhận hai bên.'}
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex gap-4 relative text-left">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold z-10 shrink-0 ${
                handoverSigned
                  ? 'bg-success text-white'
                  : firstMonthPaid
                    ? 'bg-primary text-white animate-pulse'
                    : 'bg-surface-muted text-muted border border-border'
              }`}
            >
              {handoverSigned ? <Check className="h-3.5 w-3.5" /> : '4'}
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-sm font-bold text-fg">
                {role === 'tenant'
                  ? 'Ký biên bản bàn giao căn hộ'
                  : 'Bàn giao phòng & Ký biên bản'}
              </h4>
              <p className="font-body text-xs text-muted">
                {handoverSigned
                  ? 'Đã hoàn tất bàn giao biên bản bàn giao điện tử và quyền khóa phòng.'
                  : 'Chờ kiểm tra hiện trạng thiết bị phòng và ký biên bản điện tử.'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Landlord Additional Management Cards */}
      {role === 'landlord' && (
        <>
          <LandlordTenantInfo
            status={activeProperty.status}
            price={activeProperty.price}
            liveInfo={portfolio.tenantInfo[activePropertyId]}
          />
          {activeProperty.status === 'Đang thuê' &&
            portfolio.contractSummary?.[activePropertyId] && (
              <LandlordContractSummary
                summary={portfolio.contractSummary[activePropertyId]!}
              />
            )}
        </>
      )}

      {/* Quick link to dedicated Appointments tab */}
      <Card className="bg-white border border-border rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-display text-sm font-bold text-fg">
            Lịch hẹn xem nhà
          </h4>
          <p className="text-xs text-muted">
            {appointments.length > 0
              ? `Bạn đang có ${appointments.length} lịch hẹn xem nhà cần theo dõi.`
              : 'Quản lý toàn bộ lịch hẹn xem nhà tại mục Lịch hẹn xem nhà.'}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setActiveTab('appointments')}
          className="rounded-full text-xs font-bold h-9 px-4 cursor-pointer"
        >
          Xem lịch hẹn
        </Button>
      </Card>
    </div>
  )
}
