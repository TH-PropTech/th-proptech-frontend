/**
 * Block-level parser for the small markdown subset the assistant writes. It returns plain data;
 * `chat-markdown.tsx` turns it into React elements (never HTML strings).
 */

export interface ListItem {
  text: string
  children: Block[]
}

export type Block =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'heading'; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'hr' }
  | { kind: 'quote'; children: Block[] }
  | { kind: 'code'; text: string }

const ITEM_RE = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/
const HEADING_RE = /^\s*#{1,4}\s+(.*)$/
const HR_RE = /^\s*([-*_])(\s*\1){2,}\s*$/
const QUOTE_RE = /^\s*>\s?(.*)$/
const FENCE_RE = /^\s*```/
const TABLE_ROW_RE = /^\s*\|?.+\|.+\|?\s*$/
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/
/** Children of a list item are indented at least this many columns deeper than its marker. */
const CHILD_INDENT = 2

type Parsed = { block: Block; next: number }

const expandTabs = (line: string): string =>
  line.replace(/^[ \t]+/, ws => ws.replace(/\t/g, '    '))

const indentOf = (line: string): number => /^ */.exec(line)?.[0].length ?? 0

const isBlank = (line: string | undefined): boolean =>
  (line ?? '').trim() === ''

function dedent(lines: string[]): string[] {
  const widths = lines.filter(l => !isBlank(l)).map(indentOf)
  const cut = widths.length > 0 ? Math.min(...widths) : 0
  return lines.map(l => l.slice(cut))
}

function splitRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim())
}

function parseCode(lines: string[], i: number): Parsed {
  const body: string[] = []
  let j = i + 1
  while (j < lines.length && !FENCE_RE.test(lines[j] ?? ''))
    body.push(lines[j++] ?? '')
  return { block: { kind: 'code', text: body.join('\n') }, next: j + 1 }
}

function parseQuote(lines: string[], i: number): Parsed {
  const inner: string[] = []
  let j = i
  let m = QUOTE_RE.exec(lines[j] ?? '')
  while (m && j < lines.length) {
    inner.push(m[1] ?? '')
    m = QUOTE_RE.exec(lines[++j] ?? '')
  }
  return {
    block: { kind: 'quote', children: parseChatMarkdown(inner.join('\n')) },
    next: j,
  }
}

function isTableStart(lines: string[], i: number): boolean {
  const line = lines[i] ?? ''
  const next = lines[i + 1] ?? ''
  return (
    TABLE_ROW_RE.test(line) &&
    (line.match(/\|/g)?.length ?? 0) >= 2 &&
    next.includes('|') &&
    TABLE_SEPARATOR_RE.test(next)
  )
}

function parseTable(lines: string[], i: number): Parsed {
  const rows = [splitRow(lines[i] ?? '')]
  let j = i + 2 // skip the separator row
  while (j < lines.length && TABLE_ROW_RE.test(lines[j] ?? ''))
    rows.push(splitRow(lines[j++] ?? ''))
  return { block: { kind: 'table', rows }, next: j }
}

function parseList(lines: string[], i: number): Parsed {
  const first = ITEM_RE.exec(expandTabs(lines[i] ?? '')) ?? []
  const baseIndent = (first[1] ?? '').length
  const ordered = /\d/.test(first[2] ?? '')
  const raw: { text: string; childLines: string[] }[] = []
  let j = i
  while (j < lines.length) {
    const line = expandTabs(lines[j] ?? '')
    const current = raw[raw.length - 1]
    if (isBlank(line)) {
      // A blank line ends the list only when the next content line does not continue it.
      let k = j + 1
      while (k < lines.length && isBlank(lines[k])) k++
      const nextLine = lines[k]
      if (
        nextLine === undefined ||
        !continuesList(expandTabs(nextLine), baseIndent, ordered)
      )
        break
      current?.childLines.push('')
      j++
      continue
    }
    const m = ITEM_RE.exec(line)
    if (m && indentOf(line) < baseIndent + CHILD_INDENT) {
      if (/\d/.test(m[2] ?? '') !== ordered) break
      raw.push({ text: m[3] ?? '', childLines: [] })
    } else if (current && indentOf(line) >= baseIndent + CHILD_INDENT) {
      current.childLines.push(line)
    } else {
      break
    }
    j++
  }
  const items = raw.map(item => ({
    text: item.text,
    children: parseChatMarkdown(dedent(item.childLines).join('\n')),
  }))
  const start = ordered ? Number.parseInt(first[2] ?? '1', 10) : 1
  return { block: { kind: 'list', ordered, start, items }, next: j }
}

function continuesList(
  line: string,
  baseIndent: number,
  ordered: boolean
): boolean {
  if (indentOf(line) >= baseIndent + CHILD_INDENT) return true
  const m = ITEM_RE.exec(line)
  return !!m && /\d/.test(m[2] ?? '') === ordered
}

/** Returns the block starting at line `i`, or null when the line is plain paragraph text. */
function parseBlockAt(lines: string[], i: number): Parsed | null {
  const line = lines[i] ?? ''
  if (FENCE_RE.test(line)) return parseCode(lines, i)
  // checked before lists: "* * *" would otherwise look like a bullet
  if (HR_RE.test(line)) return { block: { kind: 'hr' }, next: i + 1 }
  const heading = HEADING_RE.exec(line)
  if (heading)
    return { block: { kind: 'heading', text: heading[1] ?? '' }, next: i + 1 }
  if (QUOTE_RE.test(line)) return parseQuote(lines, i)
  if (isTableStart(lines, i)) return parseTable(lines, i)
  if (ITEM_RE.test(line)) return parseList(lines, i)
  return null
}

export function parseChatMarkdown(text: string): Block[] {
  const blocks: Block[] = []
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  let paragraph: string[] = []
  const flush = (): void => {
    if (paragraph.length > 0)
      blocks.push({ kind: 'paragraph', lines: paragraph })
    paragraph = []
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ''
    if (isBlank(line)) {
      flush()
      i++
      continue
    }
    const parsed = parseBlockAt(lines, i)
    if (parsed) {
      flush()
      blocks.push(parsed.block)
      i = parsed.next
    } else {
      paragraph.push(line)
      i++
    }
  }
  flush()
  return blocks
}
