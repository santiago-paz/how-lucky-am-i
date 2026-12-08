// One page per country, in English and Spanish: where a typical person in that country stands among everyone alive.
// scripts/build-pages.mjs calls this with the site's own scripts already loaded (window.HLIA), so every figure comes
// from the same model and data the main page uses. The pages are plain HTML and CSS: they need no script to read.
//
// A page answers the question a search brings ("how does the typical income in Argentina compare with the world?")
// in its first screen, backs it with the country's own figures, and links to the main page with the country picked.
import { COPY, BLOCS, IN_TEXT } from './country-copy.mjs';

// Where the pages live, per language. The address uses the country's name in that language.
export const COUNTRY_LANGS = {
  en: { dir: 'country', home: '/', ogLocale: 'en_US' },
  es: { dir: 'es/pais', home: '/es/', ogLocale: 'es_LA' },
};
const LANGS = Object.keys(COUNTRY_LANGS);

// A name that makes a poor address gets its own.
const SLUG = { COD: { es: 'republica-democratica-del-congo' } };
export const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export function countrySlug(c, lang) {
  return (SLUG[c.id] && SLUG[c.id][lang]) || slugify(lang === 'es' ? c.es || c.n : c.n);
}
export const countryPath = (c, lang) => `/${COUNTRY_LANGS[lang].dir}/${countrySlug(c, lang)}/`;
export const countryFile = (c, lang) => countryPath(c, lang).slice(1) + 'index.html';

// The areas whose data is too rough to name as a country's best or worst (see "Safety net" in the method).
const NOT_BEST = new Set(['safety']);
// The sources behind the figures on a page, in the order the page uses them.
const PAGE_SOURCES = ['pip', 'ubs', 'passport', 'blocs', 'uhc', 'wdi', 'edstats', 'hdr', 'jmp', 'findex', 'wgi'];

// ---------- a tiny HTML writer: text is escaped, nested elements are not ----------
const RAW = Symbol('raw');
const raw = (s) => ({ [RAW]: String(s) });
const VOID = new Set(['br', 'img', 'input', 'link', 'meta']);
function makeH(escText, escAttr) {
  const h = (tag, attrs, ...kids) => {
    const a = Object.entries(attrs || {}).filter(([, v]) => v != null && v !== false)
      .map(([k, v]) => (v === true ? ' ' + k : ` ${k}="${escAttr(v)}"`)).join('');
    const inner = kids.flat(Infinity).filter((k) => k != null && k !== false)
      .map((k) => (k[RAW] != null ? k[RAW] : escText(k))).join('');
    return raw(VOID.has(tag) ? `<${tag}${a}>` : `<${tag}${a}>${inner}</${tag}>`);
  };
  // a newline between blocks keeps the file readable and draws nothing
  const lines = (...kids) => raw(kids.flat(Infinity).filter(Boolean).map((k) => (k[RAW] != null ? k[RAW] : escText(k))).join('\n'));
  return { h, lines };
}

// ---------- the figures for one country ----------
// The model needs answers to run. A typical person's place does not depend on them (each area's "typical" is worked
// out from the country alone), so any complete set will do.
const anyAnswers = (id) => ({
  residence: id, birth: id, sameBirth: true, passports: [id], status: 'citizen',
  income: { amount: 0, currency: 'LOCAL', period: 'month' }, household: { shared: false, total: null, adults: 2, children: 0 },
  workType: 'informal', tenure: 'rent', savings: 'none', netWorth: { bracket: null, skip: true },
  basics: {}, education: 'secondary', health: 'basic', travel: false, support: false, stateHelp: 'partly',
});

export function countryFacts(H, c) {
  const M = H.model, D = H.DATA;
  const R = M.compute(anyAnswers(c.id));
  const typical = Object.fromEntries(R.dims.map((d) => [d.id, d.typical]));
  const est = new Set(c.est || []);
  const qW = (p) => M.quantile(M.WF, p);
  // the share of the country's people in each 1% of humanity, from the lowest incomes to the highest
  const slices = [];
  for (let k = 0; k < 100; k++) {
    const lo = k === 0 ? 0 : M.cdf(c.F, qW(k / 100));
    const hi = k === 99 ? 1 : M.cdf(c.F, qW((k + 1) / 100));
    slices.push(Math.max(0, hi - lo));
  }
  // the 99 incomes that cut humanity into those 100 groups
  const cuts = Array.from({ length: 99 }, (_, k) => qW((k + 1) / 100));
  const tenths = [];
  for (let d = 0; d < 10; d++) {
    const lo = d === 0 ? null : qW(d / 10), hi = d === 9 ? null : qW((d + 1) / 10);
    tenths.push({ lo, hi, share: (hi == null ? 1 : M.cdf(c.F, hi)) - (lo == null ? 0 : M.cdf(c.F, lo)) });
  }
  const p10 = M.quantile(c.F, 0.1), p90 = M.quantile(c.F, 0.9);
  const rights = M.rightsFor([c.id]);
  const live = [...rights.live].filter((id) => id !== c.id), limited = [...rights.limited];
  const blocsFor = (places, full) => (D.blocs || []).filter((b) => (b.from || b.members).includes(c.id)
    && (full ? b.rights === 'full' : b.rights !== 'full') && places.some((id) => (b.to || b.members).includes(id))).map((b) => b.id);
  const byMedian = M.countries.slice().sort((a, b) => b.med - a.med);
  const poverty = D.history.poverty[D.history.poverty.length - 1];
  const lifeNow = D.history.life[D.history.life.length - 1];
  return {
    c, est, typical, overall: R.overall.typicalPct,
    median: c.med, medianPct: M.cdf(M.WF, c.med), wmedian: M.markers.median, wp90: M.markers.p90,
    p10, p10Pct: M.cdf(M.WF, p10), p90, p90Pct: M.cdf(M.WF, p90),
    richTenth: 1 - M.cdf(c.F, M.markers.p90), extreme: M.cdf(c.F, M.markers.extreme), wExtreme: poverty[1],
    slices, cuts, tenths,
    reach: M.reach[c.id], places: M.NP - 1, passportRank: M.ranked.findIndex((id) => M.reach[id] <= M.reach[c.id]) + 1,
    live, liveBlocs: blocsFor(live, true), limited, limitedBlocs: blocsFor(limited, false),
    wm: c.wm, wsrc: c.wsrc, wwm: M.worldWealthQuantile(0.5),
    wlife: lifeNow[1],
    medianRank: byMedian.indexOf(c) + 1, byMedian,
  };
}

// A 1-4-6-4-1 smoothing that keeps the total: the edges fold back in.
function smooth(xs) {
  const w = [1, 4, 6, 4, 1], n = xs.length;
  return xs.map((_, i) => {
    let s = 0, ws = 0;
    for (let j = -2; j <= 2; j++) { const k = i + j; if (k >= 0 && k < n) { s += w[j + 2] * xs[k]; ws += w[j + 2]; } }
    return s / ws;
  });
}

// ---------- what every page here shares ----------
// The words in the language set last. A key missing in both languages stops the build, so no page shows a bare key.
const makeT = (H) => (k, v) => {
  if (!H.i18n.has(k) && !H.i18n.has(k + '_other')) throw new Error(`No text for "${k}" in scripts/lib/country-copy.mjs or assets/js/i18n.*.js`);
  return H.i18n.t(k, v);
};
// An amount a day, as the report writes it: cents only under $10.
const makeDay = (fmt) => (z) => fmt.money(z, 'USD', z < 10 ? 2 : 0);
// A share of people, as the report writes it: one decimal under 10%, and never 100%.
const makePct = (fmt) => (p) => { const v = p * 100; return v >= 99.5 ? '99.9' : v < 10 ? fmt.dec(v, 1) : fmt.int(Math.round(v)); };
// Links on a page are relative to its own address, so the site also works from a folder.
const relFrom = (self) => { const up = '../'.repeat(self.split('/').length - 2); return (path) => up + path.replace(/^\//, ''); };
// No-break spaces keep a number with its word on the page; a title or a description gets plain ones.
const plainSpaces = (s) => s.replace(/\u00a0/g, ' ');
// The site and its author, as every page's structured data names them.
const siteNodes = (H, ORIGIN, NAME) => [
  { '@type': 'WebSite', '@id': ORIGIN + '/#website', url: ORIGIN + '/', name: NAME },
  { '@type': 'Person', '@id': ORIGIN + '/#author', name: H.method.LINKS.author, url: H.method.LINKS.linkedin },
];
// The list of every country page, in each language.
export const indexPath = (lang) => `/${COUNTRY_LANGS[lang].dir}/`;
export const indexFile = (lang) => indexPath(lang).slice(1) + 'index.html';

// The frame every page here shares: the head with its search and link preview tags, the bar with the language switch,
// and the footer, which links to the list of countries. `paths` is the page's own address in each language.
function shell(H, site, lang, { paths, title, description, heading, ld, main }) {
  const { ORIGIN, NAME, escText, escAttr, foot, ogImage } = site;
  const { h, lines } = makeH(escText, escAttr);
  const t = makeT(H);
  const url = ORIGIN + paths[lang];
  const rel = relFrom(paths[lang]);
  // on the list of countries itself, the footer's link to it says so
  const listHref = rel(indexPath(lang));
  const footHtml = paths[lang] === indexPath(lang)
    ? foot(lang, listHref).replace(`<a href="${listHref}">`, `<a href="${listHref}" aria-current="page">`)
    : foot(lang, listHref);
  const ldText = JSON.stringify(ld, null, 2).replace(/</g, '\\u003c').replace(/\n/g, '\n  ');
  const headHtml = lines(
    h('meta', { charset: 'utf-8' }),
    h('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }),
    h('title', null, title),
    h('meta', { name: 'description', content: description }),
    h('meta', { name: 'robots', content: 'max-image-preview:large' }),
    h('link', { rel: 'canonical', href: url }),
    LANGS.map((l) => h('link', { rel: 'alternate', hreflang: l, href: ORIGIN + paths[l] })),
    h('link', { rel: 'alternate', hreflang: 'x-default', href: ORIGIN + paths.en }),
    h('meta', { property: 'og:type', content: 'website' }),
    h('meta', { property: 'og:site_name', content: NAME }),
    h('meta', { property: 'og:locale', content: COUNTRY_LANGS[lang].ogLocale }),
    LANGS.filter((l) => l !== lang).map((l) => h('meta', { property: 'og:locale:alternate', content: COUNTRY_LANGS[l].ogLocale })),
    h('meta', { property: 'og:url', content: url }),
    h('meta', { property: 'og:title', content: heading }),
    h('meta', { property: 'og:description', content: description }),
    h('meta', { property: 'og:image', content: ORIGIN + '/' + ogImage(lang) }),
    h('meta', { property: 'og:image:type', content: 'image/jpeg' }),
    h('meta', { property: 'og:image:width', content: '1200' }),
    h('meta', { property: 'og:image:height', content: '630' }),
    h('meta', { property: 'og:image:alt', content: t('meta.ogImageAlt') }),
    h('meta', { name: 'twitter:card', content: 'summary_large_image' }),
    raw(`<script type="application/ld+json">\n  ${ldText}\n  </script>`),
    h('meta', { name: 'theme-color', content: '#070a1c' }),
    h('meta', { name: 'color-scheme', content: 'dark' }),
    h('link', { rel: 'icon', href: rel('/favicon.ico'), sizes: '48x48' }),
    h('link', { rel: 'icon', href: rel('/favicon.svg'), type: 'image/svg+xml' }),
    h('link', { rel: 'apple-touch-icon', href: rel('/apple-touch-icon.png') }),
    h('link', { rel: 'manifest', href: rel('/site.webmanifest') }),
    h('link', { rel: 'preload', href: rel('/assets/fonts/mona-sans-latin-wdth.woff2'), as: 'font', type: 'font/woff2', crossorigin: true }),
    h('link', { rel: 'preload', href: rel('/assets/fonts/newsreader-latin-wght.woff2'), as: 'font', type: 'font/woff2', crossorigin: true }),
    ['tokens', 'base', 'components', 'country'].map((f) => h('link', { rel: 'stylesheet', href: rel(`/assets/css/${f}.css`) })),
  );

  const bar = h('header', { class: 'site-bar' },
    h('a', { class: 'wordmark', href: rel(COUNTRY_LANGS[lang].home), 'aria-label': NAME, translate: 'no' }, 'How Lucky Am ', h('span', { class: 'i' }, 'I'), '?'),
    h('div', { class: 'bar-tools' },
      h('div', { class: 'seg', role: 'group', 'aria-label': t('lang.label') },
        LANGS.map((l) => h('a', { href: rel(paths[l]), hreflang: l, lang: l, translate: 'no', 'aria-current': l === lang ? 'page' : null }, l.toUpperCase())))));
  const body = lines(
    h('a', { class: 'skip-link', href: '#main' }, t('skip')),
    bar,
    h('main', { id: 'main', tabindex: '-1' }, main),
    h('footer', { class: 'site-foot' }, h('div', { class: 'wrap' }, raw(footHtml))),
  );
  return `<!doctype html>
<!-- Made by scripts/build-pages.mjs (npm run build:pages) from the site's data. Do not edit this file by hand. -->
<html lang="${lang}">
<head>
${headHtml[RAW]}
</head>
<body class="cp">
${body[RAW]}
</body>
</html>
`;
}

// ---------- one page ----------
// Every part of the page, in one language. `site` carries what build-pages.mjs owns: the addresses, the escaping, the
// footer and the preview picture. `built` lists the countries that have a page, so links only point at real pages.
export function countryPage(H, F, lang, site) {
  const { ORIGIN, NAME, escText, escAttr, ogImage, built } = site;
  const { h, lines } = makeH(escText, escAttr);
  H.i18n.setLang(lang, { silent: true });
  const { fmt, topLabel, clamp } = H.util;
  const M = H.model;
  const c = F.c;
  // The name on its own, for titles, labels and tables, and as a sentence uses it: "the Netherlands", "el Reino Unido".
  const name = H.i18n.countryName(c);
  const the = IN_TEXT[lang][c.id] || name;
  const who = { country: the, name };
  // A Spanish name with "los" or "las" takes a plural verb, from a ".pl" sentence where there is one. Spanish joins
  // "de el" and "a el" into "del" and "al"; "El Salvador" keeps its capital and stays apart.
  const plural = /^(los|las) /.test(the);
  const tAny = makeT(H);
  const t = (k, v) => {
    const s = tAny(plural && H.i18n.has(k + '.pl') ? k + '.pl' : k, v);
    return lang === 'es' ? s.replace(/\bde el /g, 'del ').replace(/\ba el /g, 'al ') : s;
  };
  const pop = H.i18n.people(H.DATA.meta.pipPop);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const list = (items) => new Intl.ListFormat(lang, { type: 'conjunction' }).format(items);

  // numbers, as the report writes them
  const day = makeDay(fmt);
  const pctSmart = makePct(fmt);
  const pctInt = (p) => fmt.int(Math.round(p * 100));
  const share = (p) => (p * 100 < 0.1 ? null : pctSmart(p) + '%');
  const one = (x) => fmt.dec(x, 1);
  const pctOf = (v) => (v >= 99.5 && v < 100 ? fmt.dec(Math.floor(v * 10) / 10, 1) : fmt.int(Math.round(v)));
  // two significant figures, for amounts that are estimates ("about $53,000")
  const about = (x) => { const m = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.abs(x))) - 1)); return Math.round(x / m) * m; };
  // The site's rule (PRODUCT.md, "Places"): a typical person in the lower half is "ahead of X%", in the upper half
  // "top X%", and the whole page keeps the frame of its headline. An income line is framed by its own value.
  const ahead = F.overall < 0.5;
  const place = (p) => (ahead ? t('cp.place.ahead', { pct: pctSmart(p) }) : t('cp.place.top', { pct: topLabel(1 - p) }));
  const linePlace = (p) => (p < 0.5 ? t('cp.line.ahead', { pct: pctSmart(p) }) : t('cp.line.top', { pct: topLabel(1 - p) }));

  // addresses: full ones for search engines, relative ones on the page, so it also works from a folder or a file
  const self = countryPath(c, lang);
  const url = ORIGIN + self;
  const rel = relFrom(self);
  const pageLink = (x) => (built.has(x.id) ? rel(countryPath(x, lang)) : null);
  const homePath = COUNTRY_LANGS[lang].home;
  const toolHref = rel(homePath) + '?country=' + c.id + '#/wizard';

  // ---------- head ----------
  const titles = ['cp.title.1', 'cp.title.2', 'cp.title.3'].map((k) => plainSpaces(t(k, who)));
  const title = titles.find((x) => x.length <= 60) || titles[titles.length - 1];
  const descVars = { ...who, median: plainSpaces(day(F.median)), wmedian: plainSpaces(day(F.wmedian)), place: plainSpaces(linePlace(F.overall)) };
  const descs = ['cp.desc.1', 'cp.desc.2', 'cp.desc.3'].map((k) => t(k, descVars));
  const description = descs.find((x) => x.length <= 160) || descs[descs.length - 1];
  const h1 = t('cp.h.title', who);
  const sources = PAGE_SOURCES.filter((id) => id !== 'blocs' || F.live.length || F.limited.length)
    .map((id) => H.SOURCES[id === 'ubs' && F.wsrc === 'ubs2022' ? 'ubs2022' : id]);
  const crumbs = [[NAME, ORIGIN + homePath], [t('cp.crumb'), ORIGIN + indexPath(lang)], [name, url]];
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage', '@id': url + '#page', url, name: h1, description, inLanguage: lang,
        isPartOf: { '@id': ORIGIN + '/#website' }, breadcrumb: { '@id': url + '#breadcrumb' },
        about: { '@type': 'Country', name, identifier: c.id }, author: { '@id': ORIGIN + '/#author' },
        dateModified: H.DATA.meta.built, image: ORIGIN + '/' + ogImage(lang),
        isBasedOn: sources.map((s) => ({ '@type': 'CreativeWork', name: s.name, url: s.url, creator: { '@type': 'Organization', name: s.by } })),
      },
      {
        '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
        itemListElement: crumbs.map(([n, item], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item })),
      },
      ...siteNodes(H, ORIGIN, NAME),
    ],
  };

  // ---------- the opening: a typical person's place, and the crowd of 100 ----------
  const k = clamp(Math.round(F.overall * 100), 0, 99);
  const crowd = h('div', { class: 'cp-crowd', role: 'img', 'aria-label': t('cp.h.crowd', { ...who, n: k }) },
    Array.from({ length: 100 }, (_, i) => h('i', { class: i < k ? 'b' : i === k ? 't' : null })));
  const figure = ahead
    ? [h('span', { class: 'cp-pre' }, t('w.ahead')), ' ', h('span', { class: 'cp-n' }, pctSmart(F.overall), h('span', { class: 'cp-sym' }, '%'))]
    : [h('span', { class: 'cp-pre' }, t('w.top')), ' ', h('span', { class: 'cp-n' }, topLabel(1 - F.overall), h('span', { class: 'cp-sym' }, '%'))];
  const topShare = ahead ? F.overall : 1 - F.overall;
  const ranked = Object.entries(F.typical).filter(([id]) => !NOT_BEST.has(id)).sort((a, b) => b[1] - a[1]);
  const lede = [
    t('cp.h.l1'),
    t('cp.h.l2', { place: place(F.typical.income) }),
    t('cp.h.l3', { best: t('cp.best.' + ranked[0][0]), worst: t('cp.best.' + ranked[ranked.length - 1][0]) }),
  ].join(' ');
  const cta = (cls) => h('a', { class: 'btn btn-primary btn-lg ' + cls, href: toolHref }, t('intro.start'));
  const hero = h('section', { class: 'cp-hero', 'aria-labelledby': 'cp-title' },
    h('div', { class: 'wrap' }, lines(
      h('h1', { id: 'cp-title' }, h1),
      h('div', { class: 'cp-verdict' },
        crowd,
        h('p', { class: 'cp-place' },
          h('span', { class: 'cp-who' }, t('cp.h.who', who)),
          h('span', { class: 'cp-fig', style: `font-stretch:${Math.round(Math.min(110, 75 + 50 * topShare))}%` }, figure),
          h('span', { class: 'cp-of' }, t('cp.h.of', { pop })))),
      h('p', { class: 'read lede' }, lede),
      h('div', { class: 'cp-actions' }, cta('cp-go'), h('p', { class: 'small' }, cap(t('cp.h.picked', who)))),
    )));

  // ---------- money: where the country's people sit among everyone alive ----------
  const H_ = 200; // the chart's height in its own units; it is 1000 wide, one bar every 10
  const shown = smooth(F.slices);
  const yMax = Math.max(...shown, 0.01) * 1.12;
  const y = (s) => +(H_ - (s / yMax) * H_).toFixed(1);
  const bars = shown.map((s, i) => (s > 0.00005 ? `<rect x="${i * 10 + 1}" y="${y(s)}" width="8" height="${+(H_ - y(s)).toFixed(1)}"/>` : '')).join('');
  // A column the full height of each group shows its numbers on hover, with no script: the browser's own tooltip.
  // It reads the bar as drawn; the table below has the same numbers by tenth.
  const lower = (x) => x.charAt(0).toLowerCase() + x.slice(1);
  // cents below $100, so that two groups side by side never read "$10 to $10"
  const cut = (z) => fmt.money(z, 'USD', z < 100 ? 2 : 0);
  const groupRange = (k) => lower(k === 0 ? t('cp.m.t.under', { x: cut(F.cuts[0]) }) : k === 99 ? t('cp.m.t.over', { x: cut(F.cuts[98]) })
    : t('cp.m.t.between', { a: cut(F.cuts[k - 1]), b: cut(F.cuts[k]) }));
  const barShare = (s) => (s * 100 < 0.1 ? t('cp.lt', { x: fmt.dec(0.1, 1) + '%' }) : t('cp.m.pct', { x: fmt.dec(s * 100, 1) }));
  const hits = shown.map((s, k) => `<rect x="${k * 10}" y="0" width="10" height="${H_}"><title>${escText(t('cp.m.bar', { k: k + 1, range: groupRange(k), share: barShare(s), ...who }))}</title></rect>`).join('');
  const evenY = y(0.01);
  const at = (p) => `${(p * 100).toFixed(1)}%`;
  // The label over the country's median line is centred on the line when it fits on a small phone: a plot about 256px
  // wide, with the label at most 11rem wide, so a long name takes two lines. Otherwise it runs from the line inward.
  const cmed = t('cp.m.cmed', who);
  const half = Math.min((cmed.length + day(F.median).length + 1) * 6.6, 176) / 256 / 2;
  const align = (p) => (p >= half && p <= 1 - half ? 'mid' : p < 0.5 ? 'start' : 'end');
  const from = clamp(Math.floor(F.p10Pct * 100) + 1, 1, 100), to = clamp(Math.ceil(F.p90Pct * 100), 1, 100);
  const chart = h('figure', { class: 'cp-chart' },
    h('div', { class: 'cp-plot', role: 'img', 'aria-label': t('cp.m.alt', { ...who, from, to }) },
      h('div', { class: 'cp-marks cp-marks-top', 'aria-hidden': 'true' },
        h('span', { class: 'cp-mark cp-mark-c ' + align(F.medianPct), style: `left:${at(F.medianPct)}` }, cmed, ' ', h('b', null, day(F.median)))),
      raw(`<svg viewBox="0 0 1000 ${H_}" preserveAspectRatio="none" aria-hidden="true" focusable="false">`
        + `<g class="cp-bars">${bars}</g>`
        + `<line class="cp-even" x1="0" x2="1000" y1="${evenY}" y2="${evenY}"/>`
        + `<line class="cp-tick-w" x1="500" x2="500" y1="0" y2="${H_}"/>`
        + `<line class="cp-tick-c" x1="${(F.medianPct * 1000).toFixed(1)}" x2="${(F.medianPct * 1000).toFixed(1)}" y1="0" y2="${H_}"/>`
        + `<g class="cp-hits">${hits}</g>`
        + '</svg>'),
      h('div', { class: 'cp-marks cp-marks-bottom', 'aria-hidden': 'true' },
        h('span', { class: 'cp-mark start', style: 'left:0' }, t('cp.m.low')),
        h('span', { class: 'cp-mark cp-mark-w mid', style: 'left:50%' }, t('cp.m.wmed'), ' ', h('b', null, day(F.wmedian))),
        h('span', { class: 'cp-mark end', style: 'left:100%' }, t('cp.m.high')))),
    h('figcaption', { class: 'small' }, t('cp.m.even', who)));
  const richShare = share(F.richTenth), poorShare = share(F.extreme);
  const line3 = day(H.model.markers.extreme);
  const moneyFacts = h('ul', { class: 'cp-facts', role: 'list' },
    h('li', null, t('cp.m.median', { ...who, median: day(F.median), wmedian: day(F.wmedian) })),
    h('li', null, t('cp.m.p10', { p10: day(F.p10), place: linePlace(F.p10Pct) }), ' ', t('cp.m.p90', { p90: day(F.p90), place: linePlace(F.p90Pct) })),
    F.richTenth >= 0.2 ? h('li', null, t('cp.m.rich', { share: richShare, ...who, wp90: day(F.wp90) })) : null,
    h('li', null, poorShare ? t('cp.m.poor', { share: poorShare, line: line3, wshare: pctSmart(F.wExtreme) + '%' }) : t('cp.m.poor.none', { line: line3, wshare: pctSmart(F.wExtreme) + '%' })));
  const range = (x) => (x.lo == null ? t('cp.m.t.under', { x: day(x.hi) }) : x.hi == null ? t('cp.m.t.over', { x: day(x.lo) }) : t('cp.m.t.between', { a: day(x.lo), b: day(x.hi) }));
  const tenthTable = h('details', { class: 'cp-table' },
    h('summary', null, t('cp.m.table')),
    h('div', { class: 'table-wrap' }, h('table', { class: 'data-table' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, t('cp.m.t.group')), h('th', { scope: 'col' }, t('cp.m.t.range')), h('th', { scope: 'col' }, t('cp.m.t.share', who)))),
      h('tbody', null, F.tenths.map((x, i) => h('tr', null, h('th', { scope: 'row' }, t('cp.m.t.' + (i + 1))), h('td', null, range(x)), h('td', null, share(x.share) || t('cp.lt', { x: fmt.dec(0.1, 1) + '%' }))))))));
  const notes = [t('cp.m.note'), c.lvl === 'u' ? t('cp.m.urban', who) : null, c.syn ? t('cp.m.syn', who) : null].filter(Boolean).join(' ');
  const money = h('section', { class: 'cp-scene', 'aria-labelledby': 'cp-money' },
    h('div', { class: 'wrap' }, lines(
      h('h2', { id: 'cp-money' }, t('cp.m.title', who)),
      h('p', { class: 'read' }, t('cp.m.lead', { pop, ...who })),
      chart, moneyFacts, tenthTable,
      h('p', { class: 'small cp-note' }, notes))));

  // ---------- the eight areas ----------
  const nf = (field, v) => (F.est.has(field) || v == null ? null : v);
  const areaText = {
    income: () => (F.median >= F.wmedian
      ? t('cp.a.income.times', { x: one(F.median / F.wmedian) })
      : t('cp.a.income.share', { x: fmt.int(Math.round((100 * F.median) / F.wmedian)) })),
    wealth: () => [t('cp.a.wealth', { wm: fmt.money(about(F.wm), 'USD', 0), wwm: fmt.money(about(F.wwm), 'USD', 0) }),
      t(F.wsrc === 'est' ? 'cp.a.wealth.est' : F.wsrc === 'ubs2022' ? 'cp.a.wealth.ubs2022' : 'cp.a.wealth.ubs', who)].join(' '),
    mobility: () => {
      const parts = [t('cp.a.mobility', { n: F.reach, of: F.places, rank: F.passportRank })];
      const names = (ids) => list(ids.map((id) => (BLOCS[id] ? BLOCS[id][lang] : id)));
      if (F.live.length && F.liveBlocs.length) parts.push(t('cp.a.mobility.live', { n: F.live.length, blocs: names(F.liveBlocs) }));
      if (F.limited.length && F.limitedBlocs.length) parts.push(cap(t('cp.a.mobility.limited', { n: F.limited.length, blocs: names(F.limitedBlocs) })));
      return parts.join(' ');
    },
    health: () => (nf('life', c.life) != null
      ? t('cp.a.health', { uhc: fmt.int(c.uhc), life: one(c.life), wlife: one(F.wlife) })
      : t('cp.a.health.nolife', { uhc: fmt.int(c.uhc) })),
    // the build fills a missing level of schooling from mean years, and does not say which level, so a country with any
    // filled level shows literacy instead
    education: () => [nf('mys', c.mys) != null ? t('cp.a.education', { mys: one(c.mys) }) : null,
      nf('att', c.att) != null ? t('cp.a.education.att', { sec: pctOf(c.att[2]) })
        : nf('lit', c.lit) != null ? t('cp.a.education.lit', { x: pctOf(c.lit) }) : null].filter(Boolean).join(' '),
    basics: () => {
      const items = [['elec', c.elec], ['water', c.water], ['net', c.net], ['food', c.food == null ? null : 100 - c.food]]
        .filter(([f, v]) => nf(f, v) != null).map(([f, v]) => t('cp.a.basics.' + f, { x: pctOf(v) }));
      return items.length ? cap(list(items)) + '.' : '';
    },
    safety: () => (nf('emerg', c.emerg) != null ? t('cp.a.safety', { x: pctOf(c.emerg) }) : ''),
    stability: () => t('cp.a.stability', { ...who, x: fmt.int(Math.round(M.stabilityScore(c))) }),
  };
  // an area whose own figures are mostly filled in from similar countries says so
  // (the fields the model itself reads for each area; schooling levels come from mean years where a level is missing)
  const AREA_FIELDS = { health: ['uhc'], education: ['mys'], basics: ['water', 'san', 'elec', 'cook', 'net', 'food', 'slum'], safety: ['emerg', 'vuln'], stability: ['pv', 'rl', 'va'] };
  const ICON = { income: 'coin', wealth: 'key', mobility: 'plane', health: 'heart', education: 'school', basics: 'housing', safety: 'shield', stability: 'globe' };
  const icon = (n) => raw(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${H.ui.ICONS[n]}"/></svg>`);
  const rows = M.DIMENSIONS.map(({ id, data }) => {
    const p = F.typical[id];
    const fields = AREA_FIELDS[id] || [];
    const thin = fields.length > 0 && fields.filter((f) => F.est.has(f)).length * 2 >= fields.length;
    const quality = (id === 'wealth' && F.wsrc === 'est') || thin ? 'rough' : data;
    const words = ahead ? t('a.ahead', { pct: pctSmart(p) }) : t('a.top', { pct: topLabel(1 - p) });
    const text = [areaText[id](), thin ? t('cp.a.est', who) : null].filter(Boolean).join(' ');
    return h('li', { class: 'cp-area' },
      h('div', { class: 'cp-area-head' },
        h('span', { class: 'cp-area-ico' }, icon(ICON[id])),
        h('h3', { class: 'cp-area-name' }, t('dim.' + id)),
        h('p', { class: 'cp-area-val' }, ahead
          ? [h('span', { class: 'cp-area-pre' }, t('w.ahead')), ' ', h('b', null, pctSmart(p) + '%')]
          : [h('b', null, words), ' ', h('span', { class: 'cp-area-sub' }, t('a.ahead', { pct: pctInt(p) }))])),
      h('div', { class: 'cp-bar', 'aria-hidden': 'true' }, h('span', { style: `width:${(p * 100).toFixed(1)}%` })),
      h('p', { class: 'cp-area-text' }, text, ' ', h('span', { class: 'cp-q cp-q-' + quality }, t('a.q.' + quality))));
  });
  const areas = h('section', { class: 'cp-scene', 'aria-labelledby': 'cp-areas' },
    h('div', { class: 'wrap' }, lines(
      h('h2', { id: 'cp-areas' }, t('cp.a.title')),
      h('p', { class: 'read' }, t('cp.a.lead', who)),
      h('ul', { class: 'cp-areas', role: 'list' }, lines(rows)))));

  // ---------- countries close by income ----------
  const n = F.byMedian.length, r = F.medianRank - 1;
  const start = clamp(r - 3, 0, n - 7);
  const near = F.byMedian.slice(start, start + 7);
  const nearTable = h('table', { class: 'data-table cp-near' },
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, t('cp.n.t.rank')), h('th', { scope: 'col' }, t('cp.n.t.country')), h('th', { scope: 'col' }, t('cp.n.t.median')))),
    h('tbody', null, near.map((x, i) => {
      const me = x === c;
      const href = me ? null : pageLink(x);
      const label = H.i18n.countryName(x);
      return h('tr', { class: me ? 'me' : null, 'aria-current': me ? 'true' : null },
        h('td', null, fmt.int(start + i + 1)),
        h('th', { scope: 'row' }, href ? h('a', { href }, label) : label),
        h('td', null, fmt.money(x.med, 'USD', 2)));
    })));
  const nearby = h('section', { class: 'cp-scene', 'aria-labelledby': 'cp-near' },
    h('div', { class: 'wrap' }, lines(
      h('h2', { id: 'cp-near' }, t('cp.n.title')),
      h('p', { class: 'read' }, cap(t('cp.n.lead', { ...who, rank: fmt.int(F.medianRank), count: fmt.int(n) }))),
      h('div', { class: 'table-wrap' }, nearTable),
      h('p', { class: 'cp-all' }, h('a', { href: rel(indexPath(lang)) }, t('cp.n.all', { n: fmt.int(n) }))))));

  // ---------- sources ----------
  const src = h('section', { class: 'cp-scene cp-sources', 'aria-labelledby': 'cp-src' },
    h('div', { class: 'wrap' }, lines(
      h('h2', { id: 'cp-src' }, t('cp.s.title')),
      h('p', { class: 'read' }, t('cp.s.lead'), ' ', h('a', { href: rel(homePath) + '#method' }, t('cp.s.method')), '.'),
      h('ul', { class: 'cp-src-list', role: 'list' }, sources.map((s) => h('li', null,
        // titles and credits stay in the source's own language (English), as in "Sources and method"
        h('a', { href: s.url, lang: 'en', rel: 'noopener' }, s.name), h('span', { class: 'small', lang: 'en' }, `${s.by}, ${s.when}`)))))));

  // ---------- the end ----------
  const end = h('section', { class: 'cp-scene cp-end', 'aria-labelledby': 'cp-end' },
    h('div', { class: 'wrap' }, lines(
      h('h2', { id: 'cp-end' }, t('cp.e.title')),
      h('p', { class: 'read' }, t('cp.e.body', { pop })),
      h('div', { class: 'cp-actions' }, cta('cp-go'), h('p', { class: 'small' }, t('intro.fine'))))));

  return shell(H, site, lang, {
    paths: Object.fromEntries(LANGS.map((l) => [l, countryPath(c, l)])),
    title, description, heading: h1, ld, main: lines(hero, money, areas, nearby, src, end),
  });
}

// ---------- the list of every country ----------
// One table: each country with its median income and the place of a typical person, in the order of the language's
// alphabet. It is how a reader, or a search engine, gets from the main page to any country.
export function countryIndex(H, site, lang, all) {
  const { ORIGIN, NAME, escText, escAttr, ogImage } = site;
  const { h, lines } = makeH(escText, escAttr);
  H.i18n.setLang(lang, { silent: true });
  const t = makeT(H);
  const { fmt, topLabel } = H.util;
  const pctSmart = makePct(fmt);
  const day = makeDay(fmt);
  const pop = H.i18n.people(H.DATA.meta.pipPop);
  const n = fmt.int(all.length);
  const self = indexPath(lang), url = ORIGIN + self, rel = relFrom(self);
  const homePath = COUNTRY_LANGS[lang].home;
  const title = plainSpaces(t('ci.title', { n }));
  const description = plainSpaces(t('ci.desc', { n, pop }));
  const h1 = t('ci.h1');
  const byName = new Intl.Collator(lang);
  const rows = all.map(({ c, F }) => ({ c, F, name: H.i18n.countryName(c) })).sort((a, b) => byName.compare(a.name, b.name));
  // each row is framed by its own value, as the income lines on a country page
  const placeOf = (p) => (p < 0.5 ? t('a.ahead', { pct: pctSmart(p) }) : t('a.top', { pct: topLabel(1 - p) }));
  const table = h('div', { class: 'table-wrap ci-wrap' }, h('table', { class: 'data-table ci-table', 'aria-labelledby': 'ci-title' },
    h('thead', null, h('tr', null,
      h('th', { scope: 'col' }, t('ci.t.country')),
      h('th', { scope: 'col', class: 'num' }, t('ci.t.median')),
      h('th', { scope: 'col', class: 'num' }, t('ci.t.place')))),
    h('tbody', null, rows.map(({ c, F, name }) => h('tr', null,
      h('th', { scope: 'row' }, h('a', { href: rel(countryPath(c, lang)) }, name)),
      h('td', { class: 'num' }, day(F.median)),
      h('td', { class: 'num' }, placeOf(F.overall)))))));
  const crumbs = [[NAME, ORIGIN + homePath], [t('cp.crumb'), url]];
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url + '#page', url, name: h1, description, inLanguage: lang,
        isPartOf: { '@id': ORIGIN + '/#website' }, breadcrumb: { '@id': url + '#breadcrumb' }, author: { '@id': ORIGIN + '/#author' },
        dateModified: H.DATA.meta.built, image: ORIGIN + '/' + ogImage(lang),
      },
      {
        '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
        itemListElement: crumbs.map(([nm, item], i) => ({ '@type': 'ListItem', position: i + 1, name: nm, item })),
      },
      ...siteNodes(H, ORIGIN, NAME),
    ],
  };
  const main = lines(
    h('section', { class: 'cp-hero ci-hero', 'aria-labelledby': 'ci-title' },
      h('div', { class: 'wrap' }, lines(
        h('h1', { id: 'ci-title' }, h1),
        h('p', { class: 'read lede' }, t('ci.lead', { pop })),
        table,
        h('p', { class: 'small cp-note' }, t('ci.note'))))),
    h('section', { class: 'cp-scene cp-end', 'aria-labelledby': 'cp-end' },
      h('div', { class: 'wrap' }, lines(
        h('h2', { id: 'cp-end' }, t('cp.e.title')),
        h('p', { class: 'read' }, t('cp.e.body', { pop })),
        h('div', { class: 'cp-actions' },
          h('a', { class: 'btn btn-primary btn-lg cp-go', href: rel(homePath) + '#/wizard' }, t('intro.start')),
          h('p', { class: 'small' }, t('intro.fine')))))));
  return shell(H, site, lang, { paths: Object.fromEntries(LANGS.map((l) => [l, indexPath(l)])), title, description, heading: h1, ld, main });
}

// Every country page and the list of them, by file, with what the sitemap needs to list them.
export function countryPages(H, site, ids) {
  for (const l of LANGS) H.i18n.add(l, COPY[l]);
  const list = ids.map((id) => H.model.byId[id]).filter(Boolean);
  const built = new Set(list.map((c) => c.id));
  const files = {}, entries = [], all = [];
  for (const c of list) {
    const F = countryFacts(H, c);
    all.push({ c, F });
    for (const lang of LANGS) files[countryFile(c, lang)] = countryPage(H, F, lang, { ...site, built });
    entries.push(Object.fromEntries(LANGS.map((l) => [l, countryPath(c, l)])));
  }
  if (all.length) {
    for (const lang of LANGS) files[indexFile(lang)] = countryIndex(H, site, lang, all);
    entries.unshift(Object.fromEntries(LANGS.map((l) => [l, indexPath(l)])));
  }
  return { files, entries };
}
