import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  QrCode,
  Send,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ApplicationStatus, Language, VisaApplication } from '../types/visa';
import { formatVnd } from '../utils/visaPricing';

interface CustomerPortalProps {
  applications: VisaApplication[];
  user: User | null;
  language: Language;
  onResumeDraft: (app: VisaApplication) => void;
  onExploreVisas: () => void;
  onOpenAuth: () => void;
}

const ORDERED_STEPS: { status: ApplicationStatus; labelVi: string; labelEn: string }[] = [
  { status: 'Draft', labelVi: 'Lưu nháp', labelEn: 'Draft' },
  { status: 'Pending Review', labelVi: 'Chờ rà soát', labelEn: 'Pending Review' },
  { status: 'Submitted to Gov', labelVi: 'Đã nộp Lãnh sự', labelEn: 'Submitted to Gov' },
  { status: 'Approved', labelVi: 'Đã cấp Visa', labelEn: 'Approved' },
];

function getStepIndex(status: ApplicationStatus): number {
  if (status === 'Action Required') return 1;
  const idx = ORDERED_STEPS.findIndex((s) => s.status === status);
  return idx === -1 ? 0 : idx;
}

function downloadVisaPreviewCard(app: VisaApplication) {
  const safeName = (app.formData?.fullName || 'Applicant').replace(/[<>&"]/g, '');
  const safeDest = app.destinationCountry.replace(/[<>&"]/g, '');
  const safeCode = app.trackingCode.replace(/[<>&"]/g, '');
  const safePassport = (app.formData?.passportNumber || 'N/A').replace(/[<>&"]/g, '');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520">
  <rect width="900" height="520" rx="24" fill="#141517"/>
  <rect x="24" y="24" width="852" height="472" rx="18" fill="#FFFFFF"/>
  <rect x="24" y="24" width="852" height="88" rx="18" fill="#F16334"/>
  <text x="56" y="76" font-family="sans-serif" font-size="28" font-weight="bold" fill="#FFFFFF">GLOBALVISA · VISA APPROVAL PREVIEW</text>
  <text x="56" y="158" font-family="sans-serif" font-size="14" fill="#64748B">APPLICANT / HỌ VÀ TÊN</text>
  <text x="56" y="188" font-family="sans-serif" font-size="24" font-weight="bold" fill="#141517">${safeName}</text>
  <text x="56" y="236" font-family="sans-serif" font-size="14" fill="#64748B">NATIONALITY / QUỐC TỊCH</text>
  <text x="56" y="264" font-family="sans-serif" font-size="20" font-weight="bold" fill="#141517">Việt Nam</text>
  <text x="340" y="236" font-family="sans-serif" font-size="14" fill="#64748B">PASSPORT / HỘ CHIẾU</text>
  <text x="340" y="264" font-family="monospace" font-size="20" font-weight="bold" fill="#141517">${safePassport}</text>
  <text x="56" y="320" font-family="sans-serif" font-size="14" fill="#64748B">DESTINATION / ĐIỂM ĐẾN</text>
  <text x="56" y="350" font-family="sans-serif" font-size="22" font-weight="bold" fill="#D44A1E">${safeDest}</text>
  <text x="56" y="405" font-family="sans-serif" font-size="14" fill="#64748B">TRACKING CODE / MÃ HỒ SƠ</text>
  <text x="56" y="435" font-family="monospace" font-size="22" font-weight="bold" fill="#141517">${safeCode}</text>
  <rect x="660" y="160" width="180" height="180" rx="12" fill="#F5F6F8" stroke="#CBD5E1" stroke-width="2"/>
  <text x="750" y="255" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold" fill="#D44A1E">APPROVED</text>
  <text x="750" y="280" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#64748B">${safeCode}</text>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${app.trackingCode}-visa-preview.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function CustomerPortal({
  applications,
  user,
  language,
  onResumeDraft,
  onExploreVisas,
  onOpenAuth,
}: CustomerPortalProps) {
  const isVi = language === 'vi';

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case 'Approved':
        return {
          text: isVi ? 'Đã duyệt (Approved)' : 'Approved',
          cls: 'bg-[#141517] text-[#FF7D52] border-[#141517]',
          icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        };
      case 'Submitted to Gov':
        return {
          text: isVi ? 'Đã nộp Lãnh sự (Submitted to Gov)' : 'Submitted to Gov',
          cls: 'bg-[#2D8EFF]/10 text-[#1B6FE0] border-[#2D8EFF]/30',
          icon: <Send className="w-3.5 h-3.5" />,
        };
      case 'Pending Review':
        return {
          text: isVi ? 'Chờ chuyên viên rà soát (Pending Review)' : 'Pending Review',
          cls: 'bg-[#FFF3EE] text-[#D44A1E] border-[#F16334]/30',
          icon: <Clock className="w-3.5 h-3.5" />,
        };
      case 'Action Required':
        return {
          text: isVi ? 'Cần bổ sung hồ sơ (Action Required)' : 'Action Required',
          cls: 'bg-red-50 text-red-800 border-red-200',
          icon: <AlertCircle className="w-3.5 h-3.5" />,
        };
      default:
        return {
          text: isVi ? 'Bản nháp (Draft)' : 'Draft',
          cls: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <FileCheck2 className="w-3.5 h-3.5" />,
        };
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
            {isVi ? 'Cổng Khách hàng & Theo dõi hồ sơ' : 'Customer Portal & Application Tracker'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user
              ? isVi
                ? `Tài khoản đang kết nối: ${user.email} · Trạng thái đồng bộ Realtime từ Cloud Firestore.`
                : `Signed in as ${user.email} · Live Cloud Firestore synchronization.`
              : isVi
                ? 'Hiển thị hồ sơ trên trình duyệt hiện tại. Đăng nhập để đồng bộ Realtime lên Cloud Firestore.'
                : 'Showing local session applications. Sign in for Realtime Cloud sync.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#141517]"
            >
              {isVi ? 'Đăng nhập đồng bộ Cloud' : 'Sign In for Cloud Sync'}
            </button>
          )}
          <button
            type="button"
            onClick={onExploreVisas}
            className="px-4 py-2 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold"
          >
            {isVi ? '+ Tạo hồ sơ Visa mới' : '+ New Visa Application'}
          </button>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-base font-bold text-[#141517] mb-2">
            {isVi ? 'Bạn chưa có hồ sơ Visa nào' : 'No applications yet'}
          </p>
          <p className="text-sm text-slate-600 mb-6">
            {isVi
              ? 'Chọn 1 trong 34 quốc gia để bắt đầu kiểm tra điều kiện và nộp hồ sơ trọn gói.'
              : 'Choose from our 34 destinations to start your visa application.'}
          </p>
          <button
            type="button"
            onClick={onExploreVisas}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-sm font-semibold"
          >
            <span>{isVi ? 'Khám phá & nhận 5% ưu đãi' : 'Explore & Claim 5% Off'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {applications.map((app) => {
            const badge = getStatusBadge(app.status);
            const stepIndex = getStepIndex(app.status);

            return (
              <div
                key={app.id}
                data-testid={`portal-app-${app.trackingCode}`}
                className="bg-white border border-slate-200 rounded-2xl p-6"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-num text-sm font-extrabold text-[#141517]">
                        {app.trackingCode}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${badge.cls}`}
                      >
                        {badge.icon}
                        <span>{badge.text}</span>
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[#141517] mt-1.5">
                      🇻🇳 Việt Nam → {app.destinationCountry}
                    </h2>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {app.formData?.fullName}
                      {app.formData?.phone ? ` · ${app.formData.phone}` : ''}
                      {app.paymentMethod ? ` · ${app.paymentMethod}` : ''} ·{' '}
                      <span className="font-mono-num font-bold text-[#D44A1E]">
                        {formatVnd(app.totalAmountVnd)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {(app.status === 'Draft' || app.status === 'Action Required') && (
                      <button
                        type="button"
                        onClick={() => onResumeDraft(app)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold"
                      >
                        <span>{isVi ? 'Hoàn tất hồ sơ' : 'Complete Application'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Realtime Progress Stepper */}
                <div className="py-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ORDERED_STEPS.map((st, idx) => {
                      const reached = idx <= stepIndex;
                      const isCurrent = idx === stepIndex;
                      return (
                        <div
                          key={st.status}
                          className={`p-3 rounded-xl border text-xs ${
                            isCurrent
                              ? 'border-[#F16334] bg-[#FFF3EE] text-[#D44A1E] font-bold'
                              : reached
                                ? 'border-[#2D8EFF]/35 bg-[#2D8EFF]/10 text-[#1B6FE0] font-semibold'
                                : 'border-slate-200 bg-[#F5F6F8] text-slate-400'
                          }`}
                        >
                          <div className="font-mono-num text-[11px] mb-0.5">0{idx + 1}</div>
                          <div>{isVi ? st.labelVi : st.labelEn}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {app.adminNotes && (
                  <div className="mb-4 p-3.5 rounded-xl bg-[#F5F6F8] border border-slate-200 text-xs text-slate-700">
                    <strong className="text-[#141517]">
                      {isVi ? 'Cập nhật từ chuyên viên:' : 'Specialist Note:'}
                    </strong>{' '}
                    {app.adminNotes}
                  </div>
                )}

                {/* Approved Visa Result Card with QR */}
                {app.status === 'Approved' && (
                  <div className="mt-4 bg-[#141517] text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl bg-white text-[#141517] flex items-center justify-center shrink-0">
                        <QrCode className="w-12 h-12" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#FF7D52]">
                          {isVi ? 'THẺ KẾT QUẢ VISA ĐÃ PHÊ DUYỆT' : 'APPROVED VISA RESULT CARD'}
                        </div>
                        <div className="text-base font-bold mt-0.5">
                          {app.formData?.fullName} · {app.destinationCountry}
                        </div>
                        <div className="text-xs text-slate-300 font-mono-num mt-0.5">
                          Hộ chiếu: {app.formData?.passportNumber || 'N/A'} · Mã: {app.trackingCode}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => downloadVisaPreviewCard(app)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isVi ? 'Tải bản xem trước' : 'Download Preview'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
