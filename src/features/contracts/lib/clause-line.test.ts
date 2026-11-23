import { describe, expect, it } from 'vitest'
import { parseClauseLine } from './clause-line'

describe('parseClauseLine', () => {
  it('bolds a line wrapped in ** and strips the markers', () => {
    expect(parseClauseLine('**5. XÁC NHẬN ĐIỆN TỬ**')).toEqual({
      text: '5. XÁC NHẬN ĐIỆN TỬ',
      emphasis: true,
    })
  })

  it('keeps ordinary and indented lines as they are', () => {
    expect(parseClauseLine('  a) Mục con')).toEqual({
      text: '  a) Mục con',
      emphasis: false,
    })
  })
})
