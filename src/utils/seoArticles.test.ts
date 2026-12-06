import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRobotsTxt,
  buildSitemapXml,
  ensureUniqueSlug,
  findRelatedProductIdForArticle,
  getVietnamClock,
  injectSeoMetaIntoHtml,
  isAuthorizedAdminEmail,
  mergeAndSortArticles,
  normalizeGithubBranch,
  parseAppPath,
  parseArticleContentBlocks,
  parseGithubRepoSlug,
  parseInlineBold,
  parseRssFeedItems,
  resolveAdminEmailInput,
  shouldRunDailySchedule,
  slugifyVietnamese,
} from './seoArticles';
import type { VisaArticle } from '../types/visa';

test('slugifyVietnamese produces valid URL slugs without diacritics', () => {
  assert.equal(
    slugifyVietnamese('Kinh nghiệm phỏng vấn Visa Mỹ B1/B2 đậu 99%!'),
    'kinh-nghiem-phong-van-visa-my-b1-b2-dau-99'
  );
  assert.equal(
    slugifyVietnamese('Định hướng xin Visa Đức & Pháp mùa cao điểm'),
    'dinh-huong-xin-visa-duc-phap-mua-cao-diem'
  );
});

test('ensureUniqueSlug appends numeric suffix when slug already exists', () => {
  const existing = ['visa-my-2026', 'visa-my-2026-2'];
  assert.equal(ensureUniqueSlug('Visa Mỹ 2026', existing), 'visa-my-2026-3');
  assert.equal(ensureUniqueSlug('Visa Úc 2026', existing), 'visa-uc-2026');
});

test('shouldRunDailySchedule enforces 07:00 AM Asia/Ho_Chi_Minh daily schedule', () => {
  // 2026-12-05T06:59:00+07:00 => 2026-12-04T23:59:00Z
  const beforeSeven = new Date('2026-12-04T23:59:00.000Z');
  assert.equal(getVietnamClock(beforeSeven).hour, 6);
  assert.equal(shouldRunDailySchedule('2026-12-04', beforeSeven, 7), false);

  // 2026-12-05T07:00:00+07:00 => 2026-12-05T00:00:00Z
  const atSeven = new Date('2026-12-05T00:00:00.000Z');
  assert.equal(getVietnamClock(atSeven).dateKey, '2026-12-05');
  assert.equal(getVietnamClock(atSeven).hour, 7);
  assert.equal(shouldRunDailySchedule('2026-12-04', atSeven, 7), true);

  // Already ran today => must not duplicate
  assert.equal(shouldRunDailySchedule('2026-12-05', atSeven, 7), false);
});

test('parseArticleContentBlocks and parseInlineBold safely parse Markdown-lite content', () => {
  const md = `## Mục tiêu hồ sơ\n\nChuẩn bị **DS-160** chuẩn xác.\n\n- Hộ chiếu còn hạn 6 tháng\n- Sao kê 3 tháng gần nhất\n\n> Lưu ý phỏng vấn ngắn gọn.`;
  const blocks = parseArticleContentBlocks(md);
  assert.equal(blocks.length, 4);
  assert.deepEqual(blocks[0], { type: 'h2', text: 'Mục tiêu hồ sơ' });
  assert.deepEqual(blocks[1], { type: 'p', text: 'Chuẩn bị **DS-160** chuẩn xác.' });
  assert.deepEqual(blocks[2], {
    type: 'ul',
    items: ['Hộ chiếu còn hạn 6 tháng', 'Sao kê 3 tháng gần nhất'],
  });
  assert.deepEqual(blocks[3], {
    type: 'quote',
    text: 'Lưu ý phỏng vấn ngắn gọn.',
  });

  assert.deepEqual(parseInlineBold('Chuẩn bị **DS-160** chuẩn xác.'), [
    { text: 'Chuẩn bị ', bold: false },
    { text: 'DS-160', bold: true },
    { text: ' chuẩn xác.', bold: false },
  ]);
});

test('parseAppPath resolves guides index, article slugs, and core pages', () => {
  assert.deepEqual(parseAppPath('/'), { page: 'home' });
  assert.deepEqual(parseAppPath('/cam-nang'), { page: 'guides' });
  assert.deepEqual(parseAppPath('/cam-nang/visa-my-2026/'), {
    page: 'article',
    articleSlug: 'visa-my-2026',
  });
  assert.deepEqual(parseAppPath('/admin'), { page: 'admin' });
});

test('mergeAndSortArticles sorts newest first and deduplicates by id', () => {
  const older: VisaArticle = {
    id: 'art-1',
    title: 'Bài cũ',
    titleEn: 'Old',
    category: 'Visa Mỹ & Canada',
    excerpt: 'Mô tả cũ',
    excerptEn: 'Old',
    content: 'Nội dung cũ đủ dài để hợp lệ.',
    readMinutes: 4,
    publishedDate: '10/03/2026',
  };
  const newer: VisaArticle = {
    id: 'art-2',
    title: 'Bài mới',
    titleEn: 'New',
    category: 'Visa Úc & New Zealand',
    excerpt: 'Mô tả mới',
    excerptEn: 'New',
    content: 'Nội dung mới đủ dài để hợp lệ.',
    readMinutes: 6,
    publishedDate: '05/12/2026',
  };
  const merged = mergeAndSortArticles([older], [newer, { ...older, title: 'Bài cũ đã cập nhật' }]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'art-2');
  assert.equal(merged[1].title, 'Bài cũ đã cập nhật');
});

test('buildSitemapXml & buildRobotsTxt escape XML and include article URLs', () => {
  const articles: VisaArticle[] = [
    {
      id: 'phong-van-visa-my-2026',
      title: 'Phỏng vấn Mỹ & Canada',
      titleEn: 'US Interview',
      category: 'Visa Mỹ & Canada',
      excerpt: 'Tóm tắt',
      excerptEn: 'Summary',
      content: 'Nội dung chi tiết hướng dẫn xin visa Mỹ.',
      readMinutes: 5,
      publishedDate: '05/12/2026',
    },
  ];
  const xml = buildSitemapXml('https://globalvisa.vn/', articles);
  assert.ok(xml.includes('<loc>https://globalvisa.vn/</loc>'));
  assert.ok(xml.includes('<loc>https://globalvisa.vn/cam-nang</loc>'));
  assert.ok(xml.includes('<loc>https://globalvisa.vn/cam-nang/phong-van-visa-my-2026</loc>'));
  assert.ok(xml.includes('<lastmod>2026-12-05</lastmod>'));

  const robots = buildRobotsTxt('https://globalvisa.vn');
  assert.ok(robots.includes('Disallow: /admin'));
  assert.ok(robots.includes('Sitemap: https://globalvisa.vn/sitemap.xml'));
});

test('injectSeoMetaIntoHtml updates tags safely and prevents script tag breakout', () => {
  const baseHtml = `<!doctype html><html><head><title>Default</title><meta name="description" content="Old" /><meta property="og:title" content="Old" /><meta property="og:description" content="Old" /><meta property="og:type" content="website" /><meta property="og:image" content="/old.png" /><meta name="twitter:title" content="Old" /><meta name="twitter:description" content="Old" /><meta name="twitter:image" content="/old.png" /></head><body><div id="root"></div></body></html>`;
  const result = injectSeoMetaIntoHtml(baseHtml, {
    title: 'Kinh nghiệm Visa Mỹ <2026>',
    description: 'Hướng dẫn chi tiết & tỷ lệ đậu cao',
    canonicalUrl: 'https://globalvisa.vn/cam-nang/visa-my',
    ogType: 'article',
    jsonLd: { '@type': 'Article', headline: '</script><script>alert(1)</script>' },
    noscriptText: 'Nội dung bài viết',
  });
  assert.ok(result.includes('<title>Kinh nghiệm Visa Mỹ &lt;2026&gt;</title>'));
  assert.ok(result.includes('<link rel="canonical" href="https://globalvisa.vn/cam-nang/visa-my" />'));
  assert.ok(!result.includes('</script><script>alert(1)</script>'));
  assert.ok(result.includes('\\u003c/script>'));
});

test('findRelatedProductIdForArticle maps article topic to matching visa package', () => {
  assert.equal(
    findRelatedProductIdForArticle({
      category: 'Visa Mỹ & Canada',
      title: 'Kinh nghiệm phỏng vấn Visa Mỹ B1/B2',
      content: 'DS-160 và lịch hẹn tại LSQ',
    }),
    'us-b1-b2'
  );
  assert.equal(
    findRelatedProductIdForArticle({
      category: 'Visa Mỹ & Canada',
      title: 'Visa Du Học Canada 2027 Giảm Chỉ Tiêu',
      content: 'IRCC và Study Permit tại Canada',
    }),
    'ca-visitor'
  );
  assert.equal(
    findRelatedProductIdForArticle({
      category: '29 nước Châu Âu Schengen',
      title: 'Xin visa Pháp du lịch tự túc',
      content: 'TLScontact',
    }),
    'fr-schengen'
  );
});

test('parseRssFeedItems extracts clean headlines and strips embedded HTML', () => {
  const xml = `<?xml version="1.0"?><rss><channel>
    <item>
      <title><![CDATA[Cập nhật thủ tục xin Visa Úc &amp; New Zealand 2026]]></title>
      <pubDate>Sat, 05 Dec 2026 06:00:00 GMT</pubDate>
      <source url="https://example.com">VnExpress</source>
      <description>&lt;a href="https://example.com"&gt;Xem chi tiết&lt;/a&gt; hồ sơ tài chính.</description>
    </item>
  </channel></rss>`;
  const items = parseRssFeedItems(xml, 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Cập nhật thủ tục xin Visa Úc & New Zealand 2026');
  assert.equal(items[0].source, 'VnExpress');
  assert.equal(items[0].snippet, 'Xem chi tiết hồ sơ tài chính.');
});

test('parseGithubRepoSlug & normalizeGithubBranch validate GitHub repository inputs safely', () => {
  assert.deepEqual(parseGithubRepoSlug('namduong0013/globalvisa-web'), {
    owner: 'namduong0013',
    repo: 'globalvisa-web',
  });
  assert.deepEqual(parseGithubRepoSlug('https://github.com/namduong0013/visa4567.git'), {
    owner: 'namduong0013',
    repo: 'visa4567',
  });
  assert.equal(parseGithubRepoSlug('../../etc/passwd'), null);
  assert.equal(parseGithubRepoSlug('invalid-slug'), null);

  assert.equal(normalizeGithubBranch('main'), 'main');
  assert.equal(normalizeGithubBranch('release/v1'), 'release/v1');
  assert.equal(normalizeGithubBranch('../bad'), 'main');
  assert.equal(normalizeGithubBranch(''), 'main');
});

test('resolveAdminEmailInput & isAuthorizedAdminEmail recognize both full admins cleanly', () => {
  const admins = ['duong.nam@m.tugo.com.vn', '2govisa@gmail.com'];
  assert.equal(
    resolveAdminEmailInput('namduong', 'duong.nam@m.tugo.com.vn'),
    'duong.nam@m.tugo.com.vn'
  );
  assert.equal(
    resolveAdminEmailInput('2govisa', 'duong.nam@m.tugo.com.vn'),
    '2govisa@gmail.com'
  );
  assert.equal(
    resolveAdminEmailInput('Duong.Nam@m.tugo.com.vn ', 'duong.nam@m.tugo.com.vn'),
    'duong.nam@m.tugo.com.vn'
  );
  assert.equal(resolveAdminEmailInput('otheruser', 'duong.nam@m.tugo.com.vn'), '');

  assert.equal(isAuthorizedAdminEmail('duong.nam@m.tugo.com.vn', admins), true);
  assert.equal(isAuthorizedAdminEmail('2GOVISA@gmail.com', admins), true);
  assert.equal(isAuthorizedAdminEmail('khach@gmail.com', admins), false);
  assert.equal(isAuthorizedAdminEmail(null, admins), false);
});

