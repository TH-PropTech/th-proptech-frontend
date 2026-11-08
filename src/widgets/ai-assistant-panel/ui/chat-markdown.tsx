import * as React from 'react'
import {
  parseChatMarkdown,
  type Block,
  type ListItem,
} from './chat-markdown-parser'

export { parseChatMarkdown }

/**
 * Renders the small markdown subset the assistant writes: **bold**, *italic*, `code`, [text](https://…),
 * bare http(s) links, nested "- " / "1. " lists, "#" headings, pipe tables, "> " quotes, ``` code
 * blocks, "---" rules and backslash escapes. It builds React elements only (no HTML injection) and
 * links are limited to http(s), so model or scraped text cannot run script.
 */

const INLINE_RE =
  /(\\[*_`\\[\]#>|-]|\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<)]+|\*[^*\s][^*\n]*\*)/g
const URL_TRAILING_PUNCTUATION_RE = /[.,;:!?)]+$/

function renderToken(token: string, key: string): React.ReactNode {
  if (token.startsWith('\\')) return token.slice(1)
  if (token.startsWith('**')) {
    return <strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>
  }
  if (token.startsWith('`')) {
    return (
      <code
        key={key}
        className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[0.85em]"
      >
        {token.slice(1, -1)}
      </code>
    )
  }
  if (token.startsWith('[')) {
    const label = token.slice(1, token.indexOf(']('))
    const url = token.slice(token.indexOf('](') + 2, -1)
    return <ExternalLink key={key} href={url} label={label} />
  }
  if (token.startsWith('http')) {
    // "xem https://a.vn." — the sentence's punctuation is not part of the address
    const url = token.replace(URL_TRAILING_PUNCTUATION_RE, '')
    return (
      <React.Fragment key={key}>
        <ExternalLink href={url} label={url} />
        {token.slice(url.length)}
      </React.Fragment>
    )
  }
  return <em key={key}>{renderInline(token.slice(1, -1), key)}</em>
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let last = 0
  let index = 0
  for (const match of text.matchAll(INLINE_RE)) {
    const token = match[0]
    const start = match.index ?? 0
    if (start > last) out.push(text.slice(last, start))
    out.push(renderToken(token, `${keyPrefix}-${index++}`))
    last = start + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function ExternalLink({
  href,
  label,
}: {
  href: string
  label: string
}): React.ReactElement {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-[var(--primary)] underline underline-offset-2"
    >
      {label}
    </a>
  )
}

function renderList(
  block: Extract<Block, { kind: 'list' }>,
  key: string
): React.ReactNode {
  const className = `ml-4 space-y-0.5 ${block.ordered ? 'list-decimal' : 'list-disc'}`
  const items = block.items.map((item: ListItem, j) => (
    <li key={`${key}-${j}`}>
      {renderInline(item.text, `${key}-${j}`)}
      {item.children.length > 0 ? (
        <div className="mt-0.5 space-y-0.5">
          {renderBlocks(item.children, `${key}-${j}`)}
        </div>
      ) : null}
    </li>
  ))
  return block.ordered ? (
    <ol key={key} start={block.start} className={className}>
      {items}
    </ol>
  ) : (
    <ul key={key} className={className}>
      {items}
    </ul>
  )
}

function renderTable(rows: string[][], key: string): React.ReactNode {
  const [head, ...body] = rows
  return (
    <div key={key} className="overflow-x-auto">
      <table className="min-w-full border-collapse text-xs">
        <thead>
          <tr>
            {(head ?? []).map((cell, j) => (
              <th
                key={`${key}-h${j}`}
                className="border border-[var(--border)] px-2 py-1 text-left font-semibold"
              >
                {renderInline(cell, `${key}-h${j}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={`${key}-r${r}`}>
              {row.map((cell, c) => (
                <td
                  key={`${key}-r${r}c${c}`}
                  className="border border-[var(--border)] px-2 py-1 align-top"
                >
                  {renderInline(cell, `${key}-r${r}c${c}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function renderBlock(block: Block, key: string): React.ReactNode {
  switch (block.kind) {
    case 'heading':
      return (
        <p key={key} className="font-semibold">
          {renderInline(block.text, key)}
        </p>
      )
    case 'list':
      return renderList(block, key)
    case 'table':
      return renderTable(block.rows, key)
    case 'hr':
      return <hr key={key} className="border-[var(--border)]" />
    case 'quote':
      return (
        <blockquote
          key={key}
          className="space-y-1 border-l-2 border-[var(--border)] pl-3 text-[var(--muted)]"
        >
          {renderBlocks(block.children, key)}
        </blockquote>
      )
    case 'code':
      return (
        <pre
          key={key}
          className="overflow-x-auto rounded bg-[var(--surface-muted)] p-2 text-xs"
        >
          <code className="font-mono">{block.text}</code>
        </pre>
      )
    case 'paragraph':
      return (
        <p key={key}>
          {block.lines.map((line, j) => (
            <React.Fragment key={`${key}-${j}`}>
              {j > 0 ? <br /> : null}
              {renderInline(line, `${key}-${j}`)}
            </React.Fragment>
          ))}
        </p>
      )
  }
}

function renderBlocks(blocks: Block[], keyPrefix: string): React.ReactNode[] {
  return blocks.map((block, i) => renderBlock(block, `${keyPrefix}b${i}`))
}

export function ChatMarkdown({ text }: { text: string }): React.ReactElement {
  return (
    <div className="space-y-1.5 leading-relaxed">
      {renderBlocks(parseChatMarkdown(text), '')}
    </div>
  )
}
