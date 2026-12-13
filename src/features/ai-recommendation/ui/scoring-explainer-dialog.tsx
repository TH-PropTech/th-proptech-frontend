'use client'

import * as React from 'react'
import { Brain, Calculator, CircleHelp, Eye, ListChecks } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

/**
 * Giải thích cách engine chấm điểm. Mọi con số ở đây phải khớp
 * backend `naive-bayes.engine.ts` (recommend()); sửa engine thì sửa cả đây.
 */

const CHECKLIST: { label: string; rule: string }[] = [
  {
    label: 'Tài chính (tối đa 35đ)',
    rule: 'Giá thuê bằng 15%–30% thu nhập: 35đ. Dưới 15%: 25đ. Cao hơn: 10đ, và nếu vượt 35% thu nhập thì bị trừ thêm (tối đa −35đ).',
  },
  {
    label: 'Vị trí (tối đa 30đ)',
    rule: 'Đúng phường đã chọn: 30đ. Chọn "Bất kỳ phường nào" thì mọi phường trong Tỉnh/Thành đều được 30đ. Cùng Tỉnh/Thành nhưng khác phường: 12đ.',
  },
  {
    label: 'Thiết kế (tối đa 15đ)',
    rule: 'Đúng số phòng ngủ: 15đ. Lệch mỗi phòng trừ 5đ.',
  },
  {
    label: 'Tiện ích (tối đa 20đ)',
    rule: 'Cần gym và căn có gym: +10đ (không có: −5đ). Không cần nhưng có gym: +5đ. Cần đỗ xe ô tô và căn có: +10đ.',
  },
  {
    label: 'Cộng đồng (10đ)',
    rule: 'Tuổi của bạn nằm trong nhóm tuổi mục tiêu của căn hộ (suy ra từ mức giá thuê).',
  },
]

const XAI: { label: string; rule: string; color: string }[] = [
  {
    label: 'Vị trí',
    rule: 'Điểm vị trí ở trên, quy ra % của 30đ.',
    color: '#10b981',
  },
  {
    label: 'Tài chính',
    rule: 'Mức giá so với thu nhập, cộng độ gần giữa thu nhập của bạn và thu nhập của những người đã thuê căn này.',
    color: '#3b82f6',
  },
  {
    label: 'Tiện ích',
    rule: 'Số phòng ngủ cùng gym và đỗ xe, quy ra %.',
    color: '#f59e0b',
  },
  {
    label: 'Cộng đồng',
    rule: 'Tuổi nằm trong nhóm mục tiêu, cộng độ gần giữa tuổi của bạn và tuổi của những người đã thuê căn này.',
    color: '#6366f1',
  },
]

export function ScoringExplainerDialog(): React.ReactElement {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1 rounded-lg border border-[#e3d8d0] bg-white px-2.5 py-1 text-xs font-semibold text-[#7a6a61] hover:border-[#c9b8ae] hover:text-[#2b211e]"
        >
          <CircleHelp className="h-3.5 w-3.5" />
          Cách AI tính điểm
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-[#e3d8d0] bg-[#fffdf9] p-0 sm:rounded-2xl">
        <DialogHeader className="space-y-1 rounded-t-2xl bg-gradient-to-br from-[#c65a3a] to-[#9f3f2a] px-6 py-5 text-left">
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Brain className="h-5 w-5" />
            Cơ chế đề xuất lai (Hybrid Recommendation)
          </DialogTitle>
          <DialogDescription className="text-xs text-white/80">
            Điểm “% Hợp” được tính thế nào
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5 text-sm text-[#2b211e]">
          {/* Công thức */}
          <section className="rounded-xl border border-[#e3d8d0] bg-[#faf7f2] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7a6a61]">
              Công thức Match Score
            </p>
            <p className="mt-2 rounded-lg bg-white px-3 py-2 text-center font-mono text-[13px] font-semibold text-[#c65a3a]">
              % Hợp = 50% × Điểm Naive Bayes + 50% × Điểm kiểm duyệt
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#7a6a61]">
              Tỷ lệ mặc định 50/50, quản trị viên có thể đổi trong cấu hình AI.
              Trước khi chấm, hệ thống <b>loại hẳn</b> căn có giá thuê vượt 50%
              thu nhập và căn khác Tỉnh/Thành bạn chọn.
            </p>
          </section>

          {/* Naive Bayes */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold">
              <Calculator className="h-4 w-4 text-[#c65a3a]" />
              1. Điểm Naive Bayes: học từ lịch sử thuê
            </h3>
            <p className="text-xs leading-relaxed text-[#7a6a61]">
              Mô hình học từ những lần khách thuê hoặc bấm thích một căn hộ, rồi
              ước lượng khả năng một người có hồ sơ giống bạn sẽ chọn căn đó.
              Căn có khả năng cao nhất được 100%, các căn khác tính theo tỷ lệ
              so với căn đó.
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              <li className="rounded-lg border border-[#e3d8d0] bg-white p-3 text-xs">
                <b>Tuổi, thu nhập</b>: phân phối chuẩn (Gaussian), so với tuổi
                và thu nhập trung bình của người đã thuê căn đó.
              </li>
              <li className="rounded-lg border border-[#e3d8d0] bg-white p-3 text-xs">
                <b>Phường, số phòng, gym, đỗ xe</b>: đếm tần suất, có làm mượt
                Laplace để căn chưa có lịch sử không bị điểm 0.
              </li>
            </ul>
          </section>

          {/* Checklist */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold">
              <ListChecks className="h-4 w-4 text-[#c65a3a]" />
              2. Điểm kiểm duyệt: so trực tiếp với yêu cầu
            </h3>
            <ul className="space-y-1.5">
              {CHECKLIST.map(c => (
                <li
                  key={c.label}
                  className="rounded-lg border border-[#e3d8d0]/70 bg-white px-3 py-2 text-xs leading-relaxed"
                >
                  <b>{c.label}:</b> {c.rule}
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#7a6a61]">
              Tổng tối đa 110đ, quy ra phần trăm.
            </p>
          </section>

          {/* XAI */}
          <section className="space-y-2 rounded-xl border border-[#e3d8d0] p-4">
            <h3 className="flex items-center gap-2 font-bold">
              <Eye className="h-4 w-4 text-[#c65a3a]" />4 thanh “AI Decision
              Breakdown” trên mỗi căn
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed">
              {XAI.map(x => (
                <li key={x.label} className="flex gap-2">
                  <span
                    className="mt-1 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: x.color }}
                  />
                  <span>
                    <b>{x.label}:</b> {x.rule}
                  </span>
                </li>
              ))}
            </ul>
            <p className="pt-1 text-xs leading-relaxed text-[#7a6a61]">
              <b>Độ tin cậy</b> cho biết căn hộ có bao nhiêu dữ liệu lịch sử:
              Cao khi chiếm từ 5% lịch sử trở lên, Trung bình từ 1%, còn lại là
              Thấp (căn mới, AI chủ yếu dựa vào điểm kiểm duyệt).
            </p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
