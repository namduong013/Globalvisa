import React from 'react';
import { ArrowRight, Lock, Search } from 'lucide-react';
import type { Language, VisaProduct } from '../types/visa';
import {
  filterVisaProducts,
  formatVnd,
  type RegionFilterKey,
} from '../utils/visaPricing';

interface AllVisasPageProps {
  products: VisaProduct[];
  regionFilter: RegionFilterKey;
  onChangeRegionFilter: (region: RegionFilterKey) => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  language: Language;
  onSelectProduct: (product: VisaProduct) => void;
}

export function AllVisasPage({
  products,
  regionFilter,
  onChangeRegionFilter,
  searchQuery,
  onChangeSearchQuery,
  language,
  onSelectProduct,
}: AllVisasPageProps) {
  const isVi = language === 'vi';

  const tabs: { key: RegionFilterKey; label: string }[] = [
    { key: 'all', label: isVi ? 'Tất cả 34 nước' : 'All 34 Countries' },
    { key: 'americas', label: isVi ? 'Mỹ & Canada' : 'US & Canada' },
    { key: 'oceania', label: isVi ? 'Úc & New Zealand' : 'Australia & NZ' },
    { key: 'uk', label: isVi ? 'Anh' : 'United Kingdom' },
    { key: 'schengen', label: isVi ? '29 nước Châu Âu Schengen' : '29 Schengen States' },
  ];

  const filtered = filterVisaProducts(products, regionFilter, searchQuery);

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
              {isVi
                ? 'Dịch vụ làm Visa 34 Quốc gia & Bảng giá trọn gói 2026'
                : 'All 34 Supported Visa Destinations'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isVi
                ? 'Áp dụng cho công dân Việt Nam · Chi phí trọn gói minh bạch bằng VNĐ · Tặng ưu đãi 5% khi đăng ký tư vấn'
                : 'Exclusive for Vietnamese passport holders · Fixed VND rates · 5% consultation offer'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F5F6F8] border border-slate-200 text-xs font-semibold text-slate-800 shrink-0 self-start">
            <span>🇻🇳 {isVi ? 'Hộ chiếu: Việt Nam' : 'Passport: Vietnam'}</span>
            <Lock className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* Filters & Search */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5F6F8] rounded-xl">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onChangeRegionFilter(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  regionFilter === tab.key
                    ? 'bg-[#141517] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#141517]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              aria-label={isVi ? 'Tìm kiếm quốc gia' : 'Search country'}
              placeholder={
                isVi ? 'Tìm tên nước (VD: Pháp, Mỹ, Thụy Sĩ...)' : 'Search destination...'
              }
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#F16334]"
            />
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 text-xs font-medium text-slate-500">
        {isVi
          ? `Hiển thị ${filtered.length} / ${products.length} điểm đến`
          : `Showing ${filtered.length} of ${products.length} destinations`}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-800 mb-2">
            {isVi ? 'Không tìm thấy quốc gia phù hợp' : 'No matching destination found'}
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeRegionFilter('all');
              onChangeSearchQuery('');
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold"
          >
            {isVi ? 'Hiển thị tất cả 34 nước' : 'Show all 34 countries'}
          </button>
        </div>
      ) : (
        <div
          data-testid="all-visas-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {filtered.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-[#F16334]/60 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-bold text-[#141517]">
                    {product.flagCode} {product.destinationCountry}
                  </h2>
                  <span className="font-mono-num text-sm font-extrabold text-[#D44A1E] shrink-0">
                    {formatVnd(product.priceVnd)}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {product.region} · {product.processingTime}
                </div>
                <p className="text-sm text-slate-700 mt-3 leading-snug">{product.visaType}</p>
                <div className="mt-3 text-xs text-slate-500 space-y-1">
                  <div>
                    {isVi ? 'Thời hạn:' : 'Validity:'}{' '}
                    <span className="text-slate-700 font-medium">{product.validity}</span>
                  </div>
                  <div>
                    {isVi ? 'Lưu trú:' : 'Max stay:'}{' '}
                    <span className="text-slate-700 font-medium">{product.maxStay}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">🇻🇳 {product.originCountry}</span>
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141517] hover:bg-[#F16334] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{isVi ? 'Khám phá & nhận 5% ưu đãi' : 'Explore & Claim 5% Off'}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
