import React, { useEffect, useState } from 'react';
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck, User as UserIcon } from 'lucide-react';
import { ADMIN_EMAILS, auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '../lib/firebase';
import { checkAdminStatus } from '../lib/firebaseService';
import type { Language } from '../types/visa';
import { isAuthorizedAdminEmail, resolveAdminEmailInput } from '../utils/seoArticles';

interface AdminStatusResponse {
  configured: boolean;
  envConfigured: boolean;
  usernameHint: string;
}

interface AdminAuthFormProps {
  language: Language;
  onAuthenticated: (token: string, username: string) => void;
  onCloudAdminAuthenticated?: (username: string) => void;
}

export function AdminAuthForm({
  language,
  onAuthenticated,
  onCloudAdminAuthenticated,
}: AdminAuthFormProps) {
  const isVi = language === 'vi';
  const [statusLoading, setStatusLoading] = useState(true);
  const [authBackend, setAuthBackend] = useState<'server' | 'cloud'>('server');
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);

  const [username, setUsername] = useState('namduong');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('STATIC_HOSTING');
        }
        const data = (await res.json()) as AdminStatusResponse;
        if (!active) return;
        setAuthBackend('server');
        setStatus(data);
        if (data.usernameHint) {
          setUsername(data.usernameHint);
        }
      })
      .catch(() => {
        if (!active) return;
        // Static CDN hosting (e.g. Cloudflare Pages) does not run /api/admin/* Express routes.
        // Switch cleanly to Firebase Admin Authentication without surfacing a false server error.
        setAuthBackend('cloud');
        setStatus(null);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitServerLogin = async (cleanUsername: string, cleanPassword: string) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password: cleanPassword }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOSTING');
    }
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || (isVi ? 'Sai tài khoản hoặc mật khẩu.' : 'Invalid credentials.'));
      return;
    }
    onAuthenticated(data.token, data.username);
  };

  const submitCloudEmailLogin = async (cleanUsername: string, cleanPassword: string) => {
    const resolvedEmail = resolveAdminEmailInput(cleanUsername, BOOTSTRAPPED_ADMIN_EMAIL);
    if (!resolvedEmail) {
      setErrorMsg(
        isVi
          ? 'Vui lòng nhập email quản trị viên hoặc tên tài khoản quản trị đã được cấp quyền.'
          : 'Please enter an authorized administrator email or admin username.'
      );
      return;
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, resolvedEmail, cleanPassword);
      if (isAuthorizedAdminEmail(cred.user.email, ADMIN_EMAILS) && !cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore verification email rate limits
        }
        await signOut(auth);
        setInfoMsg(
          isVi
            ? `Email quản trị (${cred.user.email}) chưa được xác minh. Hệ thống đã gửi liên kết xác minh tới hộp thư của bạn — vui lòng mở email bấm xác nhận rồi đăng nhập lại.`
            : `Admin email (${cred.user.email}) is not verified yet. A verification link was sent to your inbox.`
        );
        return;
      }
      const isCloudAdmin = await checkAdminStatus(cred.user);
      if (!isCloudAdmin) {
        await signOut(auth);
        setErrorMsg(
          isVi
            ? 'Tài khoản này không có quyền quản trị Admin CRM hoặc email chưa được xác minh.'
            : 'This account does not have Admin CRM privileges or its email is unverified.'
        );
        return;
      }
      onCloudAdminAuthenticated?.(cred.user.displayName || cred.user.email || cleanUsername);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          isVi
            ? 'Đăng nhập Email/Mật khẩu chưa được bật trong Firebase Auth (Authentication → Sign-in method → Email/Password). Hãy bật phương thức này hoặc bấm nút "Đăng nhập bằng Google Quản trị" bên dưới.'
            : 'Email/Password sign-in is not enabled in Firebase Auth. Enable it in Firebase Console or use Admin Google Sign-In below.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg(
          isVi
            ? 'Sai tài khoản/email hoặc mật khẩu quản trị (hoặc tài khoản này chưa thiết lập mật khẩu — hãy bấm "Đặt / Quên mật khẩu?" hoặc dùng Google Quản trị).'
            : 'Invalid admin email or password.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Xác thực thất bại.');
      }
    }
  };

  const handleAdminPasswordReset = async () => {
    setErrorMsg('');
    setInfoMsg('');
    const resolvedEmail = resolveAdminEmailInput(username.trim(), BOOTSTRAPPED_ADMIN_EMAIL);
    if (!resolvedEmail) {
      setErrorMsg(
        isVi
          ? 'Nhập tài khoản quản trị (namduong) hoặc email quản trị trước.'
          : 'Enter your admin username or email first.'
      );
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, resolvedEmail);
      setInfoMsg(
        isVi
          ? `Đã gửi liên kết đặt/đổi mật khẩu quản trị tới ${resolvedEmail}.`
          : `Password reset link sent to ${resolvedEmail}.`
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          isVi
            ? 'Phương thức Email/Password chưa được bật trong Firebase Console → Authentication → Sign-in method.'
            : 'Email/Password sign-in is not enabled in Firebase Console.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi email đặt lại mật khẩu.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isCloudAdmin = await checkAdminStatus(cred.user);
      if (!isCloudAdmin) {
        await signOut(auth);
        setErrorMsg(
          isVi
            ? `Email "${cred.user.email || ''}" không thuộc danh sách quản trị viên Admin CRM.`
            : `Email "${cred.user.email || ''}" is not authorized for Admin CRM.`
        );
        return;
      }
      onCloudAdminAuthenticated?.(cred.user.displayName || cred.user.email || 'Admin');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg(isVi ? 'Bạn đã đóng cửa sổ đăng nhập Google.' : 'Google sign-in popup closed.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isVi
            ? 'Trình duyệt đang chặn cửa sổ bật lên (pop-up). Vui lòng cho phép pop-up rồi thử lại.'
            : 'Pop-up was blocked by browser.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          isVi
            ? `Tên miền "${host}" chưa được thêm vào Firebase Console → Authentication → Settings → Authorized domains.`
            : `Domain "${host}" is not in Firebase Authorized domains.`
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setErrorMsg(
        isVi ? 'Tên đăng nhập tối thiểu 3 ký tự.' : 'Username must be at least 3 characters.'
      );
      return;
    }
    if (password.length < 4) {
      setErrorMsg(
        isVi ? 'Mật khẩu tối thiểu 4 ký tự.' : 'Password must be at least 4 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (authBackend === 'cloud') {
        await submitCloudEmailLogin(cleanUsername, password);
        return;
      }

      const isSetupMode = Boolean(status && !status.configured);
      if (isSetupMode) {
        const res = await fetch('/api/admin/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUsername, password }),
        });
        if (res.status === 409) {
          setStatus((prev) => (prev ? { ...prev, configured: true } : prev));
          await submitServerLogin(cleanUsername, password);
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || (isVi ? 'Không thể kích hoạt Admin CRM.' : 'Setup failed.'));
          return;
        }
        onAuthenticated(data.token, data.username);
      } else {
        await submitServerLogin(cleanUsername, password);
      }
    } catch {
      await submitCloudEmailLogin(cleanUsername, password);
    } finally {
      setSubmitting(false);
    }
  };

  const isSetupMode = authBackend === 'server' && Boolean(status && !status.configured);

  if (statusLoading) {
    return (
      <div className="py-6 text-center text-xs text-slate-500">
        {isVi ? 'Đang khởi tạo cổng xác thực quản trị...' : 'Initializing admin authentication...'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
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
              ? 'Nhập tài khoản và mật khẩu quản trị của bạn để kích hoạt phiên Admin CRM.'
              : 'Enter your admin username and password to activate Admin CRM for this session.'
            : isVi
              ? 'Chỉ tài khoản quản trị viên được cấp quyền mới có thể mở bảng điều khiển Admin CRM.'
              : 'Only authorized administrator credentials can access the Admin CRM dashboard.'}
        </div>

        <div>
          <label
            htmlFor="admin-username-input"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            {authBackend === 'cloud'
              ? isVi
                ? 'Tài khoản hoặc Email quản trị'
                : 'Admin username or email'
              : isVi
                ? 'Tài khoản quản trị'
                : 'Admin username'}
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
              placeholder={authBackend === 'cloud' ? 'duong.nam@m.tugo.com.vn' : 'namduong'}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="admin-password-input"
              className="block text-xs font-semibold text-slate-700"
            >
              {isVi ? 'Mật khẩu' : 'Password'}
            </label>
            {authBackend === 'cloud' && (
              <button
                type="button"
                disabled={submitting || googleLoading}
                onClick={() => void handleAdminPasswordReset()}
                className="text-[11px] font-semibold text-[#D44A1E] hover:underline disabled:opacity-60"
              >
                {isVi ? 'Đặt / Quên mật khẩu?' : 'Set / Reset password?'}
              </button>
            )}
          </div>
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

        {infoMsg && (
          <div className="p-3 rounded-xl bg-[#FFF3EE] border border-[#F16334]/30 text-xs text-[#D44A1E] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || googleLoading}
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

      <div className="flex items-center gap-3 text-[11px] text-slate-400">
        <div className="h-px bg-slate-200 flex-1" />
        <span>{isVi ? 'hoặc xác thực qua Google Quản trị' : 'or Admin Google Sign-In'}</span>
        <div className="h-px bg-slate-200 flex-1" />
      </div>

      <button
        type="button"
        disabled={submitting || googleLoading}
        onClick={() => void handleGoogleAdminSignIn()}
        className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-xs sm:text-sm transition-colors disabled:opacity-60"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>
          {googleLoading
            ? isVi
              ? 'Đang mở Google...'
              : 'Signing in...'
            : isVi
              ? 'Đăng nhập bằng Google Quản trị'
              : 'Sign in with Admin Google'}
        </span>
      </button>
    </div>
  );
}
