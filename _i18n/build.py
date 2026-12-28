#!/usr/bin/env python3
"""Builds /en/ and /ja/ from the Korean pages.  Run from the repository root:

    python3 _i18n/build.py

Edit the Korean pages (index.html, work/index.html, ...) and add any new text to pages.tsv
(Korean, English, Japanese, tab separated); text inside assets/*.js goes to scripts.tsv.
The build stops and lists the text when a translation is missing.
Folders starting with "_" are not published by GitHub Pages.
"""
import html, json, os, re, sys
B = 'https://www.yctsolutions.co.kr'
PAGES = ['', 'solution/', 'work/', 'video/', 'tools/', 'company/']
LANGS = [('ko', '', '한국어', 'KO'), ('en', '/en', 'English', 'EN'), ('ja', '/ja', '日本語', 'JA')]
KO = re.compile('[가-힣㈜]')
missing = set()

def table(name, col):
    rows = [l.rstrip('\n').split('\t') for l in open('_i18n/' + name, encoding='utf-8') if l.strip()]
    for r in rows: assert len(r) == 3, (name, r)
    return {r[0]: r[col] for r in rows}

def tr(t, d):
    s = t.strip()
    if not KO.search(s): return t
    m = re.fullmatch(r'(.*) \| 와이씨티솔루션스(?: \(YCT 솔루션스\))?', s)
    if s not in d and m: return tr(m[1], d) + ' | YCT Solutions'
    if s not in d: missing.add(s); return t
    return t.replace(s, d[s])

def switcher(page, cur):
    a = ''.join(f'<a href="{p}/{page}" hreflang="{l}" lang="{l}" title="{n}"' + (' aria-current="true"' if l == cur else '') + f'>{c}</a>' for l, p, n, c in LANGS)
    return f'<!-- lang --><div class="lang" role="group" aria-label="언어 선택">{a}</div><!-- /lang -->'

def alternates(page):
    return '<!-- hreflang -->\n' + ''.join(f'<link rel="alternate" hreflang="{l}" href="{B}{p}/{page}">\n' for l, p, *_ in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{B}/en/{page}">\n<!-- /hreflang -->\n'

def put(s, tag, new, before):
    """insert or refresh a generated block"""
    s = re.sub(rf'<!-- {tag} -->.*?<!-- /{tag} -->' + ('\n' if new.endswith('\n') else ''), '', s, flags=re.S)
    assert s.count(before) == 1, (tag, before)
    return s.replace(before, new + before)

def ldjson(m, d, pre):
    def w(o, k=''):
        if isinstance(o, dict): return {a: w(b, a) for a, b in o.items()}
        if isinstance(o, list):
            r = [w(x, k) for x in o]
            return list(dict.fromkeys(r)) if all(isinstance(x, str) for x in r) else r
        if isinstance(o, str):
            if k == 'item' and o.startswith(B): return B + pre + o[len(B):]
            return tr(o, d)
        return o
    o = json.loads(m[1])
    if 'alternateName' in o:
        o['alternateName'] = ['YCT Solutions Co., Ltd.', '와이씨티솔루션스']; keep = o.pop('alternateName')
    else: keep = None
    o = w(o)
    if keep: o['alternateName'] = keep
    return '<script type="application/ld+json">\n' + json.dumps(o, ensure_ascii=False, indent=1) + '\n</script>'

for page in PAGES:
    f = page + 'index.html'
    s = open(f, encoding='utf-8').read()
    s = put(s, 'hreflang', alternates(page), '<link rel="icon"')
    s = put(s, 'lang', switcher(page, 'ko'), '\n    <a href="mailto:yct@yctsolutions.co.kr" class="hbtn">')
    open(f, 'w', encoding='utf-8').write(s)
    for col, (lang, pre, _, _) in enumerate(LANGS):
        if lang == 'ko': continue
        d = table('pages.tsv', col)
        lds = []
        def hold(m): lds.append(ldjson(m, d, pre)); return f'\0{len(lds) - 1}\0'
        t = re.sub(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', hold, s, flags=re.S)
        t = t.replace(switcher(page, 'ko'), switcher(page, lang))
        t = re.sub(r'<b>150<small>평</small>', '<b>496<small>평</small>', t)      # 150 pyeong = 496 m2
        t = re.sub(r'(?<=>)([^<>]+)(?=<)', lambda m: m[0] if m[0].strip() == '한국어' else tr(m[0], d), t)
        t = re.sub(r'((?:content|alt|title|aria-label|placeholder)=")([^"]*)"', lambda m: m[0] if m[2] == '한국어' else m[1] + tr(m[2], d) + '"', t)
        t = re.sub(r'href="/((?:solution|work|video|tools|company)/[^"]*|)"', rf'href="{pre}/\1"', t)
        # the switcher links are absolute per language: write them back untouched
        t = re.sub(r'<!-- lang -->.*?<!-- /lang -->', lambda m: switcher(page, lang).replace('언어 선택', d['언어 선택']), t, flags=re.S)
        t = t.replace('<html lang="ko">', f'<html lang="{lang}">').replace('content="ko_KR"', 'content="%s"' % {'en': 'en_US', 'ja': 'ja_JP'}[lang])
        u = f'{B}/{page}'
        for a in ('<link rel="canonical" href="%s">', '<meta property="og:url" content="%s">'):
            assert t.count(a % u) == 1; t = t.replace(a % u, a % f'{B}{pre}/{page}')
        t = t.replace('/assets/site.js', f'/assets/site.{lang}.js').replace('/assets/tools.js', f'/assets/tools.{lang}.js')
        t = t.replace('href="tel:01094165343"', 'href="tel:+821094165343"').replace('>010-9416-5343<', '>+82 10-9416-5343<')
        t = t.replace('?rel=0"', f'?rel=0&amp;hl={lang}"')
        if lang == 'ja':
            t = t.replace('family=IBM+Plex+Sans:wght@400;500;600&display=swap', 'family=IBM+Plex+Sans:wght@400;500;600&family=Noto+Sans+JP:wght@400..800&display=swap')
        t = re.sub('\0(\\d+)\0', lambda m: lds[int(m[1])], t)
        os.makedirs(f'{lang}/{page}', exist_ok=True)
        open(f'{lang}/{f}', 'w', encoding='utf-8').write(t)

for col, (lang, *_ ) in enumerate(LANGS):
    if lang == 'ko': continue
    d = table('scripts.tsv', col)
    used = set()
    for n in ('site', 'tools'):
        s = open(f'assets/{n}.js', encoding='utf-8').read()
        for k in sorted(d, key=len, reverse=True):
            if k in s: used.add(k); s = s.replace(k, d[k])
        for l in s.split('\n'):
            if KO.search(l): missing.add(f'{n}.js: {l.strip()}')
        open(f'assets/{n}.{lang}.js', 'w', encoding='utf-8').write(s)
    if set(d) - used: print('unused in scripts.tsv:', set(d) - used)

old = open('sitemap.xml', encoding='utf-8').read()
mod = dict(re.findall(r'<loc>(.*?)</loc>\s*<lastmod>(.*?)</lastmod>', old))
day = sys.argv[1] if len(sys.argv) > 1 else max(mod.values())
open('sitemap.xml', 'w', encoding='utf-8').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
    f'  <url>\n    <loc>{B}{p}/{g}</loc>\n    <lastmod>{day}</lastmod>\n  </url>\n' for _, p, *_ in LANGS for g in PAGES) + '</urlset>\n')
if missing: sys.exit('번역이 없는 문구:\n' + '\n'.join(sorted(missing)))
print('ok')
