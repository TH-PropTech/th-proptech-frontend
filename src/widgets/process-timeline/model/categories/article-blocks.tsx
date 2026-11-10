import * as React from 'react'

/** Khối trình bày dùng chung cho các bài Cẩm nang (giữ một kiểu chữ / khoảng cách duy nhất). */
export function Prose({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="space-y-4 text-xs md:text-sm text-muted leading-relaxed">
      {children}
    </div>
  )
}

export function Lead({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return <p className="font-bold text-fg text-sm">{children}</p>
}

export function H3({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return <h3 className="font-bold text-fg text-sm mt-6">{children}</h3>
}

export function Steps({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return <ol className="list-decimal pl-5 space-y-3">{children}</ol>
}

export function Bullets({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return <ul className="list-disc pl-5 space-y-2">{children}</ul>
}

/** Video YouTube nhúng (nocookie, tải lười) kèm liên kết mở trên YouTube. */
export function VideoEmbed({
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
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-black">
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
      <figcaption className="text-xs">
        <strong className="text-fg">{title}</strong> · {source} ·{' '}
        <a
          href={`https://www.youtube.com/watch?v=${id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline font-semibold"
        >
          Xem trên YouTube
        </a>
      </figcaption>
    </figure>
  )
}

/** Thẻ tải tài liệu PDF: mở trong tab mới hoặc tải về. */
export function PdfCard({
  href,
  title,
  meta,
}: {
  href: string
  title: string
  meta: string
}): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4">
      <div>
        <span className="block font-bold text-fg text-sm">{title}</span>
        <span className="text-xs">{meta}</span>
      </div>
      <div className="flex gap-2">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
        >
          Xem PDF
        </a>
        <a
          href={href}
          download
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Tải về
        </a>
      </div>
    </div>
  )
}

export interface SourceRef {
  label: string
  href: string
  detail: string
}

/** Khung trích dẫn nguồn chính thức, đặt giữa bài, chữ lớn, để người đọc kiểm chứng. */
export function SourceNote({
  issuer,
  retrievedAt,
  sources,
}: {
  issuer: string
  retrievedAt: string
  sources: SourceRef[]
}): React.ReactElement {
  return (
    <aside
      aria-label="Nguồn tham chiếu chính thức"
      className="mx-auto my-6 w-full max-w-2xl rounded-xl border-2 border-primary bg-primary/5 p-5 text-center"
    >
      <span className="block text-base md:text-lg font-extrabold text-primary uppercase tracking-wide">
        Nội dung theo nguồn chính thức của {issuer}
      </span>
      <p className="mt-2 text-sm md:text-base text-fg">
        Các bước, tên màn hình và số liệu trong bài này được trích và tóm lược
        từ tài liệu, video và trang hỗ trợ do {issuer} công bố. TH-PropTech
        không phải đơn vị cung cấp chữ ký số và không thay đổi quy trình của{' '}
        {issuer}.
      </p>
      <ul className="mt-4 space-y-2 text-left text-xs md:text-sm">
        {sources.map(s => (
          <li key={s.href}>
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              {s.label}
            </a>
            <span className="block">{s.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs">
        Đối chiếu ngày {retrievedAt}. Nếu giao diện ứng dụng khác bài viết, hãy
        theo hướng dẫn mới nhất của {issuer}.
      </p>
    </aside>
  )
}

export function Note({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="pl-4 border-l-2 border-primary mt-6">
      <span className="font-bold text-primary text-xs block mb-1">{title}</span>
      {children}
    </div>
  )
}
