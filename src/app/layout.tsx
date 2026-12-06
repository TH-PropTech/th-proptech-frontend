import type { Metadata } from 'next'
import { Be_Vietnam_Pro, Lora } from 'next/font/google'
import { Suspense } from 'react'
import { PageTransition } from '@/shared/ui/page-transition'
import { Providers } from './providers'
import { AiAssistantPanel } from '@/widgets/ai-assistant-panel'
import { ChatLauncher } from '@/features/direct-messaging'
import './globals.css'

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
})

const lora = Lora({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-marketing',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    template: '%s | TH PropTech',
    default: 'TH PropTech — Hệ thống thuê căn hộ tích hợp Blockchain',
  },
  description:
    'Tìm kiếm, đặt lịch xem, đặt cọc và ký hợp đồng thuê căn hộ chung cư minh bạch với công nghệ Blockchain.',
  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/icon.png'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>): React.ReactElement {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <body className={beVietnamPro.className} suppressHydrationWarning>
        <Providers>
          <Suspense fallback={null}>
            <PageTransition />
          </Suspense>
          {children}
          <ChatLauncher />
          <AiAssistantPanel />
        </Providers>
      </body>
    </html>
  )
}
