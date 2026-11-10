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
