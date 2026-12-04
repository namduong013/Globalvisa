import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { Language } from '../types/visa';

interface AdminStatusResponse {
  configured: boolean;
  envConfigured: boolean;
  usernameHint: string;
}

interface AdminAuthFormProps {
  language: Language;
  onAuthenticated: (token: string, username: string) => void;
}

export function AdminAuthForm({ language, onAuthenticated }: AdminAuthFormProps) {
  const isVi = language === 'vi';
  const [statusLoading, setStatusLoading] = useState(true);
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);

  const [username, setUsername] = useState('namduong');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then(async (res) => {
        const data = (await res.json()) as AdminStatusResponse;
        if (!active) return;
        setStatus(data);
        if (data.usernameHint) {
          setUsername(data.usernameHint);
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg(
          isVi
            ? 'Không thể kết nối máy chủ xác thực Admin CRM.'
            : 'Unable to reach Admin CRM authentication server.'
        );
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isVi]);

  const submitLogin = async (cleanUsername: string, cleanPassword: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password: cleanPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || (isVi ? 'Sai tài khoản hoặc mật khẩu.' : 'Invalid credentials.'));
      return;
    }
    onAuthenticated(data.token, data.username);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setErrorMsg(isVi ? 'Tên đăng nhập tối thiểu 3 ký tự.' : 'Username must be at least 3 characters.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg(isVi ? 'Mật khẩu tối thiểu 4 ký tự.' : 'Password must be at least 4 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const isSetupMode = Boolean(status && !status.configured);
      if (isSetupMode) {
        const res = await fetch('/api/admin/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUsername, password }),
        });
        if (res.status === 409) {
          setStatus((prev) => (prev ? { ...prev, configured: true } : prev));
          await submitLogin(cleanUsername, password);
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || (isVi ? 'Không thể kích hoạt Admin CRM.' : 'Setup failed.'));
          return;
        }
        onAuthenticated(data.token, data.username);
      } else {
        await submitLogin(cleanUsername, password);
      }
    } catch {
      setErrorMsg(isVi ? 'Lỗi kết nối máy chủ.' : 'Server connection error.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSetupMode = Boolean(status && !status.configured);

  if (statusLoading) {
    return (
      <div className="py-6 text-center text-xs text-slate-500">
        {isVi ? 'Đang kiểm tra trạng thái Admin CRM...' : 'Checking Admin CRM status...'}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4"
      data-testid={isSetupMode ? 'admin-bootstrap-form' : 'admin-login-form'}
    >
      <div className="p-3 rounded-xl bg-[#F5F6F8] border border-slate-200 text-xs text-slate-600 leading-relaxed">
        <div className="flex items-center gap-1.5 font-semibold text-[#D44A1E] mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>
            {isSetupMode
              ? isVi
                ? 'Kích hoạt mật khẩu Admin CRM (Lần đầu)'
                : 'First-Run Admin CRM Activation'
              : isVi
                ? 'Xác thực quyền quản trị Admin CRM'
                : 'Admin CRM Authentication'}
          </span>
        </div>
        {isSetupMode
          ? isVi
            ? 'Nhập tài khoản và mật khẩu quản trị của bạn để kích hoạt phiên Admin CRM. Để cố định lâu dài khi triển khai, hãy cấu hình ADMIN_USERNAME và ADMIN_PASSWORD trong Settings → Secrets.'
            : 'Enter your admin username and password to activate Admin CRM for this session, or configure ADMIN_USERNAME and ADMIN_PASSWORD in Settings -> Secrets.'
          : isVi
            ? 'Chỉ tài khoản quản trị được cấp quyền mới có thể mở bảng điều khiển Admin CRM.'
            : 'Only authorized admin credentials can access the Admin CRM dashboard.'}
      </div>

      <div>
        <label
          htmlFor="admin-username-input"
          className="block text-xs font-semibold text-slate-700 mb-1"
        >
          {isVi ? 'Tài khoản quản trị' : 'Admin username'}
        </label>
        <div className="relative">
          <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="admin-username-input"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="namduong"
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="admin-password-input"
          className="block text-xs font-semibold text-slate-700 mb-1"
        >
          {isVi ? 'Mật khẩu' : 'Password'}
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="admin-password-input"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={4}
            autoComplete={isSetupMode ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••"
            className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          data-testid="admin-gate-error"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 px-4 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-semibold transition-colors disabled:opacity-60"
      >
        {submitting
          ? isVi
            ? 'Đang xác thực...'
            : 'Verifying...'
          : isVi
            ? 'Đăng nhập Admin CRM'
            : 'Sign In to Admin CRM'}
      </button>
    </form>
  );
}
