export type Language = 'vi' | 'en';

export type VisaRegion =
  | 'Châu Mỹ'
  | 'Châu Đại Dương'
  | 'Châu Âu - Anh'
  | 'Châu Âu - Schengen';

export type VisaPurpose = 'Du lịch' | 'Công tác' | 'Thăm thân';

export type ProcessingSpeed = 'standard' | 'rush' | 'super_rush';

export type ApplicationStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Submitted to Gov'
  | 'Approved'
  | 'Action Required';

export type UserRole = 'customer' | 'admin';

export interface VisaRequirementGroups {
  personal: string[];
  employment: string[];
  financial: string[];
  travel: string[];
}

export interface VisaFaq {
  question: string;
  answer: string;
}

export interface VisaProduct {
  id: string;
  originCountry: 'Việt Nam';
  destinationCountry: string;
  destinationCountryEn: string;
  region: VisaRegion;
  flagCode: string;
  visaType: string;
  priceVnd: 7000000 | 8000000 | 11000000;
  validity: string;
  maxStay: string;
  processingTime: string;
  featured: boolean;
  imageUrl?: string;
  requirements: VisaRequirementGroups;
  faqs: VisaFaq[];
  updatedAt?: string;
}

export interface CustomerProfile {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: 'Việt Nam';
  dob: string;
  passportNumber: string;
  passportExpiry: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationFormData {
  fullName: string;
  phone: string;
  email?: string;
  dob?: string;
  passportNumber?: string;
  passportExpiry?: string;
  occupation?: string;
  notes?: string;
}

export interface VisaApplication {
  id: string;
  trackingCode: string;
  customerId: string;
  userId: string;
  productId: string;
  originCountry: 'Việt Nam';
  destinationCountry: string;
  region: VisaRegion;
  travelDate: string;
  visaPurpose: VisaPurpose;
  processingSpeed: ProcessingSpeed;
  basePriceVnd: number;
  speedFeeVnd: number;
  totalAmountVnd: number;
  status: ApplicationStatus;
  passportImageUrl?: string;
  portraitImageUrl?: string;
  photoCheckResult?: string;
  formData: ApplicationFormData;
  paymentMethod?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VisaArticle {
  id: string;
  title: string;
  titleEn: string;
  category: string;
  excerpt: string;
  excerptEn: string;
  content: string;
  imageUrl?: string;
  readMinutes: number;
  publishedDate: string;
  createdAt?: string;
}

export interface PhotoCheckResponse {
  passed: boolean;
  overallLabel: string;
  checks: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
  recommendation: string;
}
