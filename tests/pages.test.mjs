// Run with: npm test
// Checks what search engines and link previews read: the words written into the HTML, the address of each
// language, the structured data, robots.txt and the sitemap.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildAll, stale, ORIGIN, PAGES } from '../scripts/build-pages.mjs';

const out = buildAll();
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const one = (html, re, what) => { const m = html.match(re); assert.ok(m, `missing ${what}`); return m[1]; };

test('the pages, robots.txt and the sitemap on disk match the scripts (run npm run build:pages)', () => {
  assert.deepEqual(stale(out), []);
});

for (const [lang, p] of Object.entries(PAGES)) {
  const html = out[p.file];
  const url = ORIGIN + p.path;

  test(`${p.file}: the heading, the intro and the method are in the HTML`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.ok(text(one(html, /<h1 id="intro-title"[^>]*>([^<]+)<\/h1>/, 'the heading')).length > 20, 'the heading is empty');
    assert.ok(text(one(html, /data-i18n="intro.lede">([^<]+)</, 'the intro')).length > 40, 'the intro is empty');
    const method = one(html, /<!-- build:method -->([\s\S]*?)<!-- \/build:method -->/, 'the method section');
    assert.ok((method.match(/<h3>/g) || []).length >= 10, 'the method section has too few parts');
    assert.ok((method.match(/<li class="src">/g) || []).length >= 30, 'the source list is short');
    assert.ok(text(one(html, /<!-- build:foot -->([\s\S]*?)<!-- \/build:foot -->/, 'the footer')).length > 40);
  });

  test(`${p.file}: the title and description fit in a search result`, () => {
    const title = text(one(html, /<title>([^<]+)<\/title>/, 'the title'));
    const desc = one(html, /<meta name="description" content="([^"]+)">/, 'the description');
    assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length} characters`);
    assert.ok(desc.length >= 110 && desc.length <= 160, `description is ${desc.length} characters`);
    const dashes = new RegExp("[" + String.fromCharCode(0x2010) + "-" + String.fromCharCode(0x2015) + String.fromCharCode(0x2212) + "]");
    assert.doesNotMatch(title + desc, dashes, "a typographic dash (the plain hyphen is the only dash in this copy)");
  });

  test(`${p.file}: canonical, hreflang and link preview name this page`, () => {
    assert.equal(one(html, /<link rel="canonical" href="([^"]+)">/, 'canonical'), url);
    assert.equal(one(html, /<meta property="og:url" content="([^"]+)">/, 'og:url'), url);
    for (const [l, q] of Object.entries(PAGES)) assert.ok(html.includes(`<link rel="alternate" hreflang="${l}" href="${ORIGIN + q.path}">`), `hreflang ${l}`);
    assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}/">`), 'hreflang x-default');
    assert.match(one(html, /<meta property="og:image" content="([^"]+)">/, 'og:image'), /^https:\/\/www\.howluckyami\.app\/assets\/og\/og-image(-es)?\.jpg$/);
    assert.match(html, /<a href="\/es\/" hreflang="es"[^>]*\sdata-lang="es"/, 'a plain link to the Spanish page');
    assert.match(html, new RegExp(`<a [^>]*data-lang="${lang}"[^>]*aria-current="page"`), 'the switch marks this language');
    for (const l of Object.keys(PAGES)) assert.match(html, new RegExp(`<a [^>]*translate="no"[^>]*data-lang="${l}"`), `the ${l} label is left untranslated`);
    assert.match(html, /<meta name="google-site-verification" content="[\w-]+">/, 'the Search Console tag');
  });

  test(`${p.file}: the structured data is valid JSON and names this page`, () => {
    const data = JSON.parse(one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/, 'structured data'));
    const types = data['@graph'].map((n) => n['@type']);
    assert.deepEqual(types, ['WebSite', 'WebApplication', 'Person']);
    const app = data['@graph'][1];
    assert.equal(app.url, url);
    assert.equal(app.inLanguage, lang);
    assert.ok(app.isBasedOn.every((s) => /^https:\/\//.test(s.url) && s.name && s.creator.name));
  });

  test(`${p.file}: every file it loads exists`, () => {
    const depth = p.path.split('/').length - 2;
    const refs = [...html.matchAll(/\s(?:href|src)="([^"#:]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('/') && r !== './');
    assert.ok(refs.length > 20);
    for (const r of refs) {
      const file = r.replace(new RegExp(`^(\\.\\./){${depth}}`), '');
      assert.doesNotThrow(() => readFileSync(new URL('../' + file, import.meta.url)), `${p.file} loads ${r}, which is missing`);
    }
  });
}

test('only the English page sends Spanish readers to /es/', () => {
  assert.match(out['index.html'], /location\.replace\(/);
  assert.doesNotMatch(out['es/index.html'], /location\.replace\(/);
});

test('robots.txt lets every crawler in and names the sitemap', () => {
  assert.match(out['robots.txt'], /^User-agent: \*$/m);
  assert.doesNotMatch(out['robots.txt'], /^Disallow: \S/m);
  assert.match(out['robots.txt'], new RegExp(`^Sitemap: ${ORIGIN}/sitemap.xml$`, 'm'));
});

test('the sitemap lists each page with its alternates', () => {
  const xml = out['sitemap.xml'];
  for (const p of Object.values(PAGES)) assert.ok(xml.includes(`<loc>${ORIGIN + p.path}</loc>`));
  assert.equal((xml.match(/<url>/g) || []).length, Object.keys(PAGES).length);
  assert.equal((xml.match(/hreflang="x-default"/g) || []).length, Object.keys(PAGES).length);
});
