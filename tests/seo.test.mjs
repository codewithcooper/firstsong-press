import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const site = 'https://firstsong-press.vercel.app';
const read = path => readFileSync(new URL(path, root), 'utf8');
const pages = [
  { path: '/', file: 'index.html' },
  { path: '/privacy', file: 'privacy.html' },
  { path: '/terms', file: 'terms.html' },
];
const canonical = html => {
  const matches = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(matches.length, 1, 'exactly one canonical');
  return matches[0][1];
};
const meta = (html, key) => {
  const matches = [...html.matchAll(new RegExp('<meta (?:name|property)="' + key + '" content="([^"]*)"', 'g'))];
  assert.equal(matches.length, 1, 'exactly one ' + key);
  return matches[0][1];
};

test('indexable pages have unique, intent-specific SEO and social metadata', () => {
  const titles = new Set(), descriptions = new Set();
  for (const { path, file } of pages) {
    const html = read(file);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title?.includes('Firstsong'), file + ' title');
    assert.equal((html.match(/<h1\b/g) || []).length, 1, file + ' H1 count');
    const desc = meta(html, 'description');
    assert.ok(desc.length > 80 && desc.length < 175, file + ' description length');
    const url = site + path;
    assert.equal(canonical(html), url);
    assert.match(meta(html, 'robots'), /index/);
    assert.equal(meta(html, 'og:title'), title);
    assert.equal(meta(html, 'og:description'), desc);
    assert.equal(meta(html, 'og:url'), url);
    assert.equal(meta(html, 'og:site_name'), 'Firstsong');
    assert.equal(meta(html, 'og:type'), 'website');
    assert.equal(meta(html, 'og:locale'), 'en_US');
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    assert.equal(meta(html, 'twitter:title'), title);
    assert.equal(meta(html, 'twitter:description'), desc);
    assert.equal(meta(html, 'twitter:image'), meta(html, 'og:image'));
    assert.equal(meta(html, 'twitter:image:alt'), meta(html, 'og:image:alt'));
    assert.ok(existsSync(new URL('.' + new URL(meta(html, 'og:image')).pathname, root)));
    assert.match(html, /<link rel="icon" href="\/assets\/firstsong-sun\.svg"/);
    assert.match(html, /<link rel="manifest" href="\/site\.webmanifest"/);
    titles.add(title); descriptions.add(desc);
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test('sitemap, robots and clean URL configuration match all canonical pages', () => {
  const xml = read('sitemap.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort();
  const urls = pages.map(p => canonical(read(p.file))).sort();
  assert.deepEqual(locs, urls);
  assert.match(read('robots.txt'), /User-agent: \*/);
  assert.match(read('robots.txt'), /Disallow: \/api\//);
  assert.ok(read('robots.txt').includes('Sitemap: ' + site + '/sitemap.xml'));
  const vercel = JSON.parse(read('vercel.json'));
  assert.equal(vercel.cleanUrls, true);
  assert.equal(vercel.trailingSlash, false);
  const notFound = read('404.html');
  assert.equal((notFound.match(/<h1\b/g) || []).length, 1);
  assert.match(notFound, /<meta name="robots" content="noindex">/);
});

test('structured data contains only visible, real offers and exact displayed FAQs', () => {
  const html = read('index.html');
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(json, 'JSON-LD on homepage');
  const graph = JSON.parse(json)['@graph'];
  for (const kind of ['Organization','WebSite','Service','FAQPage']) {
    assert.ok(graph.some(node => node['@type'] === kind), kind + ' node');
  }
  assert.equal(graph.find(n => n['@type'] === 'Organization').name, 'Firstsong');
  const service = graph.find(n => n['@type'] === 'Service');
  const offered = service.offers.map(o => [o.name, o.price]);
  assert.deepEqual(offered, [
    ['First Light',999],['Sunrise',1999],['Full Dawn',3499],
    ['From the Pulpit',4999],['From the Pulpit — The Wesleyan Church pastor rate',2499]
  ]);
  for (const offer of service.offers) {
    assert.equal(offer.priceCurrency, 'USD');
    assert.ok(html.includes('$' + offer.price.toLocaleString('en-US')), 'visible price ' + offer.price);
  }
  const actualFaq = [...html.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)]
    .map(m => [m[1],m[2]]);
  assert.equal(actualFaq.length, 5);
  assert.deepEqual(graph.find(n => n['@type'] === 'FAQPage').mainEntity.map(q => [q.name,q.acceptedAnswer.text]), actualFaq);
  assert.ok(!graph.some(n => ['Review','AggregateRating'].includes(n['@type'])));
});

test('all visible internal page and section links resolve', () => {
  const routes = new Map(pages.map(p => [p.path,p.file]));
  for (const { file, path } of pages) {
    const html = read(file);
    for (const [, href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      const url = new URL(href,site + path);
      if (url.origin !== site) continue;
      const target = routes.get(url.pathname);
      assert.ok(target, file + ' unknown route: ' + href);
      if (url.hash) {
        const id = decodeURIComponent(url.hash.slice(1));
        assert.ok(read(target).includes('id="' + id + '"'), file + ' missing anchor ' + href);
      }
    }
  }
});

test('manifest uses only existing Firstsong identity and icon', () => {
  const data = JSON.parse(read('site.webmanifest'));
  assert.equal(data.name, 'Firstsong');
  assert.equal(data.start_url, '/');
  assert.equal(data.display, 'browser');
  assert.ok(data.icons.every(icon => existsSync(new URL('.' + icon.src,root))));
});

test('homepage text is accessible without JavaScript and contact wiring is retained', () => {
  const home = read('index.html');
  assert.match(home, /\.reveal\{opacity:1;transform:none/);
  assert.match(home, /\.js \.reveal\{opacity:0/);
  assert.match(home, /<form id="inquiry" action="\/api\/contact" method="post"/);
  assert.match(home, /fetch\(form.action/);
  const endpoint = read('api/contact.js');
  assert.match(endpoint, /process\.env\.RESEND_API_KEY/);
  assert.match(endpoint, /https:\/\/api\.resend\.com\/emails/);
  assert.match(endpoint, /brian@swingarmstudios\.com/);
});
