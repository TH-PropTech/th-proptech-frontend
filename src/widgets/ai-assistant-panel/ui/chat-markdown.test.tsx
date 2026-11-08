import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { ChatMarkdown, parseChatMarkdown } from './chat-markdown'
import { chatErrorFromCode, chatErrorFromStatus } from './chat-errors'

describe('ChatMarkdown', () => {
  it('renders bold, italic, inline code and lists', () => {
    const { container } = render(
      <ChatMarkdown
        text={
          '**Đặt cọc** là *thỏa thuận* dùng `HĐ`\n\n- Mục một\n- Mục hai\n\n1. Bước một\n2. Bước hai'
        }
      />
    )
    expect(container.querySelector('strong')?.textContent).toBe('Đặt cọc')
    expect(container.querySelector('em')?.textContent).toBe('thỏa thuận')
    expect(container.querySelector('code')?.textContent).toBe('HĐ')
    expect(container.querySelectorAll('ul li')).toHaveLength(2)
    expect(container.querySelectorAll('ol li')).toHaveLength(2)
  })

  it('shows the raw asterisks of a plain price range instead of eating them', () => {
    const { container } = render(<ChatMarkdown text="Giá 5 * 3 = 15" />)
    expect(container.textContent).toBe('Giá 5 * 3 = 15')
  })

  it('links only http(s) addresses and opens them safely', () => {
    const { container } = render(
      <ChatMarkdown text="[Cổng DVC](https://dichvucong.gov.vn) và [xấu](javascript:alert(1)) và https://example.com/a" />
    )
    const links = [...container.querySelectorAll('a')]
    expect(links.map(a => a.getAttribute('href'))).toEqual([
      'https://dichvucong.gov.vn',
      'https://example.com/a',
    ])
    expect(
      links.every(a => a.getAttribute('rel') === 'noopener noreferrer')
    ).toBe(true)
    expect(links.every(a => a.getAttribute('target') === '_blank')).toBe(true)
    // the unsafe markup stays as inert text; it never becomes a link
    expect(container.querySelector('a[href^="javascript"]')).toBeNull()
    expect(container.textContent).toContain('[xấu](javascript:alert(1))')
  })

  it('never turns text into HTML', () => {
    const { container } = render(
      <ChatMarkdown
        text={'<img src=x onerror=alert(1)> <script>alert(1)</script>'}
      />
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('script')).toBeNull()
    expect(container.textContent).toContain('<script>alert(1)</script>')
  })

  it('renders a pipe table with its header and rows', () => {
    const { container } = render(
      <ChatMarkdown
        text={'| Loại | Mức |\n| --- | --- |\n| Cọc | 1 tháng |\n| Phí | 0 |'}
      />
    )
    expect(
      [...container.querySelectorAll('th')].map(t => t.textContent)
    ).toEqual(['Loại', 'Mức'])
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2)
  })

  it('keeps line breaks inside a paragraph and splits paragraphs on blank lines', () => {
    const blocks = parseChatMarkdown('dòng 1\ndòng 2\n\nđoạn 2')
    expect(blocks).toEqual([
      { kind: 'paragraph', lines: ['dòng 1', 'dòng 2'] },
      { kind: 'paragraph', lines: ['đoạn 2'] },
    ])
  })
})

const RENTAL_PROCESS_ANSWER = [
  'Quy trình thuê phòng tại TH-PropTech gồm 5 bước:',
  '',
  '1. **Tìm căn hộ**',
  '   - Lọc theo khu vực, giá',
  '   - Xem ảnh và mô tả',
  '2. **Đặt lịch xem**',
  '   - Chọn ngày giờ phù hợp',
  '   - Chủ nhà xác nhận lịch',
  '',
  '3. **Nộp hồ sơ thuê**',
  '   - Điền thông tin cá nhân',
  '   - Chờ chủ nhà duyệt',
  '4. **Ký hợp đồng**',
  '   - Xem lại điều khoản',
  '   - Ký xác nhận trực tuyến',
  '5. **Thanh toán và nhận phòng**',
  '   - Thanh toán tiền cọc',
  '   - Nhận bàn giao căn hộ',
  '',
  'Bạn cần hỗ trợ bước nào?',
].join('\n')

describe('ChatMarkdown nested lists', () => {
  it('renders the rental process answer as one numbered list with nested bullets', () => {
    const { container } = render(<ChatMarkdown text={RENTAL_PROCESS_ANSWER} />)
    const lists = container.querySelectorAll('ol')
    expect(lists).toHaveLength(1)
    const ol = lists[0]
    expect(ol?.getAttribute('start')).toBe('1')
    const topItems = container.querySelectorAll('ol > li')
    expect(topItems).toHaveLength(5)
    expect(
      [...topItems].map(li => li.querySelector('strong')?.textContent)
    ).toEqual([
      'Tìm căn hộ',
      'Đặt lịch xem',
      'Nộp hồ sơ thuê',
      'Ký hợp đồng',
      'Thanh toán và nhận phòng',
    ])
    expect(container.querySelectorAll('ol > li ul')).toHaveLength(5)
    expect(container.querySelectorAll('ol > li ul > li')).toHaveLength(10)
    expect(container.querySelector('ul')?.className).toContain('ml-4')
    const paragraphs = [...container.querySelectorAll(':scope > div > p')]
    expect(paragraphs.map(p => p.textContent)).toEqual([
      'Quy trình thuê phòng tại TH-PropTech gồm 5 bước:',
      'Bạn cần hỗ trợ bước nào?',
    ])
  })

  it('keeps the original number when a list starts at 3', () => {
    const blocks = parseChatMarkdown('3. Ba\n4. Bốn')
    expect(blocks).toEqual([
      {
        kind: 'list',
        ordered: true,
        start: 3,
        items: [
          { text: 'Ba', children: [] },
          { text: 'Bốn', children: [] },
        ],
      },
    ])
    const { container } = render(<ChatMarkdown text={'3. Ba\n4. Bốn'} />)
    expect(container.querySelector('ol')?.getAttribute('start')).toBe('3')
  })

  it('treats a 1-space indent as the same level and a tab as a child', () => {
    const sameLevel = parseChatMarkdown('- a\n - b')
    expect(sameLevel).toHaveLength(1)
    expect(sameLevel[0]).toMatchObject({
      kind: 'list',
      items: [
        { text: 'a', children: [] },
        { text: 'b', children: [] },
      ],
    })
    expect(parseChatMarkdown('1. a\n\t- con')[0]).toMatchObject({
      items: [{ text: 'a', children: [{ kind: 'list', ordered: false }] }],
    })
  })

  it('ends a list at a blank line followed by plain text or a different list type', () => {
    expect(parseChatMarkdown('- a\n\nđoạn').map(b => b.kind)).toEqual([
      'list',
      'paragraph',
    ])
    expect(parseChatMarkdown('- a\n\n1. b').map(b => b.kind)).toEqual([
      'list',
      'list',
    ])
    expect(parseChatMarkdown('- a\n1. b').map(b => b.kind)).toEqual([
      'list',
      'list',
    ])
    expect(parseChatMarkdown('- a\nkhông thụt').map(b => b.kind)).toEqual([
      'list',
      'paragraph',
    ])
    expect(parseChatMarkdown('- a\n\n')).toHaveLength(1)
  })

  it('keeps an indented paragraph continuation inside the item', () => {
    expect(
      parseChatMarkdown('1. Bước\n\n   giải thích thêm\n2. Tiếp')[0]
    ).toMatchObject({
      items: [
        {
          text: 'Bước',
          children: [{ kind: 'paragraph', lines: ['giải thích thêm'] }],
        },
        { text: 'Tiếp', children: [] },
      ],
    })
  })

  it('returns no blocks for empty or blank text', () => {
    expect(parseChatMarkdown('')).toEqual([])
    expect(parseChatMarkdown('  \n\n')).toEqual([])
    const { container } = render(<ChatMarkdown text="" />)
    expect(container.textContent).toBe('')
  })
})

describe('ChatMarkdown blocks and inline details', () => {
  it.each(['---', '***', '___', '* * *', ' - - - '])(
    'renders the rule "%s" as <hr> instead of a bullet',
    rule => {
      const { container } = render(
        <ChatMarkdown text={`trên\n\n${rule}\n\ndưới`} />
      )
      expect(container.querySelector('hr')?.className).toContain(
        'border-[var(--border)]'
      )
      expect(container.querySelector('ul')).toBeNull()
    }
  )

  it('keeps "--" and a lone dash as text, not a rule', () => {
    expect(parseChatMarkdown('--').map(b => b.kind)).toEqual(['paragraph'])
  })

  it('leaves trailing punctuation of a bare link outside the link', () => {
    const { container } = render(
      <ChatMarkdown text="Xem https://example.com/a. Hoặc https://b.vn/x?y=1), rồi https://c.vn!" />
    )
    expect(
      [...container.querySelectorAll('a')].map(a => a.getAttribute('href'))
    ).toEqual(['https://example.com/a', 'https://b.vn/x?y=1', 'https://c.vn'])
    expect(container.textContent).toBe(
      'Xem https://example.com/a. Hoặc https://b.vn/x?y=1), rồi https://c.vn!'
    )
  })

  it('parses links and code inside bold and italic', () => {
    const { container } = render(
      <ChatMarkdown text="**Xem [Luật](https://luat.vn) và `mã`** cùng *đọc https://a.vn*" />
    )
    const strong = container.querySelector('strong')
    expect(strong?.querySelector('a')?.getAttribute('href')).toBe(
      'https://luat.vn'
    )
    expect(strong?.querySelector('code')?.textContent).toBe('mã')
    expect(container.querySelector('em a')?.getAttribute('href')).toBe(
      'https://a.vn'
    )
  })

  it('does not treat a pipe line without a separator row as a table', () => {
    const { container } = render(
      <ChatMarkdown text={'Giá | Diện tích | Phòng\n5 triệu | 40m2 | 2'} />
    )
    expect(container.querySelector('table')).toBeNull()
    expect(container.textContent).toContain('Giá | Diện tích | Phòng')
  })

  it('accepts aligned separator rows', () => {
    const blocks = parseChatMarkdown('| A | B |\n|:---|---:|\n| 1 | 2 |')
    expect(blocks).toEqual([
      {
        kind: 'table',
        rows: [
          ['A', 'B'],
          ['1', '2'],
        ],
      },
    ])
  })

  it('renders "> " lines as a quote with nested formatting', () => {
    const { container } = render(
      <ChatMarkdown text={'> **Lưu ý**: cọc\n> - mục'} />
    )
    const quote = container.querySelector('blockquote')
    expect(quote?.className).toContain('border-l-2')
    expect(quote?.querySelector('strong')?.textContent).toBe('Lưu ý')
    expect(quote?.querySelectorAll('li')).toHaveLength(1)
  })

  it('renders fenced code verbatim without formatting', () => {
    const text = '```\n**không đậm** <b>x</b>\n  - không phải mục\n```\nsau'
    const { container } = render(<ChatMarkdown text={text} />)
    const pre = container.querySelector('pre')
    expect(pre?.className).toContain('overflow-x-auto')
    expect(pre?.querySelector('code')?.textContent).toBe(
      '**không đậm** <b>x</b>\n  - không phải mục'
    )
    expect(container.querySelector('strong')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelector('li')).toBeNull()
    expect(container.querySelector('p')?.textContent).toBe('sau')
  })

  it('keeps an unclosed code fence open to the end', () => {
    expect(parseChatMarkdown('```\na\nb')).toEqual([
      { kind: 'code', text: 'a\nb' },
    ])
  })

  it('turns backslash escapes into literal characters', () => {
    const { container } = render(
      <ChatMarkdown text={'\\*\\*không đậm\\*\\* \\`x\\` a\\\\b'} />
    )
    expect(container.querySelector('strong')).toBeNull()
    expect(container.querySelector('code')).toBeNull()
    expect(container.textContent).toBe('**không đậm** `x` a\\b')
    expect(parseChatMarkdown('\\- không phải mục').map(b => b.kind)).toEqual([
      'paragraph',
    ])
    expect(
      parseChatMarkdown('\\# không phải tiêu đề').map(b => b.kind)
    ).toEqual(['paragraph'])
  })

  it('renders a heading', () => {
    const { container } = render(<ChatMarkdown text="## Tiêu đề" />)
    expect(container.querySelector('p.font-semibold')?.textContent).toBe(
      'Tiêu đề'
    )
  })
})

describe('chat error classification', () => {
  it('maps the backend error code and offers a retry only when it can help', () => {
    expect(chatErrorFromCode(undefined)).toBeNull()
    expect(chatErrorFromCode('quota')).toMatchObject({
      kind: 'quota',
      retryable: true,
    })
    expect(chatErrorFromCode('timeout')?.message).toContain('chậm')
    expect(chatErrorFromCode('config')).toMatchObject({ retryable: false })
    expect(chatErrorFromCode('something-new')).toMatchObject({
      kind: 'upstream',
    })
  })

  it('maps HTTP statuses and a missing status (network) to different messages', () => {
    expect(chatErrorFromStatus(429).kind).toBe('quota')
    expect(chatErrorFromStatus(400)).toMatchObject({
      kind: 'tooLong',
      retryable: false,
    })
    expect(chatErrorFromStatus(500).kind).toBe('upstream')
    expect(chatErrorFromStatus(undefined)).toMatchObject({
      kind: 'network',
      retryable: true,
    })
    const messages = new Set(
      [429, 400, 500, undefined].map(s => chatErrorFromStatus(s).message)
    )
    expect(messages.size).toBe(4)
  })
})
