import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  DEFAULT_ARTICLES,
  DEMO_APPLICATIONS,
  DEMO_CUSTOMERS,
  VISA_CATALOG,
} from './data/visaCatalog';
import autoArticlesStore from '../data/auto-articles.json';
import { auth } from './lib/firebase';
import {
  adminCreateManualCustomerAndApplication,
  adminUpdateApplicationInFirestore,
  checkAdminStatus,
  ensureCustomerProfile,
  saveApplicationToFirestore,
  saveArticleToFirestoreAdmin,
  seedCatalogIfEmpty,
  subscribeAllApplicationsAdmin,
  subscribeAllCustomersAdmin,
  subscribeUserApplications,
  upsertCustomerFromFunnel,
} from './lib/firebaseService';
import type {
  ApplicationStatus,
  CustomerProfile,
  Language,
  VisaApplication,
  VisaArticle,
  VisaProduct,
} from './types/visa';
import type { RegionFilterKey } from './utils/visaPricing';
import { mergeAndSortArticles, parseAppPath } from './utils/seoArticles';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActivePage } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { HomeSections } from './components/HomeSections';
import { AllVisasPage } from './components/AllVisasPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ApplicationFunnel } from './components/ApplicationFunnel';
import { CustomerPortal } from './components/CustomerPortal';
import { GuidesIndexPage } from './components/GuidesIndexPage';
import { ArticleDetailPage } from './components/ArticleDetailPage';
import { AdminCrmDashboard } from './components/AdminCrmDashboard';
import { AdminGate } from './components/AdminGate';
import { AuthModal } from './components/AuthModal';
import { FloatingSupportChat } from './components/FloatingSupportChat';
import { SiteFooter } from './components/SiteFooter';

const LOCAL_APPS_KEY = 'globalvisa_local_apps_v1';
const LOCAL_CUSTOMERS_KEY = 'globalvisa_local_customers_v1';

const BUNDLED_AUTO_ARTICLES: VisaArticle[] = Array.isArray(
  (autoArticlesStore as { articles?: unknown })?.articles
)
  ? ((autoArticlesStore as { articles: VisaArticle[] }).articles)
  : [];

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialRoute = useMemo(() => {
    if (typeof window === 'undefined') {
      return { page: 'home' as ActivePage, articleSlug: undefined };
    }
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '/admin');
      return { page: 'admin' as ActivePage, articleSlug: undefined };
    }
    return parseAppPath(window.location.pathname);
  }, []);

  const [language, setLanguage] = useState<Language>('vi');
  const [activePage, setActivePage] = useState<ActivePage>(initialRoute.page);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(
    initialRoute.articleSlug ?? null
  );
  const [regionFilter, setRegionFilter] = useState<RegionFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [products, setProducts] = useState<VisaProduct[]>(VISA_CATALOG);
  const [articles, setArticles] = useState<VisaArticle[]>(() =>
    mergeAndSortArticles(DEFAULT_ARTICLES, BUNDLED_AUTO_ARTICLES)
  );
  const [serverArticles, setServerArticles] = useState<VisaArticle[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<VisaProduct>(VISA_CATALOG[0]);
  const [activeDraft, setActiveDraft] = useState<VisaApplication | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [cloudAdminFlag, setCloudAdminFlag] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isAdmin = Boolean(adminToken) || (Boolean(user) && cloudAdminFlag);
  const cloudAdminConnected = Boolean(user) && cloudAdminFlag;

  const [localApps, setLocalApps] = useState<VisaApplication[]>(() =>
    loadLocal<VisaApplication[]>(LOCAL_APPS_KEY, [])
  );
  const [localCustomers, setLocalCustomers] = useState<CustomerProfile[]>(() =>
    loadLocal<CustomerProfile[]>(LOCAL_CUSTOMERS_KEY, DEMO_CUSTOMERS)
  );
  const [cloudUserApps, setCloudUserApps] = useState<VisaApplication[]>([]);
  const [cloudAdminApps, setCloudAdminApps] = useState<VisaApplication[]>([]);
  const [cloudAdminCustomers, setCloudAdminCustomers] = useState<CustomerProfile[]>([]);
  const cloudSavedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_APPS_KEY, JSON.stringify(localApps));
    } catch {
      // Ignore storage quota errors
    }
  }, [localApps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_CUSTOMERS_KEY, JSON.stringify(localCustomers));
    } catch {
      // Ignore storage quota errors
    }
  }, [localCustomers]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const hasCloudAdminRole = await checkAdminStatus(currentUser);
        setCloudAdminFlag(hasCloudAdminRole);
        if (currentUser.emailVerified) {
          await ensureCustomerProfile(currentUser);
        }
        const seeded = await seedCatalogIfEmpty(hasCloudAdminRole);
        setProducts(seeded.products);
        setArticles((prev) => mergeAndSortArticles(prev, seeded.articles));
      } else {
        setCloudAdminFlag(false);
        setCloudUserApps([]);
        setCloudAdminApps([]);
        setCloudAdminCustomers([]);
        const seeded = await seedCatalogIfEmpty(false);
        setProducts(seeded.products);
        setArticles((prev) => mergeAndSortArticles(prev, seeded.articles));
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    let active = true;
    const loadServerArticles = async () => {
      try {
        const res = await fetch('/api/articles');
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;
        const data = (await res.json()) as { articles?: VisaArticle[] };
        if (active && Array.isArray(data.articles)) {
          setServerArticles(data.articles);
          setArticles((prev) => mergeAndSortArticles(prev, data.articles || []));
        }
      } catch {
        // Ignore transient offline or static-hosting fallback errors
      }
    };
    void loadServerArticles();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cloudAdminConnected || serverArticles.length === 0) return;
    const defaultIds = new Set(DEFAULT_ARTICLES.map((a) => a.id));
    const toSync = serverArticles.filter((a) => !defaultIds.has(a.id)).slice(0, 10);
    for (const art of toSync) {
      void saveArticleToFirestoreAdmin(art).catch(() => undefined);
    }
  }, [cloudAdminConnected, serverArticles]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseAppPath(window.location.pathname);
      setActivePage(parsed.page);
      setSelectedArticleSlug(parsed.articleSlug ?? null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const unsub = subscribeUserApplications(user.uid, (apps) => {
      setCloudUserApps(apps);
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!cloudAdminConnected) {
      setCloudAdminApps([]);
      setCloudAdminCustomers([]);
      return;
    }
    const unsubApps = subscribeAllApplicationsAdmin((apps) => {
      setCloudAdminApps(apps);
    });
    const unsubCust = subscribeAllCustomersAdmin((custs) => {
      setCloudAdminCustomers(custs);
    });
    return () => {
      unsubApps();
      unsubCust();
    };
  }, [cloudAdminConnected]);

  const portalApplications = useMemo(() => {
    if (user && user.emailVerified) {
      const ids = new Set(cloudUserApps.map((a) => a.id));
      const unSyncedLocal = localApps.filter((a) => !ids.has(a.id));
      return [...cloudUserApps, ...unSyncedLocal];
    }
    return localApps;
  }, [user, cloudUserApps, localApps]);

  const crmApplications = useMemo(() => {
    if (!isAdmin) return [];
    if (cloudAdminConnected) {
      return cloudAdminApps;
    }
    const existingIds = new Set(localApps.map((a) => a.id));
    const demoFiltered = DEMO_APPLICATIONS.filter((d) => !existingIds.has(d.id));
    return [...localApps, ...demoFiltered];
  }, [isAdmin, cloudAdminConnected, cloudAdminApps, localApps]);

  const crmCustomers = useMemo(() => {
    if (!isAdmin) return [];
    if (cloudAdminConnected) {
      return cloudAdminCustomers;
    }
    return localCustomers;
  }, [isAdmin, cloudAdminConnected, cloudAdminCustomers, localCustomers]);

  const draftCount = useMemo(
    () => portalApplications.filter((a) => a.status === 'Draft').length,
    [portalApplications]
  );

  const pushBrowserUrl = (nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  const resetDefaultPageSeo = (page: ActivePage) => {
    if (page === 'admin') {
      document.title = 'Đăng nhập Quản trị | GlobalVisa Admin';
    } else if (page !== 'article' && page !== 'guides') {
      document.title = 'GlobalVisa — Dịch Vụ Làm Visa Trọn Gói 34 Quốc Gia Uy Tín';
    } else if (page === 'guides') {
      document.title = 'Cẩm nang Visa & Kinh nghiệm phỏng vấn 34 quốc gia | GlobalVisa';
    }
  };

  const handleNavigate = (page: ActivePage, region?: RegionFilterKey) => {
    if (region) setRegionFilter(region);
    setActivePage(page);
    if (page === 'guides') {
      setSelectedArticleSlug(null);
      pushBrowserUrl('/cam-nang');
    } else if (page === 'visas') {
      pushBrowserUrl('/visas');
    } else if (page === 'portal') {
      pushBrowserUrl('/portal');
    } else if (page === 'admin') {
      pushBrowserUrl('/admin');
    } else if (page === 'home') {
      setSelectedArticleSlug(null);
      pushBrowserUrl('/');
    }
    resetDefaultPageSeo(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectArticle = (article: VisaArticle) => {
    setSelectedArticleSlug(article.id);
    setActivePage('article');
    pushBrowserUrl(`/cam-nang/${encodeURIComponent(article.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticleSlug = (slug: string) => {
    setSelectedArticleSlug(slug);
    setActivePage('article');
    pushBrowserUrl(`/cam-nang/${encodeURIComponent(slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeArticle = useMemo(() => {
    if (!selectedArticleSlug) return articles[0] || DEFAULT_ARTICLES[0];
    return articles.find((a) => a.id === selectedArticleSlug) || articles[0] || DEFAULT_ARTICLES[0];
  }, [articles, selectedArticleSlug]);

  const handleSelectProduct = (product: VisaProduct) => {
    setSelectedProduct(product);
    setActivePage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartApply = (product: VisaProduct) => {
    setSelectedProduct(product);
    setActiveDraft(null);
    setActivePage('apply');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumeDraft = (app?: VisaApplication) => {
    const target = app || portalApplications.find((a) => a.status === 'Draft');
    if (!target) {
      setActivePage('portal');
      return;
    }
    const prod = products.find((p) => p.id === target.productId) || products[0];
    setSelectedProduct(prod);
    setActiveDraft(target);
    setActivePage('apply');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraft = async (draft: VisaApplication, isUpdate: boolean) => {
    setLocalApps((prev) => {
      const idx = prev.findIndex((a) => a.id === draft.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = draft;
        return next;
      }
      return [draft, ...prev];
    });

    if (user && user.emailVerified) {
      await upsertCustomerFromFunnel(user, {
        fullName: draft.formData.fullName,
        email: draft.formData.email || user.email || '',
        phone: draft.formData.phone,
        dob: draft.formData.dob || '',
        passportNumber: draft.formData.passportNumber || '',
        passportExpiry: draft.formData.passportExpiry || '',
      });
      const alreadyInCloud =
        isUpdate ||
        cloudSavedIdsRef.current.has(draft.id) ||
        cloudUserApps.some((a) => a.id === draft.id);
      await saveApplicationToFirestore(draft, alreadyInCloud);
      cloudSavedIdsRef.current.add(draft.id);
    }
  };

  const handleCompleteOrder = async (submitted: VisaApplication) => {
    setLocalApps((prev) => {
      const idx = prev.findIndex((a) => a.id === submitted.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = submitted;
        return next;
      }
      return [submitted, ...prev];
    });

    if (user && user.emailVerified) {
      const existsInCloud =
        cloudSavedIdsRef.current.has(submitted.id) ||
        cloudUserApps.some((a) => a.id === submitted.id);
      await saveApplicationToFirestore(submitted, existsInCloud);
      cloudSavedIdsRef.current.add(submitted.id);
    }
  };

  const handleAdminUpdateApplication = async (
    applicationId: string,
    status: ApplicationStatus,
    adminNotes: string
  ) => {
    if (!isAdmin) return;
    if (cloudAdminConnected) {
      await adminUpdateApplicationInFirestore(applicationId, status, adminNotes);
      return;
    }
    setLocalApps((prev) => {
      const idx = prev.findIndex((a) => a.id === applicationId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          status,
          adminNotes,
          updatedAt: new Date().toISOString(),
        };
        return next;
      }
      const fromDemo = DEMO_APPLICATIONS.find((d) => d.id === applicationId);
      if (fromDemo) {
        return [
          {
            ...fromDemo,
            status,
            adminNotes,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      }
      return prev;
    });
  };

  const handleCreateManualRecord = async (
    customer: CustomerProfile,
    application: VisaApplication
  ) => {
    if (!isAdmin) return;
    if (cloudAdminConnected) {
      await adminCreateManualCustomerAndApplication(customer, application);
      return;
    }
    setLocalCustomers((prev) => [customer, ...prev]);
    setLocalApps((prev) => [application, ...prev]);
  };

  const handleAdminAuthenticated = (token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
    setActivePage('admin');
    pushBrowserUrl('/admin');
    resetDefaultPageSeo('admin');
  };

  const handleCloudAdminAuthenticated = (username: string) => {
    setCloudAdminFlag(true);
    setAdminUsername(username);
    setActivePage('admin');
    pushBrowserUrl('/admin');
    resetDefaultPageSeo('admin');
  };

  const handleAdminSignOut = async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
    if (cloudAdminFlag) {
      try {
        await signOut(auth);
      } catch {
        // Ignore Firebase sign-out errors
      }
    }
    setAdminToken(null);
    setAdminUsername(null);
    setCloudAdminFlag(false);
    handleNavigate('home');
  };

  const handleAdminGenerateSeoArticle = async (): Promise<{
    ok: boolean;
    message: string;
    articleSlug?: string;
  }> => {
    if (!adminToken) {
      return {
        ok: false,
        message:
          'Tính năng tạo bài AI & tự đẩy GitHub chạy qua máy chủ Node (AI Studio / Cloud Run). Vui lòng chạy trên máy chủ hoặc kiểm tra cấu hình GITHUB_TOKEN & GITHUB_REPO.',
      };
    }
    try {
      const res = await fetch('/api/cron/daily-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ force: true }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          ok: false,
          message:
            'Hosting tĩnh Cloudflare Pages không chạy endpoint /api/cron/daily-article. Máy chủ Node sẽ tự tạo bài lúc 07:00 và đẩy sang GitHub.',
        };
      }
      const data = (await res.json()) as {
        created?: boolean;
        article?: VisaArticle;
        error?: string;
        skippedReason?: string;
        githubSynced?: boolean;
        githubMessage?: string;
      };
      if (!res.ok || !data.article) {
        return {
          ok: false,
          message: data.error || data.skippedReason || 'Không thể tạo bài SEO mới.',
        };
      }
      const createdArticle = data.article;
      setServerArticles((prev) => mergeAndSortArticles(prev, [createdArticle]));
      setArticles((prev) => mergeAndSortArticles(prev, [createdArticle]));
      if (cloudAdminConnected) {
        await saveArticleToFirestoreAdmin(createdArticle).catch(() => undefined);
      }
      const syncSuffix = data.githubMessage ? ` · ${data.githubMessage}` : '';
      return {
        ok: true,
        message: `Đã xuất bản bài chuẩn SEO: "${createdArticle.title}"${syncSuffix}`,
        articleSlug: createdArticle.id,
      };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'Lỗi kết nối máy chủ.',
      };
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F5F6F8] text-[#141517] flex flex-col">
        {activePage !== 'admin' && (
          <Navbar
            activePage={activePage}
            onNavigate={handleNavigate}
            draftCount={draftCount}
            language={language}
            onToggleLanguage={() => setLanguage((l) => (l === 'vi' ? 'en' : 'vi'))}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={() => signOut(auth)}
            onResumeDraft={() => handleResumeDraft()}
          />
        )}

        <main className="flex-1">
          {activePage === 'home' && (
            <>
              <HeroSection
                products={products}
                language={language}
                onSelectDestination={handleSelectProduct}
              />
              <HomeSections
                products={products}
                articles={articles}
                language={language}
                onSelectProduct={handleSelectProduct}
                onOpenAllVisas={(region) => handleNavigate('visas', region)}
                onSelectArticle={handleSelectArticle}
                onOpenGuidesIndex={() => handleNavigate('guides')}
              />
            </>
          )}

          {activePage === 'visas' && (
            <AllVisasPage
              products={products}
              regionFilter={regionFilter}
              onChangeRegionFilter={setRegionFilter}
              searchQuery={searchQuery}
              onChangeSearchQuery={setSearchQuery}
              language={language}
              onSelectProduct={handleSelectProduct}
            />
          )}

          {activePage === 'guides' && (
            <GuidesIndexPage
              articles={articles}
              language={language}
              onSelectArticle={handleSelectArticle}
              onBackHome={() => handleNavigate('home')}
              onOpenAllVisas={() => handleNavigate('visas', 'all')}
            />
          )}

          {activePage === 'article' && activeArticle && (
            <ArticleDetailPage
              article={activeArticle}
              allArticles={articles}
              products={products}
              language={language}
              onSelectArticle={handleSelectArticle}
              onSelectProduct={handleSelectProduct}
              onOpenGuidesIndex={() => handleNavigate('guides')}
              onOpenAllVisas={() => handleNavigate('visas', 'all')}
            />
          )}

          {activePage === 'detail' && (
            <ProductDetailPage
              product={selectedProduct}
              language={language}
              onBack={() => handleNavigate('visas')}
              onStartApply={handleStartApply}
            />
          )}

          {activePage === 'apply' && (
            <ApplicationFunnel
              product={selectedProduct}
              existingDraft={activeDraft}
              user={user}
              language={language}
              onCancel={() => handleNavigate('detail')}
              onSaveDraft={handleSaveDraft}
              onCompleteOrder={handleCompleteOrder}
              onGoToPortal={() => handleNavigate('portal')}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activePage === 'portal' && (
            <CustomerPortal
              applications={portalApplications}
              user={user}
              language={language}
              onResumeDraft={handleResumeDraft}
              onExploreVisas={() => handleNavigate('visas', 'all')}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activePage === 'admin' && !isAdmin && (
            <AdminGate
              language={language}
              currentCustomerUser={user && !cloudAdminFlag ? user : null}
              onAuthenticated={handleAdminAuthenticated}
              onCloudAdminAuthenticated={handleCloudAdminAuthenticated}
              onBackHome={() => handleNavigate('home')}
            />
          )}

          {activePage === 'admin' && isAdmin && (
            <AdminCrmDashboard
              products={products}
              customers={crmCustomers}
              applications={crmApplications}
              user={user}
              adminUsername={adminUsername}
              cloudAdminConnected={cloudAdminConnected}
              language={language}
              onUpdateApplication={handleAdminUpdateApplication}
              onCreateManualRecord={handleCreateManualRecord}
              onGenerateSeoArticle={handleAdminGenerateSeoArticle}
              onOpenArticleSlug={handleOpenArticleSlug}
              onAdminSignOut={handleAdminSignOut}
              onToggleLanguage={() => setLanguage((l) => (l === 'vi' ? 'en' : 'vi'))}
              onBackHome={() => handleNavigate('home')}
            />
          )}
        </main>

        {(activePage === 'home' ||
          activePage === 'visas' ||
          activePage === 'detail' ||
          activePage === 'guides' ||
          activePage === 'article' ||
          activePage === 'portal') && (
          <SiteFooter
            language={language}
            onOpenAllVisas={(region) => handleNavigate('visas', region)}
            onOpenGuides={() => handleNavigate('guides')}
          />
        )}

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          language={language}
        />

        {activePage !== 'admin' && (
          <FloatingSupportChat
            language={language}
            activeDestination={
              activePage === 'detail' || activePage === 'apply'
                ? selectedProduct.destinationCountry
                : undefined
            }
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
