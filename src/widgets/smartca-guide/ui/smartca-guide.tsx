import * as React from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { HomeHeader } from '@/widgets/home-dashboard/ui/home-header'
import { Footer } from '@/shared/ui/footer'
import {
  SMARTCA_HOTLINE,
  SMARTCA_FILE_VIDEOS,
  SMARTCA_ISSUER,
  SMARTCA_PDF,
  SMARTCA_REQUIREMENTS,
  SMARTCA_SECTIONS,
  SMARTCA_SETUP_STEPS,
  SMARTCA_SIGN_STEPS,
  SMARTCA_SOURCES,
  SMARTCA_TROUBLES,
  SMARTCA_VERIFIED_AT,
  SMARTCA_VIDEOS,
  type GuideStep,
  type GuideVideoFile,
} from '../model/smartca-guide-data'

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <section id={id} className="scroll-mt-28 space-y-5">
      <header>
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          {eyebrow}
        </span>
        <h2 className="mt-1 text-xl md:text-2xl font-extrabold text-fg">
          {title}
        </h2>
      </header>
      {children}
    </section>
  )
}

function Timeline({ steps }: { steps: GuideStep[] }): React.ReactElement {
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
            {i + 1}
          </span>
          <div className="flex-1 rounded-xl border border-border bg-surface p-4">
            <h3 className="text-sm md:text-base font-bold text-fg">
              {s.title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
            {s.tip && (
              <p className="mt-3 rounded-lg bg-primary/5 px-3 py-2 text-xs text-fg">
                <strong className="text-primary">Lưu ý: </strong>
                {s.tip}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

function VideoCard({
  id,
  title,
  source,
}: {
  id: string
  title: string
  source: string
}): React.ReactElement {
  return (
    <figure className="space-y-2">
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={title}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <figcaption className="text-xs text-muted">
        <strong className="text-fg">{title}</strong> · {source} ·{' '}
        <a
          href={`https://www.youtube.com/watch?v=${id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary hover:underline"
        >
          Xem trên YouTube
        </a>
      </figcaption>
    </figure>
  )
}

function VideoFileCard({
  title,
  source,
  src,
}: GuideVideoFile): React.ReactElement {
  return (
    <figure className="space-y-2">
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
        <video
          className="h-full w-full object-contain"
          src={src}
          title={title}
          controls
          playsInline
          preload="metadata"
        />
      </div>
      <figcaption className="text-xs text-muted">
        <strong className="text-fg">{title}</strong> · {source}
      </figcaption>
    </figure>
  )
}

function SourceBox(): React.ReactElement {
  return (
    <aside
      aria-label="Nguồn tham chiếu chính thức"
      className="mx-auto w-full max-w-3xl rounded-2xl border-2 border-primary bg-primary/5 p-6 text-center"
    >
      <span className="block text-lg md:text-xl font-extrabold uppercase tracking-wide text-primary">
        Nội dung theo nguồn chính thức của {SMARTCA_ISSUER}
      </span>
      <p className="mt-2 text-sm md:text-base text-fg">
        Các bước, tên màn hình và số liệu trên trang này được trích và tóm lược
        từ tài liệu, video và trang hỗ trợ do VNPT công bố. TH-PropTech không
        phải đơn vị cung cấp chữ ký số và không thay đổi quy trình của VNPT.
      </p>
      <ul className="mt-5 space-y-3 text-left text-sm">
        {SMARTCA_SOURCES.map(s => (
          <li key={s.href}>
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              {s.label}
            </a>
            <span className="block text-xs text-muted">{s.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs text-muted">
        Đối chiếu ngày {SMARTCA_VERIFIED_AT}. Nếu giao diện ứng dụng khác trang
        này, hãy theo hướng dẫn mới nhất của VNPT.
      </p>
    </aside>
  )
}

export function SmartCaGuide(): React.ReactElement {
  return (
    <div className="min-h-screen w-full bg-bg">
      <HomeHeader />

      <section className="border-b border-border bg-surface pb-10 pt-28 md:pt-32">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 text-center">
          <nav
            aria-label="Đường dẫn"
            className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold text-muted"
          >
            <Link href={'/process' as Route} className="hover:text-primary">
              Cẩm nang
            </Link>
            <span aria-hidden="true">›</span>
            <span className="text-fg">VNPT SmartCA</span>
          </nav>
          <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
            Hướng dẫn chữ ký số
          </span>
          <h1 className="mt-4 text-3xl md:text-4xl font-extrabold text-fg">
            Cài đặt và sử dụng VNPT SmartCA
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm md:text-base text-muted">
            Bạn cần chứng thư số VNPT SmartCA để ký hợp đồng thuê nhà trên
            TH-PropTech. Cài đặt một lần trên điện thoại, mất khoảng 10 đến 15
            phút.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="#cai-dat"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Bắt đầu cài đặt
            </a>
            <a
              href={SMARTCA_PDF.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10"
            >
              Xem tài liệu PDF
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl gap-10 px-4 py-10 sm:px-6">
        <nav
          aria-label="Mục lục"
          className="sticky top-28 hidden h-fit w-56 shrink-0 lg:block"
        >
          <span className="mb-3 block text-xs font-bold uppercase tracking-widest text-muted">
            Mục lục
          </span>
          <ul className="space-y-1 border-l border-border">
            {SMARTCA_SECTIONS.map(s => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-muted hover:border-primary hover:text-primary"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 space-y-14">
          <Section id="chuan-bi" eyebrow="Bước 0" title="Chuẩn bị">
            <div className="grid gap-4 sm:grid-cols-3">
              {SMARTCA_REQUIREMENTS.map(r => (
                <div
                  key={r.title}
                  className="rounded-xl border border-border bg-surface p-4"
                >
                  <h3 className="text-sm font-bold text-fg">{r.title}</h3>
                  <p className="mt-1 text-sm text-muted">{r.body}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="video" eyebrow="Xem trước" title="Video hướng dẫn">
            <div className="grid gap-6 md:grid-cols-2">
              {SMARTCA_FILE_VIDEOS.map(v => (
                <VideoFileCard key={v.id} {...v} />
              ))}
              {SMARTCA_VIDEOS.map(v => (
                <VideoCard key={v.id} {...v} />
              ))}
            </div>
          </Section>

          <Section
            id="cai-dat"
            eyebrow="Phần 1"
            title="Cài đặt và kích hoạt VNPT SmartCA"
          >
            <Timeline steps={SMARTCA_SETUP_STEPS} />
          </Section>

          <Section
            id="ky-hop-dong"
            eyebrow="Phần 2"
            title="Ký hợp đồng trên TH-PropTech"
          >
            <Timeline steps={SMARTCA_SIGN_STEPS} />
            <p className="rounded-xl border-l-4 border-primary bg-surface p-4 text-sm text-fg">
              <strong className="text-primary">Lưu ý an toàn: </strong>
              Mật khẩu, mã PIN và mã kích hoạt chỉ nhập trong ứng dụng VNPT
              SmartCA. TH-PropTech không bao giờ hỏi các thông tin này. Chỉ
              duyệt giao dịch khi chính bạn vừa gửi yêu cầu ký.
            </p>
            <Link
              href={'/rental-applications' as Route}
              className="inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Đến trang hợp đồng và đơn thuê
            </Link>
          </Section>

          <Section id="loi-thuong-gap" eyebrow="Hỗ trợ" title="Lỗi thường gặp">
            <div className="space-y-3">
              {SMARTCA_TROUBLES.map(t => (
                <details
                  key={t.problem}
                  className="group rounded-xl border border-border bg-surface p-4"
                >
                  <summary className="cursor-pointer text-sm font-bold text-fg">
                    {t.problem}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {t.solution}
                  </p>
                </details>
              ))}
            </div>
            <p className="text-sm text-muted">
              Tổng đài miễn phí của VNPT:{' '}
              <strong className="text-fg">{SMARTCA_HOTLINE}</strong>
            </p>
          </Section>

          <Section id="nguon" eyebrow="Kiểm chứng" title="Tài liệu và nguồn">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
              <div>
                <span className="block text-sm font-bold text-fg">
                  {SMARTCA_PDF.title}
                </span>
                <span className="text-xs text-muted">{SMARTCA_PDF.meta}</span>
              </div>
              <div className="flex gap-2">
                <a
                  href={SMARTCA_PDF.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                >
                  Xem PDF
                </a>
                <a
                  href={SMARTCA_PDF.href}
                  download
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Tải về
                </a>
              </div>
            </div>
            <SourceBox />
          </Section>
        </main>
      </div>

      <Footer />
    </div>
  )
}
