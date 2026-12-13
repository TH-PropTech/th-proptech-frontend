import * as React from 'react'

export default function ContractPageLoading(): React.ReactElement {
  return (
    <main className="w-full min-h-screen bg-[var(--bg)]">
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 flex flex-col gap-4 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3 sm:pb-4">
          <div className="h-6 w-48 animate-pulse rounded bg-surface-muted" />
          <div className="h-8 w-28 animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <div className="h-44 animate-pulse rounded-md border border-[var(--border)] bg-surface-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8 h-[32rem] animate-pulse rounded-xl bg-surface-muted" />
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
            <div className="h-48 animate-pulse rounded-xl bg-surface-muted" />
            <div className="h-48 animate-pulse rounded-xl bg-surface-muted" />
          </div>
        </div>
      </div>
    </main>
  )
}
