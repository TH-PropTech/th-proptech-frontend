/** Nhu cầu thuê nhà người dùng gửi lên để lưu (ghi đè bản cũ). */
export interface RentalNeedsInput {
  /** Ngân sách thuê mỗi tháng (VND). */
  monthlyBudget: number
  /** Tỉnh/Thành mong muốn (địa chỉ 2 cấp mới). */
  city: string
  /** Phường mong muốn; chuỗi rỗng = bất kỳ phường nào. */
  ward: string
  bedrooms: number
  needsGym: boolean
  needsParking: boolean
}

/** Nhu cầu thuê đã lưu trên server. */
export interface RentalNeeds extends RentalNeedsInput {
  /** ISO time của lần lưu gần nhất. */
  updatedAt: string
}

/** Căn hộ được gợi ý cho người dùng. */
export interface PersonalRecommendationItem {
  id: string
  name: string
  /** Nhãn khu vực đã ghép sẵn: "Phường X, TP. Hồ Chí Minh". */
  district: string
  city: string
  ward: string
  rent_price: number
  rooms: number
  image_url?: string
  /** Tối đa 2 lý do ngắn. */
  reasons: string[]
}

export interface PersonalRecommendations {
  hasNeeds: boolean
  /** Kết quả gần với nhu cầu (đã nới điều kiện giá). */
  relaxed: boolean
  items: PersonalRecommendationItem[]
}

/** Tỉnh/Thành đang có căn hộ trống, kèm các Phường. */
export interface RecommendationLocation {
  city: string
  count: number
  wards: Array<{ name: string; count: number }>
}
