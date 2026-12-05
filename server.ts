import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type Request } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createAdminAuthService } from './src/utils/adminAuth.ts';
import {
  generateDailySeoArticle,
  getMergedArticles,
  startDailyArticleScheduler,
} from './src/server/dailyArticleJob.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoMetaIntoHtml,
  parseAppPath,
  sanitizeOriginUrl,
  toIsoDateOnly,
  type SeoHtmlOptions,
} from './src/utils/seoArticles.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const adminAuth = createAdminAuthService(() => ({
  username: process.env.ADMIN_USERNAME,
  password: process.env.ADMIN_PASSWORD,
  sessionSecret: process.env.ADMIN_SESSION_SECRET,
}));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveRequestOrigin(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    return sanitizeOriginUrl(configured);
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = forwardedProto || req.protocol || 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  return sanitizeOriginUrl(`${proto}://${host}`);
}

function timingSafeMatchesSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

async function buildSeoOptionsForPath(
  pathname: string,
  originUrl: string
): Promise<SeoHtmlOptions | null> {
  const parsed = parseAppPath(pathname);
  if (parsed.page === 'article' && parsed.articleSlug) {
    const { articles } = await getMergedArticles();
    const article = articles.find((a) => a.id === parsed.articleSlug);
    if (article) {
      const canonicalUrl = `${originUrl}/cam-nang/${encodeURIComponent(article.id)}`;
      return {
        title: `${article.title} | GlobalVisa`,
        description: article.excerpt,
        canonicalUrl,
        ogType: 'article',
        imageUrl: article.imageUrl,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.excerpt,
          datePublished: toIsoDateOnly(article.publishedDate, article.createdAt),
          dateModified: toIsoDateOnly(article.publishedDate, article.createdAt),
          inLanguage: 'vi-VN',
          author: {
            '@type': 'Organization',
            name: 'GlobalVisa Vietnam',
          },
          publisher: {
            '@type': 'Organization',
            name: 'GlobalVisa Vietnam',
          },
          mainEntityOfPage: canonicalUrl,
        },
        noscriptText: article.content.slice(0, 600),
      };
    }
  }

  if (parsed.page === 'guides') {
    const canonicalUrl = `${originUrl}/cam-nang`;
    return {
      title: 'Cẩm nang Visa & Kinh nghiệm phỏng vấn 34 quốc gia | GlobalVisa',
      description:
        'Tổng hợp kinh nghiệm xin visa Mỹ, Úc, Canada, Anh, New Zealand và 29 nước Schengen cập nhật hàng ngày cho công dân Việt Nam.',
      canonicalUrl,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Cẩm nang Visa GlobalVisa',
        description:
          'Cập nhật tin tức lãnh sự, kinh nghiệm phỏng vấn và chuẩn bị hồ sơ visa 34 quốc gia.',
        url: canonicalUrl,
      },
    };
  }

  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return {
    title: 'GlobalVisa — Dịch Vụ Làm Visa Trọn Gói 34 Quốc Gia Uy Tín',
    description:
      'Dịch vụ làm visa Mỹ, Canada, Úc, Anh, New Zealand & 29 nước Schengen cho người Việt. Tỷ lệ đậu 99%, nhận tư vấn miễn phí và ưu đãi 5% ngay hôm nay.',
    canonicalUrl: `${originUrl}${cleanPath}`,
    ogType: 'website',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'globalvisa-api' });
  });

  app.get('/api/articles', async (_req, res) => {
    try {
      const data = await getMergedArticles();
      res.json({
        ...data,
        scheduleVn: '07:00 hàng ngày (UTC+7)',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi tải danh sách bài viết.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/cron/daily-article', async (req, res) => {
    try {
      const adminPayload = adminAuth.verifyAuthHeader(req.headers.authorization);
      const cronSecret = (process.env.CRON_SECRET || '').trim();
      const headerSecret =
        typeof req.headers['x-cron-secret'] === 'string'
          ? req.headers['x-cron-secret'].trim()
          : req.headers.authorization?.startsWith('Bearer ')
            ? req.headers.authorization.slice('Bearer '.length).trim()
            : '';

      const authorizedByCron =
        cronSecret.length >= 8 && timingSafeMatchesSecret(headerSecret, cronSecret);

      if (!adminPayload && !authorizedByCron) {
        return res.status(401).json({
          error: 'Yêu cầu xác thực Admin CRM hoặc CRON_SECRET để tạo bài viết SEO tự động.',
        });
      }

      const force = Boolean(req.body?.force);
      const result = await generateDailySeoArticle(getGeminiClient, {
        force,
        reason: adminPayload ? `admin:${adminPayload.sub}` : 'cron-endpoint',
      });

      if (!result.created && result.skippedReason && !getGeminiClient()) {
        return res.status(503).json({ error: result.skippedReason });
      }

      return res.json(result);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Không thể tạo bài viết SEO tự động.';
      console.error('Daily SEO article generation error:', msg);
      return res.status(500).json({ error: msg });
    }
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const originUrl = resolveRequestOrigin(req);
      const { articles } = await getMergedArticles();
      const xml = buildSitemapXml(originUrl, articles);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi tạo sitemap.xml.';
      res.status(500).type('text/plain').send(msg);
    }
  });

  app.get('/robots.txt', (req, res) => {
    const originUrl = resolveRequestOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(buildRobotsTxt(originUrl));
  });

  app.get('/api/admin/status', (_req, res) => {
    res.json(adminAuth.getStatus());
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = adminAuth.bootstrap(username, password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(201).json(result.data);
  });

  app.post('/api/admin/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = adminAuth.login(username, password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result.data);
  });

  app.get('/api/admin/me', (req, res) => {
    const payload = adminAuth.verifyAuthHeader(req.headers.authorization);
    if (!payload) {
      return res.status(401).json({ error: 'Chưa xác thực phiên Admin CRM.' });
    }
    return res.json({ authenticated: true, username: payload.sub });
  });

  app.post('/api/admin/logout', (req, res) => {
    adminAuth.revokeAuthHeader(req.headers.authorization);
    return res.json({ ok: true });
  });

  app.post('/api/ai/consult', async (req, res) => {
    try {
      const { message, destinationCountry, language } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi tư vấn.' });
      }
      if (message.length > 2000) {
        return res.status(400).json({ error: 'Nội dung câu hỏi quá dài (tối đa 2.000 ký tự).' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY chưa được cấu hình trong Settings > Secrets. Vui lòng thiết lập API key để dùng Trợ lý Tư vấn Chuyên sâu.',
        });
      }

      const langLabel = language === 'en' ? 'English' : 'Vietnamese';
      const destContext =
        typeof destinationCountry === 'string' && destinationCountry.trim()
          ? `Khách hàng đang quan tâm điểm đến: ${destinationCountry.trim()}.`
          : 'Khách hàng đang hỏi chung về dịch vụ visa cho công dân Việt Nam.';

      const systemInstruction = `Bạn là chuyên viên tư vấn visa cao cấp tại GlobalVisa (đơn vị dịch vụ tư vấn và xử lý hồ sơ tư nhân cho công dân mang hộ chiếu Việt Nam, KHÔNG phải Đại sứ quán hay cơ quan chính phủ).
Phạm vi dịch vụ cố định của GlobalVisa gồm đúng 34 điểm đến với giá trọn gói VNĐ:
- Mỹ (United States): 8.000.000 ₫ (Visa B1/B2 — Phỏng vấn Đại sứ quán/Lãnh sự quán)
- Canada: 8.000.000 ₫ (Visa du lịch/thăm thân — Nộp online & Lấy sinh trắc học)
- Úc (Australia): 7.000.000 ₫ (Visa Subclass 600 — Nộp online & Lấy sinh trắc học)
- New Zealand: 11.000.000 ₫ (Visitor Visa — Nộp hồ sơ online)
- Anh (United Kingdom): 11.000.000 ₫ (Standard Visitor Visa — Nộp online & Lấy sinh trắc học)
- 29 nước Châu Âu khối Schengen (Pháp, Đức, Ý, Tây Ban Nha, Hà Lan, Thụy Sĩ, Áo, Bỉ, Bồ Đào Nha, Hy Lạp, Đan Mạch, Thụy Điển, Na Uy, Phần Lan, Iceland, Cộng hòa Séc, Ba Lan, Hungary, Slovakia, Slovenia, Croatia, Estonia, Latvia, Lithuania, Luxembourg, Malta, Liechtenstein, Bulgaria, Romania): đồng giá 7.000.000 ₫/nước.
Gói xử lý bổ sung: Tiêu chuẩn (+0 ₫), Nhanh (+1.500.000 ₫), Khẩn cấp (+3.000.000 ₫).
${destContext}
Hãy trả lời bằng ${langLabel}, súc tích, thực tế, gạch đầu dòng rõ ràng về hồ sơ cá nhân, công việc, tài chính và lưu ý phỏng vấn/sinh trắc học.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: message.trim(),
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'Không nhận được phản hồi từ mô hình tư vấn.' });
      }
      return res.json({ reply });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi máy chủ AI.';
      console.error('AI consult error:', msg);
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/photo-check', async (req, res) => {
    try {
      const { imageBase64, mimeType, photoType, destinationCountry } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        return res.status(400).json({ error: 'Thiếu dữ liệu ảnh để kiểm tra.' });
      }
      if (imageBase64.length > 5_000_000) {
        return res.status(400).json({ error: 'Dung lượng ảnh quá lớn.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY chưa được cấu hình trong Settings > Secrets để chạy AI Photo Check.',
        });
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const docLabel =
        photoType === 'passport'
          ? 'trang thông tin hộ chiếu (Passport Bio Page)'
          : 'ảnh thẻ chân dung nộp hồ sơ visa (Portrait Photo)';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            {
              text: `Hãy kiểm tra chất lượng ảnh ${docLabel} cho hồ sơ xin visa ${destinationCountry || 'quốc tế'}. Đánh giá độ sắc nét, không bị chói lóa/mất góc, phông nền (với ảnh thẻ cần nền trắng/sáng, khuôn mặt nhìn thẳng), và đưa ra kết luận đạt hay cần chụp lại bằng tiếng Việt.`,
            },
          ],
        },
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: { type: Type.BOOLEAN },
              overallLabel: { type: Type.STRING },
              checks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    passed: { type: Type.BOOLEAN },
                    detail: { type: Type.STRING },
                  },
                },
              },
              recommendation: { type: Type.STRING },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi kiểm tra ảnh AI.';
      console.error('AI photo-check error:', msg);
      return res.status(500).json({ error: msg });
    }
  });

  const spaRoutes = ['/', '/visas', '/cam-nang', '/cam-nang/:slug', '/portal', '/admin'];

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(spaRoutes, async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const originUrl = resolveRequestOrigin(req);
        const seoOpts = await buildSeoOptionsForPath(req.path, originUrl);
        const finalHtml = seoOpts ? injectSeoMetaIntoHtml(transformed, seoOpts) : transformed;
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('/{*splat}', async (req, res) => {
        const htmlPath = path.join(distDir, 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf8');
        const originUrl = resolveRequestOrigin(req);
        const seoOpts = await buildSeoOptionsForPath(req.path, originUrl);
        const finalHtml = seoOpts ? injectSeoMetaIntoHtml(template, seoOpts) : template;
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml);
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GlobalVisa server running on http://0.0.0.0:${PORT}`);
    startDailyArticleScheduler(getGeminiClient);
  });
}

startServer();
