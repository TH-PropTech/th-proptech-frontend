'use client'

import type { ReactElement } from 'react'
import { HelpCircle } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import {
  GLOSSARY,
  type GlossaryEntry,
  type GlossaryTerm,
} from '../lib/contract-glossary'

export interface HelpTipProps {
  term: GlossaryTerm
}

/** Nút "?" mở giải thích ngắn; dùng popover (chạm/bàn phím) thay vì tooltip chỉ hover. */
export function HelpTip({ term }: HelpTipProps): ReactElement {
  const entry: GlossaryEntry = GLOSSARY[term]
  const points = entry.points ?? []
  const hasPoints = points.length > 0

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Giải thích: ${entry.title}`}
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:text-[var(--primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={`space-y-1 p-3 text-xs ${hasPoints ? 'max-h-[70vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto' : 'w-64'}`}
      >
        <p className="font-bold text-[var(--fg)]">{entry.title}</p>
        <p className="leading-relaxed text-[var(--muted)]">{entry.body}</p>
        {hasPoints ? (
          <ul className="list-disc space-y-1.5 pl-4 pt-1 leading-relaxed text-[var(--muted)]">
            {points.map(point => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
