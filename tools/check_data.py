"""Check the CoreLens company data (companies.js) before it goes live.

Run: python3 tools/check_data.py [--out report.md]
Errors stop the GitHub check (and so show a red cross on the pull request).
Warnings are listed for a person to look at but do not stop anything.

Fixed test case, from the ChatGPT plan for the company database: two different
companies trade under the symbol SVM (Silvercorp Metals on NYSE American and an
ASX-listed company). They must stay two separate companies with different ids,
names and full tickers; a merge or mix-up of the two is an error.
"""
import datetime as dt
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TYPES = {'Producer', 'Developer', 'Explorer', 'Royalty', 'Holding'}
CHK = {'ok', 'fixed', 'diff', 'nf'}
TICKER_RE = re.compile(r'^[A-Z]+:[A-Z0-9.\-]+$')
PRICE_STALE_DAYS = 14


def load():
    raw = (ROOT / 'companies.js').read_text(encoding='utf-8')
    data = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
    com_names = set(re.findall(r"name: '([^']+)'", (ROOT / 'data.js').read_text(encoding='utf-8')))
    return data, com_names


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and v == v


def check(data, com_names):
    err, warn = [], []
    C = data['companies']
    E = lambda c, m: err.append(f"{c.get('name', c.get('id', '?'))}: {m}")
    W = lambda c, m: warn.append(f"{c.get('name', c.get('id', '?'))}: {m}")

    for key in ('id', 'ticker', 'name'):
        for v, n in Counter(c.get(key) for c in C if c.get(key)).items():
            if n > 1:
                err.append(f'{n} companies share the {key} "{v}"')

    as_of = data.get('pricesAsOf') or max((c['price'] or {}).get('date', '') for c in C)
    as_of_d = dt.date.fromisoformat(as_of[:10]) if as_of else None

    for c in C:
        for f in ('id', 'name', 'type', 'com', 'ticker', 'country', 'desc'):
            if not c.get(f):
                E(c, f'missing {f}')
        if c.get('type') not in TYPES:
            E(c, f'unknown type "{c.get("type")}"')
        if c.get('com') and c['com'] not in com_names:
            E(c, f'commodity "{c["com"]}" has no entry in data.js, so the site files it under Diversified')
        if c.get('ticker') and not TICKER_RE.match(c['ticker']):
            W(c, f'ticker "{c["ticker"]}" is not in EXCHANGE:SYMBOL form')
        if c.get('id') and not re.match(r'^[a-z0-9\-]+$', c['id']):
            E(c, f'id "{c["id"]}" breaks page links (use lower-case letters, digits and hyphens)')

        p = c.get('price')
        if not p or not num(p.get('last')) or p['last'] <= 0:
            E(c, 'no usable share price')
        else:
            if not p.get('cur'):
                E(c, 'share price has no currency')
            if not p.get('date'):
                E(c, 'share price has no date')
            elif as_of_d and (as_of_d - dt.date.fromisoformat(p['date'])).days > PRICE_STALE_DAYS:
                W(c, f'share price from {p["date"]} is more than {PRICE_STALE_DAYS} days older than the rest ({as_of})')
            if num(p.get('lo')) and num(p.get('hi')) and not (p['lo'] <= p['last'] * 1.02 and p['last'] <= p['hi'] * 1.02):
                W(c, f'price {p["last"]} is outside its 52-week range {p["lo"]}-{p["hi"]}')

        r = c.get('rating')
        if r is not None:
            v = r.get('v')
            if not (isinstance(v, int) and 1 <= v <= 10):
                E(c, f'rating "{v}" is not a whole number from 1 to 10')
        if c.get('cap') is not None and (not num(c['cap']) or c['cap'] <= 0):
            E(c, f'market cap "{c["cap"]}" is not a positive number')

        if not (c.get('source') or {}).get('date'):
            W(c, 'no date for the reported figures')
        for f in c.get('figs') or []:
            if f.get('v') not in (None, '') and f.get('f') != 's' and not num(f['v']):
                E(c, f'figure "{f.get("l")}" is "{f["v"]}", not a number')
            k = f.get('chk')
            if k:
                if k.get('s') not in CHK:
                    E(c, f'figure "{f.get("l")}" has unknown check status "{k.get("s")}"')
                if not str(k.get('src', '')).startswith('http'):
                    W(c, f'figure "{f.get("l")}" check has no source link')
        for m in c.get('props') or []:
            if not (num(m.get('lat')) and num(m.get('lon')) and -90 <= m['lat'] <= 90 and -180 <= m['lon'] <= 180):
                E(c, f'property "{m.get("name")}" has an impossible map position')
        if not c.get('site'):
            W(c, 'no company website link')

    # same symbol on different exchanges: allowed, but must be clearly different companies
    by_sym = defaultdict(list)
    for c in C:
        if c.get('ticker'):
            by_sym[c['ticker'].split(':')[-1]].append(c)
    for sym, cs in by_sym.items():
        if len(cs) > 1 and len({x['name'].lower() for x in cs}) < len(cs):
            err.append(f'symbol {sym}: {len(cs)} listings carry the same company name; one company may be entered twice')
    svm = by_sym.get('SVM', [])
    if len(svm) != 2 or len({x['id'] for x in svm}) != 2 or not any(x['ticker'].startswith('AMEX:') for x in svm):
        err.append(f'SVM test case: expected two separate companies (one on NYSE American), found {[x["ticker"] for x in svm]}')
    return err, warn


def main():
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    data, com_names = load()
    err, warn = check(data, com_names)
    n = len(data['companies'])
    lines = ['# CoreLens data check', '', f'{n} companies checked: {len(err)} errors, {len(warn)} warnings.', '']
    if err:
        lines += ['## Errors (must be fixed before publishing)', ''] + [f'- {e}' for e in err] + ['']
    if warn:
        lines += ['## Warnings', ''] + [f'- {w}' for w in warn] + ['']
    text = '\n'.join(lines)
    print(text)
    if out:
        Path(out).write_text(text, encoding='utf-8')
    return 1 if err else 0


if __name__ == '__main__':
    sys.exit(main())
