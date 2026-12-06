import type { VisaArticle } from '../types/visa';

export interface VietnamClock {
  dateKey: string;
  displayDate: string;
  hour: number;
  minute: number;
}

export type ArticleBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'p'; text: string };

export interface ParsedRoute {
  page: 'home' | 'visas' | 'portal' | 'admin' | 'guides' | 'article';
  articleSlug?: string;
}

export interface SeoHtmlOptions {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: 'website' | 'article';
  imageUrl?: string;
  jsonLd?: Record<string, unknown>;
  noscriptText?: string;
}

const DEFAULT_IMAGES = {
  usa: '/src/assets/images/dest_usa_skyline_1796398620331.jpg',
  interview: '/src/assets/images/article_interview_tips_1796398623692.jpg',
  schengen: '/src/assets/images/dest_europe_schengen_1796398621905.jpg',
  oceania: '/src/assets/images/dest_oceania_sydney_1796398623373.jpg',
  uk: '/src/assets/images/dest_uk_london_1796398622785.jpg',
  hero: '/src/assets/images/hero_global_visa_1796398621992.jpg',
};

export function slugifyVietnamese(input: string): string {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  const trimmed = cleaned.slice(0, 72).replace(/-+$/g, '');
  return trimmed.length >= 2 ? trimmed : 'cam-nang-visa';
}

export function ensureUniqueSlug(
  baseSlug: string,
  existingIds: Iterable<string>
): string {
  const used = new Set<string>();
  for (const id of existingIds) {
    used.add(id.toLowerCase());
  }
  const normalizedBase = slugifyVietnamese(baseSlug);
  if (!used.has(normalizedBase)) {
    return normalizedBase;
  }
  let suffix = 2;
  while (suffix < 1000) {
    const suffixStr = `-${suffix}`;
    const candidate = `${normalizedBase.slice(0, 80 - suffixStr.length)}${suffixStr}`;
    if (!used.has(candidate)) {
      return candidate;
    }
    suffix += 1;
  }
  return `${normalizedBase.slice(0, 68)}-${Date.now().toString(36)}`;
}

export function getVietnamClock(now: Date = new Date()): VietnamClock {
  // Asia/Ho_Chi_Minh is fixed UTC+7 year-round (no DST)
  const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
  const vnDate = new Date(vnMs);
  const year = vnDate.getUTCFullYear();
  const month = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnDate.getUTCDate()).padStart(2, '0');
  return {
    dateKey: `${year}-${month}-${day}`,
    displayDate: `${day}/${month}/${year}`,
    hour: vnDate.getUTCHours(),
    minute: vnDate.getUTCMinutes(),
  };
}

export function shouldRunDailySchedule(
  lastRunDateKey: string | null | undefined,
  now: Date = new Date(),
  targetHourVn: number = 7
): boolean {
  const vn = getVietnamClock(now);
  if (vn.hour < targetHourVn) {
    return false;
  }
  return lastRunDateKey !== vn.dateKey;
}

export function parsePublishedDateMs(
  publishedDate?: string,
  createdAt?: string
): number {
  if (createdAt) {
    const t = Date.parse(createdAt);
    if (!Number.isNaN(t)) return t;
  }
  if (publishedDate) {
    const match = publishedDate.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (match) {
      const day = Number(match[1]);
      const month = Number(match[2]) - 1;
      const year = Number(match[3]);
      return Date.UTC(year, month, day, 0, 0, 0);
    }
    const iso = Date.parse(publishedDate);
    if (!Number.isNaN(iso)) return iso;
  }
  return 0;
}

export function toIsoDateOnly(publishedDate?: string, createdAt?: string): string {
  const ms = parsePublishedDateMs(publishedDate, createdAt);
  if (!ms) {
    return getVietnamClock().dateKey;
  }
  return new Date(ms).toISOString().slice(0, 10);
}

export function mergeAndSortArticles(...sources: VisaArticle[][]): VisaArticle[] {
  const map = new Map<string, VisaArticle>();
  for (const list of sources) {
    for (const item of list) {
      if (!item || !item.id || !item.title) continue;
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const diff =
      parsePublishedDateMs(b.publishedDate, b.createdAt) -
      parsePublishedDateMs(a.publishedDate, a.createdAt);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function pickArticleCoverImage(category: string, text: string = ''): string {
  const combined = `${category} ${text}`.toLowerCase();
  if (combined.includes('phỏng vấn') || combined.includes('ds-160')) {
    return DEFAULT_IMAGES.interview;
  }
  if (
    combined.includes('visa mỹ') ||
    combined.includes('hoa kỳ') ||
    combined.includes('canada') ||
    combined.includes('b1/b2') ||
    combined.includes('mỹ & canada')
  ) {
    return DEFAULT_IMAGES.usa;
  }
  if (
    combined.includes('visa úc') ||
    combined.includes('nước úc') ||
    combined.includes('australia') ||
    combined.includes('new zealand') ||
    combined.includes('subclass 600') ||
    combined.includes('úc & new zealand')
  ) {
    return DEFAULT_IMAGES.oceania;
  }
  if (
    combined.includes('visa anh') ||
    combined.includes('anh quốc') ||
    combined.includes('vương quốc anh') ||
    combined.includes('ukvi')
  ) {
    return DEFAULT_IMAGES.uk;
  }
  if (
    combined.includes('schengen') ||
    combined.includes('châu âu') ||
    combined.includes('visa pháp') ||
    combined.includes('visa đức') ||
    combined.includes('italia')
  ) {
    return DEFAULT_IMAGES.schengen;
  }
  return DEFAULT_IMAGES.hero;
}

function matchProductFromText(text: string): string | undefined {
  if (text.includes('canada') || text.includes('ircc') || text.includes('study permit')) {
    return 'ca-visitor';
  }
  if (
    text.includes('visa mỹ') ||
    text.includes('phỏng vấn mỹ') ||
    text.includes('hoa kỳ') ||
    text.includes('b1/b2') ||
    text.includes('ds-160')
  ) {
    return 'us-b1-b2';
  }
  if (text.includes('new zealand')) return 'nz-visitor';
  if (
    text.includes('visa úc') ||
    text.includes('nước úc') ||
    text.includes('du lịch úc') ||
    text.includes('australia') ||
    text.includes('subclass 600')
  ) {
    return 'au-subclass-600';
  }
  if (
    text.includes('vương quốc anh') ||
    text.includes('visa anh') ||
    text.includes('anh quốc') ||
    text.includes('ukvi')
  ) {
    return 'uk-standard-visitor';
  }
  if (text.includes('visa pháp') || text.includes('nước pháp') || text.includes('đsq pháp')) return 'fr-schengen';
  if (text.includes('visa đức') || text.includes('nước đức') || text.includes('đsq đức')) return 'de-schengen';
  if (text.includes('visa ý') || text.includes('italia') || text.includes('italy')) return 'it-schengen';
  if (text.includes('tây ban nha')) return 'es-schengen';
  if (text.includes('thụy sĩ')) return 'ch-schengen';
  if (text.includes('schengen') || text.includes('châu âu')) return 'fr-schengen';
  return undefined;
}

export function findRelatedProductIdForArticle(
  article: Pick<VisaArticle, 'category' | 'title' | 'content'>
): string | undefined {
  const titleText = article.title.toLowerCase();
  const bodyText = `${article.title} ${article.content.slice(0, 500)}`.toLowerCase();
  return (
    matchProductFromText(titleText) ??
    matchProductFromText(bodyText) ??
    matchProductFromText(article.category.toLowerCase())
  );
}

export function parseArticleContentBlocks(content: string): ArticleBlock[] {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ArticleBlock[] = [];
  let listBuffer: string[] = [];
  let paraBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'ul', items: [...listBuffer] });
      listBuffer = [];
    }
  };

  const flushPara = () => {
    if (paraBuffer.length > 0) {
      blocks.push({ type: 'p', text: paraBuffer.join(' ').trim() });
      paraBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      flushPara();
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      flushPara();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }

    if (line.startsWith('## ')) {
      flushList();
      flushPara();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith('# ')) {
      flushList();
      flushPara();
      blocks.push({ type: 'h2', text: line.slice(2).trim() });
      continue;
    }

    if (line.startsWith('> ')) {
      flushList();
      flushPara();
      blocks.push({ type: 'quote', text: line.slice(2).trim() });
      continue;
    }

    const bulletMatch = line.match(/^(?:[-*•]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      flushPara();
      listBuffer.push(bulletMatch[1].trim());
      continue;
    }

    flushList();
    paraBuffer.push(line);
  }

  flushList();
  flushPara();
  return blocks;
}

export function parseInlineBold(
  text: string
): Array<{ text: string; bold: boolean }> {
  const segments: Array<{ text: string; bold: boolean }> = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), bold: false });
    }
    segments.push({ text: match[1], bold: true });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), bold: false });
  }

  return segments.length > 0 ? segments : [{ text, bold: false }];
}

export function parseAppPath(pathname: string): ParsedRoute {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/admin') {
    return { page: 'admin' };
  }
  if (clean === '/portal') {
    return { page: 'portal' };
  }
  if (clean === '/visas') {
    return { page: 'visas' };
  }
  if (clean === '/cam-nang') {
    return { page: 'guides' };
  }
  if (clean.startsWith('/cam-nang/')) {
    const slug = decodeURIComponent(clean.slice('/cam-nang/'.length)).trim();
    if (slug && /^[a-zA-Z0-9_-]+$/.test(slug)) {
      return { page: 'article', articleSlug: slug };
    }
    return { page: 'guides' };
  }
  return { page: 'home' };
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeOriginUrl(rawUrl?: string): string {
  const fallback = 'https://globalvisa.vn';
  if (!rawUrl || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fallback;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return fallback;
  }
}

export function buildSitemapXml(baseUrl: string, articles: VisaArticle[]): string {
  const origin = sanitizeOriginUrl(baseUrl);
  const today = getVietnamClock().dateKey;

  const staticEntries = [
    { loc: `${origin}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${origin}/visas`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${origin}/cam-nang`, lastmod: today, changefreq: 'daily', priority: '0.9' },
  ];

  const articleEntries = articles.map((article) => ({
    loc: `${origin}/cam-nang/${encodeURIComponent(article.id)}`,
    lastmod: toIsoDateOnly(article.publishedDate, article.createdAt),
    changefreq: 'weekly',
    priority: '0.85',
  }));

  const allEntries = [...staticEntries, ...articleEntries];
  const urlNodes = allEntries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
}

export function buildRobotsTxt(baseUrl: string): string {
  const origin = sanitizeOriginUrl(baseUrl);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function injectSeoMetaIntoHtml(html: string, opts: SeoHtmlOptions): string {
  const safeTitle = escapeHtml(opts.title);
  const safeDesc = escapeHtml(opts.description);
  const safeCanonical = escapeHtml(opts.canonicalUrl);
  const safeOgType = opts.ogType === 'article' ? 'article' : 'website';
  const safeImage = escapeHtml(
    opts.imageUrl || '/assets/aistudio/Gemini_Generated_Image_hjuv7jhjuv7jhjuv_c6ce8865.png'
  );

  let out = html;

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${safeOgType}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${safeImage}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${safeImage}" />`
  );

  const extraHeadTags: string[] = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
  ];

  if (opts.jsonLd) {
    const safeJson = JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c');
    extraHeadTags.push(`<script type="application/ld+json">${safeJson}</script>`);
  }

  out = out.replace('</head>', `    ${extraHeadTags.join('\n    ')}\n  </head>`);

  if (opts.noscriptText) {
    const safeNoscript = escapeHtml(opts.noscriptText);
    out = out.replace(
      '<div id="root"></div>',
      `<div id="root"></div>\n    <noscript><article><h1>${safeTitle}</h1><p>${safeDesc}</p><div>${safeNoscript}</div></article></noscript>`
    );
  }

  return out;
}

export interface RssNewsItem {
  title: string;
  pubDate: string;
  source: string;
  snippet: string;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(input: string): string {
  return decodeXmlEntities(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseRssFeedItems(xml: string, limit: number = 12): RssNewsItem[] {
  if (!xml || typeof xml !== 'string') return [];
  const items: RssNewsItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const body = match[1];
    const titleMatch = body.match(/<title>([\s\S]*?)<\/title>/i);
    const pubDateMatch = body.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = body.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const descMatch = body.match(/<description>([\s\S]*?)<\/description>/i);

    const title = titleMatch ? stripTags(titleMatch[1]) : '';
    if (!title || title.length < 10) continue;

    items.push({
      title,
      pubDate: pubDateMatch ? stripTags(pubDateMatch[1]) : '',
      source: sourceMatch ? stripTags(sourceMatch[1]) : '',
      snippet: descMatch ? stripTags(descMatch[1]).slice(0, 240) : '',
    });
  }

  return items;
}

export function parseGithubRepoSlug(raw: string): { owner: string; repo: string } | null {
  const cleaned = (raw || '')
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  if (!cleaned || cleaned.includes('..')) return null;
  const match = cleaned.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

export function normalizeGithubBranch(raw?: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned || cleaned.includes('..') || !/^[A-Za-z0-9_./-]+$/.test(cleaned)) {
    return 'main';
  }
  return cleaned;
}

export function resolveAdminEmailInput(
  usernameOrEmail: string,
  defaultAdminEmail: string
): string {
  const cleaned = (usernameOrEmail || '').trim().toLowerCase();
  if (!cleaned || cleaned === 'namduong') {
    return defaultAdminEmail;
  }
  if (cleaned === '2govisa') {
    return '2govisa@gmail.com';
  }
  if (cleaned.includes('@')) {
    return cleaned;
  }
  return '';
}

export function isAuthorizedAdminEmail(
  email: string | null | undefined,
  allowedEmails: readonly string[]
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return allowedEmails.some((allowed) => allowed.trim().toLowerCase() === normalized);
}

