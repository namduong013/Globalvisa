import type {
  CustomerProfile,
  VisaApplication,
  VisaArticle,
  VisaProduct,
  VisaRequirementGroups,
} from '../types/visa';
import autoArticlesStore from '../../data/auto-articles.json';

const SCHENGEN_REQUIREMENTS: VisaRequirementGroups = {
  personal: [
    'Hộ chiếu gốc còn hạn tối thiểu 6 tháng và còn ít nhất 2 trang trắng',
    '02 ảnh thẻ 3.5 x 4.5 cm nền trắng chụp trong vòng 6 tháng gần nhất',
    'CCCD gắn chip, sổ hộ khẩu hoặc xác nhận cư trú CT07 bản sao công chứng',
    'Giấy đăng ký kết hôn / khai sinh của con đi cùng (nếu có)',
  ],
  employment: [
    'Nhân viên: Hợp đồng lao động, bảng lương 3 tháng gần nhất, đơn xin nghỉ phép',
    'Chủ doanh nghiệp: Giấy phép ĐKKD, biên lai nộp thuế 3 tháng gần nhất',
    'Học sinh/Sinh viên: Thẻ học sinh/SV, giấy xác nhận của nhà trường',
  ],
  financial: [
    'Sao kê tài khoản ngân hàng cá nhân 3–6 tháng gần nhất có dấu xác nhận',
    'Sổ tiết kiệm tối thiểu 150.000.000 ₫ (hoặc xác nhận số dư ngân hàng)',
    'Giấy tờ sở hữu nhà đất, ô tô, cổ phần (nếu có để tăng độ tin cậy)',
  ],
  travel: [
    'Xác nhận đặt vé máy bay khứ hồi và booking khách sạn toàn hành trình',
    'Lịch trình du lịch/công tác chi tiết từng ngày bằng tiếng Anh',
    'Bảo hiểm du lịch quốc tế mức chi trả tối thiểu 30.000 EUR toàn khối Schengen',
  ],
};

const SCHENGEN_FAQS = [
  {
    question: 'Tôi đi nhiều nước Châu Âu thì nên xin Visa Schengen của nước nào?',
    answer:
      'Theo quy định khối Schengen, bạn cần nộp hồ sơ tại Đại sứ quán/Lãnh sự quán của quốc gia có thời gian lưu trú dài nhất trong hành trình. Nếu số ngày bằng nhau, nộp tại nước nhập cảnh đầu tiên.',
  },
  {
    question: 'Giá trọn gói 7.000.000 ₫ tại GlobalVisa bao gồm những gì?',
    answer:
      'Bao gồm rà soát và tối ưu hồ sơ, khai tờ khai Schengen chính xác, dịch thuật công chứng hồ sơ tiếng Anh/bản địa, thiết kế lịch trình chuẩn lãnh sự, đặt lịch hẹn VFS/TLS và theo dõi kết quả đến khi nhận hộ chiếu.',
  },
  {
    question: 'Thời gian có kết quả Visa Schengen mất bao lâu?',
    answer:
      'Thông thường từ 15 ngày làm việc kể từ ngày lấy sinh trắc học tại trung tâm tiếp nhận (VFS Global / TLScontact / BLS). Mùa cao điểm du lịch nên chuẩn bị trước ít nhất 4–6 tuần.',
  },
];

interface SchengenSeedItem {
  id: string;
  vi: string;
  en: string;
  flag: string;
}

const SCHENGEN_COUNTRIES: SchengenSeedItem[] = [
  { id: 'fr-schengen', vi: 'Pháp (France)', en: 'France', flag: '🇫🇷' },
  { id: 'de-schengen', vi: 'Đức (Germany)', en: 'Germany', flag: '🇩🇪' },
  { id: 'it-schengen', vi: 'Ý (Italy)', en: 'Italy', flag: '🇮🇹' },
  { id: 'es-schengen', vi: 'Tây Ban Nha (Spain)', en: 'Spain', flag: '🇪🇸' },
  { id: 'nl-schengen', vi: 'Hà Lan (Netherlands)', en: 'Netherlands', flag: '🇳🇱' },
  { id: 'ch-schengen', vi: 'Thụy Sĩ (Switzerland)', en: 'Switzerland', flag: '🇨🇭' },
  { id: 'at-schengen', vi: 'Áo (Austria)', en: 'Austria', flag: '🇦🇹' },
  { id: 'be-schengen', vi: 'Bỉ (Belgium)', en: 'Belgium', flag: '🇧🇪' },
  { id: 'pt-schengen', vi: 'Bồ Đào Nha (Portugal)', en: 'Portugal', flag: '🇵🇹' },
  { id: 'gr-schengen', vi: 'Hy Lạp (Greece)', en: 'Greece', flag: '🇬🇷' },
  { id: 'dk-schengen', vi: 'Đan Mạch (Denmark)', en: 'Denmark', flag: '🇩🇰' },
  { id: 'se-schengen', vi: 'Thụy Điển (Sweden)', en: 'Sweden', flag: '🇸🇪' },
  { id: 'no-schengen', vi: 'Na Uy (Norway)', en: 'Norway', flag: '🇳🇴' },
  { id: 'fi-schengen', vi: 'Phần Lan (Finland)', en: 'Finland', flag: '🇫🇮' },
  { id: 'is-schengen', vi: 'Iceland', en: 'Iceland', flag: '🇮🇸' },
  { id: 'cz-schengen', vi: 'Cộng hòa Séc (Czech Republic)', en: 'Czech Republic', flag: '🇨🇿' },
  { id: 'pl-schengen', vi: 'Ba Lan (Poland)', en: 'Poland', flag: '🇵🇱' },
  { id: 'hu-schengen', vi: 'Hungary', en: 'Hungary', flag: '🇭🇺' },
  { id: 'sk-schengen', vi: 'Slovakia', en: 'Slovakia', flag: '🇸🇰' },
  { id: 'si-schengen', vi: 'Slovenia', en: 'Slovenia', flag: '🇸🇮' },
  { id: 'hr-schengen', vi: 'Croatia', en: 'Croatia', flag: '🇭🇷' },
  { id: 'ee-schengen', vi: 'Estonia', en: 'Estonia', flag: '🇪🇪' },
  { id: 'lv-schengen', vi: 'Latvia', en: 'Latvia', flag: '🇱🇻' },
  { id: 'lt-schengen', vi: 'Lithuania', en: 'Lithuania', flag: '🇱🇹' },
  { id: 'lu-schengen', vi: 'Luxembourg', en: 'Luxembourg', flag: '🇱🇺' },
  { id: 'mt-schengen', vi: 'Malta', en: 'Malta', flag: '🇲🇹' },
  { id: 'li-schengen', vi: 'Liechtenstein', en: 'Liechtenstein', flag: '🇱🇮' },
  { id: 'bg-schengen', vi: 'Bulgaria', en: 'Bulgaria', flag: '🇧🇬' },
  { id: 'ro-schengen', vi: 'Romania', en: 'Romania', flag: '🇷🇴' },
];

export const MAJOR_FIVE_PRODUCTS: VisaProduct[] = [
  {
    id: 'us-b1-b2',
    originCountry: 'Việt Nam',
    destinationCountry: 'Mỹ (United States)',
    destinationCountryEn: 'United States',
    region: 'Châu Mỹ',
    flagCode: '🇺🇸',
    visaType: 'Visa B1/B2 — Phỏng vấn Đại sứ quán/Lãnh sự quán',
    priceVnd: 8000000,
    validity: '1 năm (nhiều lần)',
    maxStay: 'Tối đa 6 tháng / lần nhập cảnh',
    processingTime: '5–7 ngày làm việc sau phỏng vấn',
    featured: true,
    imageUrl: '/src/assets/images/dest_usa_skyline_1796398620331.jpg',
    requirements: {
      personal: [
        'Hộ chiếu gốc còn hạn ít nhất 6 tháng kể từ ngày dự kiến rời Mỹ',
        '01 ảnh thẻ 5 x 5 cm nền trắng chụp trong vòng 6 tháng (bản cứng & file mềm)',
        'CCCD gắn chip và các hộ chiếu cũ (nếu có lịch sử du lịch nước ngoài)',
      ],
      employment: [
        'Hợp đồng lao động / Quyết định bổ nhiệm / Giấy phép kinh doanh',
        'Xác nhận thu nhập, bảng lương 3–6 tháng gần nhất hoặc tờ khai thuế',
      ],
      financial: [
        'Sổ tiết kiệm, sao kê ngân hàng chứng minh khả năng chi trả chuyến đi',
        'Giấy tờ nhà đất, xe hơi hoặc cổ phần tại Việt Nam thể hiện ràng buộc quay về',
      ],
      travel: [
        'Tờ khai điện tử DS-160 chính xác khớp hoàn toàn lịch sử khai báo',
        'Lịch trình dự kiến tại Mỹ và thư mời công tác/thăm thân (nếu có)',
      ],
    },
    faqs: [
      {
        question: 'GlobalVisa có hỗ trợ luyện phỏng vấn Visa Mỹ 1-1 không?',
        answer:
          'Có. Gói trọn gói 8.000.000 ₫ đã bao gồm khai chuẩn DS-160, sắp xếp bộ hồ sơ mang theo và 2 buổi luyện phỏng vấn mô phỏng 1-1 với chuyên viên từng xử lý hàng nghìn hồ sơ đậu Visa B1/B2.',
      },
      {
        question: 'Rớt Visa Mỹ trước đây có xin lại được không?',
        answer:
          'Hoàn toàn có thể. Chuyên viên sẽ rà soát lại DS-160 cũ, phân tích nguyên nhân từ chối theo điều khoản 214(b) và tái cấu trúc điểm mạnh ràng buộc tại Việt Nam trước khi đặt lịch phỏng vấn mới.',
      },
    ],
  },
  {
    id: 'ca-visitor',
    originCountry: 'Việt Nam',
    destinationCountry: 'Canada',
    destinationCountryEn: 'Canada',
    region: 'Châu Mỹ',
    flagCode: '🇨🇦',
    visaType: 'Visa du lịch/thăm thân — Nộp online & Lấy sinh trắc học',
    priceVnd: 8000000,
    validity: 'Lên đến 10 năm (theo hạn hộ chiếu)',
    maxStay: 'Tối đa 6 tháng / lần nhập cảnh',
    processingTime: '20–35 ngày làm việc',
    featured: true,
    imageUrl: '/src/assets/images/dest_usa_skyline_1796398620331.jpg',
    requirements: {
      personal: [
        'Scan màu toàn bộ các trang có dấu của hộ chiếu hiện tại và hộ chiếu cũ',
        'CCCD, giấy khai sinh, đăng ký kết hôn dịch thuật công chứng tiếng Anh',
      ],
      employment: [
        'Hợp đồng lao động, xác nhận công tác, đơn xin nghỉ phép tiếng Anh',
        'Giấy phép ĐKKD và sao kê thuế 6 tháng đối với chủ doanh nghiệp',
      ],
      financial: [
        'Sổ tiết kiệm tối thiểu 200.000.000 ₫ + sao kê tài khoản 6 tháng',
        'Giấy tờ sở hữu bất động sản, ô tô hoặc tài sản tích lũy khác',
      ],
      travel: [
        'Thư giải trình mục đích chuyến đi (Letter of Explanation) thuyết phục',
        'Lịch trình tham quan hoặc thư mời có công chứng từ người thân tại Canada',
      ],
    },
    faqs: [
      {
        question: 'Visa Canada có cần phỏng vấn không?',
        answer:
          'Phần lớn hồ sơ Visa du lịch Canada xét duyệt hoàn toàn online trên cổng IRCC. Bạn chỉ cần đến trung tâm CVAC/VFS để lấy dấu vân tay và chụp ảnh sinh trắc học theo lịch hẹn GlobalVisa đặt sẵn.',
      },
      {
        question: 'Thời hạn Visa Canada thường được cấp bao lâu?',
        answer:
          'Nếu hộ chiếu còn hạn dài và hồ sơ tài chính/du lịch tốt, Canada thường cấp Visa Multiple có thời hạn lên tới gần bằng thời hạn hộ chiếu (tối đa 10 năm).',
      },
    ],
  },
  {
    id: 'au-subclass-600',
    originCountry: 'Việt Nam',
    destinationCountry: 'Úc (Australia)',
    destinationCountryEn: 'Australia',
    region: 'Châu Đại Dương',
    flagCode: '🇦🇺',
    visaType: 'Visa Subclass 600 — Nộp online & Lấy sinh trắc học',
    priceVnd: 7000000,
    validity: '1–3 năm (1 lần hoặc nhiều lần)',
    maxStay: 'Tối đa 3 tháng / lần nhập cảnh',
    processingTime: '15–25 ngày làm việc',
    featured: true,
    imageUrl: '/src/assets/images/dest_oceania_sydney_1796398623373.jpg',
    requirements: {
      personal: [
        'Hộ chiếu còn hạn trên 6 tháng (nộp online bản scan chất lượng cao)',
        'CCCD, khai sinh, sổ hộ khẩu hoặc CT07, giấy đăng ký kết hôn',
      ],
      employment: [
        'Hợp đồng lao động, sao kê nhận lương 3–6 tháng, đơn xin nghỉ phép',
        'Giấy phép kinh doanh & biên lai nộp thuế nếu tự doanh',
      ],
      financial: [
        'Xác nhận số dư sổ tiết kiệm (khuyến nghị từ 150.000.000 ₫ trở lên)',
        'Giấy chứng nhận quyền sử dụng đất, sổ đỏ, hợp đồng cho thuê tài sản',
      ],
      travel: [
        'Tờ khai ImmiAccount chi tiết chuẩn Bộ Nội vụ Úc',
        'Lịch trình du lịch Úc hợp lý hoặc thư mời thăm thân/công tác',
      ],
    },
    faqs: [
      {
        question: 'Visa Úc Subclass 600 có dán tem vào hộ chiếu không?',
        answer:
          'Không. Úc cấp e-Visa điện tử liên kết trực tiếp với số hộ chiếu của bạn và gửi file PDF Visa Grant Notice qua email. Bạn không cần gửi giữ hộ chiếu gốc tại lãnh sự.',
      },
      {
        question: 'Tôi có cần đi lấy vân tay khi xin Visa Úc không?',
        answer:
          'Có. Sau khi GlobalVisa nộp hồ sơ online trên ImmiAccount, bạn sẽ nhận thư yêu cầu cung cấp sinh trắc học và đến VFS Global theo lịch hẹn để hoàn tất trong 15 phút.',
      },
    ],
  },
  {
    id: 'nz-visitor',
    originCountry: 'Việt Nam',
    destinationCountry: 'New Zealand',
    destinationCountryEn: 'New Zealand',
    region: 'Châu Đại Dương',
    flagCode: '🇳🇿',
    visaType: 'Visitor Visa — Nộp hồ sơ online',
    priceVnd: 11000000,
    validity: 'Lên đến 2 năm (nhiều lần)',
    maxStay: 'Tối đa 3–6 tháng / lần nhập cảnh',
    processingTime: '20–30 ngày làm việc',
    featured: true,
    imageUrl: '/src/assets/images/dest_oceania_sydney_1796398623373.jpg',
    requirements: {
      personal: [
        'Hộ chiếu gốc scan trang thông tin & tất cả trang có dấu xuất nhập cảnh',
        'Ảnh thẻ kỹ thuật số chuẩn Immigration New Zealand nền sáng',
        'CCCD, giấy khai sinh, giấy kết hôn dịch thuật công chứng chuẩn INZ',
      ],
      employment: [
        'Xác nhận việc làm song ngữ, hợp đồng lao động, bảng lương 6 tháng',
        'Hồ sơ doanh nghiệp và báo cáo thuế nếu là chủ sở hữu',
      ],
      financial: [
        'Chứng minh tài chính tối thiểu 1.000 NZD/tháng lưu trú + vé máy bay',
        'Sổ tiết kiệm và tài sản đảm bảo ràng buộc tại Việt Nam',
      ],
      travel: [
        'Lịch trình tham quan New Zealand chi tiết và bảo hiểm chuyến đi',
        'Bản giải trình nguồn thu nhập và kế hoạch quay về Việt Nam',
      ],
    },
    faqs: [
      {
        question: 'Xin Visa New Zealand có phải đi lấy sinh trắc học không?',
        answer:
          'Thông thường công dân Việt Nam nộp Visitor Visa New Zealand hoàn toàn online qua hệ thống Immigration New Zealand (INZ). GlobalVisa xử lý toàn bộ khâu dịch thuật, khai đơn và theo dõi phản hồi.',
      },
      {
        question: 'Gia đình đi cùng nhau có tiết kiệm được thời gian xử lý không?',
        answer:
          'Có. Vợ/chồng và con cái dưới 19 tuổi có thể ghép chung bộ hồ sơ gia đình trên hệ thống INZ, giúp đồng bộ tài chính và nâng cao tỷ lệ chấp thuận.',
      },
    ],
  },
  {
    id: 'uk-standard-visitor',
    originCountry: 'Việt Nam',
    destinationCountry: 'Anh (United Kingdom)',
    destinationCountryEn: 'United Kingdom',
    region: 'Châu Âu - Anh',
    flagCode: '🇬🇧',
    visaType: 'Standard Visitor Visa — Nộp online & Lấy sinh trắc học',
    priceVnd: 11000000,
    validity: '6 tháng / 2 năm / 5 năm (nhiều lần)',
    maxStay: 'Tối đa 6 tháng / lần nhập cảnh',
    processingTime: '15 ngày làm việc sau sinh trắc học',
    featured: true,
    imageUrl: '/src/assets/images/dest_uk_london_1796398622785.jpg',
    requirements: {
      personal: [
        'Hộ chiếu gốc còn hạn ít nhất 6 tháng và hộ chiếu cũ (nếu có)',
        'CCCD, xác nhận cư trú, giấy kết hôn/khai sinh dịch thuật công chứng',
      ],
      employment: [
        'Hợp đồng lao động, xác nhận chức vụ/mức lương, đơn xin nghỉ phép',
        'Giấy phép ĐKKD và sao kê thuế công ty đối với chủ doanh nghiệp',
      ],
      financial: [
        'Sao kê tài khoản ngân hàng 6 tháng gần nhất khớp với thu nhập khai báo',
        'Sổ tiết kiệm tối thiểu 200.000.000 ₫ mở trước thời điểm nộp ít nhất 1 tháng',
      ],
      travel: [
        'Tờ khai UKVI chính xác chi tiết lịch sử du lịch 10 năm gần nhất',
        'Booking khách sạn, lịch trình tại Anh và thư mời (nếu thăm thân/công tác)',
      ],
    },
    faqs: [
      {
        question: 'Visa Anh khác gì Visa Schengen?',
        answer:
          'Vương quốc Anh không thuộc khối Schengen. Bạn cần xin riêng UK Standard Visitor Visa tại trung tâm VFS Global (Hà Nội, Đà Nẵng hoặc TP.HCM) nếu muốn nhập cảnh London, Scotland, Wales hoặc Bắc Ireland.',
      },
      {
        question: 'Tài chính Visa Anh cần chú ý điều gì nhất?',
        answer:
          'UKVI kiểm tra rất kỹ dòng tiền ra vào hàng tháng khớp với mức lương/thu nhập khai báo. GlobalVisa sẽ rà soát sao kê chi tiết trước khi nộp để tránh rủi ro giải trình nguồn tiền.',
      },
    ],
  },
];

export const SCHENGEN_PRODUCTS: VisaProduct[] = SCHENGEN_COUNTRIES.map((item) => ({
  id: item.id,
  originCountry: 'Việt Nam',
  destinationCountry: item.vi,
  destinationCountryEn: item.en,
  region: 'Châu Âu - Schengen',
  flagCode: item.flag,
  visaType: 'Visa Schengen ngắn hạn — Nộp hồ sơ & Lấy sinh trắc học',
  priceVnd: 7000000,
  validity: 'Theo hành trình (tối đa 90 ngày)',
  maxStay: 'Tối đa 90 ngày trong chu kỳ 180 ngày',
  processingTime: '15 ngày làm việc',
  featured: false,
  imageUrl: '/src/assets/images/dest_europe_schengen_1796398621905.jpg',
  requirements: SCHENGEN_REQUIREMENTS,
  faqs: SCHENGEN_FAQS,
}));

export const VISA_CATALOG: VisaProduct[] = [
  ...MAJOR_FIVE_PRODUCTS,
  ...SCHENGEN_PRODUCTS,
];

export const DEFAULT_ARTICLES: VisaArticle[] = [
  {
    id: 'phong-van-visa-my-2026',
    title: 'Kinh nghiệm phỏng vấn Visa Mỹ B1/B2 đậu ngay lần đầu cho người Việt',
    titleEn: 'First-Time US B1/B2 Visa Interview Guide for Vietnamese Applicants',
    category: 'Visa Mỹ & Canada',
    excerpt:
      'Cách trả lời 7 câu hỏi trọng tâm của viên chức lãnh sự Mỹ về công việc, tài chính và kế hoạch quay về Việt Nam.',
    excerptEn:
      'How to answer the 7 core consular questions on employment, finances, and home-country ties.',
    content: `Khi phỏng vấn Visa Mỹ B1/B2 tại Hà Nội hoặc TP.HCM, viên chức lãnh sự thường chỉ dành **2–3 phút** để đánh giá tính trung thực và mức độ ràng buộc của bạn tại Việt Nam theo điều khoản **214(b)**.

## 1. Nguyên tắc vàng giúp đậu Visa Mỹ ngay lần đầu
- **Khớp tuyệt đối với tờ khai DS-160:** Mọi thông tin về thời gian công tác, thu nhập, lịch trình và thân nhân phải thống nhất 100% giữa lời nói và hồ sơ điện tử.
- **Trả lời thẳng vào trọng tâm:** Không vòng vo hoặc học thuộc lòng máy móc từng chữ.
- **Chứng minh ràng buộc quay về Việt Nam:** Công việc ổn định, doanh nghiệp đang vận hành, gia đình hoặc tài sản tích lũy lâu dài.

## 2. 7 câu hỏi phỏng vấn Lãnh sự quán Mỹ hay gặp nhất
### Nhóm câu hỏi về mục đích chuyến đi
- Bạn sang Mỹ để làm gì, đi những thành phố nào và dự kiến ở bao lâu?
- Ai là người chi trả toàn bộ chi phí cho chuyến đi lần này?

### Nhóm câu hỏi về công việc và tài chính
- Hiện tại bạn đang làm công việc gì, ở công ty nào và giữ chức vụ gì?
- Thu nhập trung bình hàng tháng của bạn là bao nhiêu?
- Bạn đã từng đi du lịch những quốc gia nào trước đây?

> Mẹo từ chuyên viên GlobalVisa: Hãy giao tiếp bằng ánh mắt tự tin, mỉm cười tự nhiên và chỉ xuất trình giấy tờ bổ sung khi viên chức lãnh sự yêu cầu.

## 3. Dịch vụ luyện phỏng vấn 1-1 & tối ưu DS-160
Gói dịch vụ Visa Mỹ B1/B2 trọn gói tại GlobalVisa có giá niêm yết **8.000.000 ₫**, bao gồm rà soát hồ sơ, khai DS-160 chuẩn xác, đặt lịch hẹn sớm và **2 buổi luyện phỏng vấn mô phỏng 1-1**. Đăng ký tư vấn ngay hôm nay để nhận **ưu đãi 5%**.`,
    imageUrl: '/src/assets/images/article_interview_tips_1796398623692.jpg',
    readMinutes: 6,
    publishedDate: '12/03/2026',
  },
  {
    id: 'meo-xin-visa-schengen-29-nuoc',
    title: 'Bí quyết chọn nước nộp Visa Schengen 29 quốc gia tỷ lệ đậu 99%',
    titleEn: 'Choosing the Right Embassy Among 29 Schengen Countries',
    category: '29 nước Châu Âu Schengen',
    excerpt:
      'Pháp, Đức, Ý hay Thụy Sĩ? Hướng dẫn xác định nước lưu trú chính và chuẩn bị sao kê tài chính chuẩn VFS/TLS.',
    excerptEn:
      'France, Germany, Italy, or Switzerland? Determine your main destination and prepare VFS/TLS financials.',
    content: `Từ giai đoạn 2024–2026, **Bulgaria và Romania** đã gia nhập không gian Schengen hàng không và hàng hải, nâng tổng số quốc gia khối này lên **29 nước Châu Âu**. Chỉ với 1 tấm visa Schengen, bạn có thể tự do di chuyển qua Pháp, Đức, Ý, Thụy Sĩ, Tây Ban Nha và các nước thành viên khác.

## 1. Quy tắc chọn Đại sứ quán nộp hồ sơ đúng luật
- **Lưu trú dài ngày nhất:** Nộp hồ sơ tại quốc gia bạn có tổng số đêm lưu trú nhiều nhất trong hành trình.
- **Số ngày bằng nhau:** Nộp tại quốc gia là điểm nhập cảnh đầu tiên vào khối Schengen.

## 2. Checklist hồ sơ chuẩn VFS Global / TLScontact
- Hộ chiếu gốc còn hạn tối thiểu **6 tháng** và ít nhất 2 trang trắng.
- Sao kê tài khoản ngân hàng cá nhân **3–6 tháng gần nhất** có dấu mộc đỏ ngân hàng và dòng tiền thu nhập đều đặn.
- Sổ tiết kiệm tối thiểu **150.000.000 ₫** kèm xác nhận số dư mới nhất.
- Bảo hiểm du lịch quốc tế có mức chi trả tối thiểu **30.000 EUR** toàn khối Schengen.

> Lưu ý quan trọng: Booking khách sạn, vé máy bay khứ hồi và lịch trình chi tiết từng ngày bằng tiếng Anh phải khớp nhau tuyệt đối đến từng ngày nhập – xuất cảnh.

## 3. Chi phí trọn gói Visa Schengen 29 nước
GlobalVisa cung cấp dịch vụ xử lý trọn gói cho toàn bộ 29 quốc gia Schengen đồng giá **7.000.000 ₫/nước** (đã gồm dịch thuật công chứng, khai đơn và đặt lịch sinh trắc học), hỗ trợ **ưu đãi 5%** khi đăng ký tư vấn.`,
    imageUrl: '/src/assets/images/dest_europe_schengen_1796398621905.jpg',
    readMinutes: 5,
    publishedDate: '25/03/2026',
  },
  {
    id: 'visa-uc-va-new-zealand-tai-chinh',
    title: 'So sánh hồ sơ tài chính Visa Úc (Subclass 600) và New Zealand mới nhất',
    titleEn: 'Financial Requirements: Australia Subclass 600 vs New Zealand Visitor Visa',
    category: 'Visa Úc & New Zealand',
    excerpt:
      'Những điểm khác biệt cốt lõi về sao kê dòng tiền, sổ tiết kiệm và thư giải trình khi xin visa hai quốc gia Châu Đại Dương.',
    excerptEn:
      'Key differences in cash-flow statements, savings books, and cover letters for Oceania visas.',
    content: `Cả **Úc (Subclass 600)** và **New Zealand (Visitor Visa)** đều xét duyệt hồ sơ trực tuyến (online) nên viên chức di trú đánh giá rất kỹ tính logic của hồ sơ tài chính thay vì gặp mặt trực tiếp.

## 1. Điểm giống và khác nhau khi xét duyệt tài chính
### Visa Úc (Subclass 600)
- Yêu cầu lấy dữ liệu sinh trắc học (vân tay và ảnh) tại VFS Global sau khi nộp đơn online.
- Ưu tiên **dòng tiền thu nhập hàng tháng ổn định** qua sao kê ngân hàng 3–6 tháng và chứng từ đóng thuế / BHXH.

### Visa New Zealand
- Nộp hồ sơ online và không bắt buộc lấy sinh trắc học đối với đa số hồ sơ du lịch phổ thông từ Việt Nam.
- Đòi hỏi **tài liệu dịch thuật tiếng Anh chuẩn xác** và minh bạch nguồn gốc số dư tiết kiệm.

## 2. Cách giải trình khi sổ tiết kiệm mới mở
- Bổ sung chứng từ chứng minh nguồn gốc hình thành khoản tiền: hợp đồng mua bán bất động sản/xe, sổ tiết kiệm cũ tất toán hoặc biên bản chia cổ tức.
- Viết thư giải trình ngắn gọn, logic kết nối giữa thu nhập tích lũy và chi phí dự kiến cho chuyến đi.

> Mẹo chuyên gia: Tuyệt đối không nộp tiền mặt số lượng lớn đột ngột vào tài khoản ngay trước ngày sao kê mà không có chứng từ hợp pháp đi kèm.

## 3. Hỗ trợ hồ sơ trọn gói tại GlobalVisa
Phí dịch vụ trọn gói **Visa Úc Subclass 600** là **7.000.000 ₫** và **Visa New Zealand** là **11.000.000 ₫**, đã bao gồm dịch thuật công chứng, khai hồ sơ online và tối ưu thư giải trình.`,
    imageUrl: '/src/assets/images/dest_oceania_sydney_1796398623373.jpg',
    readMinutes: 7,
    publishedDate: '02/04/2026',
  },
  {
    id: 'visa-anh-uk-standard-visitor',
    title: 'Trọn bộ lưu ý khi nộp Standard Visitor Visa Vương quốc Anh tại VFS',
    titleEn: 'UK Standard Visitor Visa Checklist & VFS Biometrics Tips',
    category: 'Visa Anh Quốc',
    excerpt:
      'Quy trình khai UKVI, dịch thuật công chứng chuẩn và cách giải trình dòng tiền thu nhập đều đặn cho hồ sơ Anh.',
    excerptEn:
      'UKVI application walkthrough, certified translations, and bank statement consistency.',
    content: `Hồ sơ xin **Standard Visitor Visa Vương quốc Anh** nổi tiếng khắt khe về tính minh bạch của dòng tiền và quy chuẩn dịch thuật chứng từ nộp lên hệ thống UKVI.

## 1. Quy chuẩn dịch thuật hồ sơ UKVI bắt buộc
- Toàn bộ tài liệu tiếng Việt (CCCD, giấy khai sinh, đăng ký kết hôn, hợp đồng lao động, giấy phép kinh doanh...) phải được **dịch thuật sang tiếng Anh** có dấu xác nhận của đơn vị dịch thuật hợp pháp, ghi rõ ngày dịch và thông tin người dịch.

## 2. Nguyên tắc cân đối thu nhập và chi phí chuyến đi
- Khoản chi phí dự kiến khai báo trên tờ khai UKVI (vé máy bay, khách sạn, ăn ở) **không nên vượt quá 3–4 tháng thu nhập tích lũy ròng** của đương đơn.
- Mọi giao dịch bất thường (tiền gửi vào tài khoản cao hơn lương hàng tháng) cần được giải thích rõ ràng bằng phụ lục tài chính.

> Lưu ý: Tại Việt Nam, bạn có thể chọn giữ lại hộ chiếu (Keep My Passport) tại VFS Global nếu có lịch trình công tác nước ngoài trong thời gian chờ xét duyệt Visa Anh.

## 3. Trọn gói dịch vụ Visa Anh Quốc
GlobalVisa hỗ trợ khai đơn UKVI chuẩn xác, dịch thuật công chứng trọn bộ và đặt lịch VFS với mức phí **11.000.000 ₫** kèm **ưu đãi 5%** khi đăng ký tư vấn.`,
    imageUrl: '/src/assets/images/dest_uk_london_1796398622785.jpg',
    readMinutes: 5,
    publishedDate: '10/04/2026',
  },
];

export const BUNDLED_AUTO_ARTICLES: VisaArticle[] = Array.isArray(
  (autoArticlesStore as { articles?: unknown })?.articles
)
  ? ((autoArticlesStore as { articles: VisaArticle[] }).articles)
  : [];

export const DEMO_CUSTOMERS: CustomerProfile[] = [
  {
    id: 'demo-cust-01',
    uid: 'demo-cust-01',
    fullName: 'Nguyễn Minh Tuấn',
    email: 'minhtuan.nguyen@gmail.com',
    phone: '0908345612',
    nationality: 'Việt Nam',
    dob: '1989-07-14',
    passportNumber: 'C8429105',
    passportExpiry: '2031-10-20',
    role: 'customer',
    createdAt: '2026-04-02T09:15:00.000Z',
    updatedAt: '2026-04-05T14:20:00.000Z',
  },
  {
    id: 'demo-cust-02',
    uid: 'demo-cust-02',
    fullName: 'Trần Thị Hồng Nhung',
    email: 'hongnhung.tran@outlook.com',
    phone: '0912778899',
    nationality: 'Việt Nam',
    dob: '1993-11-02',
    passportNumber: 'P0293841',
    passportExpiry: '2032-03-18',
    role: 'customer',
    createdAt: '2026-04-04T11:30:00.000Z',
    updatedAt: '2026-04-06T08:45:00.000Z',
  },
  {
    id: 'demo-cust-03',
    uid: 'demo-cust-03',
    fullName: 'Lê Hoàng Bảo Anh',
    email: 'baoanh.le@company.vn',
    phone: '0987612340',
    nationality: 'Việt Nam',
    dob: '1984-03-22',
    passportNumber: 'C5510294',
    passportExpiry: '2030-08-12',
    role: 'customer',
    createdAt: '2026-04-06T16:10:00.000Z',
    updatedAt: '2026-04-07T10:00:00.000Z',
  },
];

export const DEMO_APPLICATIONS: VisaApplication[] = [
  {
    id: 'demo-app-01',
    trackingCode: 'VISA-2026-8891',
    customerId: 'demo-cust-01',
    userId: 'demo-cust-01',
    productId: 'us-b1-b2',
    originCountry: 'Việt Nam',
    destinationCountry: 'Mỹ (United States)',
    region: 'Châu Mỹ',
    travelDate: '2026-07-15',
    visaPurpose: 'Du lịch',
    processingSpeed: 'rush',
    basePriceVnd: 8000000,
    speedFeeVnd: 1500000,
    totalAmountVnd: 9500000,
    status: 'Approved',
    photoCheckResult: 'Đạt chuẩn ICAO & Lãnh sự quán (nền sáng, rõ nét, không chói)',
    formData: {
      fullName: 'Nguyễn Minh Tuấn',
      email: 'minhtuan.nguyen@gmail.com',
      phone: '0908345612',
      dob: '1989-07-14',
      passportNumber: 'C8429105',
      passportExpiry: '2031-10-20',
      occupation: 'Giám đốc Dự án Công nghệ',
    },
    paymentMethod: 'VietQR',
    adminNotes: 'Đã đậu phỏng vấn ngày 05/04 tại LSQ TP.HCM. Hộ chiếu đã chuyển phát nhanh.',
    createdAt: '2026-04-02T09:20:00.000Z',
    updatedAt: '2026-04-06T15:00:00.000Z',
  },
  {
    id: 'demo-app-02',
    trackingCode: 'VISA-2026-4412',
    customerId: 'demo-cust-02',
    userId: 'demo-cust-02',
    productId: 'fr-schengen',
    originCountry: 'Việt Nam',
    destinationCountry: 'Pháp (France)',
    region: 'Châu Âu - Schengen',
    travelDate: '2026-08-20',
    visaPurpose: 'Du lịch',
    processingSpeed: 'standard',
    basePriceVnd: 7000000,
    speedFeeVnd: 0,
    totalAmountVnd: 7000000,
    status: 'Submitted to Gov',
    photoCheckResult: 'Đạt chuẩn Schengen 3.5x4.5cm',
    formData: {
      fullName: 'Trần Thị Hồng Nhung',
      email: 'hongnhung.tran@outlook.com',
      phone: '0912778899',
      dob: '1993-11-02',
      passportNumber: 'P0293841',
      passportExpiry: '2032-03-18',
      occupation: 'Trưởng phòng Marketing',
    },
    paymentMethod: 'Thẻ Visa/Mastercard',
    adminNotes: 'Đã lấy sinh trắc học tại TLScontact Hà Nội ngày 06/04, đang chờ ĐSQ Pháp xét duyệt.',
    createdAt: '2026-04-04T11:40:00.000Z',
    updatedAt: '2026-04-06T17:15:00.000Z',
  },
  {
    id: 'demo-app-03',
    trackingCode: 'VISA-2026-7730',
    customerId: 'demo-cust-03',
    userId: 'demo-cust-03',
    productId: 'uk-standard-visitor',
    originCountry: 'Việt Nam',
    destinationCountry: 'Anh (United Kingdom)',
    region: 'Châu Âu - Anh',
    travelDate: '2026-09-05',
    visaPurpose: 'Công tác',
    processingSpeed: 'super_rush',
    basePriceVnd: 11000000,
    speedFeeVnd: 3000000,
    totalAmountVnd: 14000000,
    status: 'Pending Review',
    photoCheckResult: 'Đang kiểm tra ảnh hộ chiếu',
    formData: {
      fullName: 'Lê Hoàng Bảo Anh',
      email: 'baoanh.le@company.vn',
      phone: '0987612340',
      dob: '1984-03-22',
      passportNumber: 'C5510294',
      passportExpiry: '2030-08-12',
      occupation: 'Giám đốc Điều hành',
    },
    paymentMethod: 'VietQR',
    adminNotes: 'Đang rà soát thư mời đối tác tại London trước khi đặt lịch VFS.',
    createdAt: '2026-04-06T16:15:00.000Z',
    updatedAt: '2026-04-07T10:05:00.000Z',
  },
];
