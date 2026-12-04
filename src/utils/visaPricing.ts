import type {
  ApplicationFormData,
  ApplicationStatus,
  CustomerProfile,
  ProcessingSpeed,
  VisaApplication,
  VisaProduct,
  VisaRegion,
} from '../types/visa';

export const SPEED_FEES_VND: Record<ProcessingSpeed, number> = {
  standard: 0,
  rush: 1_500_000,
  super_rush: 3_000_000,
};

export const PROCESSING_SPEED_LABELS: Record<
  ProcessingSpeed,
  { vi: string; en: string; etaVi: string; etaEn: string }
> = {
  standard: {
    vi: 'Tiêu chuẩn',
    en: 'Standard',
    etaVi: 'Theo lịch chuẩn lãnh sự',
    etaEn: 'Standard embassy schedule',
  },
  rush: {
    vi: 'Nhanh (Ưu tiên)',
    en: 'Rush Priority',
    etaVi: 'Hoàn thiện hồ sơ trong 24h',
    etaEn: 'Dossier ready in 24h',
  },
  super_rush: {
    vi: 'Khẩn cấp (VIP 1-1)',
    en: 'Super Rush VIP',
    etaVi: 'Xử lý hỏa tốc trong 4h & đặt lịch sớm nhất',
    etaEn: 'Express 4h prep & earliest appointment',
  },
};

export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('vi-VN')} ₫`;
}

export function getSpeedFeeVnd(speed: ProcessingSpeed): number {
  return SPEED_FEES_VND[speed] ?? 0;
}

export function calculateTotalVnd(
  basePriceVnd: number,
  speed: ProcessingSpeed
): number {
  return basePriceVnd + getSpeedFeeVnd(speed);
}

export function generateTrackingCode(randomSeed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  let seed =
    typeof randomSeed === 'number'
      ? Math.abs(Math.floor(randomSeed))
      : Math.floor(Math.random() * 1_000_000_000);
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[seed % chars.length];
    seed = Math.floor(seed / chars.length) + (i + 7) * 13;
  }
  return `VISA-2026-${suffix}`;
}

export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export type RegionFilterKey =
  | 'all'
  | 'americas'
  | 'oceania'
  | 'uk'
  | 'schengen';

export function filterVisaProducts(
  products: VisaProduct[],
  regionFilter: RegionFilterKey,
  searchQuery: string
): VisaProduct[] {
  const normalizedQuery = normalizeVietnameseText(searchQuery);
  return products.filter((product) => {
    const matchesRegion =
      regionFilter === 'all' ||
      (regionFilter === 'americas' && product.region === 'Châu Mỹ') ||
      (regionFilter === 'oceania' && product.region === 'Châu Đại Dương') ||
      (regionFilter === 'uk' && product.region === 'Châu Âu - Anh') ||
      (regionFilter === 'schengen' && product.region === 'Châu Âu - Schengen');

    if (!matchesRegion) return false;
    if (!normalizedQuery) return true;

    const haystack = normalizeVietnameseText(
      `${product.destinationCountry} ${product.destinationCountryEn} ${product.visaType} ${product.region}`
    );
    return haystack.includes(normalizedQuery);
  });
}

export interface Step1ValidationResult {
  valid: boolean;
  errors: Partial<Record<'fullName' | 'phone', string>>;
}

export function validateStep1Form(
  form: Pick<ApplicationFormData, 'fullName' | 'phone'>
): Step1ValidationResult {
  const errors: Step1ValidationResult['errors'] = {};

  if (!form.fullName || form.fullName.trim().length < 2) {
    errors.fullName = 'Vui lòng nhập họ và tên của bạn.';
  }

  const cleanPhone = (form.phone || '').replace(/[\s.-]/g, '');
  if (!/^(\+?84|0)[0-9]{8,11}$/.test(cleanPhone)) {
    errors.phone = 'Vui lòng nhập số điện thoại Việt Nam hợp lệ (VD: 0909123456).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function canApplicantEditStatus(status: ApplicationStatus): boolean {
  return status === 'Draft' || status === 'Action Required';
}

export function getRegionLabel(region: VisaRegion, lang: 'vi' | 'en'): string {
  if (lang === 'vi') return region;
  const map: Record<VisaRegion, string> = {
    'Châu Mỹ': 'Americas',
    'Châu Đại Dương': 'Oceania',
    'Châu Âu - Anh': 'Europe - UK',
    'Châu Âu - Schengen': 'Europe - Schengen',
  };
  return map[region];
}

export interface CrmMetrics {
  totalCustomers: number;
  totalApplications: number;
  totalRevenueVnd: number;
  pendingCount: number;
  draftCount: number;
  approvedCount: number;
}

export function computeCrmMetrics(
  customers: CustomerProfile[],
  applications: VisaApplication[]
): CrmMetrics {
  const paidStatuses: ApplicationStatus[] = [
    'Pending Review',
    'Submitted to Gov',
    'Approved',
    'Action Required',
  ];
  const totalRevenueVnd = applications
    .filter((app) => paidStatuses.includes(app.status))
    .reduce((sum, app) => sum + (app.totalAmountVnd || 0), 0);

  const pendingCount = applications.filter(
    (app) => app.status === 'Pending Review' || app.status === 'Action Required'
  ).length;
  const draftCount = applications.filter((app) => app.status === 'Draft').length;
  const approvedCount = applications.filter(
    (app) => app.status === 'Approved'
  ).length;

  return {
    totalCustomers: customers.length,
    totalApplications: applications.length,
    totalRevenueVnd,
    pendingCount,
    draftCount,
    approvedCount,
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildApplicationsCsv(applications: VisaApplication[]): string {
  const headers = [
    'Mã đơn',
    'Quốc tịch',
    'Điểm đến',
    'Khu vực',
    'Mục đích',
    'Gói xử lý',
    'Họ tên',
    'Email',
    'Số điện thoại',
    'Số hộ chiếu',
    'Ngày khởi hành',
    'Tổng tiền (VNĐ)',
    'Trạng thái',
    'Ghi chú nội bộ',
    'Ngày tạo',
  ];

  const rows = applications.map((app) =>
    [
      app.trackingCode,
      app.originCountry,
      app.destinationCountry,
      app.region,
      app.visaPurpose,
      app.processingSpeed,
      app.formData?.fullName ?? '',
      app.formData?.email ?? '',
      app.formData?.phone ?? '',
      app.formData?.passportNumber ?? '',
      app.travelDate ?? '',
      app.totalAmountVnd,
      app.status,
      app.adminNotes ?? '',
      app.createdAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\n')}`;
}
