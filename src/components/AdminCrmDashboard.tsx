import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  Globe,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BrandLogo } from './BrandLogo';
import type {
  ApplicationStatus,
  CustomerProfile,
  Language,
  ProcessingSpeed,
  VisaApplication,
  VisaProduct,
  VisaPurpose,
} from '../types/visa';
import {
  buildApplicationsCsv,
  calculateTotalVnd,
  computeCrmMetrics,
  formatVnd,
  generateTrackingCode,
  getSpeedFeeVnd,
  normalizeVietnameseText,
} from '../utils/visaPricing';

interface AdminCrmDashboardProps {
  products: VisaProduct[];
  customers: CustomerProfile[];
  applications: VisaApplication[];
  user: User | null;
  adminUsername: string | null;
  cloudAdminConnected: boolean;
  language: Language;
  onUpdateApplication: (
    applicationId: string,
    status: ApplicationStatus,
    adminNotes: string
  ) => Promise<void>;
  onCreateManualRecord: (
    customer: CustomerProfile,
    application: VisaApplication
  ) => Promise<void>;
  onGenerateSeoArticle: () => Promise<{ ok: boolean; message: string; articleSlug?: string }>;
  onOpenArticleSlug: (slug: string) => void;
  onAdminSignOut: () => Promise<void>;
  onToggleLanguage: () => void;
  onBackHome: () => void;
}

export function AdminCrmDashboard({
  products,
  customers,
  applications,
  user,
  adminUsername,
  cloudAdminConnected,
  language,
  onUpdateApplication,
  onCreateManualRecord,
  onGenerateSeoArticle,
  onOpenArticleSlug,
  onAdminSignOut,
  onToggleLanguage,
  onBackHome,
}: AdminCrmDashboardProps) {
  const isVi = language === 'vi';

  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [selectedApp, setSelectedApp] = useState<VisaApplication | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<ApplicationStatus>('Pending Review');
  const [drawerNotes, setDrawerNotes] = useState('');
  const [savingDrawer, setSavingDrawer] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualFullName, setManualFullName] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualPassport, setManualPassport] = useState('');
  const [manualProductId, setManualProductId] = useState(products[0]?.id || 'us-b1-b2');
  const [manualPurpose, setManualPurpose] = useState<VisaPurpose>('Du lịch');
  const [manualSpeed, setManualSpeed] = useState<ProcessingSpeed>('standard');
  const [manualTravelDate, setManualTravelDate] = useState('2026-09-20');
  const [manualSaving, setManualSaving] = useState(false);
  const [manualError, setManualError] = useState('');
  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [seoNotice, setSeoNotice] = useState<{ ok: boolean; message: string; slug?: string } | null>(
    null
  );

  const metrics = useMemo(
    () => computeCrmMetrics(customers, applications),
    [customers, applications]
  );

  const filteredApps = useMemo(() => {
    const q = normalizeVietnameseText(searchQuery);
    return applications.filter((app) => {
      if (countryFilter !== 'all' && app.productId !== countryFilter) return false;
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = normalizeVietnameseText(
        `${app.trackingCode} ${app.formData?.fullName || ''} ${app.formData?.phone || ''} ${app.formData?.email || ''} ${app.formData?.passportNumber || ''} ${app.destinationCountry}`
      );
      return haystack.includes(q);
    });
  }, [applications, searchQuery, countryFilter, statusFilter]);

  const openDrawer = (app: VisaApplication) => {
    setSelectedApp(app);
    setDrawerStatus(app.status);
    setDrawerNotes(app.adminNotes || '');
  };

  const handleSaveDrawer = async () => {
    if (!selectedApp) return;
    setSavingDrawer(true);
    try {
      await onUpdateApplication(selectedApp.id, drawerStatus, drawerNotes);
      setSelectedApp({
        ...selectedApp,
        status: drawerStatus,
        adminNotes: drawerNotes,
      });
    } finally {
      setSavingDrawer(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildApplicationsCsv(filteredApps);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `globalvisa-crm-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedManualProduct =
    products.find((p) => p.id === manualProductId) || products[0];
  const manualBasePrice = selectedManualProduct?.priceVnd || 7000000;
  const manualSpeedFee = getSpeedFeeVnd(manualSpeed);
  const manualTotal = calculateTotalVnd(manualBasePrice, manualSpeed);

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualFullName.trim() || !manualEmail.trim() || !manualPhone.trim()) {
      setManualError('Vui lòng nhập đầy đủ họ tên, email và số điện thoại.');
      return;
    }
    setManualError('');
    setManualSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const custId = `cust-${Date.now()}`;
      const appId = `app-${Date.now()}`;
      const customer: CustomerProfile = {
        id: custId,
        uid: custId,
        fullName: manualFullName.trim(),
        email: manualEmail.trim(),
        phone: manualPhone.trim(),
        nationality: 'Việt Nam',
        dob: '1990-01-01',
        passportNumber: (manualPassport.trim() || 'C0000000').toUpperCase(),
        passportExpiry: '2031-01-01',
        role: 'customer',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const application: VisaApplication = {
        id: appId,
        trackingCode: generateTrackingCode(),
        customerId: custId,
        userId: custId,
        productId: selectedManualProduct.id,
        originCountry: 'Việt Nam',
        destinationCountry: selectedManualProduct.destinationCountry,
        region: selectedManualProduct.region,
        travelDate: manualTravelDate,
        visaPurpose: manualPurpose,
        processingSpeed: manualSpeed,
        basePriceVnd: manualBasePrice,
        speedFeeVnd: manualSpeedFee,
        totalAmountVnd: manualTotal,
        status: 'Pending Review',
        formData: {
          fullName: customer.fullName,
          email: customer.email,
          phone: customer.phone,
          dob: customer.dob,
          passportNumber: customer.passportNumber,
          passportExpiry: customer.passportExpiry,
        },
        adminNotes: 'Khách hàng được thêm trực tiếp từ Admin CRM.',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await onCreateManualRecord(customer, application);
      setManualOpen(false);
      setManualFullName('');
      setManualEmail('');
      setManualPhone('');
      setManualPassport('');
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Lỗi thêm hồ sơ.');
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      <header className="bg-[#141517] border-b border-[#2A2D34] text-white sticky top-0 z-30">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display font-extrabold text-base sm:text-lg">
            <BrandLogo size="sm" decorative />
            <span>
              Global<span className="text-[#F16334]">Visa</span>{' '}
              <span className="text-xs font-semibold text-slate-400">Admin CRM</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2A2D34] text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1D1F24]"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language.toUpperCase()}</span>
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackHome();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2A2D34] bg-[#1D1F24] hover:border-[#F16334] text-xs font-semibold text-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#F16334]" />
              <span>{isVi ? 'Xem trang khách hàng' : 'Public Site'}</span>
            </a>
          </div>
        </div>
      </header>
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
        {/* Header & Admin Auth Status */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141517] tracking-tight">
              {isVi ? 'Quản trị Cơ sở dữ liệu Khách hàng (Admin CRM)' : 'Admin CRM Dashboard'}
            </h1>
          <p className="text-sm text-slate-600 mt-1">
            {cloudAdminConnected
              ? isVi
                ? `Đã xác thực Admin CRM (${adminUsername || 'namduong'}) · Đồng bộ Cloud Firestore (${user?.email}).`
                : `Authenticated Admin CRM (${adminUsername || 'namduong'}) · Live Cloud Firestore (${user?.email}).`
              : isVi
                ? `Đã xác thực Admin CRM (${adminUsername || 'namduong'}) · Quản lý hồ sơ & khách hàng.`
                : `Authenticated Admin CRM (${adminUsername || 'namduong'}) · Active CRM workspace.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={generatingSeo}
            onClick={async () => {
              setGeneratingSeo(true);
              setSeoNotice(null);
              try {
                const res = await onGenerateSeoArticle();
                setSeoNotice({
                  ok: res.ok,
                  message: res.message,
                  slug: res.articleSlug,
                });
              } finally {
                setGeneratingSeo(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F16334]/40 bg-[#FFF5F1] hover:bg-[#FFE9E0] disabled:opacity-60 text-xs font-semibold text-[#D44A1E]"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {generatingSeo
                ? isVi
                  ? 'Đang tạo bài SEO...'
                  : 'Generating SEO...'
                : isVi
                  ? 'Đăng bài SEO AI ngay'
                  : 'Publish SEO Article'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void onAdminSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <ShieldAlert className="w-4 h-4 text-slate-500" />
            <span>{isVi ? 'Đăng xuất Admin' : 'Admin Sign Out'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#141517]"
          >
            <Download className="w-4 h-4" />
            <span>{isVi ? 'Xuất file CSV' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{isVi ? 'Thêm khách hàng thủ công' : 'Add Manual Customer'}</span>
          </button>
        </div>
      </div>

      {seoNotice && (
        <div
          className={`mb-5 px-4 py-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
            seoNotice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{seoNotice.message}</span>
          {seoNotice.slug && (
            <a
              href={`/cam-nang/${encodeURIComponent(seoNotice.slug)}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenArticleSlug(seoNotice.slug!);
              }}
              className="font-bold text-[#D44A1E] hover:underline"
            >
              {isVi ? 'Xem bài viết vừa đăng →' : 'View article →'}
            </a>
          )}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {isVi ? 'Tổng số khách hàng' : 'Total Customers'}
          </div>
          <div
            data-testid="crm-kpi-customers"
            className="text-2xl font-extrabold text-[#141517] font-mono-num mt-1"
          >
            {metrics.totalCustomers}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {isVi ? 'Tổng số hồ sơ' : 'Total Applications'}
          </div>
          <div
            data-testid="crm-kpi-applications"
            className="text-2xl font-extrabold text-[#141517] font-mono-num mt-1"
          >
            {metrics.totalApplications}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {isVi ? 'Tổng doanh thu (VNĐ)' : 'Total Revenue (VND)'}
          </div>
          <div
            data-testid="crm-kpi-revenue"
            className="text-2xl font-extrabold text-[#D44A1E] font-mono-num mt-1"
          >
            {formatVnd(metrics.totalRevenueVnd)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">
            {isVi ? 'Đơn đang chờ xử lý' : 'Pending Queue'}
          </div>
          <div
            data-testid="crm-kpi-pending"
            className="text-2xl font-extrabold text-[#1B6FE0] font-mono-num mt-1"
          >
            {metrics.pendingCount}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isVi
                ? 'Tìm tên, SĐT, email, số hộ chiếu, mã đơn...'
                : 'Search name, phone, email, passport, tracking code...'
            }
            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          />
        </div>

        <div className="md:col-span-4">
          <select
            aria-label={isVi ? 'Lọc theo quốc gia' : 'Filter by destination'}
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          >
            <option value="all">{isVi ? 'Tất cả 34 quốc gia' : 'All 34 Countries'}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.flagCode} {p.destinationCountry} ({formatVnd(p.priceVnd)})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label={isVi ? 'Lọc theo trạng thái' : 'Filter by status'}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#F16334]"
          >
            <option value="all">{isVi ? 'Tất cả trạng thái' : 'All Statuses'}</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Submitted to Gov">Submitted to Gov</option>
            <option value="Approved">Approved</option>
            <option value="Action Required">Action Required</option>
          </select>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F6F8] border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3.5 px-4">Mã đơn</th>
                <th className="py-3.5 px-4">Khách hàng (🇻🇳 Việt Nam)</th>
                <th className="py-3.5 px-4">Điểm đến</th>
                <th className="py-3.5 px-4">Hộ chiếu</th>
                <th className="py-3.5 px-4 text-right">Tổng tiền</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    {isVi ? 'Không có hồ sơ nào khớp bộ lọc.' : 'No matching records.'}
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-[#F5F6F8]/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-num text-xs font-bold text-[#141517] whitespace-nowrap">
                      {app.trackingCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#141517]">
                        {app.formData?.fullName || 'N/A'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {app.formData?.phone}
                        {app.formData?.email ? ` · ${app.formData.email}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {app.destinationCountry}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {app.formData?.passportNumber || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-xs font-bold text-[#D44A1E] whitespace-nowrap">
                      {formatVnd(app.totalAmountVnd)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {app.status}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDrawer(app)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#F16334] hover:text-[#D44A1E] text-xs font-semibold text-slate-800 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{isVi ? 'Xử lý' : 'Inspect'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Application Detail Drawer */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-[#141517]/55 flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 border-l border-slate-200 shadow-2xl flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="font-mono-num text-xs font-bold text-[#D44A1E]">
                    {selectedApp.trackingCode}
                  </div>
                  <h2 className="text-xl font-extrabold text-[#141517] mt-0.5">
                    {selectedApp.formData?.fullName}
                  </h2>
                  <div className="text-xs text-slate-500 mt-0.5">
                    🇻🇳 Việt Nam → {selectedApp.destinationCountry} ·{' '}
                    <span className="font-mono-num font-bold text-[#141517]">
                      {formatVnd(selectedApp.totalAmountVnd)}
                    </span>
                    {selectedApp.paymentMethod ? ` · ${selectedApp.paymentMethod}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  aria-label="Đóng chi tiết hồ sơ"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F5F6F8] border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-slate-500">Email:</span>
                  <div className="font-semibold text-[#141517] break-all">
                    {selectedApp.formData?.email || '—'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">SĐT / Zalo:</span>
                  <div className="font-semibold text-[#141517]">{selectedApp.formData?.phone}</div>
                </div>
                <div>
                  <span className="text-slate-500">Số hộ chiếu:</span>
                  <div className="font-mono-num font-semibold text-[#141517]">
                    {selectedApp.formData?.passportNumber || '—'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Ngày khởi hành:</span>
                  <div className="font-semibold text-[#141517]">
                    {selectedApp.travelDate || '—'}
                  </div>
                </div>
              </div>

              {/* Uploaded Document Previews */}
              {(selectedApp.passportImageUrl || selectedApp.portraitImageUrl) && (
                <div>
                  <div className="text-xs font-bold text-slate-700 mb-2">
                    {isVi ? 'Ảnh giấy tờ đã tải lên' : 'Uploaded Documents'}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedApp.passportImageUrl && (
                      <img
                        src={selectedApp.passportImageUrl}
                        alt="Hộ chiếu khách hàng"
                        className="w-full h-32 object-cover rounded-xl border border-slate-200"
                      />
                    )}
                    {selectedApp.portraitImageUrl && (
                      <img
                        src={selectedApp.portraitImageUrl}
                        alt="Ảnh chân dung khách hàng"
                        className="w-full h-32 object-cover rounded-xl border border-slate-200"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Status & Notes Form */}
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div>
                  <label
                    htmlFor="drawer-status-select"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    {isVi ? 'Cập nhật trạng thái hồ sơ' : 'Update Application Status'}
                  </label>
                  <select
                    id="drawer-status-select"
                    value={drawerStatus}
                    onChange={(e) => setDrawerStatus(e.target.value as ApplicationStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Submitted to Gov">Submitted to Gov</option>
                    <option value="Approved">Approved</option>
                    <option value="Action Required">Action Required</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="drawer-admin-notes"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    {isVi
                      ? 'Ghi chú nội bộ / Lịch hẹn phỏng vấn & sinh trắc học'
                      : 'Internal Notes / Appointment Details'}
                  </label>
                  <textarea
                    id="drawer-admin-notes"
                    rows={4}
                    value={drawerNotes}
                    onChange={(e) => setDrawerNotes(e.target.value)}
                    placeholder="VD: Đã đặt lịch hẹn lấy sinh trắc học VFS Hà Nội ngày 18/05 lúc 09:30."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F16334]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-5 mt-6 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                {isVi ? 'Đóng' : 'Close'}
              </button>
              <button
                type="button"
                disabled={savingDrawer}
                onClick={handleSaveDrawer}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-bold disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {savingDrawer
                    ? isVi
                      ? 'Đang lưu...'
                      : 'Saving...'
                    : isVi
                      ? 'Lưu cập nhật'
                      : 'Save Changes'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Customer Creation Modal */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141517]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 relative">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              aria-label="Đóng thêm khách hàng"
              className="absolute right-4 top-4 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-extrabold text-[#141517] mb-1">
              {isVi ? 'Thêm khách hàng & hồ sơ thủ công' : 'Add Manual Customer & Order'}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {isVi
                ? 'Chọn 1 trong 34 quốc gia để tự động áp đúng giá trọn gói VNĐ.'
                : 'Selecting any of the 34 countries auto-fills fixed VND pricing.'}
            </p>

            <form onSubmit={handleManualCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isVi ? 'Điểm đến (34 quốc gia)' : 'Destination'}
                </label>
                <select
                  value={manualProductId}
                  onChange={(e) => setManualProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.flagCode} {p.destinationCountry} — {formatVnd(p.priceVnd)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={manualFullName}
                    onChange={(e) => setManualFullName(e.target.value)}
                    placeholder="Phạm Minh Đức"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    required
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="0909888777"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="khach@gmail.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số hộ chiếu
                  </label>
                  <input
                    type="text"
                    value={manualPassport}
                    onChange={(e) => setManualPassport(e.target.value.toUpperCase())}
                    placeholder="C1122334"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mục đích
                  </label>
                  <select
                    value={manualPurpose}
                    onChange={(e) => setManualPurpose(e.target.value as VisaPurpose)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  >
                    <option value="Du lịch">Du lịch</option>
                    <option value="Công tác">Công tác</option>
                    <option value="Thăm thân">Thăm thân</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gói xử lý
                  </label>
                  <select
                    value={manualSpeed}
                    onChange={(e) => setManualSpeed(e.target.value as ProcessingSpeed)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  >
                    <option value="standard">Tiêu chuẩn (+0đ)</option>
                    <option value="rush">Nhanh (+1.5tr)</option>
                    <option value="super_rush">Khẩn cấp (+3tr)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày đi
                  </label>
                  <input
                    type="date"
                    value={manualTravelDate}
                    onChange={(e) => setManualTravelDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Tổng phí dịch vụ tự động:
                </span>
                <span
                  data-testid="manual-modal-total"
                  className="text-lg font-extrabold font-mono-num text-[#D44A1E]"
                >
                  {formatVnd(manualTotal)}
                </span>
              </div>

              {manualError && (
                <div className="text-xs text-red-600 font-medium">{manualError}</div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={manualSaving}
                  className="px-5 py-2 rounded-xl bg-[#F16334] hover:bg-[#D95226] text-white text-xs font-bold disabled:opacity-60"
                >
                  {manualSaving ? 'Đang lưu...' : 'Tạo hồ sơ khách hàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
    </div>
  );
}
