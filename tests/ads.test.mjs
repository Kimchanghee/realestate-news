import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

// 2026-12-13: AdSense is a config-gated toggle. src/data/monetization.json 의 adsenseClient 에
// 새 계정(withchcompany)의 ca-pub-… 값만 넣으면 계정 메타·로더·ads.txt가 함께 켜진다.
test('monetization.json carries an empty adsenseClient by default', () => {
  const m = JSON.parse(readFileSync('src/data/monetization.json', 'utf8'));
  assert.equal(typeof m.adsenseClient, 'string');
  assert.equal(m.adsenseClient, '');
});

test('layout renders AdSense only when adsenseClient is set', () => {
  const base = readFileSync('src/layouts/Base.astro', 'utf8');
  assert.match(base, /\{site\.adsenseClient && <meta name="google-adsense-account"/);
  assert.match(base, /\{site\.adsenseClient && \(\s*<script is:inline async src=\{`https:\/\/pagead2\.googlesyndication\.com/);
});

test('built pages carry no advertising loader or account meta while ads are off', () => {
  for (const page of ['dist/index.html', 'dist/privacy/index.html']) {
    if (!existsSync(page)) continue;
    const html = readFileSync(page, 'utf8');
    assert.ok(!html.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'), page);
    assert.ok(!html.includes('name="google-adsense-account"'), page);
  }
});

test('ads.txt is generated from the configured publisher id (empty while ads are off)', () => {
  assert.ok(!existsSync('public/ads.txt'), 'static ads.txt must not pin an old publisher id');
  const route = readFileSync('src/pages/ads.txt.ts', 'utf8');
  assert.match(route, /site\.adsenseClient/);
});
