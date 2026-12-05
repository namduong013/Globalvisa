import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Calendar,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import type { Language, VisaProduct } from '../types/visa';
import { formatVnd } from '../utils/visaPricing';

interface ProductDetailPageProps {
  product: VisaProduct;
  language: Language;
  onBack: () => void;
  onStartApply: (product: VisaProduct) => void;
}

export function ProductDetailPage({
  product,
  language,
  onBack,
  onStartApply,
}: ProductDetailPageProps) {
  const isVi = language === 'vi';
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const requirementSections = [
    {
      title: isVi ? '01. Hồ sơ nhân thân' : '01. Personal Documents',
      items: product.requirements.personal,
    },
    {
      title: isVi ? '02. Chứng minh công việc' : '02. Employment Proof',
      items: product.requirements.employment,
    },
    {
      title: isVi ? '03. Chứng minh tài chính' : '03. Financial Proof',
      items: product.requirements.financial,
    },
    {
      title: isVi ? '04. Hồ sơ chuyến đi' : '04. Travel Itinerary',
      items: product.requirements.travel,
    },
  ];

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#D44A1E] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isVi ? 'Quay lại danh sách 34 quốc gia' : 'Back to all 34 countries'}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Details Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="text-xs font-semibold text-[#D44A1E] mb-2">
              🇻🇳 {product.originCountry} → {product.flagCode} {product.destinationCountry} · {product.region}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
              {isVi
                ? `Dịch vụ làm Visa ${product.destinationCountry} trọn gói — Tỷ lệ đậu cao`
                : `${product.destinationCountryEn} Visa Concierge Service`}
            </h1>
            <p className="text-sm text-slate-700 mt-2">{product.visaType}</p>

            <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#F5F6F8] border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#D44A1E]" />
                  <span>{isVi ? 'Thời hạn hiệu lực' : 'Validity'}</span>
                </div>
                <div className="text-sm font-bold text-[#141517] mt-1">{product.validity}</div>
              </div>
              <div className="bg-[#F5F6F8] border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D44A1E]" />
                  <span>{isVi ? 'Lưu trú tối đa' : 'Max Stay'}</span>
                </div>
                <div className="text-sm font-bold text-[#141517] mt-1">{product.maxStay}</div>
              </div>
              <div className="bg-[#F5F6F8] border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D44A1E]" />
                  <span>{isVi ? 'Thời gian xét duyệt' : 'Processing Time'}</span>
                </div>
                <div className="text-sm font-bold text-[#141517] mt-1">{product.processingTime}</div>
              </div>
            </div>
          </div>

          {/* 4-Category Document Checklist */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#141517] mb-1">
              {isVi
                ? `Bộ hồ sơ xin Visa ${product.destinationCountry} cần chuẩn bị`
                : 'Required Document Checklist'}
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              {isVi
                ? 'Chuyên viên GlobalVisa trực tiếp thẩm định, dịch thuật công chứng và tối ưu toàn bộ 4 nhóm giấy tờ giúp tăng tối đa tỷ lệ đậu visa.'
                : 'Our specialists review, translate, and optimize all 4 document groups below.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {requirementSections.map((sec) => (
                <div key={sec.title} className="bg-[#F5F6F8] border border-slate-200 rounded-xl p-5">
                  <h3 className="text-sm font-bold text-[#141517] mb-3">{sec.title}</h3>
                  <ul className="space-y-2.5">
                    {sec.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-[#D44A1E] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#141517] mb-4">
              {isVi ? 'Câu hỏi thường gặp (FAQ)' : 'Frequently Asked Questions'}
            </h2>
            <div className="divide-y divide-slate-100">
              {product.faqs.map((faq, idx) => (
                <div key={faq.question} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    aria-expanded={openFaq === idx}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#141517]"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        openFaq === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Summary Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-4 border-b border-slate-100">
              <span>{isVi ? 'Quốc tịch nộp đơn' : 'Applicant Passport'}</span>
              <span className="font-semibold text-[#141517] inline-flex items-center gap-1">
                🇻🇳 Việt Nam <Lock className="w-3 h-3 text-slate-400" />
              </span>
            </div>

            <div className="py-5 border-b border-slate-100">
              <div className="text-xs text-slate-500 mb-1">
                {isVi ? 'Phí dịch vụ trọn gói cố định' : 'Fixed All-Inclusive Fee'}
              </div>
              <div className="text-3xl font-extrabold text-[#D44A1E] font-mono-num">
                {formatVnd(product.priceVnd)}
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                {isVi
                  ? 'Bao gồm tư vấn chiến lược, dịch thuật công chứng, khai đơn & đặt lịch hẹn.'
                  : 'Includes strategy review, certified translation, form filing & appointment booking.'}
              </p>
            </div>

            <div className="py-4 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D44A1E] shrink-0" />
                <span>{isVi ? 'Đăng ký nhanh chỉ với Họ tên & Số điện thoại' : 'Quick start with name & phone'}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D44A1E] shrink-0" />
                <span>{isVi ? 'Thẩm định điều kiện hồ sơ & tư vấn miễn phí 1-1' : 'Free 1-on-1 profile review'}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D44A1E] shrink-0" />
                <span>{isVi ? 'Áp dụng ưu đãi 5% khi đăng ký tư vấn hôm nay' : '5% consultation offer applied today'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartApply(product)}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-bold transition-colors whitespace-nowrap"
            >
              <span>{isVi ? 'Tư vấn và nhận 5% ưu đãi' : 'Get Advice & 5% Off'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
