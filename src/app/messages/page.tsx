import * as React from 'react'
import type { Metadata } from 'next'
import { HomeHeader } from '@/widgets/home-dashboard/ui/home-header'
import { Footer } from '@/shared/ui/footer'
import { MessagesInbox } from '@/features/direct-messaging'

export const metadata: Metadata = {
  title: 'Tin nhắn',
}

interface MessagesPageProps {
  searchParams: Promise<{ c?: string }>
}

export default async function MessagesPage({
  searchParams,
}: MessagesPageProps): Promise<React.ReactElement> {
  const { c } = await searchParams
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-bg text-fg">
      <div>
        <HomeHeader />
        <main className="w-full pb-12 pt-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-8">
            <MessagesInbox
              key={c ?? 'default'}
              initialConversationId={c ?? null}
            />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
