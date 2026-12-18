"""Check every source link the CoreLens site shows (filings, company websites, news).

Run: python3 tools/check_links.py [--out report.md]
Exits 1 when a link is clearly broken (404, 410, DNS failure), so a scheduled
GitHub run turns red and GitHub emails the repository owner. Sites that refuse
automated visitors (401, 403, 429, 5xx from bot shields) are listed as
"could not confirm" and do not fail the run.
"""
import concurrent.futures as cf
import json
import re
import sys
import urllib.error
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL_RE = re.compile(r'https?://[^\s"\'<>\\)]+')
UA = 'Mozilla/5.0 (compatible; CoreLens-link-check/1.0)'


def load_links():
    raw = (ROOT / 'companies.js').read_text(encoding='utf-8')
    data = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
    where = defaultdict(set)
    for c in data['companies']:
        for u in URL_RE.findall(json.dumps(c)):
            where[u.rstrip('.,;')].add(c['name'])
    for extra in ('theses.js', 'alerts.js'):
        p = ROOT / extra
        if p.exists():
            for u in URL_RE.findall(p.read_text(encoding='utf-8')):
                where[u.rstrip('.,;')].add(extra)
    return where


def check(url):
    for method in ('HEAD', 'GET'):
        req = urllib.request.Request(url, method=method, headers={'User-Agent': UA, 'Accept': '*/*'})
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return url, r.status, ''
        except urllib.error.HTTPError as e:
            if method == 'HEAD' and e.code in (400, 403, 405, 406, 429, 500, 501, 503):
                continue
            return url, e.code, e.reason or ''
        except Exception as e:  # DNS, TLS, timeouts
            if method == 'HEAD':
                continue
            return url, None, type(e).__name__ + ': ' + str(e)[:120]
    return url, None, 'no answer'


def main():
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    where = load_links()
    with cf.ThreadPoolExecutor(12) as ex:
        results = list(ex.map(check, sorted(where)))
    broken = [r for r in results if r[1] in (404, 410) or (r[1] is None and re.search(r'gaierror|Name or service|NXDOMAIN|getaddrinfo', r[2]))]
    unsure = [r for r in results if r not in broken and (r[1] is None or r[1] >= 400)]
    lines = [f'# CoreLens link check', '', f'{len(results)} links checked: {len(results) - len(broken) - len(unsure)} work, '
             f'{len(broken)} broken, {len(unsure)} could not be confirmed (the site refused an automated visit or timed out).', '']
    for title, rows in (('Broken', broken), ('Could not confirm', unsure)):
        if rows:
            lines += [f'## {title}', '', '| Link | Answer | Shown for |', '|---|---|---|']
            lines += [f'| {u} | {s or ""} {m} | {", ".join(sorted(where[u]))[:120]} |' for u, s, m in rows]
            lines.append('')
    text = '\n'.join(lines)
    print(text)
    if out:
        Path(out).write_text(text, encoding='utf-8')
    return 1 if broken else 0


if __name__ == '__main__':
    sys.exit(main())
