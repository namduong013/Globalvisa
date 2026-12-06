import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { DEFAULT_ARTICLES } from '../data/visaCatalog.ts';
import type { VisaArticle } from '../types/visa.ts';
import {
  ensureUniqueSlug,
  getVietnamClock,
  mergeAndSortArticles,
  parseRssFeedItems,
  pickArticleCoverImage,
  shouldRunDailySchedule,
  type RssNewsItem,
} from '../utils/seoArticles.ts';
import { syncAutoArticlesToGitHub } from './githubSync.ts';

interface AutoArticlesStore {
  lastRunDateVn: string | null;
  articles: VisaArticle[];
}

interface FirebaseAppletConfig {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'auto-articles.json');

let generationInFlight: Promise<GenerateArticleResult> | null = null;

function assertConfinedDataPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path outside data directory.');
  }
}

function readAutoArticlesStore(): AutoArticlesStore {
  assertConfinedDataPath(STORE_PATH);
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { lastRunDateVn: null, articles: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AutoArticlesStore>;
    return {
      lastRunDateVn: typeof parsed.lastRunDateVn === 'string' ? parsed.lastRunDateVn : null,
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
    };
  } catch {
    return { lastRunDateVn: null, articles: [] };
  }
}

function writeAutoArticlesStore(store: AutoArticlesStore): void {
  assertConfinedDataPath(STORE_PATH);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = path.resolve(DATA_DIR, `auto-articles.${Date.now()}.tmp.json`);
  assertConfinedDataPath(tempPath);
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

function readFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
  } catch {
    return null;
  }
}

function parseFirestoreString(field: unknown): string {
  if (field && typeof field === 'object' && 'stringValue' in field) {
    return String((field as { stringValue: unknown }).stringValue ?? '');
  }
  return '';
}

function parseFirestoreNumber(field: unknown): number {
  if (field && typeof field === 'object') {
    if ('integerValue' in field) {
      return Number((field as { integerValue: unknown }).integerValue);
    }
    if ('doubleValue' in field) {
      return Number((field as { doubleValue: unknown }).doubleValue);
    }
  }
  return 5;
}

function parseFirestoreTimestamp(field: unknown): string | undefined {
  if (field && typeof field === 'object' && 'timestampValue' in field) {
    return String((field as { timestampValue: unknown }).timestampValue ?? '');
  }
  return undefined;
}

export async function fetchPublicFirestoreArticles(): Promise<VisaArticle[]> {
  const cfg = readFirebaseConfig();
  if (!cfg?.projectId || !cfg?.apiKey) return [];
  const databaseId = cfg.firestoreDatabaseId || '(default)';
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/articles?pageSize=100&key=${encodeURIComponent(
    cfg.apiKey
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      documents?: Array<{ name?: string; fields?: Record<string, unknown> }>;
    };
    if (!Array.isArray(json.documents)) return [];

    return json.documents
      .map((docItem): VisaArticle | null => {
        const fields = docItem.fields;
        if (!fields) return null;
        const docId = docItem.name ? docItem.name.split('/').pop() || '' : '';
        const id = parseFirestoreString(fields.id) || docId;
        const title = parseFirestoreString(fields.title);
        const content = parseFirestoreString(fields.content);
        if (!id || !title || !content) return null;

        return {
          id,
          title,
          titleEn: parseFirestoreString(fields.titleEn) || title,
          category: parseFirestoreString(fields.category) || 'Cẩm nang Visa',
          excerpt: parseFirestoreString(fields.excerpt) || content.slice(0, 180),
          excerptEn: parseFirestoreString(fields.excerptEn) || '',
          content,
          imageUrl: parseFirestoreString(fields.imageUrl) || pickArticleCoverImage('', title),
          readMinutes: Math.max(1, Math.min(60, parseFirestoreNumber(fields.readMinutes) || 5)),
          publishedDate: parseFirestoreString(fields.publishedDate) || getVietnamClock().displayDate,
          createdAt: parseFirestoreTimestamp(fields.createdAt),
        };
      })
      .filter((item): item is VisaArticle => item !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function getMergedArticles(): Promise<{
  articles: VisaArticle[];
  lastRunDateVn: string | null;
  autoGeneratedCount: number;
}> {
  const store = readAutoArticlesStore();
  const firestoreArticles = await fetchPublicFirestoreArticles();
  const merged = mergeAndSortArticles(
    DEFAULT_ARTICLES,
    firestoreArticles,
    store.articles
  );
  return {
    articles: merged,
    lastRunDateVn: store.lastRunDateVn,
    autoGeneratedCount: store.articles.length,
  };
}

export interface GenerateArticleResult {
  created: boolean;
  skippedReason?: string;
  article?: VisaArticle;
  lastRunDateVn: string | null;
  totalArticles: number;
  githubSynced?: boolean;
  githubMessage?: string;
}

interface GeneratedArticleDraft {
  title: string;
  titleEn: string;
  category: string;
  excerpt: string;
  excerptEn: string;
  content: string;
  readMinutes: number;
  slugHint: string;
}

interface GeminiCallOptions {
  contents: string;
  config?: {
    tools?: Array<{ googleSearch: Record<string, never> }>;
    thinkingConfig?: { thinkingLevel: ThinkingLevel };
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
  };
}

function isTransientGeminiError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : JSON.stringify(error ?? '');
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  params: GeminiCallOptions
) {
  const attempts: Array<{ model: string; waitMs: number; stripThinking?: boolean }> = [
    { model: 'gemini-4-hydrogen', waitMs: 1500 },
    { model: 'gemini-4-hydrogen', waitMs: 3000 },
    { model: 'gemini-3.1-flash-lite', waitMs: 1500, stripThinking: true },
    { model: 'gemini-3.1-flash-lite', waitMs: 0, stripThinking: true },
  ];

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    const nextConfig = attempt.stripThinking && params.config
      ? (() => {
          const { thinkingConfig: _omit, ...rest } = params.config;
          return rest;
        })()
      : params.config;

    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: nextConfig,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientGeminiError(err) || i === attempts.length - 1) {
        throw err;
      }
      await delayMs(attempt.waitMs);
    }
  }
  throw lastError;
}

export async function generateDailySeoArticle(
  getGeminiClient: () => GoogleGenAI | null,
  options: { force?: boolean; reason?: string } = {}
): Promise<GenerateArticleResult> {
  if (generationInFlight) {
    return generationInFlight;
  }

  const run = async (): Promise<GenerateArticleResult> => {
    const vnClock = getVietnamClock();
    const store = readAutoArticlesStore();

    if (!options.force && store.lastRunDateVn === vnClock.dateKey) {
      const merged = await getMergedArticles();
      return {
        created: false,
        skippedReason: `Đã xuất bản bài tự động cho ngày ${vnClock.displayDate}.`,
        lastRunDateVn: store.lastRunDateVn,
        totalArticles: merged.articles.length,
      };
    }

    const ai = getGeminiClient();
    if (!ai) {
      const merged = await getMergedArticles();
      return {
        created: false,
        skippedReason: 'GEMINI_API_KEY chưa được cấu hình trong Settings > Secrets.',
        lastRunDateVn: store.lastRunDateVn,
        totalArticles: merged.articles.length,
      };
    }

    const existingMerged = await getMergedArticles();
    const existingListSummary = existingMerged.articles
      .slice(0, 40)
      .map((a) => `- ${a.title} (${a.id})`)
      .join('\n');

    // Step 1: Discover fresh visa news/topics from live Google News RSS feeds (zero extra API quota)
    const rssUrls = [
      'https://news.google.com/rss/search?q=xin+visa+OR+visa+M%E1%BB%B9+OR+visa+Schengen+OR+visa+%C3%9Ac+OR+visa+Canada&hl=vi&gl=VN&ceid=VN:vi',
      'https://news.google.com/rss/search?q=Schengen+visa+OR+US+B1+B2+visa+OR+Australia+subclass+600+OR+UK+visitor+visa+Vietnam&hl=en&gl=US&ceid=US:en',
    ];

    const collectedNews: RssNewsItem[] = [];
    for (const rssUrl of rssUrls) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(rssUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'GlobalVisa-SEO-Crawler/1.0' },
        });
        if (res.ok) {
          const xml = await res.text();
          collectedNews.push(...parseRssFeedItems(xml, 10));
        }
      } catch {
        // Continue to next feed or fallback
      } finally {
        clearTimeout(timer);
      }
    }

    let researchBrief = '';
    if (collectedNews.length > 0) {
      const headlinesText = collectedNews
        .slice(0, 16)
        .map(
          (item, i) =>
            `${i + 1}. ${item.title}${item.source ? ` (${item.source})` : ''}${item.pubDate ? ` [${item.pubDate}]` : ''}${item.snippet ? ` — ${item.snippet}` : ''}`
        )
        .join('\n');

      const synthesisPrompt = `Hôm nay là ngày ${vnClock.displayDate} (giờ Việt Nam).
Dưới đây là các tin tức visa mới nhất thu thập trực tiếp từ Google News hôm nay:
${headlinesText}

Danh sách các bài viết đã có trên website (KHÔNG chọn lại chủ đề trùng lặp):
${existingListSummary}

Hãy chọn ĐÚNG 1 chủ đề mới, thiết thực nhất cho công dân mang hộ chiếu Việt Nam thuộc 34 quốc gia GlobalVisa phục vụ (Mỹ, Canada, Úc, New Zealand, Anh, hoặc 29 nước Châu Âu Schengen), rồi tổng hợp ngắn gọn các điểm tin chính + góc nhìn tư vấn thực tế để làm dàn ý viết bài chuẩn SEO.`;

      const briefResponse = await callGeminiWithRetry(ai, {
        contents: synthesisPrompt,
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });
      researchBrief = (briefResponse.text ?? '').trim();
    }

    // Fallback to Gemini Google Search grounding if RSS feeds yielded nothing
    if (!researchBrief) {
      const groundingPrompt = `Hôm nay là ngày ${vnClock.displayDate} (giờ Việt Nam).
Hãy tìm kiếm trên mạng các tin tức mới nhất, thay đổi quy định lãnh sự, hoặc chủ đề tư vấn visa đang được người Việt quan tâm liên quan đến 34 quốc gia GlobalVisa hỗ trợ (Mỹ, Canada, Úc, New Zealand, Anh, 29 nước Schengen).
Không trùng các bài đã có:
${existingListSummary}
Chọn ĐÚNG 1 chủ đề mới và tóm tắt dữ kiện chính.`;

      const researchResponse = await callGeminiWithRetry(ai, {
        contents: groundingPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });
      researchBrief = (researchResponse.text ?? '').trim();
    }

    if (!researchBrief) {
      throw new Error('Không thu thập được dữ liệu chủ đề mới từ nguồn tin.');
    }

    // Step 2: Synthesize 100% original, SEO-compliant Vietnamese & English article JSON
    const writingPrompt = `Dựa trên ghi chú nghiên cứu thị trường visa ngày ${vnClock.displayDate} dưới đây, hãy biên tập một bài viết cẩm nang CHUẨN SEO hoàn toàn mới (viết lại sáng tạo bằng văn phong chuyên gia tư vấn visa, TUYỆT ĐỐI KHÔNG sao chép nguyên văn nguồn tin):

--- DỮ KIỆN NGHIÊN CỨU ---
${researchBrief}
--- HẾT DỮ KIỆN ---

Yêu cầu bắt buộc đối với bài viết:
1. Nhắm trực tiếp vào khách hàng mang hộ chiếu Việt Nam có nhu cầu du lịch, công tác hoặc thăm thân tại 1 trong 34 quốc gia GlobalVisa phục vụ.
2. Nếu nhắc đến chi phí dịch vụ trọn gói của GlobalVisa, chỉ sử dụng đúng bảng giá niêm yết VNĐ: Mỹ 8.000.000 ₫, Canada 8.000.000 ₫, Úc 7.000.000 ₫, New Zealand 11.000.000 ₫, Anh 11.000.000 ₫, 29 nước Schengen 7.000.000 ₫; đồng thời nhắc khéo ưu đãi giảm 5% khi đăng ký tư vấn.
3. Cấu trúc trường \`content\` bằng Markdown chuẩn SEO (1.200–1.700 từ, dưới 18.000 ký tự):
   - Mở bài ngắn gọn đi thẳng vào vấn đề người đọc quan tâm.
   - 3–4 mục \`## \` (H2) và các tiểu mục \`### \` (H3) chứa từ khóa tự nhiên.
   - Danh sách checklist gạch đầu dòng \`- \` dễ đọc.
   - Ít nhất 1 khối trích dẫn \`> \` chia sẻ mẹo thực chiến từ chuyên viên.
   - Mục \`## Câu hỏi thường gặp (FAQ)\` gồm 3 câu hỏi-đáp ngắn.
   - Kết bài có lời kêu gọi hành động tư vấn hồ sơ tại GlobalVisa.
4. \`category\` phải là một trong các nhóm sau:
   - "Visa Mỹ & Canada"
   - "Visa Úc & New Zealand"
   - "Visa Anh Quốc"
   - "29 nước Châu Âu Schengen"
   - "Cẩm nang phỏng vấn & Hồ sơ"
5. \`title\` dài khoảng 50–80 ký tự chuẩn SEO; \`excerpt\` dài 130–200 ký tự để làm meta description.`;

    const articleResponse = await callGeminiWithRetry(ai, {
      contents: writingPrompt,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            titleEn: { type: Type.STRING },
            category: { type: Type.STRING },
            excerpt: { type: Type.STRING },
            excerptEn: { type: Type.STRING },
            content: { type: Type.STRING },
            readMinutes: { type: Type.INTEGER },
            slugHint: { type: Type.STRING },
          },
          required: [
            'title',
            'titleEn',
            'category',
            'excerpt',
            'excerptEn',
            'content',
            'readMinutes',
            'slugHint',
          ],
        },
      },
    });

    const draft = JSON.parse((articleResponse.text ?? '{}').trim()) as Partial<GeneratedArticleDraft>;
    const cleanTitle = (draft.title || '').trim().slice(0, 175);
    const cleanContent = (draft.content || '').trim().slice(0, 24000);
    const cleanExcerpt = (draft.excerpt || cleanContent.slice(0, 180)).trim().slice(0, 380);

    if (cleanTitle.length < 5 || cleanContent.length < 100) {
      throw new Error('Nội dung bài viết AI tạo ra chưa đạt chuẩn độ dài tối thiểu.');
    }

    const existingIds = existingMerged.articles.map((a) => a.id);
    const slug = ensureUniqueSlug(draft.slugHint || cleanTitle, existingIds);
    const cleanCategory = (draft.category || 'Cẩm nang phỏng vấn & Hồ sơ').trim().slice(0, 58);

    const newArticle: VisaArticle = {
      id: slug,
      title: cleanTitle,
      titleEn: (draft.titleEn || cleanTitle).trim().slice(0, 175),
      category: cleanCategory,
      excerpt: cleanExcerpt,
      excerptEn: (draft.excerptEn || cleanExcerpt).trim().slice(0, 380),
      content: cleanContent,
      imageUrl: pickArticleCoverImage(cleanCategory, `${cleanTitle} ${cleanContent.slice(0, 300)}`),
      readMinutes: Math.max(3, Math.min(15, Number(draft.readMinutes) || 6)),
      publishedDate: vnClock.displayDate,
      createdAt: new Date().toISOString(),
    };

    const nextStore: AutoArticlesStore = {
      lastRunDateVn: vnClock.dateKey,
      articles: [newArticle, ...store.articles],
    };
    writeAutoArticlesStore(nextStore);

    const ghResult = await syncAutoArticlesToGitHub(
      JSON.stringify(nextStore, null, 2),
      newArticle.id
    );
    if (ghResult.pushed) {
      console.log(
        `[DailySEO] Synced "${newArticle.id}" to GitHub branch "${ghResult.branch}" (Cloudflare Pages rebuild triggered).`
      );
    }

    const updatedMerged = await getMergedArticles();
    console.log(
      `[DailySEO] Auto-published article "${newArticle.id}" (${options.reason || 'manual'}) on ${vnClock.displayDate}`
    );

    return {
      created: true,
      article: newArticle,
      lastRunDateVn: nextStore.lastRunDateVn,
      totalArticles: updatedMerged.articles.length,
      githubSynced: ghResult.pushed,
      githubMessage: ghResult.pushed
        ? `Đã tự động đẩy bài lên GitHub (${ghResult.branch}) để Cloudflare Pages cập nhật.`
        : ghResult.skippedReason,
    };
  };

  generationInFlight = run().finally(() => {
    generationInFlight = null;
  });

  return generationInFlight;
}

export function startDailyArticleScheduler(
  getGeminiClient: () => GoogleGenAI | null
): () => void {
  const checkAndRun = async () => {
    try {
      const store = readAutoArticlesStore();
      if (!shouldRunDailySchedule(store.lastRunDateVn, new Date(), 7)) {
        return;
      }
      if (!getGeminiClient()) {
        return;
      }
      await generateDailySeoArticle(getGeminiClient, {
        force: false,
        reason: 'daily-07am-utc7',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown scheduler error';
      console.error('[DailySEO] Scheduler run failed:', msg);
    }
  };

  // Initial check shortly after boot (catches up if started >= 07:00 AM UTC+7 and today hasn't run yet)
  const initialTimer = setTimeout(() => {
    void checkAndRun();
  }, 15_000);

  // Check every 60 seconds so it triggers promptly at 07:00 AM Vietnam time
  const interval = setInterval(() => {
    void checkAndRun();
  }, 60_000);

  return () => {
    clearTimeout(initialTimer);
    clearInterval(interval);
  };
}
