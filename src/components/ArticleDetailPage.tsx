import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { Language, VisaArticle, VisaProduct } from '../types/visa';
import {
  findRelatedProductIdForArticle,
  parseArticleContentBlocks,
  parseInlineBold,
} from '../utils/seoArticles';
import { formatVnd } from '../utils/visaPricing';

interface ArticleDetailPageProps {
  article: VisaArticle;
  allArticles: VisaArticle[];
  products: VisaProduct[];
  language: Language;
  onSelectArticle: (article: VisaArticle) => void;
  onSelectProduct: (product: VisaProduct) => void;
  onOpenGuidesIndex: () => void;
  onOpenAllVisas: () => void;
}

const MESSENGER_URL = 'https://m.me/405827462619152';

function renderInlineText(text: string): React.ReactNode {
  const parts = parseInlineBold(text);
  return parts.map((part, idx) =>
    part.bold ? (
      <strong key={idx} className="font-bold text-[#141517]">
        {part.text}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part.text}</React.Fragment>
    )
  );
}

export function ArticleDetailPage({
  article,
  allArticles,
  products,
  language,
  onSelectArticle,
  onSelectProduct,
  onOpenGuidesIndex,
  onOpenAllVisas,
}: ArticleDetailPageProps) {
  const isVi = language === 'vi';

  const blocks = useMemo(
    () => parseArticleContentBlocks(article.content),
    [article.content]
  );

  const relatedProduct = useMemo(() => {
    const matchedId = findRelatedProductIdForArticle(article);
    if (!matchedId) return products[0];
    return products.find((p) => p.id === matchedId) || products[0];
  }, [article, products]);

  const relatedArticles = useMemo(
    () => allArticles.filter((a) => a.id !== article.id).slice(0, 3),
    [allArticles, article.id]
  );

  useEffect(() => {
    const title = `${article.title} | GlobalVisa`;
    document.title = title;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', article.excerpt);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', article.excerpt);

    const canonicalUrl = `${window.location.origin}/cam-nang/${encodeURIComponent(article.id)}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
  }, [article]);

  return (
    <article className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-6">
        <a
          href="/cam-nang"
          onClick={(e) => {
            e.preventDefault();
            onOpenGuidesIndex();
          }}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#F16334] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isVi ? 'Tất cả Cẩm nang Visa' : 'All Visa Guides'}</span>
        </a>
        <span>/</span>
        <span className="font-semibold text-[#D44A1E]">{article.category}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Article Column */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-4">
            <span className="px-2.5 py-1 rounded-lg bg-[#FFF2ED] text-[#D44A1E] font-bold">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {article.publishedDate}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {article.readMinutes} {isVi ? 'phút đọc' : 'min read'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#141517] leading-tight tracking-tight font-display mb-4">
            {isVi ? article.title : article.titleEn}
          </h1>

          <p className="text-base text-slate-600 leading-relaxed mb-6 pb-6 border-b border-slate-100">
            {isVi ? article.excerpt : article.excerptEn}
          </p>

          {article.imageUrl && (
            <div className="mb-8 rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
              <img
                src={article.imageUrl}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full h-56 sm:h-80 object-cover"
              />
            </div>
          )}

          {/* Structured Content */}
          <div className="space-y-4 text-[15px] text-slate-700 leading-7">
            {blocks.map((block, index) => {
              if (block.type === 'h2') {
                return (
                  <h2
                    key={index}
                    className="text-xl sm:text-2xl font-extrabold text-[#141517] tracking-tight font-display pt-4 pb-1"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === 'h3') {
                return (
                  <h3
                    key={index}
                    className="text-base sm:text-lg font-bold text-[#141517] pt-2"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={index}
                    className="border-l-4 border-[#F16334] bg-[#FFF8F5] rounded-r-xl px-4 py-3 text-sm text-[#141517] leading-relaxed"
                  >
                    {renderInlineText(block.text)}
                  </blockquote>
                );
              }
              if (block.type === 'ul') {
                return (
                  <ul key={index} className="space-y-2 pl-5 list-disc marker:text-[#F16334]">
                    {block.items.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {renderInlineText(item)}
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={index} className="leading-7">
                  {renderInlineText(block.text)}
                </p>
              );
            })}
          </div>
        </div>

        {/* Sticky Sidebar CTA */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
          {relatedProduct && (
            <div className="bg-[#141517] text-white rounded-2xl p-6 border border-[#2A2D34]">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF7D52] mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>{isVi ? 'Dịch vụ liên quan' : 'Recommended Service'}</span>
              </div>
              <div className="text-xl font-extrabold font-display mb-1">
                {relatedProduct.flagCode} {relatedProduct.destinationCountry}
              </div>
              <p className="text-xs text-slate-300 mb-4">{relatedProduct.visaType}</p>

              <div className="bg-[#1D1F24] border border-[#2A2D34] rounded-xl p-3.5 mb-5">
                <div className="text-[11px] text-slate-400">
                  {isVi ? 'Phí dịch vụ trọn gói niêm yết' : 'Fixed All-Inclusive Fee'}
                </div>
                <div className="text-2xl font-extrabold text-[#FF7D52] font-mono-num mt-0.5">
                  {formatVnd(relatedProduct.priceVnd)}
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold mt-1">
                  {isVi
                    ? 'Tặng thêm ưu đãi 5% khi đăng ký tư vấn hôm nay'
                    : 'Includes 5% direct consultation discount today'}
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onSelectProduct(relatedProduct)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-extrabold uppercase tracking-wide transition-colors"
                >
                  <span>{isVi ? 'Tư vấn và nhận 5% ưu đãi' : 'Consult & Claim 5% Off'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={MESSENGER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 hover:border-[#F16334] text-slate-100 text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#FF7D52]" />
                  <span>{isVi ? 'Tư vấn visa nhanh qua Messenger' : 'Quick Messenger Advice'}</span>
                </a>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-sm font-extrabold text-[#141517] mb-3 font-display">
              {isVi ? 'Bài viết liên quan mới nhất' : 'Related Guides'}
            </h2>
            <div className="space-y-3">
              {relatedArticles.map((rel) => (
                <a
                  key={rel.id}
                  href={`/cam-nang/${encodeURIComponent(rel.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectArticle(rel);
                  }}
                  className="block p-3 rounded-xl border border-slate-100 hover:border-[#F16334]/60 hover:bg-slate-50 transition-colors"
                >
                  <div className="text-[11px] font-semibold text-[#D44A1E] mb-1">
                    {rel.category} · {rel.publishedDate}
                  </div>
                  <div className="text-xs font-bold text-[#141517] leading-snug">
                    {isVi ? rel.title : rel.titleEn}
                  </div>
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenAllVisas}
              className="mt-4 w-full py-2.5 rounded-xl border border-slate-300 hover:border-[#F16334] text-xs font-bold text-[#141517] transition-colors"
            >
              {isVi ? 'Khám phá & nhận 5% ưu đãi (34 nước)' : 'Explore 34 Destinations & 5% Off'}
            </button>
          </div>
        </aside>
      </div>
    </article>
  );
}
