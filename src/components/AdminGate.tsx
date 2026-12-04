import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Language } from '../types/visa';
import { AdminAuthForm } from './AdminAuthForm';

interface AdminGateProps {
  language: Language;
  onAuthenticated: (token: string, username: string) => void;
  onBackHome: () => void;
}

export function AdminGate({ language, onAuthenticated, onBackHome }: AdminGateProps) {
  const isVi = language === 'vi';

  return (
    <section className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#D44A1E] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isVi ? 'Quay lại trang khách hàng' : 'Back to customer site'}</span>
      </button>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D44A1E] mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>{isVi ? 'Khu vực quản trị nội bộ' : 'Restricted Admin Portal'}</span>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-[#141517] tracking-tight mb-5">
          {isVi ? 'Đăng nhập Admin CRM' : 'Admin CRM Sign In'}
        </h1>

        <AdminAuthForm language={language} onAuthenticated={onAuthenticated} />
      </div>
    </section>
  );
}
