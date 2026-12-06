import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { X, Mail, Lock, User as UserIcon, ShieldCheck, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import type { Language } from '../types/visa';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  onSuccess?: () => void;
}

export function AuthModal({
  open,
  onClose,
  language,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!open) return null;

  const isVi = language === 'vi';

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
      onClose();
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg(isVi ? 'Bạn đã đóng cửa sổ đăng nhập Google.' : 'Google sign-in popup was closed.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isVi
            ? 'Trình duyệt đang chặn cửa sổ bật lên (pop-up). Vui lòng cho phép pop-up rồi thử lại.'
            : 'Pop-up was blocked by your browser. Please allow pop-ups and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          isVi
            ? `Tên miền "${host}" chưa được cấp phép đăng nhập Google trong Firebase. Quản trị viên cần thêm "${host}" vào Firebase Console → Authentication → Settings → Authorized domains.`
            : `Domain "${host}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else {
        setErrorMsg(
          error instanceof Error ? error.message : 'Không thể đăng nhập bằng Google.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg(
        isVi
          ? 'Vui lòng nhập Email của bạn ở ô bên trên trước khi bấm Quên mật khẩu.'
          : 'Please enter your email address above first.'
      );
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoMsg(
        isVi
          ? `Đã gửi liên kết đặt lại mật khẩu tới ${cleanEmail}.`
          : `Password reset email sent to ${cleanEmail}.`
      );
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          isVi
            ? 'Phương thức Email/Password chưa được bật trong Firebase Console.'
            : 'Email/Password sign-in is not enabled in Firebase Console.'
        );
      } else {
        setErrorMsg(error instanceof Error ? error.message : 'Không thể gửi email đặt lại mật khẩu.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      if (mode === 'register') {
        if (fullName.trim().length < 2) {
          setErrorMsg(isVi ? 'Vui lòng nhập họ và tên.' : 'Please enter your full name.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(cred.user);
          setInfoMsg(
            isVi
              ? 'Đăng ký thành công! Vui lòng kiểm tra hộp thư để xác minh email trước khi đồng bộ hồ sơ lên Cloud Firestore.'
              : 'Registered! Please verify your email from the link sent to your inbox.'
          );
        } catch {
          // Ignore verification email throttling
        }
        onSuccess?.();
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccess?.();
        onClose();
      }
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          isVi
            ? 'Phương thức Email/Password chưa được bật trong Firebase Console (Authentication → Sign-in method → Email/Password). Vui lòng dùng nút Đăng nhập với Google ở trên để vào ngay.'
            : 'Email/Password sign-in is not yet enabled in Firebase Console. Please use Google Sign-In above.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg(isVi ? 'Email hoặc mật khẩu không đúng.' : 'Invalid email or password.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg(isVi ? 'Email này đã được đăng ký.' : 'This email is already registered.');
      } else {
        setErrorMsg(error instanceof Error ? error.message : 'Xác thực thất bại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141517]/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 relative shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={isVi ? 'Đóng hộp thoại đăng nhập' : 'Close sign-in dialog'}
          className="absolute right-4 top-4 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#141517] hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-5">
          <div className="text-xs font-semibold text-[#D44A1E] mb-1">GlobalVisa Account</div>
          <h2 id="auth-modal-title" className="text-xl font-bold text-[#141517]">
            {mode === 'login'
              ? isVi
                ? 'Đăng nhập tài khoản hồ sơ'
                : 'Sign in to your account'
              : isVi
                ? 'Đăng ký tài khoản mới'
                : 'Create a new account'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {isVi
              ? 'Lưu trữ nháp hồ sơ an toàn và theo dõi tiến độ visa theo thời gian thực.'
              : 'Save application drafts securely and track visa status in real time.'}
          </p>
        </div>

        <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm transition-colors disabled:opacity-60"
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
              {isVi ? 'Tiếp tục với Google (Khuyên dùng)' : 'Continue with Google'}
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px bg-slate-200 flex-1" />
              <span>{isVi ? 'hoặc Email & Mật khẩu' : 'or Email & Password'}</span>
              <div className="h-px bg-slate-200 flex-1" />
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="auth-fullname">
                {isVi ? 'Họ và tên (theo hộ chiếu)' : 'Full name'}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="auth-email">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ten.ban@gmail.com"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F16334]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700" htmlFor="auth-password">
                {isVi ? 'Mật khẩu' : 'Password'}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handlePasswordReset()}
                  className="text-[11px] font-semibold text-[#D44A1E] hover:underline disabled:opacity-60"
                >
                  {isVi ? 'Quên mật khẩu?' : 'Forgot password?'}
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F16334]"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-[#FFF3EE] border border-[#F16334]/30 text-xs text-[#D44A1E] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {loading
              ? isVi
                ? 'Đang xử lý...'
                : 'Processing...'
              : mode === 'login'
                ? isVi
                  ? 'Đăng nhập'
                  : 'Sign In'
                : isVi
                  ? 'Tạo tài khoản'
                  : 'Create Account'}
          </button>
        </form>

            <div className="mt-4 text-center text-xs text-slate-600">
              {mode === 'login' ? (
                <>
                  {isVi ? 'Chưa có tài khoản?' : "Don't have an account?"}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="font-semibold text-[#D44A1E] hover:underline"
                  >
                    {isVi ? 'Đăng ký ngay' : 'Register'}
                  </button>
                </>
              ) : (
                <>
                  {isVi ? 'Đã có tài khoản?' : 'Already have an account?'}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="font-semibold text-[#D44A1E] hover:underline"
                  >
                    {isVi ? 'Đăng nhập' : 'Sign in'}
                  </button>
                </>
              )}
            </div>
        </>
      </div>
    </div>
  );
}
