import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {DEFAULT_ARTICLES} from './src/data/visaCatalog';
import type {VisaArticle} from './src/types/visa';
import {
  buildRobotsTxt,
  buildSitemapXml,
  mergeAndSortArticles,
  sanitizeOriginUrl,
} from './src/utils/seoArticles';

function readBundledAutoArticles(): VisaArticle[] {
  try {
    const storePath = path.resolve(__dirname, 'data/auto-articles.json');
    if (!fs.existsSync(storePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as {
      articles?: unknown;
    };
    return Array.isArray(parsed.articles) ? (parsed.articles as VisaArticle[]) : [];
  } catch {
    return [];
  }
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates static SEO assets for Cloudflare Pages
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            const siteOrigin = sanitizeOriginUrl(
              process.env.SITE_URL ||
                process.env.CF_PAGES_URL ||
                process.env.APP_URL ||
                'https://globalvisa.vn',
            );
            const allArticles = mergeAndSortArticles(
              DEFAULT_ARTICLES,
              readBundledAutoArticles(),
            );
            fs.writeFileSync(
              path.join(distDir, 'sitemap.xml'),
              buildSitemapXml(siteOrigin, allArticles),
              'utf8',
            );
            fs.writeFileSync(
              path.join(distDir, 'robots.txt'),
              buildRobotsTxt(siteOrigin),
              'utf8',
            );
            fs.writeFileSync(
              path.join(distDir, '_redirects'),
              '/* /index.html 200\n',
              'utf8',
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
