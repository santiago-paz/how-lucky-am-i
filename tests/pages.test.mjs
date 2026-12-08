// Run with: npm test
// Checks what search engines and link previews read: the words written into the HTML, the address of each
// language, the structured data, robots.txt and the sitemap. The same for the page about each country and the list
// of them.

import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import { buildAll, stale, ORIGIN, PAGES, COUNTRY_LANGS, countryPath, countryFile, indexPath, indexFile } from '../scripts/build-pages.mjs';
import { IN_TEXT } from '../scripts/lib/country-copy.mjs';

const out = buildAll();
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim();
const one = (html, re, what) => { const m = html.match(re); assert.ok(m, `missing ${what}`); return m[1]; };
const DASHES = new RegExp('[' + String.fromCharCode(0x2010) + '-' + String.fromCharCode(0x2015) + String.fromCharCode(0x2212) + ']');

// the site's data, for the list of countries and their names
const DATA = (() => {
  const sb = { HLIA: {} };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(readFileSync(new URL('../assets/js/data/world.js', import.meta.url), 'utf8'), sb);
  return sb.HLIA.DATA;
})();
// copied into this realm, so arrays made from it compare equal to the test's own
const COUNTRIES = [...DATA.countries];
const LANGS = Object.keys(COUNTRY_LANGS);
const nameIn = (c, lang) => (lang === 'es' ? c.es || c.n : c.n);
// the name as a sentence uses it: "the Netherlands", "la República Democrática del Congo"
const inText = (c, lang) => IN_TEXT[lang][c.id] || nameIn(c, lang);
// a site address as a page at `self` links to it
const upFrom = (self) => (path) => '../'.repeat(self.split('/').length - 2) + path.replace(/^\//, '');

// Every place a page links to or loads, resolved from the page's own address: a file on disk or a page the build makes.
const onDisk = new Map();
const exists = (target) => {
  if (target in out) return true;
  if (!onDisk.has(target)) onDisk.set(target, existsSync(new URL('../' + target, import.meta.url)));
  return onDisk.get(target);
};
const refs = (html) => [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !r.includes(':') && !r.startsWith('#'));
const missing = (file, html) => refs(html).filter((r) => {
  const path = decodeURIComponent(new URL(r, 'https://site/' + file).pathname.slice(1));
  return !exists(path === '' || path.endsWith('/') ? path + 'index.html' : path);
});
const visible = (html) => text(html.slice(html.indexOf('<body')));
const GAPS = /\bundefined\b|\bNaN\b|\bnull\b|Infinity|\{[a-z]+\}/;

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

  test(`${p.file}: every file it loads and every page it links to exists`, () => {
    assert.ok(refs(html).length > 20);
    assert.deepEqual(missing(p.file, html), []);
    assert.ok(html.includes(`<a href="${indexPath(lang)}">`), 'the footer links to the list of countries');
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
  const groups = [Object.values(PAGES).map((p) => p.path), LANGS.map(indexPath), ...COUNTRIES.map((c) => LANGS.map((l) => countryPath(c, l)))];
  for (const path of groups.flat()) assert.ok(xml.includes(`<loc>${ORIGIN + path}</loc>`), `the sitemap lists ${path}`);
  assert.equal((xml.match(/<url>/g) || []).length, groups.flat().length);
  assert.equal((xml.match(/hreflang="x-default"/g) || []).length, groups.flat().length);
  // every page of a group names each language of the group, so a country page points to itself in the other language
  for (const g of groups) {
    g.forEach((path, i) => {
      const alt = `hreflang="${LANGS[i]}" href="${ORIGIN + path}"`;
      assert.equal(xml.split(alt).length - 1, g.length, `each page of the group names ${path}`);
    });
  }
});

// ---------- one page per country, in each language, and the list of them ----------
// Each test reads every country's page in one language, and names the file that fails.

for (const lang of LANGS) {
  const pages = COUNTRIES.map((c) => {
    const self = countryPath(c, lang), file = countryFile(c, lang);
    return { c, file, html: out[file] || '', url: ORIGIN + self, name: nameIn(c, lang), said: inText(c, lang), up: upFrom(self) };
  });

  test(`${lang}: every country has a page in this language, with a title and description that fit`, () => {
    const descs = new Set();
    for (const { c, file, html, name, said } of pages) {
      assert.ok(html, `${file} was not built`);
      assert.match(countryPath(c, lang), /^\/[a-z/]+\/[a-z0-9]+(-[a-z0-9]+)*\/$/, `${file} has a plain address`);
      assert.match(html, new RegExp(`<html lang="${lang}">`), file);
      assert.ok(text(one(html, /<h1 id="cp-title">([^<]+)<\/h1>/, 'the heading')).includes(said), `${file}: the heading names the country`);
      const title = text(one(html, /<title>([^<]+)<\/title>/, 'the title'));
      const desc = text(one(html, /<meta name="description" content="([^"]+)">/, 'the description'));
      assert.ok(title.startsWith(name), `${file}: the title starts with ${name}`);
      assert.ok(title.length >= 30 && title.length <= 60, `${file}: title is ${title.length} characters`);
      assert.ok(desc.length >= 110 && desc.length <= 160, `${file}: description is ${desc.length} characters`);
      assert.ok(desc.includes(said), `${file}: the description names the country`);
      assert.doesNotMatch(title + desc, DASHES, `${file}: a typographic dash (the plain hyphen is the only dash in this copy)`);
      // the figure the description promises is on the page
      const median = desc.match(/(?:US\$ |\$)[\d.,]+/)[0];
      assert.ok(visible(html).includes(median), `${file} shows ${median}`);
      descs.add(desc);
    }
    assert.equal(new Set(pages.map((x) => x.file)).size, pages.length, 'two countries share an address');
    assert.equal(descs.size, pages.length, 'two countries share a description');
  });

  test(`${lang}: canonical, hreflang and the language switch point to the same country`, () => {
    for (const { c, file, html, url, up } of pages) {
      assert.equal(one(html, /<link rel="canonical" href="([^"]+)">/, 'canonical'), url, file);
      assert.equal(one(html, /<meta property="og:url" content="([^"]+)">/, 'og:url'), url, file);
      for (const l of LANGS) {
        assert.ok(html.includes(`<link rel="alternate" hreflang="${l}" href="${ORIGIN + countryPath(c, l)}">`), `${file}: hreflang ${l}`);
        assert.match(html, new RegExp(`<a href="${up(countryPath(c, l))}" hreflang="${l}"[^>]*translate="no"`), `${file}: a plain link to the ${l} page`);
      }
      assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${ORIGIN + countryPath(c, 'en')}">`), `${file}: hreflang x-default`);
      assert.match(html, new RegExp(`<a href="${up(countryPath(c, lang))}" hreflang="${lang}"[^>]*aria-current="page"`), `${file}: the switch marks this language`);
      assert.match(one(html, /<meta property="og:image" content="([^"]+)">/, 'og:image'), /^https:\/\/www\.howluckyami\.app\/assets\/og\/og-image(-es)?\.jpg$/, file);
    }
  });

  test(`${lang}: the structured data is valid JSON and describes the country`, () => {
    for (const { c, file, html, url, name } of pages) {
      const data = JSON.parse(one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/, 'structured data'));
      assert.deepEqual(data['@graph'].map((n) => n['@type']).slice(0, 2), ['WebPage', 'BreadcrumbList'], file);
      const pg = data['@graph'][0];
      assert.equal(pg.url, url, file);
      assert.equal(pg.inLanguage, lang, file);
      assert.deepEqual(pg.about, { '@type': 'Country', name, identifier: c.id }, file);
      assert.ok(pg.isBasedOn.length >= 5 && pg.isBasedOn.every((s) => /^https:\/\//.test(s.url) && s.name && s.creator.name), `${file}: the sources`);
      // the site, the list of countries, this country
      assert.deepEqual(data['@graph'][1].itemListElement.map((x) => x.item), [ORIGIN + COUNTRY_LANGS[lang].home, ORIGIN + indexPath(lang), url], `${file}: the breadcrumbs`);
    }
  });

  test(`${lang}: the button opens the questions with the country picked`, () => {
    for (const { c, file, html, up } of pages) {
      const hrefs = [...html.matchAll(/<a class="[^"]*cp-go[^"]*" href="([^"]+)"/g)].map((m) => m[1]);
      assert.ok(hrefs.length >= 1, `${file}: a link into the questions`);
      for (const h of hrefs) assert.equal(h, up(COUNTRY_LANGS[lang].home) + `?country=${c.id}#/wizard`, file);
    }
  });

  test(`${lang}: the pages work without scripts, show real figures, and every link and file exists`, () => {
    for (const { file, html, up } of pages) {
      assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]), [' type="application/ld+json"'], `${file}: no script but the structured data`);
      assert.doesNotMatch(visible(html), GAPS, `${file}: a figure or a word is missing`);
      assert.doesNotMatch(visible(html), DASHES, `${file}: a typographic dash`);
      assert.deepEqual(missing(file, html), [], `${file}: links to or loads something that is not there`);
      // from the countries close by income, and from the footer
      assert.equal(html.split(`<a href="${up(indexPath(lang))}">`).length - 1, 2, `${file}: two links to the list of countries`);
    }
  });

  test(`${lang}: each country page says something of its own`, () => {
    // the facts about income, with the country's name taken out: no two countries share them
    const facts = pages.map(({ html, name }) => text(one(html, /<ul class="cp-facts"[^>]*>([\s\S]*?)<\/ul>/, 'the income facts')).split(name).join(''));
    assert.equal(new Set(facts).size, facts.length);
  });

  const list = indexFile(lang);
  test(`${list}: every country, in the order of the alphabet, each linked to its page`, () => {
    const html = out[list];
    assert.ok(html, `${list} was not built`);
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    const rows = [...html.matchAll(/<tr><th scope="row"><a href="([^"]+)">([^<]+)<\/a><\/th>/g)].map((m) => [m[1], text(m[2])]);
    const up = upFrom(indexPath(lang));
    const byName = new Intl.Collator(lang);
    assert.deepEqual(rows, pages.map(({ c, name }) => [up(countryPath(c, lang)), name]).sort((a, b) => byName.compare(a[1], b[1])));
  });

  test(`${list}: a title and description that fit, canonical, hreflang and structured data`, () => {
    const html = out[list];
    const url = ORIGIN + indexPath(lang);
    const title = text(one(html, /<title>([^<]+)<\/title>/, 'the title'));
    const desc = text(one(html, /<meta name="description" content="([^"]+)">/, 'the description'));
    assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length} characters`);
    assert.ok(desc.length >= 110 && desc.length <= 160, `description is ${desc.length} characters`);
    assert.doesNotMatch(title + desc, DASHES, 'a typographic dash');
    assert.equal(one(html, /<link rel="canonical" href="([^"]+)">/, 'canonical'), url);
    for (const l of LANGS) assert.ok(html.includes(`<link rel="alternate" hreflang="${l}" href="${ORIGIN + indexPath(l)}">`), `hreflang ${l}`);
    assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${ORIGIN + indexPath('en')}">`), 'hreflang x-default');
    const data = JSON.parse(one(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/, 'structured data'));
    assert.deepEqual(data['@graph'].map((n) => n['@type']).slice(0, 2), ['CollectionPage', 'BreadcrumbList']);
    assert.equal(data['@graph'][0].url, url);
    assert.deepEqual(data['@graph'][1].itemListElement.map((x) => x.item), [ORIGIN + COUNTRY_LANGS[lang].home, url]);
  });

  test(`${list}: works without scripts, shows real figures, and every link and file exists`, () => {
    const html = out[list];
    assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]), [' type="application/ld+json"'], 'no script but the structured data');
    assert.doesNotMatch(visible(html), GAPS, 'a figure or a word is missing');
    assert.doesNotMatch(visible(html), DASHES, 'a typographic dash');
    assert.deepEqual(missing(list, html), []);
    assert.ok(html.includes(`href="${upFrom(indexPath(lang))(COUNTRY_LANGS[lang].home)}#/wizard"`), 'a link into the questions');
  });
}

test('a shorter list of countries builds only their pages, and the list names only them', () => {
  const some = buildAll(['ARG', 'JPN']);
  for (const lang of LANGS) {
    const files = Object.keys(some).filter((f) => f.startsWith(COUNTRY_LANGS[lang].dir + '/'));
    assert.deepEqual(files.sort(), [indexFile(lang), ...['ARG', 'JPN'].map((id) => countryFile(COUNTRIES.find((c) => c.id === id), lang))].sort());
    assert.equal((some[indexFile(lang)].match(/<tr><th scope="row">/g) || []).length, 2);
  }
});
