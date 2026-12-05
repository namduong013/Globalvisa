import React from 'react';

export const BRAND_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_hjuv7jhjuv7jhjuv_c6ce8865.png';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  decorative?: boolean;
}

export function BrandLogo({ size = 'sm', decorative = false }: BrandLogoProps) {
  const dimensions =
    size === 'md'
      ? 'h-12 w-[76px] rounded-xl'
      : 'h-9 w-[56px] rounded-lg';

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden bg-[#22272D] border border-[#2A2D34] shrink-0 ${dimensions}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={decorative ? '' : 'Logo ON PopOut — World In'}
        aria-hidden={decorative ? true : undefined}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-[50%_49%] scale-[1.82] select-none pointer-events-none"
      />
    </span>
  );
}
