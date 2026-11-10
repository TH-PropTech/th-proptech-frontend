import * as React from 'react'
import Link from 'next/link'
import type { Article } from '../articles-data'
import {
  Bullets,
  H3,
  Lead,
  Note,
  PdfCard,
  Prose,
  SourceNote,
  Steps,
  VideoEmbed,
} from './article-blocks'

export const servicesArticles: Article[] = [
  {
    id: 'smart-contract',
    title: 'Hợp đồng điện tử và quy trình thuê',
    breadcrumbs: ['Sản phẩm & Dịch vụ', 'Hợp đồng điện tử và quy trình thuê'],
    updatedAt: '24/10/2026',
    content: (
      <Prose>
        <Lead>Quy trình thuê nhà diễn ra như thế nào?</Lead>
        <p>
          Sau khi hồ sơ thuê được chấp thuận, hợp đồng thuê được lập thành bản
          điện tử và đi qua các bước cố định. Bạn xem tiến độ ở{' '}
          <Link
            href="/rental-applications"
            className="text-primary hover:underline font-semibold"
          >
            trang hợp đồng và đơn thuê
          </Link>
          .
        </p>

        <H3>Các bước của hợp đồng:</H3>
        <Steps>
          <li>
            <strong>Hợp đồng:</strong> đọc nội dung hợp đồng (thời hạn, giá
            thuê, ngày thanh toán hằng tháng, điều khoản chậm thanh toán). Khi
            nội dung được khóa, bản PDF không còn chỉnh sửa.
          </li>
          <li>
            <strong>Ký số:</strong> chủ nhà và khách thuê đều ký bằng chứng thư
            số VNPT SmartCA. Mỗi bên cần đã xác minh KYC. Xem bài{' '}
            <Link
              href="/process?article=smartca-sign"
              className="text-primary hover:underline font-semibold"
            >
              Ký hợp đồng bằng VNPT SmartCA
            </Link>
            .
          </li>
          <li>
            <strong>Đặt cọc:</strong> khách thuê thanh toán tiền cọc. Thứ tự là
            ký trước, cọc sau: hợp đồng ở trạng thái chờ cọc cho đến khi đủ hai
            chữ ký và tiền cọc đã được xác nhận.
          </li>
          <li>
            <strong>Kích hoạt:</strong> hợp đồng có hiệu lực, hệ thống tạo lịch
            hóa đơn tiền thuê theo chu kỳ đã ghi trong hợp đồng.
          </li>
          <li>
            <strong>Nhận nhà:</strong> với hợp đồng có quyết toán nhận nhà, bạn
            thanh toán các khoản đến hạn rồi hai bên xác nhận bàn giao.
          </li>
        </Steps>

        <H3>Dấu vết và kiểm tra tính toàn vẹn:</H3>
        <Bullets>
          <li>
            Khi hệ thống lưu vết chống sửa đổi hoạt động, hệ thống ghi nhận mã
            xác thực nội dung của hợp đồng và các giao dịch quan trọng. Số tiền
            và thông tin cá nhân không được đưa vào dữ liệu lưu vết.
          </li>
          <li>
            Ở bước Kích hoạt có nút <em>Đối soát toàn vẹn nội dung hợp đồng</em>{' '}
            để kiểm tra nội dung hiện tại có khớp bản đã ký hay không, cùng gói
            bằng chứng có thể tải về.
          </li>
        </Bullets>

        <Note title="Lưu ý:">
          Hợp đồng có hiệu lực khi đủ chữ ký của cả hai bên và tiền cọc đã được
          xác nhận. Hãy đọc kỹ điều khoản trước khi ký.
        </Note>
      </Prose>
    ),
  },
  {
    id: 'smartca-setup',
    title: 'Cài đặt và kích hoạt VNPT SmartCA',
    breadcrumbs: ['Sản phẩm & Dịch vụ', 'Cài đặt và kích hoạt VNPT SmartCA'],
    updatedAt: '10/11/2026',
    content: (
      <Prose>
        <Lead>Cần làm gì trước khi ký hợp đồng?</Lead>
        <p>
          Để ký hợp đồng thuê nhà, bạn cần một tài khoản VNPT SmartCA đã được
          cấp chứng thư số. Việc này làm một lần, trên điện thoại, mất khoảng 10
          đến 15 phút. VNPT SmartCA là dịch vụ của VNPT, độc lập với
          TH-PropTech; các màn hình và giá dịch vụ do VNPT quy định.
        </p>

        <SourceNote
          issuer="VNPT SmartCA"
          retrievedAt="10/11/2026"
          sources={[
            {
              label: 'Tài liệu Hướng dẫn sử dụng Đăng ký Chứng thư số Online',
              href: 'https://smartca.vnpt.vn/cms_img/upload/20230310091122H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20%C4%90%C4%83ng%20k%C3%BD%20SmartCA%20Full%2001.03.pdf',
              detail:
                'Tập đoàn VNPT, Ban CA&eContract, phiên bản 1.0, 42 trang. Nguồn của các bước tải app, kích hoạt, eKYC, PIN và phần lỗi thường gặp.',
            },
            {
              label: 'Trang chủ dịch vụ VNPT SmartCA (smartca.vnpt.vn)',
              href: 'https://smartca.vnpt.vn/',
              detail:
                'Trang chính thức của VNPT để đăng ký dịch vụ và tải ứng dụng.',
            },
            {
              label: 'Câu hỏi thường gặp của VNPT SmartCA',
              href: 'https://smartca.vnpt.vn/help/docs/faq/index.html',
              detail: 'Trang hỗ trợ chính thức cho các lỗi khác.',
            },
            {
              label: 'Video trên kênh oneSME của VNPT',
              href: 'https://www.youtube.com/@oneSMEbyVNPT',
              detail:
                'Kênh chính thức đăng hai video hướng dẫn được nhúng trong bài.',
            },
            {
              label: 'Ứng dụng VNPT SmartCA trên App Store và CH Play',
              href: 'https://apps.apple.com/vn/app/vnpt-SmartCA/id1540522462',
              detail:
                'Bản Android: gói com.vnptit.vnpt_kyso_v2 trên CH Play. Tổng đài hỗ trợ miễn phí của VNPT: 1800 1260.',
            },
          ]}
        />

        <H3>Chuẩn bị:</H3>
        <Bullets>
          <li>
            Điện thoại Android 6.0 trở lên hoặc iPhone iOS 12.0 trở lên, có kết
            nối mạng.
          </li>
          <li>
            Căn cước công dân gắn chip (hoặc CMND, hộ chiếu) còn hạn, ảnh chụp
            rõ nét.
          </li>
          <li>Số điện thoại chính chủ và email đang dùng được.</li>
        </Bullets>

        <H3>Xem video hướng dẫn:</H3>
        <VideoEmbed
          id="hFDu7AU4NPM"
          title="Hướng dẫn kích hoạt tài khoản trên VNPT SmartCA"
          source="Kênh oneSME của VNPT"
        />
        <VideoEmbed
          id="5_T1cjt2Xt4"
          title="Đăng ký chữ ký số SmartCA qua VNeID"
          source="Kênh oneSME của VNPT"
        />

        <H3>Tài liệu PDF chính thức:</H3>
        <PdfCard
          href="/guides/huong-dan-dang-ky-vnpt-smartca.pdf"
          title="Hướng dẫn đăng ký chứng thư số VNPT SmartCA online"
          meta="Tài liệu của VNPT (Ban CA&eContract), 42 trang, 5,6 MB"
        />

        <H3>Các bước cài đặt và kích hoạt:</H3>
        <Steps>
          <li>
            <strong>Đăng ký dịch vụ:</strong> vào{' '}
            <a
              href="https://smartca.vnpt.vn/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-semibold"
            >
              smartca.vnpt.vn
            </a>
            , chọn gói dịch vụ cá nhân, khai báo đúng họ tên và số giấy tờ rồi
            thanh toán và ký hợp đồng cung cấp dịch vụ bằng mã OTP gửi về điện
            thoại. Công dân cũng có thể tạo chữ ký số ngay trong ứng dụng VNeID
            theo video thứ hai ở trên.
          </li>
          <li>
            <strong>Tải ứng dụng:</strong> mở App Store (iPhone) hoặc CH Play
            (Android), tìm <em>VNPT SmartCA</em> rồi cài đặt. Đây là ứng dụng ký
            số từ xa của VNPT, khác với ứng dụng MyVNPT.
          </li>
          <li>
            <strong>Nhập thông tin kích hoạt:</strong> tên đăng nhập là số
            CCCD/CMND/hộ chiếu, mã kích hoạt lấy từ email hoặc tin nhắn VNPT
            gửi, sau đó tự đặt mật khẩu (ít nhất 8 ký tự, có chữ hoa, chữ thường
            và ký tự đặc biệt).
          </li>
          <li>
            <strong>Xác thực eKYC:</strong> làm theo hướng dẫn trên màn hình để
            chụp hai mặt giấy tờ và chụp chân dung so khớp khuôn mặt.
          </li>
          <li>
            <strong>Tạo mã PIN:</strong> đặt mã PIN gồm 6 số và nhập lại. Nên
            bật <em>Sử dụng sinh trắc học</em> để duyệt giao dịch bằng vân tay
            hoặc khuôn mặt, không cần gõ PIN.
          </li>
          <li>
            <strong>Chờ cấp chứng thư số:</strong> VNPT kiểm tra hồ sơ và cấp
            chứng thư. Khi ứng dụng báo chứng thư đã được cấp, nhấn{' '}
            <em>Xác nhận ký số</em> để ký biên bản nghiệm thu bằng PIN hoặc sinh
            trắc học. Ký xong là có thể dùng.
          </li>
          <li>
            <strong>Quay lại TH-PropTech:</strong> hoàn tất xác minh KYC trong
            Trang cá nhân rồi làm theo bài{' '}
            <Link
              href="/process?article=smartca-sign"
              className="text-primary hover:underline font-semibold"
            >
              Ký hợp đồng bằng VNPT SmartCA
            </Link>
            .
          </li>
        </Steps>

        <H3>Gặp lỗi thường gặp:</H3>
        <Bullets>
          <li>
            <strong>eKYC không thành công:</strong> họ tên hoặc số giấy tờ không
            khớp với giấy tờ, hoặc ảnh chân dung không khớp. Chụp lại nơi đủ
            sáng, rồi nhấn <em>Trợ giúp</em> trong ứng dụng để nhân viên VNPT hỗ
            trợ.
          </li>
          <li>
            <strong>Không thấy cửa sổ ký hợp đồng dịch vụ:</strong> trình duyệt
            đang chặn cửa sổ bật lên. Cho phép cửa sổ bật lên cho trang đó rồi
            thử lại.
          </li>
          <li>
            <strong>Mã OTP hết hạn hoặc sai:</strong> mã có hiệu lực 5 phút và
            chỉ được nhập sai tối đa 3 lần. Chọn <em>Gửi lại mã OTP</em> khi
            cần.
          </li>
          <li>
            <strong>VNPT không duyệt hồ sơ hoặc lỗi khác:</strong> gọi tổng đài
            miễn phí <strong>1800 1260</strong> của VNPT.
          </li>
        </Bullets>

        <Note title="Lưu ý an toàn:">
          Mật khẩu, mã PIN và mã kích hoạt SmartCA chỉ nhập trong ứng dụng VNPT
          SmartCA. TH-PropTech không bao giờ hỏi các thông tin này, và không ai
          được biết mã PIN của bạn.
        </Note>
      </Prose>
    ),
  },
  {
    id: 'smartca-sign',
    title: 'Ký hợp đồng bằng VNPT SmartCA',
    breadcrumbs: ['Sản phẩm & Dịch vụ', 'Ký hợp đồng bằng VNPT SmartCA'],
    updatedAt: '22/10/2026',
    content: (
      <Prose>
        <Lead>Chữ ký số VNPT SmartCA là gì?</Lead>
        <p>
          Hợp đồng thuê nhà trên TH-PropTech được ký điện tử bằng chứng thư số
          do VNPT SmartCA cấp. Chữ ký gắn với đúng một người và có số hiệu chứng
          thư để tra cứu ai đã ký. Bạn duyệt giao dịch ngay trong ứng dụng VNPT
          SmartCA trên điện thoại, nên trên trang web không phải nhập mật khẩu
          hay mã OTP của SmartCA.
        </p>

        <H3>Điều kiện để ký:</H3>
        <Bullets>
          <li>
            Tài khoản đã <strong>hoàn tất xác minh KYC</strong> (hồ sơ được
            duyệt và có số CCCD).
          </li>
          <li>
            Đã có tài khoản <strong>VNPT SmartCA</strong> được cấp chứng thư số
            và cài ứng dụng VNPT SmartCA trên điện thoại.
          </li>
          <li>Bản PDF hợp đồng đã được khóa nội dung (không còn chỉnh sửa).</li>
        </Bullets>

        <H3>Các bước thao tác chi tiết:</H3>
        <Steps>
          <li>
            <strong>Mở bước Ký số:</strong> Trong trang hợp đồng, đọc kỹ nội
            dung ở bước Hợp đồng rồi chuyển sang bước <em>Ký số</em>. Nếu chưa
            ký được, hệ thống nêu rõ lý do (ví dụ chưa duyệt KYC).
          </li>
          <li>
            <strong>Chuẩn bị ký:</strong> Nhấn <em>Chuẩn bị ký VNPT SmartCA</em>
            . Hệ thống tải danh sách chứng thư số SmartCA của bạn.
          </li>
          <li>
            <strong>Chọn chứng thư và gửi yêu cầu:</strong> Nếu có nhiều chứng
            thư, hãy chọn đúng chứng thư của bạn rồi nhấn{' '}
            <em>Gửi yêu cầu ký VNPT SmartCA</em>.
          </li>
          <li>
            <strong>Duyệt trong app VNPT SmartCA:</strong> Mở ứng dụng VNPT
            SmartCA trên điện thoại, kiểm tra thông tin giao dịch và đồng ý ký.
            Trang web tự cập nhật trạng thái và có đồng hồ đếm ngược thời gian
            chờ; bạn cũng có thể nhấn kiểm tra trạng thái hoặc hủy yêu cầu.
          </li>
          <li>
            <strong>Hoàn tất:</strong> Khi hiện{' '}
            <em>Đã ký: bằng chứng giao dịch SmartCA đã được xác minh</em>, chữ
            ký của bạn đã được ghi nhận. Hợp đồng chỉ có hiệu lực khi cả chủ nhà
            và khách thuê đều ký và tiền cọc đã được xác nhận.
          </li>
        </Steps>

        <H3>Khi giao dịch không thành công:</H3>
        <Bullets>
          <li>
            <strong>Bị từ chối / đã hủy / hết hạn:</strong> gửi lại yêu cầu ký
            mới và duyệt trong app đúng thời gian đếm ngược.
          </li>
          <li>
            <strong>Chứng thư không hợp lệ hoặc bị trùng:</strong> liên hệ VNPT
            SmartCA để kiểm tra chứng thư số của bạn.
          </li>
        </Bullets>

        <Note title="Lưu ý an toàn:">
          Chỉ duyệt giao dịch khi chính bạn vừa gửi yêu cầu ký và nội dung đúng
          là hợp đồng của mình. TH-PropTech không bao giờ hỏi mật khẩu hay mã
          OTP SmartCA của bạn.
        </Note>
      </Prose>
    ),
  },
  {
    id: 'ai-recommender',
    title: 'Gợi ý căn hộ theo khảo sát',
    breadcrumbs: ['Sản phẩm & Dịch vụ', 'Gợi ý căn hộ theo khảo sát'],
    updatedAt: '20/10/2026',
    content: (
      <Prose>
        <Lead>Hệ thống gợi ý hoạt động ra sao?</Lead>
        <p>
          Bạn trả lời một khảo sát ngắn, hệ thống chấm điểm các căn hộ đang cho
          thuê và đề xuất tối đa 5 căn phù hợp nhất. Việc gợi ý chỉ dùng các câu
          trả lời trong khảo sát, không đọc hồ sơ KYC hay lịch sử duyệt tin của
          bạn.
        </p>

        <H3>Cách dùng:</H3>
        <Steps>
          <li>
            Ở trang chủ, mục <em>Đề xuất cá nhân hoá cho bạn</em>, nhấn nút làm
            khảo sát. Không cần đăng nhập để nhận gợi ý.
          </li>
          <li>
            Điền: tuổi, thu nhập hằng tháng, khu vực mong muốn, số phòng ngủ, và
            nhu cầu có phòng gym hoặc chỗ để xe hay không.
          </li>
          <li>
            Xem danh sách căn hộ gợi ý. Mỗi căn có <strong>điểm phù hợp</strong>
            , mức tin cậy (Cao / Trung bình / Thấp) và các lý do chính.
          </li>
          <li>
            Nếu đã đăng nhập, bạn có thể nhấn thích hoặc không thích để hệ thống
            học dần từ phản hồi.
          </li>
        </Steps>

        <H3>Hệ thống chấm điểm như thế nào:</H3>
        <Bullets>
          <li>
            Kết hợp mô hình xác suất Naive Bayes và bộ điểm theo bốn nhóm: tài
            chính, vị trí, nhân khẩu học và tiện ích.
          </li>
          <li>
            Căn hộ có giá thuê vượt quá 50% thu nhập bạn khai sẽ không được đề
            xuất.
          </li>
          <li>
            Mô hình được huấn luyện lại từ dữ liệu căn hộ và phản hồi mỗi khi hệ
            thống khởi động.
          </li>
        </Bullets>

        <Note title="Lưu ý:">
          Điểm phù hợp chỉ là tham khảo, không thay thế việc xem nhà và đọc kỹ
          điều khoản. Danh sách khu vực trong khảo sát hiện gồm 9 quận phổ biến.
        </Note>
      </Prose>
    ),
  },
]

export const paymentsArticles: Article[] = [
  {
    id: 'payment-guide',
    title: 'Thanh toán tiền cọc và tiền thuê',
    breadcrumbs: ['Thanh toán & Giao dịch', 'Thanh toán tiền cọc và tiền thuê'],
    updatedAt: '23/10/2026',
    content: (
      <Prose>
        <Lead>Tiền của bạn đi đâu?</Lead>
        <p>
          Tiền cọc và tiền thuê được chuyển cho chủ nhà. TH-PropTech không giữ
          tiền của bạn và không có tài khoản giữ cọc trung gian. Tùy phương thức
          thanh toán, khoản tiền đến chủ nhà trực tiếp hoặc do nền tảng chuyển
          hộ.
        </p>

        <Note title="Thanh toán an toàn:">
          Hệ thống hỗ trợ thanh toán điện tử minh bạch qua các cổng thanh toán
          liên kết nhằm bảo vệ quyền lợi và ghi nhận giao dịch tức thì cho cả
          khách thuê và chủ nhà.
        </Note>

        <H3>Thanh toán tiền cọc:</H3>
        <Steps>
          <li>
            Hoàn tất ký hợp đồng (thứ tự là ký trước, cọc sau), rồi vào bước{' '}
            <em>Đặt cọc</em> của hợp đồng.
          </li>
          <li>
            Chọn phương thức thanh toán, quét mã QR hoặc làm theo hướng dẫn trên
            màn hình. Mỗi lần thanh toán có thời hạn khoảng 15 phút, hết thời
            hạn bạn tạo lại lượt mới.
          </li>
          <li>
            Khi tiền cọc được xác nhận, hợp đồng được kích hoạt nếu đã đủ hai
            chữ ký.
          </li>
        </Steps>

        <H3>Tiền thuê hằng tháng:</H3>
        <Bullets>
          <li>
            Hóa đơn tiền thuê được tạo khi hợp đồng có hiệu lực, theo chu kỳ 1,
            3 hoặc 6 tháng đã ghi trong hợp đồng, đến hạn vào ngày thanh toán
            quy định.
          </li>
          <li>
            Hệ thống nhắc trước hạn 7 ngày. Quá hạn, hóa đơn chuyển sang trạng
            thái <em>quá hạn</em>.
          </li>
          <li>
            Lãi chậm thanh toán là điều khoản của hợp đồng (tính theo %/năm, có
            mức trần theo quy định), không tự cộng vào hóa đơn.
          </li>
        </Bullets>

        <H3>Thanh toán khi nhận nhà:</H3>
        <p>
          Với hợp đồng có quyết toán nhận nhà, các khoản đến hạn có thể gồm phần
          tiền cọc còn thiếu, tiền thuê kỳ đầu và phí dịch vụ của khách thuê.
          Hạn thanh toán mặc định là 3 ngày trước ngày bắt đầu thuê.
        </p>

        <Note title="Lưu ý an toàn:">
          Chỉ thanh toán qua cổng của TH-PropTech. Không chuyển tiền cọc cho chủ
          nhà ngoài nền tảng; nếu bị yêu cầu, hãy báo cáo vi phạm ngay.
        </Note>
      </Prose>
    ),
  },
  {
    id: 'blockchain-invoice',
    title: 'Xem hóa đơn và bằng chứng giao dịch',
    breadcrumbs: [
      'Thanh toán & Giao dịch',
      'Xem hóa đơn và bằng chứng giao dịch',
    ],
    updatedAt: '21/10/2026',
    content: (
      <Prose>
        <Lead>Kiểm tra hóa đơn và dấu vết của giao dịch</Lead>
        <p>
          Mọi hóa đơn của bạn nằm ở tab{' '}
          <Link
            href="/profile"
            className="text-primary hover:underline font-semibold"
          >
            Hóa đơn trong trang cá nhân
          </Link>
          . Với hợp đồng, bạn còn xem được bằng chứng ghi lại các bước quan
          trọng.
        </p>

        <H3>Các bước kiểm tra:</H3>
        <Steps>
          <li>
            Vào{' '}
            <Link
              href="/profile"
              className="text-primary hover:underline font-semibold"
            >
              Trang cá nhân
            </Link>{' '}
            rồi chọn tab <em>Hóa đơn</em> để xem hóa đơn, hạn thanh toán, số
            tiền và trạng thái.
          </li>
          <li>
            Mở hợp đồng, bước <em>Kích hoạt</em>: thẻ bằng chứng hiển thị{' '}
            <em>Mã giao dịch lưu vết</em> (rút gọn, có nút sao chép) và dòng
            thời gian các sự kiện.
          </li>
          <li>
            Nhấn <em>Đối soát toàn vẹn nội dung hợp đồng</em> để kiểm tra nội
            dung hiện tại khớp với bản đã ký.
          </li>
          <li>
            Cần lưu trữ hoặc gửi cho bên thứ ba thì tải <em>gói bằng chứng</em>.
          </li>
        </Steps>

        <H3>Hệ thống lưu vết ghi những gì?</H3>
        <Bullets>
          <li>
            Chỉ ghi mã xác thực nội dung và mã định danh của hợp đồng, thanh
            toán, bàn giao. Số tiền, họ tên, CCCD không được ghi vào dữ liệu lưu
            vết.
          </li>
          <li>Bạn không phải nhập hay dán mã giao dịch ở bất kỳ bước nào.</li>
          <li>
            Khi chưa kích hoạt lưu vết trực tiếp, hệ thống ghi nhận ở chế độ thử
            nghiệm.
          </li>
        </Bullets>
      </Prose>
    ),
  },
]
