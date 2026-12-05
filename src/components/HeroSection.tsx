import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Lock, Search, ShieldCheck } from 'lucide-react';
import type { Language, VisaProduct } from '../types/visa';
import { formatVnd, normalizeVietnameseText } from '../utils/visaPricing';

interface HeroSectionProps {
  products: VisaProduct[];
  language: Language;
  onSelectDestination: (product: VisaProduct) => void;
}

export function HeroSection({
  products,
  language,
  onSelectDestination,
}: HeroSectionProps) {
  const isVi = language === 'vi';
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>('us-b1-b2');

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || products[0],
    [products, selectedId]
  );

  const { majorGroup, schengenGroup } = useMemo(() => {
    const q = normalizeVietnameseText(searchTerm);
    const filtered = products.filter((p) => {
      if (!q) return true;
      return normalizeVietnameseText(
        `${p.destinationCountry} ${p.destinationCountryEn} ${p.visaType}`
      ).includes(q);
    });
    return {
      majorGroup: filtered.filter((p) => p.region !== 'Châu Âu - Schengen'),
      schengenGroup: filtered.filter((p) => p.region === 'Châu Âu - Schengen'),
    };
  }, [products, searchTerm]);

  return (
    <section className="relative bg-[#141517] text-white border-b border-[#2A2D34] overflow-hidden">
      {/* Subtle dark atmospheric gradient matching editorial dark hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(241,99,52,0.14),transparent_48%),radial-gradient(circle_at_85%_80%,rgba(45,142,255,0.12),transparent_45%)]"
      />
      <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Focal Column */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#FF7D52] mb-3">
                {isVi
                  ? 'Dịch vụ làm Visa chuyên biệt cho hộ chiếu Việt Nam · Trọn gói 34 quốc gia phát triển'
                  : 'Dedicated Visa Concierge for Vietnamese Citizens · 34 Developed Destinations'}
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white leading-[1.18] tracking-tight text-balance">
                {isVi ? (
                  <>
                    Dịch vụ làm Visa{' '}
                    <span className="bg-gradient-to-t from-[#F16334] to-[#F16334] bg-[length:100%_6px] bg-no-repeat bg-[position:0_94%] pb-0.5">
                      Mỹ, Canada, Úc, Anh & 29 nước Châu Âu
                    </span>{' '}
                    trọn gói — Đậu ngay lần đầu
                  </>
                ) : (
                  <>
                    Complete Visa Filing for{' '}
                    <span className="bg-gradient-to-t from-[#F16334] to-[#F16334] bg-[length:100%_6px] bg-no-repeat bg-[position:0_94%] pb-0.5">
                      US, Canada, Australia, UK & 29 Schengen
                    </span>{' '}
                    Countries
                  </>
                )}
              </h1>

              <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-2xl">
                {isVi
                  ? 'Đội ngũ chuyên viên GlobalVisa trực tiếp tối ưu hồ sơ tài chính, dịch thuật công chứng, khai đơn lãnh sự chuẩn xác, luyện phỏng vấn 1-1 và đặt lịch sinh trắc học sớm nhất.'
                  : 'Our specialists optimize financial files, handle certified translations, prepare embassy forms, run 1-on-1 mock interviews, and schedule biometrics across 34 countries.'}
              </p>

              {/* Quick Destination Selector Box */}
              <div className="mt-7 bg-[#1D1F24] border border-[#2A2D34] rounded-2xl p-4 sm:p-5">
                <div className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)_auto] gap-3 items-end">
                  {/* Locked Passport Field */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      {isVi ? 'Hộ chiếu' : 'Passport'}
                    </label>
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-[#141517] whitespace-nowrap">
                      <span>🇻🇳 Việt Nam</span>
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    </div>
                  </div>

                  {/* Destination Dropdown with Search */}
                  <div className="relative min-w-0">
                    <label
                      htmlFor="hero-destination-trigger"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      {isVi ? 'Điểm đến (34 quốc gia)' : 'Destination (34 Countries)'}
                    </label>
                    <button
                      id="hero-destination-trigger"
                      type="button"
                      onClick={() => setDropdownOpen((v) => !v)}
                      aria-expanded={dropdownOpen}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#F16334] text-left text-sm font-semibold text-[#141517] transition-colors"
                    >
                      <span className="truncate">
                        {selectedProduct
                          ? `${selectedProduct.flagCode} ${selectedProduct.destinationCountry}`
                          : 'Chọn quốc gia'}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-mono-num font-bold text-[#D44A1E]">
                          {selectedProduct ? formatVnd(selectedProduct.priceVnd) : ''}
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      </span>
                    </button>

                    {dropdownOpen && (
                      <div className="absolute left-0 right-0 mt-2 z-30 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden text-[#141517]">
                        <div className="p-2.5 border-b border-slate-100">
                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              placeholder={
                                isVi ? 'Tìm tên nước (VD: Mỹ, Pháp, Úc...)' : 'Search destination...'
                              }
                              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                            />
                          </div>
                        </div>

                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                          {majorGroup.length > 0 && (
                            <div className="p-1.5">
                              <div className="px-2.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                {isVi
                                  ? '5 Quốc gia lớn (Mỹ, Canada, Úc, NZ, Anh)'
                                  : '5 Major Destinations'}
                              </div>
                              {majorGroup.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedId(item.id);
                                    setDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors ${
                                    item.id === selectedId
                                      ? 'bg-[#FFF3EE] text-[#D44A1E] font-semibold'
                                      : 'hover:bg-slate-50 text-slate-800'
                                  }`}
                                >
                                  <span className="truncate">
                                    {item.flagCode} {item.destinationCountry}
                                  </span>
                                  <span className="font-mono-num text-xs font-bold text-[#D44A1E] shrink-0 ml-2">
                                    {formatVnd(item.priceVnd)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          {schengenGroup.length > 0 && (
                            <div className="p-1.5">
                              <div className="px-2.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                {isVi
                                  ? '29 Nước Châu Âu (Khối Schengen — 7.000.000 ₫)'
                                  : '29 Schengen Europe Countries (7,000,000 VND)'}
                              </div>
                              {schengenGroup.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedId(item.id);
                                    setDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors ${
                                    item.id === selectedId
                                      ? 'bg-[#FFF3EE] text-[#D44A1E] font-semibold'
                                      : 'hover:bg-slate-50 text-slate-800'
                                  }`}
                                >
                                  <span className="truncate">
                                    {item.flagCode} {item.destinationCountry}
                                  </span>
                                  <span className="font-mono-num text-xs font-bold text-[#D44A1E] shrink-0 ml-2">
                                    {formatVnd(item.priceVnd)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          {majorGroup.length === 0 && schengenGroup.length === 0 && (
                            <div className="p-4 text-center text-xs text-slate-500">
                              {isVi ? 'Không tìm thấy quốc gia phù hợp.' : 'No matching destination.'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Primary CTA */}
                  <div>
                    <button
                      type="button"
                      onClick={() => selectedProduct && onSelectDestination(selectedProduct)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-[13px] font-bold transition-colors whitespace-nowrap"
                    >
                      <span>{isVi ? 'Tư vấn và nhận 5% ưu đãi' : 'Get Advice & 5% Off'}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400 flex items-start gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {isVi
                      ? 'Chúng tôi là đơn vị dịch vụ tư vấn & xử lý hồ sơ tư nhân, không phải Đại sứ quán hay cơ quan chính phủ.'
                      : 'We are a private visa advisory & filing agency, not an embassy or government authority.'}
                  </span>
                </p>
              </div>
            </div>

            {/* 3 Credibility Metrics Strip */}
            <div className="mt-7 pt-6 border-t border-[#2A2D34] grid grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-extrabold text-[#FF7D52] font-mono-num">99%</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {isVi ? 'Tỷ lệ hồ sơ hoàn thiện đạt chuẩn cao' : 'Compliant dossier rate'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-white font-mono-num">24/7</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {isVi ? 'Chuyên viên kèm cặp hồ sơ 1-1' : '1-on-1 specialist support'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#FF7D52] font-mono-num">76.000+</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {isVi ? 'Khách hàng Việt Nam đậu visa thành công' : 'Vietnamese applicants served'}
                </div>
              </div>
            </div>
          </div>

          {/* Right Media Anchor */}
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#2A2D34] min-h-[280px] lg:min-h-[420px] bg-[#1D1F24]">
            <img
              src="/src/assets/images/hero_global_visa_1796398621992.jpg"
              alt="Dịch vụ làm hồ sơ visa quốc tế và hộ chiếu Việt Nam chuẩn bị tại phòng chờ sân bay"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141517] via-[#141517]/35 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="text-xs font-semibold text-[#FF7D52] mb-1">
                {isVi
                  ? 'Báo giá trọn gói minh bạch · Ưu đãi 5% cho hồ sơ đăng ký sớm'
                  : 'All-inclusive VND pricing · 5% early booking discount'}
              </div>
              <div className="text-lg font-bold leading-snug">
                {isVi
                  ? 'Đồng hành trọn gói từ Mỹ, Canada, Úc, New Zealand, Anh đến khối 29 nước Châu Âu Schengen'
                  : 'From US, Canada, Australia, New Zealand, UK to all 29 Schengen countries'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
