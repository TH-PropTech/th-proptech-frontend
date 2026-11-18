'use client'

import { forwardRef } from 'react'
import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import { HelpCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import {
  GLOSSARY,
  type GlossaryEntry,
  type GlossaryTerm,
} from '../lib/contract-glossary'

export interface HelpTipProps {
  term: GlossaryTerm
}

const HelpTipButton = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<'button'> & { title: string }
>(function HelpTipButton({ title, ...props }, ref): ReactElement {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={`Giải thích: ${title}`}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:text-[var(--primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      {...props}
    >
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  )
})

/** Ghi chú dài (có danh sách ý): hộp thoại giữa màn hình để đọc được, không bị cắt bởi cột hẹp. */
function HelpTipDialog({
  entry,
  points,
}: {
  entry: GlossaryEntry
  points: readonly string[]
}): ReactElement {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <HelpTipButton title={entry.title} />
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto bg-surface">
        <DialogHeader>
          <DialogTitle>{entry.title}</DialogTitle>
          <DialogDescription>{entry.body}</DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--fg)]">
          {points.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

/** Nút "?" mở giải thích; ý ngắn dùng popover, ghi chú dài dùng hộp thoại (chạm/bàn phím, không chỉ hover). */
export function HelpTip({ term }: HelpTipProps): ReactElement {
  const entry: GlossaryEntry = GLOSSARY[term]
  const points = entry.points ?? []

  if (points.length > 0) return <HelpTipDialog entry={entry} points={points} />

  return (
    <Popover>
      <PopoverTrigger asChild>
        <HelpTipButton title={entry.title} />
      </PopoverTrigger>
      <PopoverContent className="w-64 space-y-1 p-3 text-xs">
        <p className="font-bold text-[var(--fg)]">{entry.title}</p>
        <p className="leading-relaxed text-[var(--muted)]">{entry.body}</p>
      </PopoverContent>
    </Popover>
  )
}
