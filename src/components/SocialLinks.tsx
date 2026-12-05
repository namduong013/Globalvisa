import React from 'react';
import { SOCIAL_LINKS, type SocialPlatform } from '../data/socialLinks';
import type { Language } from '../types/visa';

interface SocialLinksProps {
  language: Language;
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'facebook':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[18px] h-[18px]"
          aria-hidden="true"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[18px] h-[18px]"
          aria-hidden="true"
        >
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'youtube':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[18px] h-[18px]"
          aria-hidden="true"
        >
          <rect x="2" y="5" width="20" height="14" rx="4" />
          <polygon points="10 9 15 12 10 15 10 9" />
        </svg>
      );
  }
}

export function SocialLinks({ language }: SocialLinksProps) {
  const isVi = language === 'vi';

  return (
    <div className="flex items-center gap-2.5" aria-label={isVi ? 'Kênh mạng xã hội' : 'Social channels'}>
      {SOCIAL_LINKS.map((item) => {
        const label = isVi ? item.ariaLabelVi : item.ariaLabelEn;
        return (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`social-link-${item.id}`}
            aria-label={label}
            title={item.name}
            className="w-10 h-10 rounded-xl border border-[#2A2D34] bg-[#1B1D21] text-slate-300 hover:border-[#F16334]/75 hover:bg-[#F16334]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F16334] inline-flex items-center justify-center transition-all duration-150"
          >
            <SocialIcon platform={item.id} />
          </a>
        );
      })}
    </div>
  );
}
