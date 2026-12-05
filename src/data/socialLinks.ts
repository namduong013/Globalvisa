export type SocialPlatform = 'facebook' | 'tiktok' | 'youtube';

export interface SocialAccountLink {
  id: SocialPlatform;
  name: string;
  href: string;
  ariaLabelVi: string;
  ariaLabelEn: string;
}

export const SOCIAL_LINKS: SocialAccountLink[] = [
  {
    id: 'facebook',
    name: 'Facebook',
    href: 'https://www.facebook.com/namduong0013/',
    ariaLabelVi: 'Facebook chính thức của GlobalVisa',
    ariaLabelEn: 'GlobalVisa on Facebook',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    href: 'https://www.tiktok.com/@namduong0013',
    ariaLabelVi: 'TikTok chính thức của GlobalVisa',
    ariaLabelEn: 'GlobalVisa on TikTok',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    href: 'https://www.youtube.com/@namduong013',
    ariaLabelVi: 'Kênh YouTube chính thức của GlobalVisa',
    ariaLabelEn: 'GlobalVisa on YouTube',
  },
];
