import { describe, expect, it } from 'vitest'
import {
  SMARTCA_SECTIONS,
  SMARTCA_SETUP_STEPS,
  SMARTCA_SIGN_STEPS,
  SMARTCA_FILE_VIDEOS,
  SMARTCA_SOURCES,
  SMARTCA_VIDEOS,
} from './smartca-guide-data'

describe('Hướng dẫn VNPT SmartCA', () => {
  it('có đủ bước cài đặt, ký hợp đồng, video và nguồn', () => {
    expect(SMARTCA_SETUP_STEPS.length).toBeGreaterThan(0)
    expect(SMARTCA_SIGN_STEPS.length).toBeGreaterThan(0)
    expect(SMARTCA_VIDEOS.length).toBeGreaterThan(0)
    expect(SMARTCA_SOURCES.length).toBeGreaterThan(0)
  })

  it('video của TH-PropTech là liên kết https tới file mp4', () => {
    expect(SMARTCA_FILE_VIDEOS).toHaveLength(4)
    for (const v of SMARTCA_FILE_VIDEOS) {
      expect(v.src.startsWith('https://')).toBe(true)
      expect(v.src.endsWith('.mp4')).toBe(true)
    }
  })

  it('có video lập hợp đồng cho chủ nhà (web) và khách thuê (mobile), id không trùng', () => {
    const ids = SMARTCA_FILE_VIDEOS.map(v => v.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('lap-hop-dong-chu-nha-web')
    expect(ids).toContain('lap-hop-dong-khach-thue-mobile')
  })

  it('mọi nguồn trích dẫn là liên kết https', () => {
    for (const s of SMARTCA_SOURCES) expect(s.href).toMatch(/^https:\/\//)
  })

  it('id mục lục không trùng', () => {
    const ids = SMARTCA_SECTIONS.map(s => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
