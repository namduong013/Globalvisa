import test from 'node:test';
import assert from 'node:assert/strict';
import { VISA_CATALOG, MAJOR_FIVE_PRODUCTS, SCHENGEN_PRODUCTS } from '../data/visaCatalog';
import {
  buildApplicationsCsv,
  calculateTotalVnd,
  computeCrmMetrics,
  filterVisaProducts,
  formatVnd,
  generateTrackingCode,
  getSpeedFeeVnd,
  validateStep1Form,
} from './visaPricing';
import type { CustomerProfile, VisaApplication } from '../types/visa';

test('catalog contains exactly 34 destinations (5 major + 29 Schengen) with Vietnam origin', () => {
  assert.equal(MAJOR_FIVE_PRODUCTS.length, 5);
  assert.equal(SCHENGEN_PRODUCTS.length, 29);
  assert.equal(VISA_CATALOG.length, 34);

  for (const product of VISA_CATALOG) {
    assert.equal(product.originCountry, 'Việt Nam');
  }

  const priceById = new Map(VISA_CATALOG.map((p) => [p.id, p.priceVnd]));
  assert.equal(priceById.get('us-b1-b2'), 8_000_000);
  assert.equal(priceById.get('ca-visitor'), 8_000_000);
  assert.equal(priceById.get('au-subclass-600'), 7_000_000);
  assert.equal(priceById.get('nz-visitor'), 11_000_000);
  assert.equal(priceById.get('uk-standard-visitor'), 11_000_000);

  for (const schengen of SCHENGEN_PRODUCTS) {
    assert.equal(schengen.priceVnd, 7_000_000);
    assert.equal(schengen.region, 'Châu Âu - Schengen');
  }
});

test('VND pricing and processing speed fees calculate accurately', () => {
  assert.equal(getSpeedFeeVnd('standard'), 0);
  assert.equal(getSpeedFeeVnd('rush'), 1_500_000);
  assert.equal(getSpeedFeeVnd('super_rush'), 3_000_000);
  assert.equal(calculateTotalVnd(8_000_000, 'rush'), 9_500_000);
  assert.equal(calculateTotalVnd(11_000_000, 'super_rush'), 14_000_000);
  assert.match(formatVnd(8_000_000), /8[.,]000[.,]000 ₫/);
});

test('Vietnamese diacritic-insensitive search and region filtering work across all 34 countries', () => {
  const schengenOnly = filterVisaProducts(VISA_CATALOG, 'schengen', '');
  assert.equal(schengenOnly.length, 29);

  const phapSearch = filterVisaProducts(VISA_CATALOG, 'all', 'phap');
  assert.equal(phapSearch.length, 1);
  assert.equal(phapSearch[0].id, 'fr-schengen');

  const ducSearch = filterVisaProducts(VISA_CATALOG, 'schengen', 'Đức');
  assert.equal(ducSearch.length, 1);
  assert.equal(ducSearch[0].id, 'de-schengen');

  const ukOnly = filterVisaProducts(VISA_CATALOG, 'uk', '');
  assert.equal(ukOnly.length, 1);
  assert.equal(ukOnly[0].priceVnd, 11_000_000);
});

test('Step 1 form validation requires valid name and Vietnamese phone number', () => {
  const invalid = validateStep1Form({
    fullName: 'A',
    phone: '123',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);

  const valid = validateStep1Form({
    fullName: 'Nguyễn Văn An',
    phone: '0909 123 456',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('tracking code, CRM KPIs, and CSV export format correctly', () => {
  const code = generateTrackingCode(123456);
  assert.match(code, /^VISA-2026-[A-Z0-9]{6}$/);

  const customers: CustomerProfile[] = [
    {
      id: 'c1',
      uid: 'u1',
      fullName: 'Lê Minh',
      email: 'minh@example.com',
      phone: '0901234567',
      nationality: 'Việt Nam',
      dob: '1990-01-01',
      passportNumber: 'C9988776',
      passportExpiry: '2030-01-01',
      role: 'customer',
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    },
  ];

  const applications: VisaApplication[] = [
    {
      id: 'a1',
      trackingCode: 'VISA-2026-AB12CD',
      customerId: 'c1',
      userId: 'u1',
      productId: 'us-b1-b2',
      originCountry: 'Việt Nam',
      destinationCountry: 'Mỹ (United States)',
      region: 'Châu Mỹ',
      travelDate: '2026-10-01',
      visaPurpose: 'Du lịch',
      processingSpeed: 'standard',
      basePriceVnd: 8_000_000,
      speedFeeVnd: 0,
      totalAmountVnd: 8_000_000,
      status: 'Pending Review',
      formData: {
        fullName: 'Lê Minh',
        email: 'minh@example.com',
        phone: '0901234567',
        dob: '1990-01-01',
        passportNumber: 'C9988776',
        passportExpiry: '2030-01-01',
      },
      adminNotes: 'Hồ sơ "tốt", chờ đặt lịch',
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
    },
    {
      id: 'a2',
      trackingCode: 'VISA-2026-EF34GH',
      customerId: 'c1',
      userId: 'u1',
      productId: 'fr-schengen',
      originCountry: 'Việt Nam',
      destinationCountry: 'Pháp (France)',
      region: 'Châu Âu - Schengen',
      travelDate: '2026-11-01',
      visaPurpose: 'Công tác',
      processingSpeed: 'rush',
      basePriceVnd: 7_000_000,
      speedFeeVnd: 1_500_000,
      totalAmountVnd: 8_500_000,
      status: 'Draft',
      formData: {
        fullName: 'Lê Minh',
        email: 'minh@example.com',
        phone: '0901234567',
        dob: '1990-01-01',
        passportNumber: 'C9988776',
        passportExpiry: '2030-01-01',
      },
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
    },
  ];

  const metrics = computeCrmMetrics(customers, applications);
  assert.equal(metrics.totalCustomers, 1);
  assert.equal(metrics.totalApplications, 2);
  assert.equal(metrics.totalRevenueVnd, 8_000_000);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.draftCount, 1);

  const csv = buildApplicationsCsv(applications);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('VISA-2026-AB12CD'));
  assert.ok(csv.includes('"Hồ sơ ""tốt"", chờ đặt lịch"'));
});
