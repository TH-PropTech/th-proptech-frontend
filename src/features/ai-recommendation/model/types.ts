export interface SurveyState {
  age: number
  income: number
  /** Phường mong muốn; chuỗi rỗng = bất kỳ phường nào trong Tỉnh/Thành. */
  preferred_district: string
  /** Tỉnh/Thành mong muốn (địa chỉ 2 cấp mới). */
  preferred_city: string
  rooms: number
  has_gym: boolean
  has_parking: boolean
}

export interface RecommendationResult {
  id: string | number
  name: string
  /** Nhãn khu vực đã ghép sẵn: "Phường X, TP. Hồ Chí Minh". */
  district: string
  city?: string
  ward?: string
  rent_price: number
  rooms: number
  has_gym: boolean
  has_parking: boolean
  image_url?: string
  match_score: number
  reasons: string[]
  confidence: 'Cao' | 'Trung bình' | 'Thấp'
  contributions: {
    finance: number
    location: number
    demographics: number
    amenities: number
  }
}

/** Tỉnh/Thành đang có căn hộ trống, kèm các Phường. */
export interface RecommendationLocation {
  city: string
  count: number
  wards: Array<{ name: string; count: number }>
}
