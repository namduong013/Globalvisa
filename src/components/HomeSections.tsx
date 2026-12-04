import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Star,
  X,
} from 'lucide-react';
import type { Language, VisaArticle, VisaProduct } from '../types/visa';
import { formatVnd } from '../utils/visaPricing';
import type { RegionFilterKey } from '../utils/visaPricing';

interface HomeSectionsProps {
  products: VisaProduct[];
  articles: VisaArticle[];
  language: Language;
  onSelectProduct: (product: VisaProduct) => void;
  onOpenAllVisas: (region: RegionFilterKey) => void;
  onOpenAdmin: () => void;
}

export function HomeSections({
  products,
  articles,
  language,
  onSelectProduct,
  onOpenAllVisas,
  onOpenAdmin,
}: HomeSectionsProps) {
  const isVi = language === 'vi';
  const [schengenExpanded, setSchengenExpanded] = useState(false);
  const [activeArticle, setActiveArticle] = useState<VisaArticle | null>(null);

  const majorFive = products.filter((p) => p.region !== 'Châu Âu - Schengen');
  const schengen29 = products.filter((p) => p.region === 'Châu Âu - Schengen');

  const testimonials = [
    {
      name: 'Nguyễn Hoàng Minh',
      role: 'Giám đốc Điều hành, TP.HCM',
      visa: 'Visa Mỹ B1/B2 · Đậu lần đầu',
      quote:
        'Trước đây tôi từng lo lắng vì lịch sử du lịch ít, nhưng chuyên viên GlobalVisa chỉnh lại DS-160 và luyện phỏng vấn 2 buổi sát câu hỏi thực tế. Kết quả đậu ngay chỉ sau 2 phút trả lời tại Lãnh sự quán.',
    },
    {
      name: 'Phạm Thùy Linh',
      role: 'Kiến trúc sư, Hà Nội',
      visa: 'Visa Schengen Pháp · 90 ngày',
      quote:
        'Tất cả giấy tờ nhà đất, hợp đồng lao động và lịch trình 14 ngày qua 3 nước Châu Âu đều được dịch công chứng và sắp xếp mạch lạc. Lấy sinh trắc học xong 12 ngày là nhận hộ chiếu kèm visa.',
    },
    {
      name: 'Trần Quốc Bảo',
      role: 'Doanh nhân Xuất nhập khẩu, Đà Nẵng',
      visa: 'Visa Anh & Úc Subclass 600',
      quote:
        'Mức giá trọn gói niêm yết rõ ràng ngay từ đầu bằng tiền Việt, theo dõi tiến độ trên Cổng Khách hàng cực kỳ minh bạch. Tôi đã làm cả Visa Úc lẫn Anh tại đây.',
    },
  ];

  const comparisonRows = [
    {
      criteria: isVi ? 'Khai đơn DS-160 / IRCC / UKVI / Schengen' : 'Embassy Form Preparation',
      diy: isVi ? 'Tự dịch thuật ngữ, dễ sai lệch thông tin dẫn đến rớt' : 'Prone to translation errors',
      globalVisa: isVi ? 'Chuyên viên 8+ năm kinh nghiệm khai chuẩn & rà soát chéo 2 lớp' : '2-tier specialist verification',
    },
    {
      criteria: isVi ? 'Chiến lược chứng minh tài chính & công việc' : 'Financial & Work Strategy',
      diy: isVi ? 'Nộp theo cảm tính, thiếu thư giải trình nguồn tiền' : 'No tailored cover letter',
      globalVisa: isVi ? 'Thiết kế thư giải trình cá nhân hóa theo từng hồ sơ Việt Nam' : 'Tailored Vietnam-specific cover letter',
    },
    {
      criteria: isVi ? 'Dịch thuật công chứng & đặt lịch sinh trắc học' : 'Translation & Biometrics Booking',
      diy: isVi ? 'Tự đi công chứng nhiều nơi, tự canh lịch VFS/TLS' : 'Manual trips and slot hunting',
      globalVisa: isVi ? 'Trọn gói dịch thuật công chứng & săn lịch hẹn sớm nhất' : 'All-inclusive translation & earliest slots',
    },
    {
      criteria: isVi ? 'Luyện phỏng vấn Đại sứ quán 1-1 (Visa Mỹ)' : '1-on-1 Mock Interview (US)',
      diy: isVi ? 'Không có người phản biện và chỉnh sửa tâm lý trả lời' : 'No live coaching',
      globalVisa: isVi ? 'Luyện phỏng vấn mô phỏng 1-1 cho đến khi tự tin hoàn toàn' : 'Full 1-on-1 simulation',
    },
  ];

  return (
    <>
      {/* 1. Featured Destinations & Pricing */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
              {isVi
                ? 'Bảng giá trọn gói & Tuyến Visa nổi bật'
                : 'Fixed All-Inclusive Pricing & Top Destinations'}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              {isVi
                ? 'Niêm yết trọn gói bằng VNĐ cho công dân Việt Nam. Đầy đủ 5 quốc gia lớn và cụm 29 nước Châu Âu Schengen.'
                : 'Transparent VND pricing for Vietnamese citizens across 5 major countries and 29 Schengen states.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAllVisas('all')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D44A1E] hover:text-[#F16334] whitespace-nowrap shrink-0"
          >
            <span>{isVi ? 'Xem tất cả 34 quốc gia' : 'View all 34 countries'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {majorFive.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#F16334]/60 transition-colors"
            >
              <div className="h-44 bg-slate-100 relative overflow-hidden">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.destinationCountry}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141517]/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <div className="text-lg font-bold">
                    {product.flagCode} {product.destinationCountry}
                  </div>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 mb-1">
                    {product.region} · {product.processingTime}
                  </div>
                  <p className="text-sm font-medium text-slate-800 leading-snug">
                    {product.visaType}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Trọn gói từ' : 'All-inclusive'}
                    </div>
                    <div className="text-lg font-extrabold text-[#D44A1E] font-mono-num">
                      {formatVnd(product.priceVnd)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="px-4 py-2 rounded-xl bg-[#141517] hover:bg-[#F16334] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {isVi ? 'Xem & Đăng ký' : 'View & Apply'}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* 6th Card: 29 Schengen Countries Cluster */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#F16334]/60 transition-colors">
            <div className="h-44 bg-slate-100 relative overflow-hidden">
              <img
                src="/src/assets/images/dest_europe_schengen_1796398621905.jpg"
                alt="29 nước Châu Âu Schengen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141517]/80 via-[#141517]/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <div className="text-lg font-bold">
                  🇪🇺 {isVi ? '29 Nước Châu Âu (Schengen)' : '29 Schengen Countries'}
                </div>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 mb-1">
                  {isVi ? 'Đồng giá 29 quốc gia · 15 ngày làm việc' : 'Flat rate across 29 states'}
                </div>
                <p className="text-sm font-medium text-slate-800 leading-snug">
                  {isVi
                    ? 'Visa Schengen ngắn hạn — Pháp, Đức, Ý, Tây Ban Nha, Thụy Sĩ và 24 nước khác'
                    : 'Short-stay Schengen Visa — France, Germany, Italy, Spain, Switzerland & 24 more'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-500">
                    {isVi ? 'Đồng giá / nước' : 'Flat fee / country'}
                  </div>
                  <div className="text-lg font-extrabold text-[#D44A1E] font-mono-num">
                    7.000.000 ₫
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSchengenExpanded((v) => !v)}
                  aria-expanded={schengenExpanded}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span>
                    {schengenExpanded
                      ? isVi
                        ? 'Thu gọn 29 nước'
                        : 'Hide 29 countries'
                      : isVi
                        ? 'Mở 29 nước'
                        : 'Show 29 countries'}
                  </span>
                  {schengenExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Expandable 29 Schengen Countries Directory */}
        {schengenExpanded && (
          <div
            data-testid="schengen-29-drawer"
            className="mt-6 bg-white border border-slate-200 rounded-2xl p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#141517]">
                  {isVi
                    ? 'Danh sách đầy đủ 29 nước Châu Âu khối Schengen — Đồng giá 7.000.000 ₫'
                    : 'Complete 29 Schengen Countries — Flat 7,000,000 VND'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isVi
                    ? 'Chọn quốc gia lưu trú chính trong hành trình để xem checklist hồ sơ chi tiết'
                    : 'Select your main destination country to inspect document checklists'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAllVisas('schengen')}
                className="text-xs font-semibold text-[#D44A1E] hover:underline whitespace-nowrap"
              >
                {isVi ? 'Mở bộ lọc đầy đủ →' : 'Open full directory →'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {schengen29.map((country, idx) => (
                <button
                  key={country.id}
                  type="button"
                  onClick={() => onSelectProduct(country)}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#F16334] hover:bg-[#FFF3EE] text-left transition-colors"
                >
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {idx + 1}. {country.flagCode} {country.destinationCountry}
                  </span>
                  <span className="text-[11px] font-mono-num font-bold text-[#D44A1E] shrink-0">
                    7tr
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Social Proof & Press */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
                {isVi
                  ? 'Khách hàng Việt Nam đã đậu Visa cùng GlobalVisa'
                  : 'Verified Visa Approvals from Vietnamese Travelers'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {isVi
                  ? 'Đánh giá thực tế từ khách hàng hoàn tất hồ sơ tại Hà Nội, Đà Nẵng và TP.HCM.'
                  : 'Real outcomes from applicants across Hanoi, Da Nang, and Ho Chi Minh City.'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
              <span>VnExpress</span>
              <span aria-hidden="true">·</span>
              <span>Tuổi Trẻ</span>
              <span aria-hidden="true">·</span>
              <span>CafeF</span>
              <span aria-hidden="true">·</span>
              <span>VietnamNet</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-[#F5F6F8] border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F16334] mb-3" aria-label="5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#F16334]" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <div className="text-sm font-bold text-[#141517]">{t.name}</div>
                  <div className="text-xs text-slate-500">
                    {t.role} · {t.visa}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Comparison Table */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
            {isVi
              ? 'Tự làm hồ sơ vs Dịch vụ trọn gói tại GlobalVisa'
              : 'DIY Application vs GlobalVisa All-Inclusive Service'}
          </h2>
          <p className="text-sm text-slate-600 mt-1.5">
            {isVi
              ? 'Tránh rủi ro sai sót DS-160, thiếu giải trình tài chính hoặc lỡ lịch hẹn sinh trắc học.'
              : 'Eliminate DS-160 errors, weak financial narratives, and biometrics delays.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F6F8] border-b border-slate-200 text-xs font-bold text-slate-700">
                  <th className="py-4 px-5 w-1/3">{isVi ? 'Hạng mục' : 'Criteria'}</th>
                  <th className="py-4 px-5 w-1/3">{isVi ? 'Tự làm hồ sơ & khai đơn' : 'Self-Filing (DIY)'}</th>
                  <th className="py-4 px-5 w-1/3 text-[#D44A1E] bg-[#FFF3EE]">
                    {isVi ? 'Dịch vụ trọn gói GlobalVisa' : 'GlobalVisa Concierge'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.criteria}>
                    <td className="py-4 px-5 font-semibold text-[#141517]">{row.criteria}</td>
                    <td className="py-4 px-5 text-slate-600">
                      <span className="inline-flex items-start gap-2">
                        <X className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{row.diy}</span>
                      </span>
                    </td>
                    <td className="py-4 px-5 text-[#141517] font-medium bg-[#FFF3EE]/60">
                      <span className="inline-flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#D44A1E] shrink-0 mt-0.5" />
                        <span>{row.globalVisa}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. 3-Step Process */}
      <section className="bg-[#141517] text-white py-14 border-y border-[#2A2D34]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isVi ? 'Quy trình xin Visa 3 bước tinh gọn' : '3-Step Visa Concierge Process'}
            </h2>
            <p className="text-sm text-slate-300 mt-1.5">
              {isVi
                ? 'Theo dõi từng trạng thái hồ sơ trực tiếp theo thời gian thực trên Cổng Khách hàng.'
                : 'Track every dossier milestone in real time from your Customer Portal.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#1D1F24] border border-[#2A2D34] rounded-2xl p-6">
              <div className="text-xs font-mono-num font-bold text-[#FF7D52] mb-2">01</div>
              <h3 className="text-lg font-bold mb-2">
                {isVi ? 'Chọn nước & Kiểm tra hồ sơ' : 'Choose Destination & Checklist'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isVi
                  ? 'Chọn 1 trong 34 quốc gia với bảng giá VNĐ cố định, điền thông tin cơ bản và kiểm tra ảnh hộ chiếu bằng AI.'
                  : 'Select from 34 destinations with fixed VND pricing, enter trip details, and verify photos with AI.'}
              </p>
            </div>

            <div className="bg-[#1D1F24] border border-[#2A2D34] rounded-2xl p-6">
              <div className="text-xs font-mono-num font-bold text-[#FF7D52] mb-2">02</div>
              <h3 className="text-lg font-bold mb-2">
                {isVi ? 'Gửi thông tin & Chuyên viên tối ưu' : 'Specialist Review & Optimization'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isVi
                  ? 'Chuyên viên dịch thuật công chứng, khai chuẩn tờ khai lãnh sự, hoàn thiện thư giải trình và luyện phỏng vấn 1-1.'
                  : 'Specialists translate documents, file embassy forms accurately, craft cover letters, and coach interviews.'}
              </p>
            </div>

            <div className="bg-[#1D1F24] border border-[#2A2D34] rounded-2xl p-6">
              <div className="text-xs font-mono-num font-bold text-[#FF7D52] mb-2">03</div>
              <h3 className="text-lg font-bold mb-2">
                {isVi ? 'Đặt lịch hẹn & Nhận kết quả Visa' : 'Appointment & Visa Delivery'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isVi
                  ? 'Đặt lịch phỏng vấn hoặc lấy sinh trắc học VFS/TLS theo khung giờ thuận tiện và nhận thẻ kết quả Visa.'
                  : 'Attend your embassy or VFS/TLS biometrics slot with full support and receive your approved visa.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Articles / Guides */}
      <section id="articles-section" className="max-w-[1380px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
              {isVi ? 'Kinh nghiệm & Tin tức xin Visa' : 'Visa Approval Guides & News'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isVi
                ? 'Cập nhật tỷ lệ đậu, kinh nghiệm phỏng vấn Mỹ và mẹo hồ sơ Schengen, Úc, Anh, Canada, New Zealand.'
                : 'Latest consular tips for US interviews, Schengen, Australia, UK, Canada, and New Zealand.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {articles.map((art) => (
            <article
              key={art.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#F16334]/60 transition-colors"
            >
              <div className="h-40 bg-slate-100 overflow-hidden">
                {art.imageUrl ? (
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <FileText className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 mb-2">
                    {art.category} · {art.publishedDate} · {art.readMinutes} {isVi ? 'phút đọc' : 'min read'}
                  </div>
                  <h3 className="text-base font-bold text-[#141517] leading-snug mb-2">
                    {isVi ? art.title : art.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {isVi ? art.excerpt : art.excerptEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArticle(art)}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#D44A1E] hover:underline"
                >
                  <span>{isVi ? 'Đọc bài viết' : 'Read guide'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-[#141517]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              aria-label="Đóng bài viết"
              className="absolute right-4 top-4 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-xs text-[#D44A1E] font-semibold mb-2">
              {activeArticle.category} · {activeArticle.publishedDate} ·{' '}
              <Clock className="w-3 h-3 inline mr-0.5" />
              {activeArticle.readMinutes} phút đọc
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#141517] mb-4">
              {isVi ? activeArticle.title : activeArticle.titleEn}
            </h3>
            {activeArticle.imageUrl && (
              <img
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                className="w-full h-56 object-cover rounded-xl mb-5"
              />
            )}
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {activeArticle.content}
            </p>
            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setActiveArticle(null);
                  onOpenAllVisas('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#F16334] text-white text-xs font-semibold hover:bg-[#D95226]"
              >
                {isVi ? 'Xem bảng giá 34 quốc gia' : 'View 34 Countries'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-[#141517] border-t border-[#2A2D34] py-10 text-slate-300">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="text-lg font-extrabold text-white font-display">
              Global<span className="text-[#F16334]">Visa</span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              {isVi
                ? 'Đơn vị tư vấn và xử lý hồ sơ visa tư nhân dành cho công dân Việt Nam. Chúng tôi không phải là Đại sứ quán hay cơ quan chính phủ.'
                : 'Private visa advisory agency for Vietnamese passport holders. Not affiliated with any embassy or government.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-300">
            <button type="button" onClick={() => onOpenAllVisas('americas')} className="hover:text-[#F16334]">
              Visa Mỹ & Canada
            </button>
            <button type="button" onClick={() => onOpenAllVisas('oceania')} className="hover:text-[#F16334]">
              Visa Úc & New Zealand
            </button>
            <button type="button" onClick={() => onOpenAllVisas('uk')} className="hover:text-[#F16334]">
              Visa Anh Quốc
            </button>
            <button type="button" onClick={() => onOpenAllVisas('schengen')} className="hover:text-[#F16334]">
              29 nước Châu Âu Schengen
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span>© 2026 GlobalVisa Vietnam.</span>
            <button
              type="button"
              onClick={onOpenAdmin}
              data-testid="footer-admin-link"
              className="text-slate-400 hover:text-[#F16334] transition-colors"
            >
              Admin CRM
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
