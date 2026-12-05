import React from 'react';
import type { Language } from '../types/visa';
import type { RegionFilterKey } from '../utils/visaPricing';
import { BrandLogo } from './BrandLogo';
import { SocialLinks } from './SocialLinks';

interface SiteFooterProps {
  language: Language;
  onOpenAllVisas: (region: RegionFilterKey) => void;
  onOpenGuides: () => void;
  onOpenAdmin: () => void;
}

export function SiteFooter({
  language,
  onOpenAllVisas,
  onOpenGuides,
  onOpenAdmin,
}: SiteFooterProps) {
  const isVi = language === 'vi';

  return (
    <footer className="bg-[#141517] border-t border-[#2A2D34] pt-10 pb-20 sm:pb-12 text-slate-300">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-start gap-3.5">
            <BrandLogo size="md" />
            <div>
              <div className="text-lg font-extrabold text-white font-display">
                Global<span className="text-[#F16334]">Visa</span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">
                {isVi
                  ? 'Đơn vị tư vấn và xử lý hồ sơ visa tư nhân dành cho công dân Việt Nam. Chúng tôi không phải là Đại sứ quán hay cơ quan chính phủ.'
                  : 'Private visa advisory agency for Vietnamese passport holders. Not affiliated with any embassy or government.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-300">
            <button
              type="button"
              onClick={() => onOpenAllVisas('americas')}
              className="hover:text-[#F16334] transition-colors whitespace-nowrap"
            >
              {isVi ? 'Visa Mỹ & Canada' : 'US & Canada'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAllVisas('oceania')}
              className="hover:text-[#F16334] transition-colors whitespace-nowrap"
            >
              {isVi ? 'Visa Úc & New Zealand' : 'Australia & NZ'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAllVisas('uk')}
              className="hover:text-[#F16334] transition-colors whitespace-nowrap"
            >
              {isVi ? 'Visa Anh Quốc' : 'UK Visa'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAllVisas('schengen')}
              className="hover:text-[#F16334] transition-colors whitespace-nowrap"
            >
              {isVi ? '29 nước Châu Âu Schengen' : '29 Schengen Countries'}
            </button>
            <a
              href="/cam-nang"
              onClick={(e) => {
                e.preventDefault();
                onOpenGuides();
              }}
              className="hover:text-[#F16334] transition-colors whitespace-nowrap"
            >
              {isVi ? 'Cẩm nang Visa' : 'Visa Guides'}
            </a>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
              {isVi ? 'Kết nối' : 'Follow'}
            </span>
            <SocialLinks language={language} />
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[#2A2D34]/80 flex flex-wrap items-center gap-4 pr-16 sm:pr-48 text-xs text-slate-400">
          <span>© 2026 GlobalVisa Vietnam.</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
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
  );
}
