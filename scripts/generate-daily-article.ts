import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { generateDailySeoArticle } from '../src/server/dailyArticleJob.ts';

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.log('[DailySEO] GEMINI_API_KEY chưa được cấu hình, bỏ qua.');
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const force = process.argv.includes('--force');
  const result = await generateDailySeoArticle(() => ai, {
    force,
    reason: force ? 'cli-force' : 'daily-07am-utc7',
  });

  if (result.created && result.article) {
    console.log(`[DailySEO] Created: ${result.article.title} (/cam-nang/${result.article.id})`);
  } else {
    console.log(`[DailySEO] Skipped: ${result.skippedReason || 'Already published today'}`);
  }
}

main().catch((err) => {
  console.error('[DailySEO] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
