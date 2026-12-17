"""Rebuild site/sitemap.xml from the public pages (skips noindex pages), with lastmod from git history."""
import os, re, subprocess, datetime
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = R + '/site'
urls = []
for root, _, fs in os.walk(S):
    for f in fs:
        if f != 'index.html':
            continue
        p = os.path.join(root, f)
        h = open(p, encoding='utf-8').read()
        if re.search(r'<meta name="robots" content="[^"]*noindex', h):
            continue
        rel = os.path.relpath(root, S)
        path = '/' if rel == '.' else '/' + rel.replace(os.sep, '/') + '/'
        d = subprocess.run(['git', '-C', R, 'log', '-1', '--format=%cs', '--', os.path.relpath(p, R)], capture_output=True, text=True).stdout.strip()
        urls.append((path, d or datetime.date.today().isoformat()))
order = lambda u: (u[0] != '/', u[0].count('/'), u[0])
lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for path, d in sorted(urls, key=order):
    lines.append('  <url><loc>https://vanhornstays.com%s</loc><lastmod>%s</lastmod></url>' % (path, d))
lines.append('</urlset>')
open(S + '/sitemap.xml', 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
