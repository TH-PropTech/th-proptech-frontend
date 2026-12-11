import * as React from 'react'
import type { LandlordApartmentItem } from '@/features/apartment-posting'
import { Card, CardContent } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { LandlordCommissionDialog } from '@/features/platform-fees'
import {
  DESIGN_REQUEST_STATUS_META,
  DesignRequestDialog,
  type DesignRequestStatus,
} from '@/features/design-requests'
import { format } from 'date-fns'
import { formatRentPrice } from '@/entities/properties/model/format-rent-price'
import { vi } from 'date-fns/locale'
import { ListingEditRequestDialog } from '@/features/listing-edit-requests'
import {
  Calendar,
  MapPin,
  Edit3,
  AlertCircle,
  Building,
  ChevronDown,
} from 'lucide-react'

interface ListingCardProps {
  item: LandlordApartmentItem
  onEdit: (item: LandlordApartmentItem) => void
  /** Mọi lần đăng của căn hộ này (mới nhất trước); ẩn khi chỉ có một lần. */
  history?: LandlordApartmentItem[]
  /** Trạng thái yêu cầu thiết kế 3D đang xử lý của căn hộ (nếu có). */
  designRequestStatus?: DesignRequestStatus
}

const HISTORY_STATUS_LABEL: Record<LandlordApartmentItem['status'], string> = {
  pending: 'Chờ duyệt',
  available: 'Đang hiển thị',
  rejected: 'Bị từ chối',
  expired: 'Ngừng hiển thị',
  unavailable: 'Ngừng hiển thị',
}

export function ListingCard({
  item,
  onEdit,
  history = [],
  designRequestStatus,
}: ListingCardProps): React.ReactElement {
  const [showHistory, setShowHistory] = React.useState(false)
  // priceMonthly là VND; formatRentPrice nhận đơn vị triệu đồng.
  const formattedPrice = formatRentPrice(item.priceMonthly / 1_000_000)

  const getStatusBadge = () => {
    switch (item.status) {
      case 'available':
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold">
            Đang hiển thị
          </Badge>
        )
      case 'pending':
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-semibold">
            Chờ duyệt
          </Badge>
        )
      case 'rejected':
        return (
          <Badge className="bg-rose-500 hover:bg-rose-600 text-white font-semibold">
            Bị từ chối
          </Badge>
        )
      case 'expired':
      case 'unavailable':
        return (
          <Badge className="bg-zinc-500 hover:bg-zinc-600 text-white font-semibold whitespace-nowrap">
            Ngừng hiển thị
          </Badge>
        )
      default:
        return (
          <Badge className="bg-zinc-500 hover:bg-zinc-600 text-white font-semibold whitespace-nowrap">
            {HISTORY_STATUS_LABEL[item.status] ?? 'Đang cập nhật'}
          </Badge>
        )
    }
  }

  return (
    <Card className="overflow-hidden border border-border/80 bg-background/50 hover:shadow-xl transition-all duration-300 group flex flex-col h-full">
      {/* Cover Image */}
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {item.gallery && item.gallery.length > 0 ? (
          <img
            src={item.gallery[0]}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            Không có hình ảnh
          </div>
        )}
        <div className="absolute top-3 left-3 z-10">{getStatusBadge()}</div>
        {designRequestStatus ? (
          <span
            className={`absolute top-3 right-3 z-10 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${DESIGN_REQUEST_STATUS_META[designRequestStatus].className}`}
          >
            3D: {DESIGN_REQUEST_STATUS_META[designRequestStatus].label}
          </span>
        ) : null}
      </div>

      <CardContent className="p-5 flex flex-col flex-1 justify-between gap-4">
        {/* Info */}
        <div className="space-y-2">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-primary tracking-wider">
              {item.category}
            </span>
            <span className="text-sm font-bold text-primary whitespace-nowrap">
              {formattedPrice}
            </span>
          </div>

          <h4 className="text-base font-bold text-fg line-clamp-2 leading-snug group-hover:text-primary transition-colors">
            {item.title}
          </h4>

          {/* Area & Rooms */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
            <span>
              Diện tích: <strong className="text-fg">{item.area} m²</strong>
            </span>
            <span>•</span>
            <span>
              {item.bedrooms} PN / {item.bathrooms} WC
            </span>
          </div>

          {/* Location */}
          <div className="flex items-start gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
            <span className="line-clamp-1">{item.address}</span>
          </div>

          {/* Project */}
          {item.projectName && (
            <div className="flex items-center gap-1.5 pt-1">
              <Building className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-[11px] text-muted-foreground font-medium">
                {item.projectName}
              </span>
            </div>
          )}

          {/* Rejected Details */}
          {item.status === 'rejected' && item.rejectedReason && (
            <div className="mt-3 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-start gap-2 text-rose-500 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold">Lý do từ chối:</strong>{' '}
                {item.rejectedReason}
              </div>
            </div>
          )}

          {/* Date info */}
          <div className="mt-3 pt-3 border-t border-border/50 text-[11px] text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              {item.submittedAt ? (
                <>
                  Ngày gửi:{' '}
                  {format(new Date(item.submittedAt), 'dd/MM/yyyy', {
                    locale: vi,
                  })}
                </>
              ) : (
                <>Chưa nộp duyệt</>
              )}
            </span>
          </div>
          {history.length > 1 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowHistory(v => !v)}
                aria-expanded={showHistory}
                className="flex items-center gap-1 text-[11px] font-semibold text-primary"
              >
                Lịch sử đăng tin ({history.length})
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showHistory ? 'rotate-180' : ''}`}
                />
              </button>
              {showHistory && (
                <ul className="mt-2 space-y-2 border-l-2 border-border/60 pl-3">
                  {history.map(entry => (
                    <li key={entry.id} className="text-[11px] leading-snug">
                      <span className="font-semibold text-fg">
                        {HISTORY_STATUS_LABEL[entry.status]}
                      </span>
                      {entry.submittedAt && (
                        <span className="text-muted-foreground">
                          {' · '}
                          {format(new Date(entry.submittedAt), 'dd/MM/yyyy', {
                            locale: vi,
                          })}
                        </span>
                      )}
                      {entry.status === 'rejected' && entry.rejectedReason && (
                        <p className="text-rose-500">{entry.rejectedReason}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
          <LandlordCommissionDialog
            apartmentId={item.id}
            className="shrink-0"
          />
          <DesignRequestDialog
            apartmentId={item.id}
            apartmentTitle={item.title}
            apartment={{
              bedrooms: item.bedrooms,
              bathrooms: item.bathrooms,
              area: item.area,
              furniture: item.furniture,
            }}
          />
          {item.status === 'rejected' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEdit(item)}
              className="w-full gap-1 border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Sửa & Nộp lại
            </Button>
          )}

          {item.status === 'available' && (
            <ListingEditRequestDialog
              apartmentId={item.id}
              apartmentTitle={item.title}
            />
          )}

          {item.status === 'pending' && (
            <div className="w-full text-center text-xs text-muted-foreground py-2 font-medium bg-muted/40 rounded-md border border-border/40">
              Chờ duyệt...
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
