import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import type { User } from 'firebase/auth';
import { DEFAULT_ARTICLES, VISA_CATALOG } from '../data/visaCatalog';
import type {
  ApplicationStatus,
  CustomerProfile,
  VisaApplication,
  VisaArticle,
  VisaProduct,
} from '../types/visa';
import { isAuthorizedAdminEmail } from '../utils/seoArticles';
import {
  ADMIN_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';

function toIsoString(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const secs = Number((value as { seconds: number }).seconds);
    return new Date(secs * 1000).toISOString();
  }
  return new Date().toISOString();
}

export function isUserAdmin(user: User | null): boolean {
  if (!user || !user.emailVerified) return false;
  return isAuthorizedAdminEmail(user.email, ADMIN_EMAILS);
}

export async function checkAdminStatus(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isAuthorizedAdminEmail(user.email, ADMIN_EMAILS)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureCustomerProfile(user: User): Promise<CustomerProfile> {
  const path = `customers/${user.uid}`;
  try {
    const customerRef = doc(db, 'customers', user.uid);
    const snap = await getDoc(customerRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: data.id || snap.id,
        uid: data.uid || user.uid,
        fullName: data.fullName || user.displayName || 'Khách hàng GlobalVisa',
        email: data.email || user.email || '',
        phone: data.phone || '',
        nationality: 'Việt Nam',
        dob: data.dob || '',
        passportNumber: data.passportNumber || '',
        passportExpiry: data.passportExpiry || '',
        role: data.role === 'admin' ? 'admin' : 'customer',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }

    const nowIso = new Date().toISOString();
    const rawName = (
      user.displayName ||
      (user.email ? user.email.split('@')[0] : '') ||
      ''
    ).trim();
    const safeFullName =
      rawName.length >= 2 ? rawName.slice(0, 120) : 'Khách hàng Việt Nam';
    const safeEmail = (user.email || '').trim().slice(0, 160);

    const profilePayload = {
      id: user.uid,
      uid: user.uid,
      fullName: safeFullName,
      email: safeEmail,
      phone: '',
      nationality: 'Việt Nam' as const,
      dob: '',
      passportNumber: '',
      passportExpiry: '',
      role: 'customer' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.emailVerified) {
      await setDoc(customerRef, profilePayload);
    }

    return {
      ...profilePayload,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedCatalogIfEmpty(isAdmin: boolean): Promise<{
  products: VisaProduct[];
  articles: VisaArticle[];
}> {
  let products = VISA_CATALOG;
  let articles = DEFAULT_ARTICLES;

  try {
    const prodSnap = await getDocs(collection(db, 'visa_products'));
    if (!prodSnap.empty) {
      const loaded = prodSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          updatedAt: toIsoString(data.updatedAt),
        } as VisaProduct;
      });
      if (loaded.length === VISA_CATALOG.length) {
        products = loaded;
      }
    } else if (isAdmin) {
      const batch = writeBatch(db);
      for (const product of VISA_CATALOG) {
        const pRef = doc(db, 'visa_products', product.id);
        batch.set(pRef, {
          ...product,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    console.warn('Catalog read/seed fallback to bundled 34-country dataset:', error);
  }

  try {
    const artSnap = await getDocs(collection(db, 'articles'));
    if (!artSnap.empty) {
      articles = artSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
        } as VisaArticle;
      });
    } else if (isAdmin) {
      const batch = writeBatch(db);
      for (const article of DEFAULT_ARTICLES) {
        const aRef = doc(db, 'articles', article.id);
        batch.set(aRef, {
          ...article,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    console.warn('Articles read/seed fallback:', error);
  }

  return { products, articles };
}

export async function upsertCustomerFromFunnel(
  user: User,
  details: {
    fullName: string;
    email: string;
    phone: string;
    dob: string;
    passportNumber: string;
    passportExpiry: string;
  }
): Promise<void> {
  if (!user.emailVerified) return;
  const path = `customers/${user.uid}`;
  try {
    const customerRef = doc(db, 'customers', user.uid);
    const snap = await getDoc(customerRef);
    const safeName = details.fullName.trim().slice(0, 120) || 'Khách hàng Việt Nam';
    const safeEmail = (details.email || user.email || 'khach@globalvisa.vn').trim().slice(0, 160);
    if (!snap.exists()) {
      await setDoc(customerRef, {
        id: user.uid,
        uid: user.uid,
        fullName: safeName,
        email: safeEmail,
        phone: details.phone.slice(0, 30),
        nationality: 'Việt Nam',
        dob: details.dob.slice(0, 20),
        passportNumber: details.passportNumber.toUpperCase().slice(0, 24),
        passportExpiry: details.passportExpiry.slice(0, 20),
        role: 'customer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(customerRef, {
        fullName: safeName,
        email: safeEmail,
        phone: details.phone.slice(0, 30),
        dob: details.dob.slice(0, 20),
        passportNumber: details.passportNumber.toUpperCase().slice(0, 24),
        passportExpiry: details.passportExpiry.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveApplicationToFirestore(
  appData: VisaApplication,
  isUpdate: boolean
): Promise<void> {
  const path = `applications/${appData.id}`;
  try {
    const appRef = doc(db, 'applications', appData.id);
    if (!isUpdate) {
      await setDoc(appRef, {
        id: appData.id,
        trackingCode: appData.trackingCode,
        customerId: appData.customerId,
        userId: appData.userId,
        productId: appData.productId,
        originCountry: 'Việt Nam',
        destinationCountry: appData.destinationCountry,
        region: appData.region,
        travelDate: appData.travelDate || '',
        visaPurpose: appData.visaPurpose,
        processingSpeed: appData.processingSpeed,
        basePriceVnd: appData.basePriceVnd,
        speedFeeVnd: appData.speedFeeVnd,
        totalAmountVnd: appData.totalAmountVnd,
        status: appData.status,
        passportImageUrl: (appData.passportImageUrl || '').slice(0, 240000),
        portraitImageUrl: (appData.portraitImageUrl || '').slice(0, 240000),
        photoCheckResult: (appData.photoCheckResult || '').slice(0, 580),
        formData: appData.formData,
        paymentMethod: appData.paymentMethod || '',
        adminNotes: appData.adminNotes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(appRef, {
        travelDate: appData.travelDate || '',
        visaPurpose: appData.visaPurpose,
        processingSpeed: appData.processingSpeed,
        speedFeeVnd: appData.speedFeeVnd,
        totalAmountVnd: appData.totalAmountVnd,
        status: appData.status,
        passportImageUrl: (appData.passportImageUrl || '').slice(0, 240000),
        portraitImageUrl: (appData.portraitImageUrl || '').slice(0, 240000),
        photoCheckResult: (appData.photoCheckResult || '').slice(0, 580),
        formData: appData.formData,
        paymentMethod: appData.paymentMethod || '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminUpdateApplicationInFirestore(
  applicationId: string,
  status: ApplicationStatus,
  adminNotes: string
): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status,
      adminNotes: adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCreateManualCustomerAndApplication(
  customer: CustomerProfile,
  application: VisaApplication
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'customers', customer.id), {
      ...customer,
      nationality: 'Việt Nam',
      role: 'customer',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'applications', application.id), {
      ...application,
      originCountry: 'Việt Nam',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `applications/${application.id}`);
  }
}

export function subscribeUserApplications(
  userId: string,
  onData: (apps: VisaApplication[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(
    collection(db, 'applications'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as VisaApplication;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllApplicationsAdmin(
  onData: (apps: VisaApplication[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(collection(db, 'applications'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as VisaApplication;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllCustomersAdmin(
  onData: (customers: CustomerProfile[]) => void
): Unsubscribe {
  const path = 'customers';
  const q = query(collection(db, 'customers'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as CustomerProfile;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
    image.src = dataUrl;
  });

  const maxDim = 900;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export async function uploadApplicantImageWithFallback(
  userId: string | null,
  applicationId: string,
  kind: 'passport' | 'portrait',
  file: File
): Promise<string> {
  const compressedDataUrl = await compressImageToDataUrl(file);
  if (!userId) return compressedDataUrl;

  try {
    const storageRef = ref(storage, `applications/${userId}/${applicationId}_${kind}.jpg`);
    const uploadPromise = uploadString(storageRef, compressedDataUrl, 'data_url').then(
      () => getDownloadURL(storageRef)
    );
    const timeoutPromise = new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error('Storage timeout')), 4500)
    );
    return await Promise.race([uploadPromise, timeoutPromise]);
  } catch {
    return compressedDataUrl;
  }
}

export async function saveArticleToFirestoreAdmin(article: VisaArticle): Promise<void> {
  const safeId = article.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  if (safeId.length < 2) return;
  const path = `articles/${safeId}`;
  try {
    const artRef = doc(db, 'articles', safeId);
    const snap = await getDoc(artRef);
    if (snap.exists()) return;
    await setDoc(artRef, {
      id: safeId,
      title: article.title.slice(0, 180),
      titleEn: (article.titleEn || article.title).slice(0, 180),
      category: article.category.slice(0, 60),
      excerpt: article.excerpt.slice(0, 400),
      excerptEn: (article.excerptEn || article.excerpt).slice(0, 400),
      content: article.content.slice(0, 25000),
      imageUrl: (article.imageUrl || '').slice(0, 300),
      readMinutes: Math.max(1, Math.min(60, Number(article.readMinutes) || 6)),
      publishedDate: article.publishedDate.slice(0, 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

