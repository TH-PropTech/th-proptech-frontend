export interface GuideStep {
  title: string
  body: string
  tip?: string
}

export interface GuideVideo {
  id: string
  title: string
  source: string
}

export interface GuideSource {
  label: string
  href: string
  detail: string
}

export interface GuideTrouble {
  problem: string
  solution: string
}

export const SMARTCA_ISSUER = 'VNPT SmartCA'
export const SMARTCA_VERIFIED_AT = '10/11/2026'
export const SMARTCA_HOTLINE = '1800 1260'

export const SMARTCA_PDF = {
  href: '/guides/huong-dan-dang-ky-vnpt-smartca.pdf',
  title: 'Hướng dẫn đăng ký chứng thư số VNPT SmartCA online',
  meta: 'Tài liệu của VNPT (Ban CA&eContract), phiên bản 1.0, 42 trang, 5,6 MB',
} as const

export const SMARTCA_REQUIREMENTS: GuideStep[] = [
  {
    title: 'Điện thoại',
    body: 'Android 6.0 trở lên hoặc iPhone iOS 12.0 trở lên, có kết nối mạng.',
  },
  {
    title: 'Giấy tờ',
    body: 'Căn cước công dân gắn chip (hoặc CMND, hộ chiếu) còn hạn, chụp rõ nét.',
  },
  {
    title: 'Liên lạc',
    body: 'Số điện thoại chính chủ và email đang dùng được để nhận mã kích hoạt.',
  },
]

export interface GuideVideoFile {
  id: string
  title: string
  source: string
  src: string
}

const GUIDE_VIDEO_BASE =
  'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/apartments/guides/smartca'

/** Video do TH-PropTech quay: cùng một quy trình ký, một bản trên điện thoại và một bản trên web. */
export const SMARTCA_FILE_VIDEOS: GuideVideoFile[] = [
  {
    id: 'ky-tren-dien-thoai',
    title: 'Ký hợp đồng bằng VNPT SmartCA trên điện thoại',
    source: 'TH-PropTech',
    src: `${GUIDE_VIDEO_BASE}/huong-dan-ky-so-mobile.mp4`,
  },
  {
    id: 'ky-tren-web',
    title: 'Ký hợp đồng bằng VNPT SmartCA trên web',
    source: 'TH-PropTech',
    src: `${GUIDE_VIDEO_BASE}/huong-dan-ky-so-web.mp4`,
  },
  {
    id: 'lap-hop-dong-chu-nha-web',
    title: 'Lập và ký hợp đồng thuê nhà: chủ nhà trên web',
    source: 'TH-PropTech · duyệt hồ sơ, khóa hợp đồng, ký số',
    src: `${GUIDE_VIDEO_BASE}/huong-dan-lap-hop-dong-phan-1-chu-nha-web.mp4`,
  },
  {
    id: 'lap-hop-dong-khach-thue-mobile',
    title: 'Đăng ký thuê, ký và đặt cọc: khách thuê trên điện thoại',
    source: 'TH-PropTech · đăng ký thuê, ký số, đặt cọc',
    src: `${GUIDE_VIDEO_BASE}/huong-dan-lap-hop-dong-phan-2-khach-thue-mobile.mp4`,
  },
]

export const SMARTCA_VIDEOS: GuideVideo[] = [
  {
    id: 'hFDu7AU4NPM',
    title: 'Hướng dẫn kích hoạt tài khoản trên VNPT SmartCA',
    source: 'Kênh oneSME của VNPT',
  },
  {
    id: '5_T1cjt2Xt4',
    title: 'Đăng ký chữ ký số SmartCA qua VNeID',
    source: 'Kênh oneSME của VNPT',
  },
]

export const SMARTCA_SETUP_STEPS: GuideStep[] = [
  {
    title: 'Đăng ký dịch vụ',
    body: 'Vào smartca.vnpt.vn, chọn gói dịch vụ cá nhân, khai báo đúng họ tên và số giấy tờ, thanh toán rồi ký hợp đồng cung cấp dịch vụ bằng mã OTP gửi về điện thoại. Công dân cũng có thể tạo chữ ký số ngay trong ứng dụng VNeID theo video thứ hai.',
    tip: 'Mã OTP có hiệu lực 5 phút và chỉ được nhập sai tối đa 3 lần.',
  },
  {
    title: 'Tải ứng dụng VNPT SmartCA',
    body: 'Mở App Store (iPhone) hoặc CH Play (Android), tìm VNPT SmartCA rồi cài đặt.',
    tip: 'Đây là ứng dụng ký số từ xa của VNPT, khác với ứng dụng MyVNPT.',
  },
  {
    title: 'Nhập thông tin kích hoạt',
    body: 'Tên đăng nhập là số CCCD/CMND/hộ chiếu. Mã kích hoạt lấy từ email hoặc tin nhắn VNPT gửi. Sau đó tự đặt mật khẩu.',
    tip: 'Mật khẩu có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và ký tự đặc biệt.',
  },
  {
    title: 'Xác thực eKYC',
    body: 'Làm theo hướng dẫn trên màn hình để chụp hai mặt giấy tờ, rồi chụp chân dung để so khớp khuôn mặt.',
    tip: 'Chụp nơi đủ sáng, đủ bốn góc giấy tờ.',
  },
  {
    title: 'Tạo mã PIN',
    body: 'Đặt mã PIN gồm 6 số và nhập lại. Nên bật Sử dụng sinh trắc học để duyệt giao dịch bằng vân tay hoặc khuôn mặt, không cần gõ PIN.',
  },
  {
    title: 'Nhận chứng thư số và ký biên bản nghiệm thu',
    body: 'VNPT kiểm tra hồ sơ và cấp chứng thư. Khi ứng dụng báo chứng thư đã được cấp, nhấn Xác nhận ký số, rồi dùng PIN hoặc sinh trắc học để ký biên bản nghiệm thu. Ký xong là có thể dùng.',
  },
]

export const SMARTCA_SIGN_STEPS: GuideStep[] = [
  {
    title: 'Hoàn tất xác minh KYC',
    body: 'Tài khoản TH-PropTech cần được duyệt KYC (có số CCCD) và bản PDF hợp đồng đã được khóa nội dung.',
  },
  {
    title: 'Mở bước Ký số',
    body: 'Trong trang hợp đồng, đọc kỹ nội dung rồi chuyển sang bước Ký số. Nếu chưa ký được, hệ thống nêu rõ lý do.',
  },
  {
    title: 'Chuẩn bị ký',
    body: 'Nhấn Chuẩn bị ký VNPT SmartCA để hệ thống tải danh sách chứng thư số của bạn.',
  },
  {
    title: 'Chọn chứng thư và gửi yêu cầu',
    body: 'Nếu có nhiều chứng thư, chọn đúng chứng thư của bạn rồi nhấn Gửi yêu cầu ký VNPT SmartCA.',
  },
  {
    title: 'Duyệt trong ứng dụng VNPT SmartCA',
    body: 'Mở ứng dụng trên điện thoại, kiểm tra thông tin giao dịch và đồng ý ký. Trang web tự cập nhật trạng thái và có đồng hồ đếm ngược; bạn cũng có thể kiểm tra trạng thái hoặc hủy yêu cầu.',
    tip: 'Hết thời gian đếm ngược thì chỉ cần gửi yêu cầu ký lại.',
  },
  {
    title: 'Hoàn tất',
    body: 'Khi hiện "Đã ký", chữ ký của bạn đã được ghi nhận. Hợp đồng có hiệu lực khi cả chủ nhà và khách thuê đều ký và tiền cọc đã được xác nhận.',
  },
]

export const SMARTCA_TROUBLES: GuideTrouble[] = [
  {
    problem: 'eKYC không thành công',
    solution:
      'Họ tên hoặc số giấy tờ không khớp với giấy tờ, hoặc ảnh chân dung không khớp. Chụp lại nơi đủ sáng, rồi nhấn Trợ giúp trong ứng dụng để nhân viên VNPT hỗ trợ.',
  },
  {
    problem: 'Không thấy cửa sổ ký hợp đồng dịch vụ',
    solution:
      'Trình duyệt đang chặn cửa sổ bật lên. Cho phép cửa sổ bật lên cho trang đó rồi thử lại.',
  },
  {
    problem: 'Mã OTP hết hạn hoặc nhập sai',
    solution:
      'Mã có hiệu lực 5 phút và chỉ được nhập sai tối đa 3 lần. Chọn Gửi lại mã OTP khi cần. Sai quá 3 lần thì gọi tổng đài của VNPT.',
  },
  {
    problem: 'Yêu cầu ký bị từ chối, đã hủy hoặc hết hạn',
    solution:
      'Gửi lại yêu cầu ký mới trên TH-PropTech và duyệt trong ứng dụng đúng thời gian đếm ngược.',
  },
  {
    problem: 'Chứng thư không hợp lệ hoặc bị trùng',
    solution: 'Liên hệ VNPT SmartCA để kiểm tra chứng thư số của bạn.',
  },
  {
    problem: 'VNPT không duyệt hồ sơ hoặc lỗi khác',
    solution:
      'Gọi tổng đài miễn phí 1800 1260 của VNPT, hoặc xem trang câu hỏi thường gặp của VNPT SmartCA.',
  },
]

export const SMARTCA_SOURCES: GuideSource[] = [
  {
    label: 'Tài liệu Hướng dẫn sử dụng Đăng ký Chứng thư số Online',
    href: 'https://smartca.vnpt.vn/cms_img/upload/20230310091122H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20%C4%90%C4%83ng%20k%C3%BD%20SmartCA%20Full%2001.03.pdf',
    detail:
      'Tập đoàn VNPT, Ban CA&eContract, phiên bản 1.0, 42 trang. Nguồn của các bước đăng ký, tải app, kích hoạt, eKYC, PIN và lỗi thường gặp.',
  },
  {
    label: 'Trang chủ dịch vụ VNPT SmartCA (smartca.vnpt.vn)',
    href: 'https://smartca.vnpt.vn/',
    detail: 'Trang chính thức của VNPT để đăng ký dịch vụ và tải ứng dụng.',
  },
  {
    label: 'Câu hỏi thường gặp của VNPT SmartCA',
    href: 'https://smartca.vnpt.vn/help/docs/faq/index.html',
    detail: 'Trang hỗ trợ chính thức cho các lỗi khác.',
  },
  {
    label: 'Kênh oneSME của VNPT trên YouTube',
    href: 'https://www.youtube.com/@oneSMEbyVNPT',
    detail: 'Kênh chính thức đăng hai video hướng dẫn được nhúng trong trang.',
  },
  {
    label: 'Ứng dụng VNPT SmartCA trên App Store',
    href: 'https://apps.apple.com/vn/app/vnpt-SmartCA/id1540522462',
    detail: 'Bản Android: gói com.vnptit.vnpt_kyso_v2 trên CH Play.',
  },
]

export const SMARTCA_SECTIONS = [
  { id: 'chuan-bi', label: 'Chuẩn bị' },
  { id: 'video', label: 'Video hướng dẫn' },
  { id: 'cai-dat', label: 'Cài đặt và kích hoạt' },
  { id: 'ky-hop-dong', label: 'Ký hợp đồng' },
  { id: 'loi-thuong-gap', label: 'Lỗi thường gặp' },
  { id: 'nguon', label: 'Tài liệu và nguồn' },
] as const
