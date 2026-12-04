import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createAdminAuthService } from './src/utils/adminAuth.ts';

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'globalvisa-api' });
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

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GlobalVisa server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
