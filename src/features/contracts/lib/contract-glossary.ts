export interface GlossaryEntry {
  title: string
  body: string
  /** Các ý chi tiết, hiển thị dạng danh sách dưới phần mô tả. */
  points?: readonly string[]
}

/** Giải thích ngắn cho các thuật ngữ không thể bỏ khỏi giao diện hợp đồng. */
export const GLOSSARY = {
  contentHash: {
    title: 'Mã xác thực nội dung',
    body: 'Dãy ký tự được tạo ra từ toàn bộ nội dung hợp đồng, như dấu vân tay. Chỉ cần sửa một ký tự trong hợp đồng thì mã này sẽ khác, nên dùng để chứng minh nội dung chưa bị thay đổi.',
  },
  ledgerTrace: {
    title: 'Lưu vết chống sửa đổi',
    body: 'Mã xác thực và chữ ký của hợp đồng được ghi vào một hệ thống lưu trữ mà không ai (kể cả hai bên) sửa hoặc xóa được. Khi cần đối chiếu, hệ thống so lại với bản đã lưu.',
  },
  transactionId: {
    title: 'Mã giao dịch lưu vết',
    body: 'Số hiệu của lần ghi hợp đồng vào hệ thống lưu vết. Dùng để tra cứu hoặc cung cấp khi cần xác minh bản ghi.',
  },
  signatureCertificate: {
    title: 'Chứng thư số',
    body: 'Giấy xác nhận điện tử do nhà cung cấp (VNPT SmartCA) cấp, gắn chữ ký với đúng một người. Số hiệu chứng thư giúp tra cứu ai đã ký.',
  },
  signatureHash: {
    title: 'Mã xác thực chữ ký',
    body: 'Dãy ký tự đại diện cho chữ ký số của bên đã ký, dùng để đối chiếu chữ ký không bị thay thế.',
  },
  testMode: {
    title: 'Chế độ thử nghiệm',
    body: 'Hợp đồng đang chạy trong môi trường kiểm thử: việc lưu vết chỉ được mô phỏng, chưa ghi lên hệ thống thật.',
  },
  changeRequest: {
    title: 'Yêu cầu chỉnh sửa hợp đồng nháp',
    body: 'Dùng để hai bên thương lượng nội dung khi hợp đồng còn là bản nháp.',
    points: [
      'Khi nào: chỉ khi hợp đồng chưa khóa nội dung. Đã khóa, đang chờ ký hoặc đang hiệu lực thì dùng "Phụ lục".',
      'Ai gửi: chủ nhà hoặc người thuê. Bên còn lại là người quyết định.',
      'Đổi được: tiền thuê, tiền cọc, thời hạn, ngày thanh toán, lãi chậm trả, số ngày báo trước chấm dứt, điều khoản riêng.',
      'Bên kia đồng ý: nội dung mới được ghi vào bản nháp và lưu lại lịch sử thay đổi. Từ chối: hợp đồng giữ nguyên.',
      'Mỗi lần chỉ có một yêu cầu đang chờ. Người gửi có thể hủy; không ai tự duyệt yêu cầu của mình.',
      'Yêu cầu hết hạn sau 7 ngày nếu không có phản hồi, và không được vi phạm quy định pháp luật về thuê nhà.',
    ],
  },
  amendment: {
    title: 'Phụ lục và phiên bản thương mại',
    body: 'Dùng để đổi giá thuê hoặc điều khoản riêng sau khi hợp đồng đã khóa nội dung.',
    points: [
      'Khi nào: hợp đồng đã khóa, đã ký hoặc đang hiệu lực. Hợp đồng còn nháp thì dùng "Yêu cầu chỉnh sửa".',
      'Hợp đồng gốc không bị sửa. Phụ lục là văn bản riêng, đi kèm hợp đồng.',
      'Phụ lục chỉ có hiệu lực khi đủ chữ ký hai bên và tới ngày áp dụng.',
      'Bên còn lại có thể từ chối; phụ lục chưa ký có thể hủy.',
    ],
  },
  termination: {
    title: 'Chấm dứt hợp đồng',
    body: 'Chỉ dùng được khi hợp đồng đang hiệu lực và bạn là một bên của hợp đồng.',
    points: [
      'Thỏa thuận: hai bên cùng đồng ý chấm dứt. Bên kia đồng ý thì có hiệu lực vào ngày đã chọn; từ chối thì yêu cầu đóng lại.',
      'Đơn phương: gửi thông báo kèm căn cứ pháp lý. Ngày hiệu lực sớm nhất là hôm nay cộng 30 ngày, hoặc số ngày báo trước ghi trong hợp đồng nếu dài hơn.',
      'Văn bản được tạo thành PDF, gắn mã xác thực và lưu vết chống sửa đổi. Bên kia nhận thông báo ngay.',
      'Đến ngày hiệu lực, hệ thống tự chuyển hợp đồng sang "Đã chấm dứt" (chạy mỗi ngày lúc 1 giờ sáng) và miễn các kỳ tiền thuê chưa trả có hạn sau ngày đó.',
      'Việc trả nhà, quyết toán và hoàn cọc vẫn thực hiện ở bước "Trả nhà & hoàn cọc".',
      'Người gửi có thể hủy yêu cầu khi chưa có hiệu lực.',
    ],
  },
} as const satisfies Record<string, GlossaryEntry>

export type GlossaryTerm = keyof typeof GLOSSARY
