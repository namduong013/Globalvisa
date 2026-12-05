import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Clock, FileText, Search } from 'lucide-react';
import type { Language, VisaArticle } from '../types/visa';
import { normalizeVietnameseText } from '../utils/visaPricing';

interface GuidesIndexPageProps {
  articles: VisaArticle[];
  language: Language;
  onSelectArticle: (article: VisaArticle) => void;
  onBackHome: () => void;
  onOpenAllVisas: () => void;
}

export function GuidesIndexPage({
  articles,
  language,
  onSelectArticle,
  onBackHome,
  onOpenAllVisas,
}: GuidesIndexPageProps) {
  const isVi = language === 'vi';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const art of articles) {
      if (art.category) set.add(art.category);
    }
    return ['all', ...Array.from(set)];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = normalizeVietnameseText(searchQuery);
    return articles.filter((art) => {
      if (selectedCategory !== 'all' && art.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = normalizeVietnameseText(
        `${art.title} ${art.titleEn} ${art.category} ${art.excerpt}`
      );
      return haystack.includes(q);
    });
  }, [articles, searchQuery, selectedCategory]);

  return (
    <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#F16334] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isVi ? 'Quay lại trang chủ' : 'Back to Home'}</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D44A1E] mb-2">
            <BookOpen className="w-4 h-4" />
            <span>{isVi ? 'Thư viện Cẩm nang Visa' : 'Visa Guides Library'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#141517] tracking-tight font-display">
            {isVi
              ? 'Cẩm nang xin Visa & Kinh nghiệm phỏng vấn 34 quốc gia'
              : 'Visa Approval Guides & Consular Insights'}
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            {isVi
              ? 'Tổng hợp hướng dẫn chuẩn bị hồ sơ tài chính, kinh nghiệm phỏng vấn Mỹ B1/B2, Schengen, Úc, Anh, Canada và cập nhật lãnh sự mới nhất mỗi ngày.'
              : 'Daily consular policy updates, interview preparation, and financial checklists for Vietnamese applicants.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAllVisas}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-bold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors"
        >
          <span>{isVi ? 'Tư vấn và nhận 5% ưu đãi' : 'Consult & Claim 5% Off'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#141517] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? (isVi ? `Tất cả (${articles.length})` : `All (${articles.length})`) : cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isVi ? 'Tìm chủ đề, quốc gia...' : 'Search guides...'}
            aria-label={isVi ? 'Tìm kiếm bài viết cẩm nang' : 'Search guides'}
            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-sm text-slate-600">
            {isVi ? 'Chưa có bài viết phù hợp với từ khóa bạn tìm.' : 'No matching articles found.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map((art) => (
            <article
              key={art.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#F16334]/60 transition-colors"
            >
              <a
                href={`/cam-nang/${encodeURIComponent(art.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectArticle(art);
                }}
                className="block h-48 bg-slate-100 overflow-hidden"
              >
                {art.imageUrl ? (
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <FileText className="w-8 h-8" />
                  </div>
                )}
              </a>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5">
                    <span className="font-semibold text-[#D44A1E]">{art.category}</span>
                    <span>·</span>
                    <span>{art.publishedDate}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {art.readMinutes} {isVi ? 'phút' : 'min'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-[#141517] leading-snug mb-2.5 font-display">
                    <a
                      href={`/cam-nang/${encodeURIComponent(art.id)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectArticle(art);
                      }}
                      className="hover:text-[#D44A1E] transition-colors"
                    >
                      {isVi ? art.title : art.titleEn}
                    </a>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {isVi ? art.excerpt : art.excerptEn}
                  </p>
                </div>

                <a
                  href={`/cam-nang/${encodeURIComponent(art.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectArticle(art);
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#D44A1E] hover:underline"
                >
                  <span>{isVi ? 'Đọc bài viết chi tiết' : 'Read full guide'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
