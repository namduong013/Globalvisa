import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  ApplicationFormData,
  Language,
  ProcessingSpeed,
  VisaApplication,
  VisaProduct,
} from '../types/visa';
import {
  calculateTotalVnd,
  formatVnd,
  generateTrackingCode,
  getSpeedFeeVnd,
  PROCESSING_SPEED_LABELS,
  validateStep1Form,
} from '../utils/visaPricing';

interface ApplicationFunnelProps {
  product: VisaProduct;
  existingDraft: VisaApplication | null;
  user: User | null;
  language: Language;
  onCancel: () => void;
  onSaveDraft: (draft: VisaApplication, isUpdate: boolean) => Promise<void>;
  onCompleteOrder: (submitted: VisaApplication) => Promise<void>;
  onGoToPortal: () => void;
  onOpenAuth: () => void;
}

function VietQrCodeGraphic({ trackingCode }: { trackingCode: string }) {
  const seed = trackingCode
    .split('')
    .reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0);

  const cells: { x: number; y: number }[] = [];
  const size = 21;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) cells.push({ x: c, y: r });
        continue;
      }
      const hash = (r * 31 + c * 17 + seed) % 11;
      if (hash < 5) {
        cells.push({ x: c, y: r });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 21 21"
      className="w-36 h-36 text-slate-900"
      role="img"
      aria-label={`Mã QR thanh toán cho hồ sơ ${trackingCode}`}
    >
      <rect width="21" height="21" fill="#FFFFFF" />
      {/* Top-left finder */}
      <rect x="0" y="0" width="7" height="7" fill="currentColor" />
      <rect x="1" y="1" width="5" height="5" fill="#FFFFFF" />
      <rect x="2" y="2" width="3" height="3" fill="currentColor" />
      {/* Top-right finder */}
      <rect x="14" y="0" width="7" height="7" fill="currentColor" />
      <rect x="15" y="1" width="5" height="5" fill="#FFFFFF" />
      <rect x="16" y="2" width="3" height="3" fill="currentColor" />
      {/* Bottom-left finder */}
      <rect x="0" y="14" width="7" height="7" fill="currentColor" />
      <rect x="1" y="15" width="5" height="5" fill="#FFFFFF" />
      <rect x="2" y="16" width="3" height="3" fill="currentColor" />
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width="1"
          height="1"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

export function ApplicationFunnel({
  product,
  existingDraft,
  user,
  language,
  onCancel,
  onSaveDraft,
  onCompleteOrder,
  onGoToPortal,
  onOpenAuth,
}: ApplicationFunnelProps) {
  const isVi = language === 'vi';
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [applicationId] = useState<string>(
    () => existingDraft?.id || `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  );
  const [trackingCode] = useState<string>(
    () => existingDraft?.trackingCode || generateTrackingCode()
  );
  const [hasSavedOnce, setHasSavedOnce] = useState<boolean>(Boolean(existingDraft));

  const [formData, setFormData] = useState<ApplicationFormData>({
    fullName: existingDraft?.formData?.fullName || user?.displayName || '',
    phone: existingDraft?.formData?.phone || '',
    email: existingDraft?.formData?.email || user?.email || '',
    dob: existingDraft?.formData?.dob || '',
    passportNumber: existingDraft?.formData?.passportNumber || '',
    passportExpiry: existingDraft?.formData?.passportExpiry || '',
    occupation: existingDraft?.formData?.occupation || '',
    notes: existingDraft?.formData?.notes || '',
  });
  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});

  const [processingSpeed, setProcessingSpeed] = useState<ProcessingSpeed>(
    existingDraft?.processingSpeed || 'standard'
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completedApp, setCompletedApp] = useState<VisaApplication | null>(null);

  const basePriceVnd = product.priceVnd;
  const speedFeeVnd = getSpeedFeeVnd(processingSpeed);
  const totalAmountVnd = calculateTotalVnd(basePriceVnd, processingSpeed);

  const buildApplicationObject = (
    status: VisaApplication['status'],
    paymentMethod = ''
  ): VisaApplication => {
    const nowIso = new Date().toISOString();
    const resolvedEmail = (formData.email || user?.email || '').trim();
    const cleanPhoneSlug = formData.phone.replace(/[^0-9]/g, '') || 'vn';

    return {
      id: applicationId,
      trackingCode,
      customerId: user?.uid || `guest-${cleanPhoneSlug}`,
      userId: user?.uid || 'guest-local',
      productId: product.id,
      originCountry: 'Việt Nam',
      destinationCountry: product.destinationCountry,
      region: product.region,
      travelDate: existingDraft?.travelDate || '',
      visaPurpose: existingDraft?.visaPurpose || 'Du lịch',
      processingSpeed,
      basePriceVnd,
      speedFeeVnd,
      totalAmountVnd,
      status,
      passportImageUrl: existingDraft?.passportImageUrl || '',
      portraitImageUrl: existingDraft?.portraitImageUrl || '',
      photoCheckResult: existingDraft?.photoCheckResult || '',
      formData: {
        ...formData,
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: resolvedEmail,
        passportNumber: (formData.passportNumber || '').trim().toUpperCase(),
      },
      paymentMethod: status === 'Pending Review' ? paymentMethod : '',
      adminNotes: existingDraft?.adminNotes || '',
      createdAt: existingDraft?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  };

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStep1Form({
      fullName: formData.fullName,
      phone: formData.phone,
    });
    if (!validation.valid) {
      setStep1Errors(validation.errors as Record<string, string>);
      return;
    }
    setStep1Errors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      const draft = buildApplicationObject('Draft');
      await onSaveDraft(draft, hasSavedOnce);
      setHasSavedOnce(true);
      setStep(2);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không thể lưu thông tin đăng ký.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompletePayment = async (method: 'VietQR' | 'Thanh toán sau') => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const submitted = buildApplicationObject('Pending Review', method);
      await onCompleteOrder(submitted);
      setCompletedApp(submitted);
      setStep(3);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không thể hoàn tất đăng ký.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#D44A1E]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isVi ? 'Quay lại thông tin Visa' : 'Back to Visa details'}</span>
        </button>

        <div className="text-xs font-mono-num text-slate-500">
          {isVi ? 'Mã hồ sơ:' : 'Ref:'} <strong className="text-[#141517]">{trackingCode}</strong>
        </div>
      </div>

      {/* Progress Stepper (2 Steps: Info -> Payment) */}
      {step < 3 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 mb-6">
          <div className="grid grid-cols-2 gap-3">
            {[
              { n: 1, title: isVi ? '1. Thông tin liên hệ' : '1. Contact Info' },
              { n: 2, title: isVi ? '2. Thanh toán QR / Thanh toán sau' : '2. Payment & QR' },
            ].map((item) => (
              <div
                key={item.n}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                  step === item.n
                    ? 'border-[#F16334] bg-[#FFF3EE] text-[#D44A1E]'
                    : step > item.n
                      ? 'border-[#2D8EFF]/35 bg-[#2D8EFF]/10 text-[#1B6FE0]'
                      : 'border-slate-200 text-slate-500'
                }`}
              >
                {item.title}
              </div>
            ))}
          </div>
        </div>
      )}

      {!user && step < 3 && (
        <div className="mb-6 bg-[#FFF3EE] border border-[#F16334]/30 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#141517]">
          <span>
            {isVi
              ? 'Đăng nhập Google hoặc Email nếu bạn muốn đồng bộ hồ sơ này lên Cloud Firestore trên mọi thiết bị.'
              : 'Sign in with Google or Email to sync this dossier across devices.'}
          </span>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3 py-1.5 rounded-lg bg-[#141517] hover:bg-[#F16334] text-white font-semibold whitespace-nowrap self-start sm:self-auto transition-colors"
          >
            {isVi ? 'Đăng nhập ngay' : 'Sign in'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          {/* STEP 1: Name & Phone only */}
          {step === 1 && (
            <form
              onSubmit={handleStep1Submit}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div>
                <h1 className="text-xl font-extrabold text-[#141517]">
                  {isVi ? 'Đăng ký tư vấn chuyên sâu & Nhận ưu đãi 5%' : 'Quick Visa Registration — 5% Off'}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {isVi
                    ? 'Chỉ cần để lại Họ tên và Số điện thoại để chuyên viên thẩm định hồ sơ miễn phí và giữ ưu đãi 5% cho bạn.'
                    : 'Simply enter your full name and phone number to reserve your 5% offer and proceed.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isVi ? 'Quốc tịch (Cố định)' : 'Nationality (Locked)'}
                  </label>
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-slate-200 text-sm font-semibold text-slate-800">
                    <span>🇻🇳 Việt Nam</span>
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isVi ? 'Điểm đến đã chọn' : 'Selected Destination'}
                  </label>
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-slate-200 text-sm font-semibold text-slate-800">
                    <span>
                      {product.flagCode} {product.destinationCountry}
                    </span>
                    <span className="font-mono-num text-[#D44A1E]">
                      {formatVnd(product.priceVnd)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="funnel-fullname"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isVi ? 'Họ và tên' : 'Full Name'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="funnel-fullname"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                  />
                  {step1Errors.fullName && (
                    <p className="text-xs text-red-600 mt-1">{step1Errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="funnel-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isVi ? 'Số điện thoại / Zalo' : 'Phone / Zalo'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="funnel-phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0909123456"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                  />
                  {step1Errors.phone && (
                    <p className="text-xs text-red-600 mt-1">{step1Errors.phone}</p>
                  )}
                </div>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {submitError}
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-bold transition-colors disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? isVi
                        ? 'Đang chuyển...'
                        : 'Saving...'
                      : isVi
                        ? 'Tiếp tục & Giữ ưu đãi 5%'
                        : 'Continue & Claim 5% Off'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: QR Payment + Pay Later */}
          {step === 2 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <h1 className="text-xl font-extrabold text-[#141517]">
                  {isVi ? 'Thanh toán dịch vụ trọn gói' : 'Payment & Confirmation'}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {isVi
                    ? `Khách hàng: ${formData.fullName} · SĐT: ${formData.phone}. Quét mã QR để thanh toán ngay hoặc chọn Thanh toán sau.`
                    : `Applicant: ${formData.fullName} · Phone: ${formData.phone}. Scan the QR code or choose Pay Later.`}
                </p>
              </div>

              {/* Processing Speed selector */}
              <div>
                <div className="text-xs font-bold text-slate-700 mb-2.5">
                  {isVi ? 'Chọn gói tốc độ xử lý' : 'Processing Speed'}
                </div>
                <div className="space-y-2.5">
                  {(['standard', 'rush', 'super_rush'] as ProcessingSpeed[]).map((spd) => {
                    const info = PROCESSING_SPEED_LABELS[spd];
                    const fee = getSpeedFeeVnd(spd);
                    const selected = processingSpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setProcessingSpeed(spd)}
                        className={`w-full flex items-center justify-between gap-4 p-3.5 rounded-xl border text-left transition-colors ${
                          selected
                            ? 'border-[#F16334] bg-[#FFF3EE]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-[#141517]">
                            {isVi ? info.vi : info.en}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {isVi ? info.etaVi : info.etaEn}
                          </div>
                        </div>
                        <div className="font-mono-num text-sm font-extrabold text-[#D44A1E] shrink-0">
                          {fee === 0 ? '+0 ₫' : `+${formatVnd(fee)}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Always-visible QR Payment Card */}
              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700 mb-3">
                  {isVi ? 'Mã QR chuyển khoản (VietQR)' : 'QR Bank Transfer (VietQR)'}
                </div>
                <div className="bg-[#F5F6F8] border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-3 shrink-0 shadow-xs">
                    <VietQrCodeGraphic trackingCode={trackingCode} />
                  </div>
                  <div className="text-xs text-slate-700 space-y-1.5 text-center sm:text-left">
                    <div className="text-sm font-extrabold text-[#141517]">
                      Vietcombank · CTY TNHH GLOBALVISA VN
                    </div>
                    <div>
                      {isVi ? 'Số tài khoản:' : 'Account No:'}{' '}
                      <span className="font-mono-num font-bold text-[#141517]">
                        1029 8888 6666
                      </span>
                    </div>
                    <div>
                      {isVi ? 'Nội dung chuyển khoản:' : 'Transfer Note:'}{' '}
                      <span className="font-mono-num font-bold text-[#141517]">{trackingCode}</span>
                    </div>
                    <div>
                      {isVi ? 'Số tiền:' : 'Amount:'}{' '}
                      <span className="font-mono-num font-extrabold text-sm text-[#D44A1E]">
                        {formatVnd(totalAmountVnd)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 pt-1">
                      {isVi
                        ? 'Chưa sẵn sàng chuyển khoản ngay? Bạn có thể bấm "Thanh toán sau" để chuyên viên tư vấn hỗ trợ trước.'
                        : 'Not ready to pay yet? Click "Pay Later" to receive specialist consultation first.'}
                    </p>
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {submitError}
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
                >
                  {isVi ? '← Quay lại' : '← Back'}
                </button>

                <div className="flex flex-wrap items-center gap-3 justify-end">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleCompletePayment('Thanh toán sau')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-[#2D8EFF] bg-white hover:bg-[#2D8EFF]/5 text-[#1B6FE0] text-sm font-bold transition-colors disabled:opacity-60"
                  >
                    <Clock className="w-4 h-4" />
                    <span>{isVi ? 'Thanh toán sau' : 'Pay Later'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleCompletePayment('VietQR')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-bold transition-colors disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? isVi
                          ? 'Đang xử lý...'
                          : 'Processing...'
                        : isVi
                          ? `Xác nhận thanh toán · ${formatVnd(totalAmountVnd)}`
                          : `Confirm Payment · ${formatVnd(totalAmountVnd)}`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Personalized Greeting & 30-Minute Specialist Callback Confirmation */}
          {step === 3 && completedApp && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF3EE] text-[#F16334] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <h1
                data-testid="confirmed-greeting"
                className="text-2xl font-extrabold text-[#141517]"
              >
                {isVi
                  ? `Chào ${completedApp.formData.fullName},`
                  : `Hello ${completedApp.formData.fullName},`}
              </h1>

              <p
                data-testid="confirmed-callback-message"
                className="text-base font-semibold text-[#D44A1E] mt-2 max-w-lg mx-auto"
              >
                {isVi
                  ? 'Nhân viên và chuyên viên tư vấn visa của chúng tôi sẽ liên hệ với bạn trong vòng 30 phút tới.'
                  : 'Our visa consultants and specialists will contact you within the next 30 minutes.'}
              </p>

              <p className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {isVi ? 'Số điện thoại liên hệ:' : 'Contact phone:'}{' '}
                  <strong className="font-mono-num text-[#141517]">
                    {completedApp.formData.phone}
                  </strong>{' '}
                  ·{' '}
                  <span>
                    {completedApp.paymentMethod === 'Thanh toán sau'
                      ? isVi
                        ? 'Hình thức: Thanh toán sau'
                        : 'Method: Pay Later'
                      : isVi
                        ? 'Hình thức: Chuyển khoản VietQR'
                        : 'Method: VietQR'}
                  </span>
                </span>
              </p>

              <div className="my-6 inline-block bg-[#F5F6F8] border border-slate-200 rounded-xl px-6 py-4">
                <div className="text-xs text-slate-500">
                  {isVi ? 'Mã theo dõi hồ sơ' : 'Tracking Code'}
                </div>
                <div
                  data-testid="confirmed-tracking-code"
                  className="text-xl font-extrabold font-mono-num text-[#D44A1E] mt-0.5"
                >
                  {completedApp.trackingCode}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onGoToPortal}
                  className="px-6 py-3 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-bold transition-colors"
                >
                  {isVi ? 'Mở Cổng Khách hàng theo dõi tiến độ' : 'Track in Customer Portal'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Order Summary Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 lg:sticky lg:top-28">
          <div className="text-xs font-semibold text-[#D44A1E] mb-1">
            {isVi ? 'Tóm tắt đơn dịch vụ' : 'Order Summary'}
          </div>
          <div className="text-lg font-bold text-[#141517]">
            {product.flagCode} {product.destinationCountry}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            🇻🇳 {product.originCountry} · {product.visaType}
          </div>

          <div className="my-5 py-4 border-y border-slate-100 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">{isVi ? 'Phí trọn gói quốc gia' : 'Base Visa Fee'}</span>
              <span className="font-mono-num font-semibold text-[#141517]">
                {formatVnd(basePriceVnd)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                {isVi
                  ? `Gói ${PROCESSING_SPEED_LABELS[processingSpeed].vi}`
                  : PROCESSING_SPEED_LABELS[processingSpeed].en}
              </span>
              <span className="font-mono-num font-semibold text-[#141517]">
                {speedFeeVnd === 0 ? '0 ₫' : formatVnd(speedFeeVnd)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#141517]">
              {isVi ? 'Tổng thanh toán' : 'Total'}
            </span>
            <span
              data-testid="funnel-total-vnd"
              className="text-2xl font-extrabold font-mono-num text-[#D44A1E]"
            >
              {formatVnd(totalAmountVnd)}
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}
