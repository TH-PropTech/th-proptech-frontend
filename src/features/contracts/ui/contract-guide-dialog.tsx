'use client'

import type { ReactElement } from 'react'
import { HelpCircle } from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { CONTRACT_GUIDE_SECTIONS } from '../lib/contract-guide'

/** Nút "Hướng dẫn" ở đầu trang hợp đồng; mở hộp thoại giải thích từng trường hợp của vòng đời hợp đồng. */
export function ContractGuideDialog(): ReactElement {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          data-testid="contract-guide-trigger"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--muted)] transition-colors hover:border-[var(--primary)]/50 hover:text-[var(--primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span>Hướng dẫn</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto bg-surface">
        <DialogHeader>
          <DialogTitle>Hướng dẫn các trường hợp của hợp đồng</DialogTitle>
          <DialogDescription>
            Khi nào được làm gì, hệ thống xử lý ra sao ở từng bước: sửa hợp
            đồng, nhận nhà, phạt trả chậm, chấm dứt, trả nhà, hoàn cọc và tranh
            chấp.
          </DialogDescription>
        </DialogHeader>
        <Accordion type="single" collapsible className="w-full">
          {CONTRACT_GUIDE_SECTIONS.map(section => (
            <AccordionItem key={section.id} value={section.id}>
              <AccordionTrigger className="text-left text-sm font-semibold">
                {section.title}
              </AccordionTrigger>
              <AccordionContent>
                <p className="mb-2 text-sm font-medium text-[var(--fg)]">
                  {section.summary}
                </p>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)]">
                  {section.points.map(point => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </DialogContent>
    </Dialog>
  )
}
