import test from 'node:test';
import assert from 'node:assert/strict';
import { SOCIAL_LINKS } from './socialLinks';

test('social links contain exact Facebook, TikTok, and YouTube URLs', () => {
  const byId = Object.fromEntries(SOCIAL_LINKS.map((item) => [item.id, item]));

  assert.equal(SOCIAL_LINKS.length, 3);
  assert.equal(byId.facebook?.href, 'https://www.facebook.com/namduong0013/');
  assert.equal(byId.tiktok?.href, 'https://www.tiktok.com/@namduong0013');
  assert.equal(byId.youtube?.href, 'https://www.youtube.com/@namduong013');
});

test('every social link has accessible labels in Vietnamese and English', () => {
  for (const item of SOCIAL_LINKS) {
    assert.ok(item.ariaLabelVi.trim().length > 0);
    assert.ok(item.ariaLabelEn.trim().length > 0);
    assert.ok(item.href.startsWith('https://'));
  }
});
