import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language } from '../types/visa';
import { AdminAuthForm } from './AdminAuthForm';
import { BrandLogo } from './BrandLogo';

interface AdminGateProps {
  language: Language;
  currentCustomerUser: User | null;
  onAuthenticated: (token: string, username: string) => void;
  onCloudAdminAuthenticated: (username: string) => void;
  onBackHome: () => void;
}

export function AdminGate({
  language,
  currentCustomerUser,
  onAuthenticated,
  onCloudAdminAuthenticated,
  onBackHome,
}: AdminGateProps) {
  const isVi = language === 'vi';

  return (
    <section
      data-testid="admin-login-portal"
      className="min-h-screen bg-[#141517] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5 text-white font-display font-extrabold text-lg">
            <BrandLogo size="sm" decorative />
            <span>
              Global<span className="text-[#F16334]">Visa</span>{' '}
              <span className="text-xs font-semibold text-slate-400">Admin</span>
            </span>
          </div>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#F16334] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isVi ? 'Về trang chủ' : 'Back to home'}</span>
          </a>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D44A1E] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>{isVi ? 'Cổng Quản Trị Bảo Mật' : 'Restricted Admin Portal'}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-[#141517] tracking-tight mb-5">
            {isVi ? 'Đăng nhập Admin CRM' : 'Admin CRM Sign In'}
          </h1>

          {currentCustomerUser && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {isVi
                ? `Phiên hiện tại (${currentCustomerUser.email || 'Khách hàng'}) là tài khoản khách hàng và không có quyền truy cập Admin CRM.`
                : `Current session (${currentCustomerUser.email || 'Customer'}) is a customer account without Admin CRM permissions.`}
            </div>
          )}

          <AdminAuthForm
            language={language}
            onAuthenticated={onAuthenticated}
            onCloudAdminAuthenticated={onCloudAdminAuthenticated}
          />
        </div>
      </div>
    </section>
  );
}
