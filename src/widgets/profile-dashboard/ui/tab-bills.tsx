'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/shared/ui/table'
import { UseProfileReturn } from '../model/use-profile'
import type { RentalBill } from '../model/types'
import { toast } from 'sonner'
import {
  TrendingUp,
  Download,
  FileText,
  RefreshCw,
  AlertCircle,
  Copy,
} from 'lucide-react'

import { BillsSummaryCards } from './components/bills-summary-cards'
import { LandlordBillsChart } from './components/landlord-bills-chart'
import { LandlordRevenueChart } from './components/landlord-revenue-chart'
import { CASHFLOW_STATUS, LandlordCashflowRows } from './landlord-cashflow-rows'
import { useLandlordCashflow } from '../model/use-landlord-cashflow'
import {
  cashflowCsv,
  countCashflow,
  filterCashflow,
  paginate,
  type CashflowFilter,
} from '../model/landlord-cashflow'
import { CashflowFilterChips, CashflowPager } from './landlord-cashflow-pager'
import {
  filterBillsByContract,
  listBillContracts,
  sortBills,
  summarizeBills,
} from '../model/bills-summary'
import { formatDate } from '../lib/format-date'
import { BillReceiptDialog } from './components/bill-receipt-dialog'
import { BillStatusBadge } from './components/bill-status-badge'

const HEAD =
  'h-11 px-4 whitespace-nowrap text-xs sm:text-xs font-semibold uppercase tracking-wider text-muted'

interface TabBillsProps {
  profile: UseProfileReturn
}

export function TabBills({ profile }: TabBillsProps): React.ReactElement {
  const {
    role,
    bills,
    handleCopyText,
    portfolio,
    billsStatus = 'ready',
    retryBills,
    billsFailedContracts = [],
  } = profile
  const router = useRouter()
  const [receiptBill, setReceiptBill] = React.useState<RentalBill | null>(null)
  const [scope, setScope] = React.useState<string>('all')
  const billContracts = React.useMemo(() => listBillContracts(bills), [bills])
  const multi = role === 'tenant' && billContracts.length > 1
  const activeScope = billContracts.some(c => c.id === scope) ? scope : 'all'
  const scopedBills = React.useMemo(
    () => filterBillsByContract(bills, activeScope),
    [bills, activeScope]
  )
  // Mã hợp đồng chỉ có nghĩa khi phạm vi đang xem là đúng một hợp đồng.
  const contractCode =
    role === 'tenant' && (!multi || activeScope !== 'all')
      ? scopedBills.find(b => b.contractCode)?.contractCode
      : undefined
  const live = role === 'landlord' && portfolio.isLive
  const cashflow = useLandlordCashflow(portfolio)
  const [filter, setFilter] = React.useState<CashflowFilter>('all')
  const [page, setPage] = React.useState(1)
  const filtered = React.useMemo(
    () => filterCashflow(cashflow.rows, filter),
    [cashflow.rows, filter]
  )
  const counts = React.useMemo(
    () => countCashflow(cashflow.rows),
    [cashflow.rows]
  )
  const current = paginate(filtered, page)

  const sortedBills = React.useMemo(() => sortBills(scopedBills), [scopedBills])
  const summary = React.useMemo(
    () => summarizeBills(scopedBills),
    [scopedBills]
  )
  const scopeNote = [
    multi && activeScope === 'all'
      ? `Tổng của tất cả ${billContracts.length} căn`
      : '',
    billsFailedContracts.length > 0
      ? `Chưa gồm ${billsFailedContracts.map(c => c.name).join(', ')} (không tải được)`
      : '',
  ]
    .filter(Boolean)
    .join(' • ')

  const handleExport = (): void => {
    if (cashflow.rows.length === 0) {
      toast.info('Chưa có khoản thu nào để xuất.')
      return
    }
    const csv = cashflowCsv(cashflow.rows, st => CASHFLOW_STATUS[st].label)
    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `dong-tien-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Đã xuất dòng tiền ra tệp CSV.')
  }

  return (
    <div className="space-y-5 mt-0 outline-none">
      {role === 'tenant' ? (
        <BillsSummaryCards summary={summary} note={scopeNote} />
      ) : (
        <Card className="bg-white border border-border rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-fg flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Báo cáo doanh thu ròng tích lũy
              </h3>
              <p className="text-xs text-muted">
                Doanh thu thuần nhận được từ các căn hộ cho thuê sau khi trừ chi
                phí.
              </p>
            </div>
            <Button
              type="button"
              onClick={handleExport}
              variant="secondary"
              className="h-9 text-xs rounded-full px-4 border border-border flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất CSV dòng tiền
            </Button>
          </div>

          <div className="min-h-64 border border-border/60 bg-surface-muted/10 rounded-2xl flex items-center justify-center p-4">
            {live ? (
              <LandlordRevenueChart series={cashflow.series} />
            ) : (
              <LandlordBillsChart />
            )}
          </div>
        </Card>
      )}

      {/* Table section (using generic Table UI components) */}
      <Card className="bg-white border border-border rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left">
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-fg flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              {role === 'tenant'
                ? 'Danh sách hóa đơn thanh toán'
                : 'Quản lý dòng tiền & Doanh thu'}
            </h3>
            <p className="text-xs text-muted">
              Cập nhật theo Hợp đồng điện tử • Giao dịch được xử lý tự động qua
              đối tác thanh toán và cổng ngân hàng liên kết
            </p>
            {contractCode && (
              <p className="flex items-center gap-1.5 pt-1 text-xs text-muted">
                Hợp đồng
                <span className="font-mono tabular-nums text-fg select-all">
                  {contractCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(contractCode)}
                  className="rounded-md p-1 transition-colors hover:text-primary"
                  aria-label="Sao chép mã hợp đồng"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </p>
            )}
          </div>
        </div>

        {billsFailedContracts.length > 0 && retryBills && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface-muted/30 px-4 py-3 text-xs text-fg"
          >
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span className="flex-1">
              Không tải được hóa đơn của{' '}
              {billsFailedContracts.map(c => c.name).join(', ')}.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryBills}
              className="h-9 rounded-full text-xs gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại
            </Button>
          </div>
        )}

        {multi && (
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Lọc hóa đơn theo căn hộ"
          >
            {[{ id: 'all', name: 'Tất cả' }, ...billContracts].map(c => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={activeScope === c.id}
                onClick={() => setScope(c.id)}
                className={`min-h-9 max-w-full truncate rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeScope === c.id
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-white text-muted hover:text-fg'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {role === 'landlord' && (
          <CashflowFilterChips
            value={filter}
            counts={counts}
            onChange={next => {
              setFilter(next)
              setPage(1)
            }}
          />
        )}

        <div className="overflow-x-auto -mx-2 px-2 scrollbar-thin">
          <Table className="w-full text-left border-collapse text-xs max-md:block md:min-w-[650px] max-md:[&_tbody]:block">
            <TableHeader className="max-md:hidden">
              <TableRow className="bg-surface-muted/30 border-b border-border">
                {role === 'tenant' ? (
                  <>
                    <TableHead className={HEAD}>Hóa đơn</TableHead>
                    <TableHead className={HEAD}>Hạn thanh toán</TableHead>
                    <TableHead className={`${HEAD} text-right`}>
                      Số tiền
                    </TableHead>
                    <TableHead className={HEAD}>Trạng thái</TableHead>
                    <TableHead className={HEAD}>
                      <span className="sr-only">Hành động</span>
                    </TableHead>
                  </>
                ) : (
                  <>
                    <TableHead className={HEAD}>Khoản thu</TableHead>
                    <TableHead className={HEAD}>Thời gian nhận</TableHead>
                    <TableHead className={HEAD}>Số tiền</TableHead>
                    <TableHead className={HEAD}>Trạng thái</TableHead>
                    <TableHead className={HEAD}>Mã tham chiếu</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {role === 'tenant' ? (
                billsStatus === 'loading' ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center border-none"
                    >
                      <div className="flex flex-col items-center justify-center gap-2 text-muted">
                        <RefreshCw className="h-6 w-6 animate-spin text-primary" />
                        <p className="text-xs">Đang tải danh sách hóa đơn...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : billsStatus === 'error' ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-10 text-center border-none"
                    >
                      <div className="flex flex-col items-center justify-center gap-3">
                        <AlertCircle className="h-7 w-7 text-destructive" />
                        <p className="text-xs font-semibold text-destructive">
                          Không thể tải danh sách hóa đơn.
                        </p>
                        {retryBills && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={retryBills}
                            className="h-8 text-xs rounded-full gap-1.5"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Thử lại
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : bills.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center border-none"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="h-8 w-8 text-muted/50" />
                        <p className="font-semibold text-fg text-sm">
                          Chưa có hóa đơn nào phát sinh
                        </p>
                        <p className="text-xs text-muted max-w-sm">
                          Các khoản phí thuê nhà, điện nước và dịch vụ sẽ tự
                          động hiển thị tại đây khi tới kỳ thanh toán.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedBills.map(b => (
                    <TableRow
                      key={b.id}
                      className="grid grid-cols-2 gap-x-3 gap-y-2 border-b border-border/60 px-4 py-4 last:border-0 hover:bg-surface-muted/20 transition-colors md:table-row md:p-0"
                    >
                      <TableCell className="col-span-2 p-0 align-middle md:px-4 md:py-4">
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-fg">
                            {b.title}
                          </p>
                          {multi && b.propertyName && (
                            <p className="text-xs text-muted">
                              {b.propertyName}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="p-0 align-middle text-sm text-muted md:whitespace-nowrap md:px-4 md:py-4">
                        <span className="mr-1 text-[11px] uppercase md:hidden">
                          Hạn:
                        </span>
                        {b.dueDate.includes('T') || b.dueDate.includes('-')
                          ? formatDate(b.dueDate)
                          : b.dueDate}
                      </TableCell>
                      <TableCell className="p-0 text-right align-middle text-sm font-bold tabular-nums text-fg md:whitespace-nowrap md:px-4 md:py-4">
                        {b.amount.toLocaleString('vi-VN')} ₫
                      </TableCell>
                      <TableCell className="p-0 align-middle md:whitespace-nowrap md:px-4 md:py-4">
                        <BillStatusBadge bill={b} />
                      </TableCell>
                      <TableCell className="p-0 text-right align-middle md:whitespace-nowrap md:px-4 md:py-4">
                        {b.status === 'paid' && b.txHash && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setReceiptBill(b)}
                            className="h-11 w-full rounded-full px-4 text-xs font-semibold md:h-9 md:w-auto"
                          >
                            Biên nhận
                          </Button>
                        )}
                        {b.status === 'unpaid' && b.contractId && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              router.push(`/contracts/${b.contractId}` as Route)
                            }
                            className="h-11 w-full rounded-full px-4 text-xs font-semibold text-on-control md:h-9 md:w-auto"
                          >
                            Thanh toán
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )
              ) : (
                <LandlordCashflowRows
                  rows={current.items}
                  isLoading={cashflow.isLoading}
                  isError={cashflow.isError}
                  onCopy={handleCopyText}
                />
              )}
            </TableBody>
          </Table>
        </div>
        {role === 'landlord' && (
          <CashflowPager
            page={current.page}
            total={filtered.length}
            onPage={setPage}
          />
        )}
      </Card>
      <BillReceiptDialog
        bill={receiptBill}
        onClose={() => setReceiptBill(null)}
        onCopy={handleCopyText}
      />
    </div>
  )
}
