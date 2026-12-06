import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {BUNDLED_AUTO_ARTICLES, DEFAULT_ARTICLES} from './src/data/visaCatalog';
import {
  buildRobotsTxt,
  buildSitemapXml,
  mergeAndSortArticles,
  sanitizeOriginUrl,
} from './src/utils/seoArticles';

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
              BUNDLED_AUTO_ARTICLES,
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
