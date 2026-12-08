// Writes the page's words into the HTML: English in index.html and Spanish in es/index.html. It also writes one page
// per country in each language (scripts/lib/country-pages.mjs), robots.txt, sitemap.xml and site.webmanifest.
//
// The page draws its text with scripts. Search engines and link previews read the HTML first, and many of them never
// run the scripts. This script runs the page's own translations and its "Sources and method" code in Node and writes
// what they make into the HTML. When the page loads, the scripts put back the same words, so nothing moves, and the
// heading shows before the scripts arrive.
//
//   npm run build:pages             rewrite index.html in place and write the other files
//   npm run build:pages -- --check  change nothing, and fail if a file is out of date (npm test runs this check)
//
// index.html is the page to edit. es/index.html is made from it, so never edit that one by hand.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { countryPages } from './lib/country-pages.mjs';

export { COUNTRY_LANGS, countryPath, countryFile, indexPath, indexFile } from './lib/country-pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// The address that serves the page. The bare domain howluckyami.app sends visitors on to www, so every full address
// written here names www. If the site moves, change this, SITE in assets/js/share.js and "homepage" in package.json.
export const ORIGIN = 'https://www.howluckyami.app';
const NAME = 'How Lucky Am I?';

// One page per language. Search engines read hreflang to send each reader to their language, and x-default names the
// page for everyone else. A page without its own preview picture uses the English one.
export const PAGES = {
  en: { file: 'index.html', path: '/', ogLocale: 'en_US', ogImage: 'assets/og/og-image.jpg' },
  es: { file: 'es/index.html', path: '/es/', ogLocale: 'es_LA', ogImage: 'assets/og/og-image-es.jpg' },
};
const DEFAULT_LANG = 'en';

// The main sources, named in the structured data. "Sources and method" on the page lists all of them.
const MAIN_SOURCES = ['pip', 'wdi', 'wgi', 'wpp', 'ubs', 'uhc', 'hdr', 'ilo', 'jmp'];

// The scripts that make the words and the figures, in the order the page loads them.
const SCRIPTS = [
  'assets/js/data/world.js', 'assets/js/data/passports.js', 'assets/js/util.js', 'assets/js/i18n.js',
  'assets/js/i18n.en.js', 'assets/js/i18n.es.js', 'assets/js/i18n.results.en.js', 'assets/js/i18n.results.es.js',
  'assets/js/sources.js', 'assets/js/model.js', 'assets/js/ui.js', 'assets/js/method.js',
];

// ---------- a tiny stand-in for the DOM: enough for HLIA.util.el() ----------
class VText { constructor(s) { this.text = String(s); } }
class VNode {
  constructor(tag) { this.tag = tag; this.attrs = new Map(); this.kids = []; this.style = {}; this.dataset = {}; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  appendChild(n) { this.kids.push(n); return n; }
  addEventListener() {}
  set textContent(s) { this.kids = [new VText(s)]; }
  set innerHTML(s) { this.kids = [{ raw: String(s) }]; }
}
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
// a no-break space is written as &nbsp; so it can be seen in the file
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, '&nbsp;');
const escAttr = (s) => escText(s).replace(/"/g, '&quot;');
function html(n) {
  if (n instanceof VText) return escText(n.text);
  if (n.raw != null) return n.raw;
  const a = [...n.attrs].map(([k, v]) => (v === '' ? ' ' + k : ` ${k}="${escAttr(v)}"`)).join('');
  return VOID.has(n.tag) ? `<${n.tag}${a}>` : `<${n.tag}${a}>${n.kids.map(html).join('')}</${n.tag}>`;
}

// Runs the site's own scripts in a sandbox and hands back window.HLIA.
function loadSite() {
  const document = {
    createElement: (tag) => new VNode(tag),
    createElementNS: (ns, tag) => new VNode(tag),
    createTextNode: (s) => new VText(s),
    documentElement: { lang: '', dataset: {}, getAttribute: () => null, setAttribute() {} },
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener() {},
    body: new VNode('body'),
    title: '',
  };
  const sandbox = { document, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of SCRIPTS) vm.runInContext(readFileSync(join(ROOT, f), 'utf8'), sandbox, { filename: f });
  return sandbox.HLIA;
}

// Every word the page needs, in one language.
function words(H, lang) {
  H.i18n.setLang(lang, { silent: true });
  const t = (k, v) => {
    if (!H.i18n.has(k)) throw new Error(`No text for "${k}" in assets/js/i18n.*.js`);
    return H.i18n.t(k, v);
  };
  // newlines between the blocks keep the file readable; between blocks they draw nothing
  const blocks = (s) => s.replace(/<(div|ul|li|header)\b/g, '\n<$1');
  return {
    t,
    h1: t('intro.title', { pop: H.i18n.people(H.DATA.meta.pipPop) }),
    method: blocks(html(H.method.build())) + '\n',
    foot: '\n' + H.method.foot().map(html).join('\n') + '\n',
  };
}

const ogImage = (lang) => (existsSync(join(ROOT, PAGES[lang].ogImage)) ? PAGES[lang].ogImage : PAGES[DEFAULT_LANG].ogImage);

// What search engines read about the site: a website, the app on this page, and who made it.
function structuredData(H, lang, w) {
  const url = ORIGIN + PAGES[lang].path;
  const L = H.method.LINKS;
  const author = { '@id': ORIGIN + '/#author' };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': ORIGIN + '/#website', url: ORIGIN + '/', name: NAME, alternateName: 'howluckyami.app', inLanguage: Object.keys(PAGES), publisher: author },
      {
        '@type': 'WebApplication', '@id': url + '#app', name: NAME, url, description: w.t('meta.description'), inLanguage: lang,
        applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        image: ORIGIN + '/' + ogImage(lang), author, isPartOf: { '@id': ORIGIN + '/#website' },
        isBasedOn: MAIN_SOURCES.map((id) => {
          const s = H.SOURCES[id];
          return { '@type': 'CreativeWork', name: s.name, url: s.url, creator: { '@type': 'Organization', name: s.by } };
        }),
      },
      { '@type': 'Person', '@id': ORIGIN + '/#author', name: L.author, url: L.linkedin, sameAs: [L.linkedin, L.github] },
    ],
  };
}

// Sends a visitor who reads Spanish from / to /es/ before anything is drawn. Only the English page has it.
const REDIRECT = `<script>
    // A visitor who reads Spanish gets the Spanish page: their pick on the language switch first, then the browser's
    // language. Search engines read / in English, so they find both pages.
    (function () {
      var saved = null;
      try { saved = localStorage.getItem('hlia-lang'); } catch (e) { /* storage can be blocked */ }
      var nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
      if (saved === 'es' || (saved !== 'en' && /^es(-|$)/i.test(nav))) location.replace((location.protocol === 'file:' ? 'es/index.html' : 'es/') + location.search + location.hash);
    })();
  </script>`;

function head(H, lang, w) {
  const url = ORIGIN + PAGES[lang].path;
  const ld = JSON.stringify(structuredData(H, lang, w), null, 2).replace(/</g, '\\u003c').replace(/\n/g, '\n  ');
  const lines = [
    lang === DEFAULT_LANG ? REDIRECT : null,
    `<title>${escText(w.t('meta.title'))}</title>`,
    `<meta name="description" content="${escAttr(w.t('meta.description'))}">`,
    '<meta name="robots" content="max-image-preview:large">',
    `<link rel="canonical" href="${url}">`,
    ...Object.entries(PAGES).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN + p.path}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN + PAGES[DEFAULT_LANG].path}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:locale" content="${PAGES[lang].ogLocale}">`,
    ...Object.entries(PAGES).filter(([l]) => l !== lang).map(([, p]) => `<meta property="og:locale:alternate" content="${p.ogLocale}">`),
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${NAME}">`,
    `<meta property="og:description" content="${escAttr(w.t('meta.ogDescription'))}">`,
    `<meta property="og:image" content="${ORIGIN}/${ogImage(lang)}">`,
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${escAttr(w.t('meta.ogImageAlt'))}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">\n  ${ld}\n  </script>`,
  ].filter(Boolean);
  return '\n  ' + lines.join('\n  ') + '\n  ';
}

// ---------- small edits to the HTML ----------
// Sets (or, with null, removes) attributes on one opening tag. Values given here are plain text.
function setAttrs(tag, changes) {
  const m = /^<([a-zA-Z][\w-]*)([\s\S]*?)>$/.exec(tag);
  const attrs = [];
  m[2].replace(/\s+([^\s"'=<>/]+)(?:\s*=\s*"([^"]*)")?/g, (_, k, v) => { attrs.push([k, v == null ? null : v]); return ''; });
  for (const [k, v] of Object.entries(changes)) {
    const i = attrs.findIndex(([a]) => a === k);
    if (v === null) { if (i >= 0) attrs.splice(i, 1); } else if (i >= 0) attrs[i][1] = escAttr(v); else attrs.push([k, escAttr(v)]);
  }
  return '<' + m[1] + attrs.map(([k, v]) => (v == null ? ' ' + k : ` ${k}="${v}"`)).join('') + '>';
}
// Replaces what sits between <!-- build:name ... --> and <!-- /build:name -->.
function region(src, name, content) {
  const re = new RegExp(`(<!-- build:${name}\\b[\\s\\S]*?-->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(src)) throw new Error(`index.html has lost its <!-- build:${name} --> markers`);
  return src.replace(re, (m, open, close) => open + content + close);
}

function page(template, H, lang) {
  const w = words(H, lang);
  let s = template.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  s = region(s, 'head', head(H, lang, w));
  s = region(s, 'method', w.method);
  s = region(s, 'foot', w.foot);
  // the same attributes and words that i18n.apply() fills in when the page loads
  s = s.replace(/<[a-zA-Z][^>]*\sdata-i18n-attr="([^"]*)"[^>]*>/g, (tag, spec) => setAttrs(tag, Object.fromEntries(
    spec.split(';').map((pair) => pair.split(':').map((x) => x.trim())).filter(([a, k]) => a && k).map(([a, k]) => [a, w.t(k)]))));
  s = s.replace(/(<([a-zA-Z][\w-]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) => open + escText(w.t(key)) + close);
  s = s.replace(/(<h1 id="intro-title"[^>]*>)[^<]*(<\/h1>)/, (m, open, close) => open + escText(w.h1) + close);
  // the language switch marks the page's own language
  s = s.replace(/<a\b[^>]*\sdata-lang="(\w+)"[^>]*>/g, (tag, l) => setAttrs(tag, { 'aria-current': l === lang ? 'page' : null }));
  // a page one folder down reaches the site's files through ../
  const depth = PAGES[lang].path.split('/').length - 2;
  if (depth > 0) {
    const up = '../'.repeat(depth);
    s = s.replace(/(\s(?:href|src)=")(?!https?:|\/|#|data:|mailto:|\.\.?\/)([^"]*")/g, `$1${up}$2`);
    s = s.replace(/^<!doctype html>\n/i, (d) => d + '<!-- Made from index.html by scripts/build-pages.mjs (npm run build:pages). Do not edit this file by hand. -->\n');
  }
  return s;
}

// Each group is one page in every language, by language: the main page, then one group per country.
function sitemap(groups) {
  const urls = groups.flatMap((g) => {
    const alts = [...Object.entries(g), ['x-default', g[DEFAULT_LANG]]];
    const links = alts.map(([l, path]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${ORIGIN + path}"/>`).join('\n');
    return Object.values(g).map((path) => `  <url>\n    <loc>${ORIGIN + path}</loc>\n${links}\n  </url>`);
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

const robots = () => `# Every page is open to search engines. The sitemap lists every page in each language.
User-agent: *
Allow: /

Sitemap: ${ORIGIN}/sitemap.xml
`;

function manifest(H) {
  const w = words(H, DEFAULT_LANG);
  return JSON.stringify({
    name: NAME, short_name: 'How Lucky', description: w.t('meta.description'), lang: DEFAULT_LANG,
    start_url: '/', scope: '/', display: 'browser', background_color: '#070a1c', theme_color: '#070a1c',
    icons: [
      { src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2) + '\n';
}

// Every file this script makes, by path, with its contents. Every country in the data gets a page; a script can pass
// a shorter list to look at a few without the rest.
export function buildAll(only) {
  const H = loadSite();
  const template = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const out = {};
  for (const lang of Object.keys(PAGES)) out[PAGES[lang].file] = page(template, H, lang);
  // a country page's footer, with the link to the list of countries as seen from that page
  const foot = (l, countries) => { H.i18n.setLang(l, { silent: true }); return '\n' + H.method.foot(countries).map(html).join('\n') + '\n'; };
  const ids = only || H.model.countries.map((c) => c.id);
  const countries = countryPages(H, { ORIGIN, NAME, escText, escAttr, ogImage, foot }, ids);
  Object.assign(out, countries.files);
  out['sitemap.xml'] = sitemap([Object.fromEntries(Object.entries(PAGES).map(([l, p]) => [l, p.path])), ...countries.entries]);
  out['robots.txt'] = robots();
  out['site.webmanifest'] = manifest(H);
  return out;
}

// Files whose contents differ from what buildAll() makes.
export function stale(out = buildAll()) {
  return Object.keys(out).filter((f) => {
    const p = join(ROOT, f);
    return !existsSync(p) || readFileSync(p, 'utf8') !== out[f];
  });
}

// A list of files for the console. Hundreds of country pages are counted rather than named.
function brief(files) {
  const pages = files.filter((f) => /^(country|es\/pais)\//.test(f));
  if (pages.length <= 5) return files.join(', ');
  return [...files.filter((f) => !pages.includes(f)), `${pages.length} files in country/ and es/pais/`].join(', ');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const out = buildAll();
  const old = stale(out);
  if (check) {
    if (old.length) { console.error(`Out of date: ${brief(old)}. Run npm run build:pages.`); process.exit(1); }
    console.log('The pages are up to date.');
  } else {
    for (const f of old) { mkdirSync(dirname(join(ROOT, f)), { recursive: true }); writeFileSync(join(ROOT, f), out[f]); }
    console.log(old.length ? `Wrote ${brief(old)}.` : 'The pages were already up to date.');
  }
}
