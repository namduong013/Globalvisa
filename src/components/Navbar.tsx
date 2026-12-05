import React, { useState } from 'react';
import { Menu, X, FileCheck2, UserCheck, Shield, Globe } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language } from '../types/visa';
import type { RegionFilterKey } from '../utils/visaPricing';
import { BrandLogo } from './BrandLogo';

export type ActivePage =
  | 'home'
  | 'visas'
  | 'detail'
  | 'apply'
  | 'portal'
  | 'guides'
  | 'article'
  | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage, regionFilter?: RegionFilterKey) => void;
  draftCount: number;
  language: Language;
  onToggleLanguage: () => void;
  user: User | null;
  isAdmin: boolean;
  adminUsername: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onAdminSignOut: () => void;
  onResumeDraft: () => void;
}

export function Navbar({
  activePage,
  onNavigate,
  draftCount,
  language,
  onToggleLanguage,
  user,
  isAdmin,
  adminUsername,
  onOpenAuth,
  onSignOut,
  onAdminSignOut,
  onResumeDraft,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isVi = language === 'vi';

  const navItems: {
    label: string;
    page: ActivePage;
    region?: RegionFilterKey;
  }[] = [
    {
      label: isVi ? 'Mỹ - Canada' : 'US & Canada',
      page: 'visas',
      region: 'americas',
    },
    {
      label: isVi ? 'Úc - NZ' : 'Australia & NZ',
      page: 'visas',
      region: 'oceania',
    },
    {
      label: isVi ? 'Anh & 29 nước Schengen' : 'UK & 29 Schengen',
      page: 'visas',
      region: 'schengen',
    },
    {
      label: isVi ? 'Bảng giá' : 'Pricing',
      page: 'visas',
      region: 'all',
    },
  ];

  return (
    <header className="sticky top-0 z-40">
      {/* Top Signal Orange Announcement Bar (matching attached palette) */}
      <div className="bg-[#F16334] text-white px-4 py-2 border-b border-[#D95226]">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-center gap-3 text-xs sm:text-[13px] font-bold">
          <span className="text-center">
            {isVi
              ? 'Ưu đãi 5% dịch vụ làm Visa trọn gói 34 quốc gia cho công dân Việt Nam — Tỷ lệ đậu 99%'
              : 'Save 5% on All-Inclusive Visa Service across 34 Countries — 99% Approval Readiness'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('visas', 'all')}
            className="px-3.5 py-1 rounded-md bg-[#2D8EFF] hover:bg-[#1B77E5] text-white text-[11px] sm:text-xs font-extrabold tracking-wide uppercase transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            {isVi ? 'Nhận ưu đãi 5%' : 'Claim 5% Off'}
          </button>
        </div>
      </div>

      {/* Main Obsidian Charcoal Navigation Bar */}
      <div className="bg-[#141517] border-b border-[#2A2D34] text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="GlobalVisa"
            className="text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 font-display hover:text-[#FF7D52] transition-colors flex items-center gap-2.5"
          >
            <BrandLogo size="sm" decorative />
            <span>
              Global<span className="text-[#F16334]">Visa</span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden xl:flex items-center gap-4 text-[13px] font-medium text-slate-200">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.page, item.region)}
                className="hover:text-[#F16334] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#F16334]"
              >
                {item.label}
              </button>
            ))}
            <a
              href="/cam-nang"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guides');
              }}
              className={`hover:text-[#F16334] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activePage === 'guides' || activePage === 'article'
                  ? 'border-[#F16334] text-[#F16334]'
                  : 'border-transparent'
              }`}
            >
              {isVi ? 'Cẩm nang Visa' : 'Visa Guides'}
            </a>
          </nav>

          {/* Zone 3: Actions & Account Switcher */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumeDraft}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#2A2D34] bg-[#1D1F24] hover:border-[#F16334]/70 text-xs font-semibold text-slate-100 whitespace-nowrap shrink-0 transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-[#F16334]" />
              <span>{isVi ? 'Hoàn tất hồ sơ' : 'Drafts'}</span>
              {draftCount > 0 && (
                <span
                  data-testid="draft-badge-count"
                  className="ml-0.5 px-1.5 py-0.5 text-[11px] font-mono-num font-bold bg-[#F16334] text-white rounded"
                >
                  {draftCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('portal')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activePage === 'portal'
                  ? 'bg-[#F16334] text-white'
                  : 'text-slate-200 hover:bg-[#1D1F24] hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{isVi ? 'Cổng Khách hàng' : 'Portal'}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activePage === 'admin'
                    ? 'bg-[#F16334] text-white'
                    : 'text-slate-200 hover:bg-[#1D1F24] hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin CRM</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={isVi ? 'Chuyển ngôn ngữ Tiếng Anh' : 'Switch to Vietnamese'}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#2A2D34] text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1D1F24] whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language.toUpperCase()}</span>
            </button>

            {isAdmin && (
              <div className="flex items-center gap-1.5 pl-1">
                <span className="text-xs font-semibold text-[#FF7D52] whitespace-nowrap">
                  Admin: {adminUsername || 'namduong'}
                </span>
                <button
                  type="button"
                  onClick={onAdminSignOut}
                  className="px-2.5 py-1.5 rounded-lg border border-[#2A2D34] text-xs font-semibold text-slate-200 hover:bg-[#1D1F24] whitespace-nowrap shrink-0"
                >
                  {isVi ? 'Thoát Admin' : 'Exit Admin'}
                </button>
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-1.5 pl-1">
                <span className="text-xs font-medium text-slate-200 max-w-[100px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-2.5 py-1.5 rounded-lg border border-[#2A2D34] text-xs font-semibold text-slate-200 hover:bg-[#1D1F24] whitespace-nowrap shrink-0"
                >
                  {isVi ? 'Đăng xuất' : 'Sign out'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-lg border border-white/40 hover:border-[#F16334] hover:bg-[#F16334] text-white text-xs font-bold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors"
              >
                {isVi ? 'Đăng nhập' : 'Sign In'}
              </button>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumeDraft}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2A2D34] bg-[#1D1F24] text-xs font-semibold text-slate-100"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-[#F16334]" />
              <span className="font-mono-num">{draftCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              className="w-10 h-10 rounded-lg border border-[#2A2D34] bg-[#1D1F24] flex items-center justify-center text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-[#2A2D34] bg-[#141517] px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onNavigate(item.page, item.region);
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#1D1F24] hover:text-[#F16334]"
              >
                {item.label}
              </button>
            ))}
            <a
              href="/cam-nang"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guides');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#1D1F24] hover:text-[#F16334]"
            >
              {isVi ? 'Cẩm nang Visa' : 'Visa Guides'}
            </a>
            <div className={`pt-2 border-t border-[#2A2D34] grid gap-2 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={() => {
                  onNavigate('portal');
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-2 rounded-lg border border-[#2A2D34] bg-[#1D1F24] text-xs font-semibold text-slate-100"
              >
                {isVi ? 'Cổng Khách hàng' : 'Portal'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('admin');
                    setMobileMenuOpen(false);
                  }}
                  className="px-3 py-2 rounded-lg border border-[#2A2D34] bg-[#1D1F24] text-xs font-semibold text-slate-100"
                >
                  Admin CRM
                </button>
              )}
            </div>
            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="px-3 py-2 rounded-lg border border-[#2A2D34] bg-[#1D1F24] text-xs font-semibold text-slate-200"
              >
                {isVi ? 'Ngôn ngữ: Tiếng Việt' : 'Language: EN'}
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setMobileMenuOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg border border-white/30 text-white text-xs font-semibold"
                >
                  {isVi ? 'Đăng xuất' : 'Sign out'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth();
                    setMobileMenuOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold"
                >
                  {isVi ? 'Đăng nhập / Đăng ký' : 'Sign In'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
