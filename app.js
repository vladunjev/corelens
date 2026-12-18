(function () {
  const { COM, companies, mines, byId, DIMS, TYPES, built } = window.CL_DATA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)'];
  const PLURAL = { Producer: 'Producers', Developer: 'Developers', Explorer: 'Explorers', Royalty: 'Royalty companies', Holding: 'Holding companies' };
  const TYPE_NOTE = { Producer: 'Operating mines and revenue', Developer: 'Studying, permitting or building a first mine', Explorer: 'Drilling to find and define a deposit',
    Royalty: 'Royalties and streams on other companies\' mines', Holding: 'Shareholdings in other mining companies' };
  const MAIN_COMS = ['Au', 'Cu', 'Ag', 'U', 'W', 'REE', 'Oil', 'Gas'];
  const OG = c => c.com === 'Oil' || c.com === 'Gas';
  const comGroup = c => MAIN_COMS.includes(c.com) ? c.com : 'other';

  const TERMS = {
    c1: 'C1 cash cost: the direct cost to mine, process and deliver one pound of copper, after by-product credits. Copper producers report this rather than AISC, so CoreLens compares them on it. It leaves out sustaining capital, so it is lower than AISC would be.',
    aisc: 'All-in sustaining cost: what it costs to produce one unit of metal, including the spending needed to keep the mine running at its current rate.',
    grade: 'How much metal the rock holds. Higher grade usually means a lower cost per unit.',
    life: 'Years of production left at the current rate, counting reserves only.',
    mcap: 'Market capitalisation: the share price times the number of shares, in US dollars.',
    margin: 'The gap between the price the company realised and its AISC, as a share of the price.',
    ndebitda: 'Net debt divided by a year of EBITDA. Below zero means the company holds more cash than debt.',
    study: 'PEA, PFS and FS are economic studies of a planned mine, from the least to the most detailed.',
    npv: 'Net present value: what the planned mine is worth today according to its own study, after tax.',
    runway: 'Cash divided by yearly spending: how long the company can work before it must raise money.',
    resource: 'Metal contained in the resource estimate. Less certain than reserves.',
    dilution: 'Growth in the number of shares over twelve months. New shares shrink each holder\'s slice.',
    geo: 'Gold equivalent ounces: royalty and stream income converted to ounces of gold.',
    rating: 'One whole number from 1 to 10 on the CoreLens scale, built on a veteran resource investor\'s published method: the gap between price and value. 5 is fairly valued, 4 slightly cheap, 6 slightly expensive, 7 and worse not worth owning. Each open doubt costs one step. A 2 needs a realisable 50% discount, strong management and a metal not at a cyclical high; a 1 also a believable ten-fold case.',
    evnpv: 'Enterprise value against the net present value of reserves. Below 1 means the market price is less than what the reserves are worth at today\'s prices and costs.',
    pct: 'Score from 0 to 100 against companies of the same type. 100 is the best in the group on that measure.',
    tests: 'Six checks of risk: funding, management, economics, return on capital, share dilution and jurisdiction. Blank means no data or not used for this type.',
    ev: 'Enterprise value: what it would cost to buy the whole company. The value of all its shares, plus its debt, minus its cash.',
    ffp: 'Fully funded price: the value of all the shares today plus the money the company still has to raise to build its mine. That is closer to the real price a shareholder pays, because raising that money usually means new shares.',
    ffnav: 'The fully funded price divided by the mine\'s value (its NPV). Below 1 means you pay less than the mine is worth on the company\'s own numbers; above 1 means you pay more.',
    evcf: 'Enterprise value divided by one year of cash flow: how many years of today\'s cash flow you pay for. Fewer years is cheaper.',
    pnav: 'Share price against net asset value: what you pay for every dollar of assets the company holds.',
    nav: 'Net asset value: what the company\'s assets are worth, less what it owes.',
    cashflow: 'Cash the business actually brought in over the period, after its running costs. Only results already reported count, not forecasts.',
    irr: 'Internal rate of return: the yearly return the planned mine would earn on the money spent building it. The method looks for about 25% or more.',
    capex: 'Build cost: the money needed to construct the mine before it produces anything.',
    ebitda: 'Earnings before interest, tax, depreciation and amortisation: a rough measure of the cash a business makes from its operations.',
    band: 'The starting point of the rating, set only by how the price compares with the value. A fair price starts at 5; it takes roughly a doubling of price against value to move a whole step. Each open doubt then moves it one step worse.',
    tier: 'Deposit size. Tier 1 means the deposit holds at least about 1.2 million ounces of gold, 100 million ounces of silver, or the same value in another metal at today\'s prices: big enough to matter to a large miner. Copper has a higher bar, because large miners only chase very big copper deposits: about US$20 billion of recoverable copper in the ground. Tier 2 is smaller. It is a label, not a mark-down.',
    evnav: 'Enterprise value divided by what the company\'s streams and royalties will pay over their contract terms, at today\'s metal prices, discounted 5% a year, less ten years of running costs. Used when a stream steps down by contract, because then last year\'s cash flow overstates the years ahead.',
    evfcf: 'Enterprise value divided by the yearly cash flow the company expects once the royalties it already owns on mines now being built start paying, using the company\'s own published outlook. Future cash is discounted 5% a year to today.',
    reserve: 'Metal that a study has shown can be mined at a profit. More certain than a resource.',
    pea: 'Preliminary economic assessment: the first, roughest study of whether a mine could make money.',
    mgmt: 'Score from 1 to 5 for the team\'s record at this kind of task, from the company\'s own filings.'
  };
  const TEST_TEXT = {
    Funding: 'Funding', Management: 'Management record', 'Economic case': 'Economics of the mine or project', Return: 'Return on capital',
    Dilution: 'Share dilution', Jurisdiction: 'Jurisdiction'
  };
  const term = (k, label) => `<span class="term" tabindex="0" data-term="${k}">${label}</span>`;
  const LABEL_TERM = [[/^EV \/ NPV/, 'evnpv'], [/^Fully funded price \/ NAV/, 'ffnav'], [/^EV \/ forward cash flow/, 'evfcf'], [/^EV \/ value of its streams/, 'evnav'], [/^EV \/ cash flow/, 'evcf'], [/^Deposit size|^Tier/, 'tier'], [/^Price \/ NAV/, 'pnav'], [/^Enterprise value/, 'ev'],
    [/^(Market cap plus money still to raise|Fully funded price)/, 'ffp'], [/^Market cap$/, 'mcap'], [/NPV/, 'npv'], [/^Net asset value/, 'nav'], [/^Cash flow/, 'cashflow'], [/IRR/, 'irr'],
    [/(capex|build cost)/i, 'capex'], [/EBITDA/, 'ebitda'], [/^Starting band/, 'band'], [/^Share dilution/, 'dilution'], [/^Cash runway/, 'runway'], [/^Study stage|^Stage$/, 'study'], [/^Reserve/, 'reserve'], [/AISC/, 'aisc']];
  const lblTerm = l => { const m = LABEL_TERM.find(([re]) => re.test(l)); return m ? m[1] : null; };
  const tl = (l, t) => { const k = t || lblTerm(l); return k && TERMS[k] ? term(k, esc(l)) : esc(l); };

  const state = {
    compare: [null, null, null],
    map: { com: new Set(), stage: new Set(), sel: null, layers: new Set(['cities', 'roads', 'rail', 'ports', 'airports', 'power']) },
    grid: { group: 'type', stage: new Set(), com: new Set(), q: '' },
    ratings: { type: 'Producer', com: new Set(), size: 'all', sort: 'name', view: 'grid', tsort: 'rating', tdir: 1 }
  };
  try { const s = JSON.parse(localStorage.getItem('corelens.compare.v2')); if (Array.isArray(s) && s.length === 3) state.compare = s.map(x => byId[x] ? x : null); } catch (e) {}
  if (!state.compare.some(Boolean)) state.compare = ['newmont-corporation', 'barrick-mining-corporation', 'agnico-eagle-mines'].map(x => byId[x] ? x : null);
  const VIEW_KEY = 'corelens.views.v1';
  try {
    const v = JSON.parse(sessionStorage.getItem(VIEW_KEY) || 'null');
    if (v) ['grid', 'ratings'].forEach(k => Object.entries(v[k] || {}).forEach(([f, x]) => {
      if (!(f in state[k])) return;
      if (state[k][f] instanceof Set) state[k][f] = new Set(Array.isArray(x) ? x : []);
      else if (typeof x === typeof state[k][f]) state[k][f] = x;
    }));
  } catch (e) {}
  const saveViews = () => { try {
    const pack = o => Object.fromEntries(Object.entries(o).map(([f, x]) => [f, x instanceof Set ? [...x] : x]));
    sessionStorage.setItem(VIEW_KEY, JSON.stringify({ grid: pack(state.grid), ratings: pack(state.ratings) }));
  } catch (e) {} };
  const saveCompare = () => { try { localStorage.setItem('corelens.compare.v2', JSON.stringify(state.compare)); } catch (e) {} };

  /* ---------- formatting ---------- */
  const comma = v => Math.round(v).toLocaleString('en-US');
  const num = v => { const a = Math.abs(v); if (Number.isInteger(v)) return comma(v); return a >= 100 ? comma(v) : a >= 10 ? v.toFixed(1) : v.toFixed(a < 1 ? 2 : 1); };
  const money = m => (m < 0 ? '−' : '') + (Math.abs(m) >= 1e6 ? '$' + (Math.abs(m) / 1e6).toFixed(2) + 'T' : Math.abs(m) >= 1000 ? '$' + (Math.abs(m) / 1000).toFixed(1) + 'B' : '$' + comma(Math.abs(m)) + 'M');
  const NA = '<span class="na">n/a</span>';
  const DASH = '<span class="na">—</span>';
  function fig(f) {
    if (f.v == null || f.v === '') return NA;
    const u = f.u ? ` <small>${esc(f.u)}</small>` : '';
    switch (f.f) {
      case 's': return esc(f.v);
      case 'm': return money(f.v);
      case 'pct': return (f.v * 100).toFixed(Math.abs(f.v) < 0.1 && f.v !== 0 ? 1 : 0) + '%';
      case 'x': return f.v.toFixed(2) + '×';
      case 'usd': return '$' + num(f.v);
      case 'usd2': return '$' + f.v.toFixed(2);
      default: return num(f.v) + u;
    }
  }
  const getFig = (c, label) => c.figs.find(f => f.l === label);
  const date = s => s ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'date not recorded';

  /* ---------- small components ---------- */
  const MID = [84, 92, 104], GOOD = [66, 153, 245], BAD = [238, 98, 96];
  function ratingColor(r) {
    const t = r <= 5 ? [1, 0.78, 0.56, 0.36, 0.16][r - 1] : [0.16, 0.36, 0.56, 0.78, 1][r - 6];
    const to = r <= 5 ? GOOD : BAD, c = MID.map((v, i) => Math.round(v + (to[i] - v) * t));
    const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    return { bg: `rgb(${c})`, ink: lum > 0.42 ? '#0a0d12' : '#ffffff' };
  }
  const rate = (r, size) => {
    if (r == null) return `<span class="rate nr ${size || ''}" data-tip="Not rated yet: not enough data for a rating. This company is shown with its risk checks instead." aria-label="Not rated yet">–</span>`;
    const c = ratingColor(r);
    return `<span class="rate ${size || ''}" style="--rc:${c.bg};--ri:${c.ink}" data-term="rating" aria-label="Rating ${r} of 10">${r}</span>`;
  };
  const pips = r => `<span class="pips" aria-hidden="true">${Array.from({ length: 10 }, (_, i) =>
    `<i style="background:${i + 1 === r ? ratingColor(r).bg : 'var(--surface-3)'}"></i>`).join('')}</span>`;
  const elTile = (k, size) => `<span class="el ${size || ''}" data-tip="${COM[k].name}"><small>${COM[k].z}</small>${k === 'Div' ? '∑' : k === 'REE' ? 'Ln' : k}</span>`;
  const seed = s => { let a = 0; for (const ch of s) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return a || 1; };
  function coreArt(id) {
    let a = seed(id);
    const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const cols = ['#232a35', '#2c3440', '#37404d', '#403c35', '#4e4439', '#2f3b47', '#283039'];
    let x = 0, out = '';
    while (x < 100) {
      const vein = r() < 0.1, w = vein ? 0.9 : 3 + r() * 10;
      out += `<rect x="${x.toFixed(1)}" width="${(w + 0.3).toFixed(1)}" height="10" fill="${vein ? '#d6ae5a' : cols[Math.floor(r() * cols.length)]}"/>`;
      x += w;
    }
    return `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
  }
  let crestN = 0;
  function crest(c) { // stand-in until the official logo is collected: a hexagon of strata with the ticker
    let a = seed(c.id);
    const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const tones = ['#2c3440', '#3a4452', '#5a4c3b', '#2f3b47', '#463f36', '#4a5566'], ang = -40 + Math.floor(r() * 6) * 16, id = 'cr' + (crestN++);
    let y = -24, bands = '';
    while (y < 88) {
      const vein = r() < 0.17, h = vein ? 1.8 : 5 + r() * 11;
      bands += `<rect x="-32" y="${y.toFixed(1)}" width="128" height="${(h + 0.4).toFixed(1)}" fill="${vein ? '#d6ae5a' : tones[Math.floor(r() * tones.length)]}"/>`; y += h;
    }
    const hex = 'M32 3l25 14.5v29L32 61 7 46.5v-29z', t = c.mono, fs = t.length <= 2 ? 25 : t.length === 3 ? 20 : 16;
    return `<svg class="crest" viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="${id}"><path d="${hex}"/></clipPath></defs>
      <g clip-path="url(#${id})"><g transform="rotate(${ang} 32 32)">${bands}</g><rect width="64" height="64" fill="#0a0d12" opacity=".3"/></g>
      <path d="${hex}" fill="none" stroke="#d6ae5a" stroke-width="1.5"/>
      <text x="32" y="${32 + fs * 0.36}" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="700" font-size="${fs}" fill="#ffffff" stroke="#0a0d12" stroke-width="3" paint-order="stroke">${esc(t)}</text></svg>`;
  }
  const coHref = id => '#company-' + id;
  const byName = (a, b) => a.name.localeCompare(b.name);
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  const profileTip = c => 'Against other ' + PLURAL[c.type].toLowerCase() + ' (0 to 100): ' + c.dims.map(d => `${d.label} ${d.v == null ? 'n/a' : d.v}`).join(' · ');
  const cardStats = c => {
    const pick = { Producer: ['Annual production', 'AISC'], Developer: ['After-tax NPV', 'After-tax IRR'], Explorer: ['Cash', 'Cash runway'],
      Royalty: ['Revenue', 'Attributable GEOs, 12 months'], Holding: ['Portfolio NAV', 'Price / NAV'] }[c.type];
    const short = { 'Annual production': 'Production', 'After-tax NPV': 'NPV', 'After-tax IRR': 'IRR', 'Attributable GEOs, 12 months': 'GEOs', 'Portfolio NAV': 'NAV' };
    return [['Mkt cap', c.cap == null ? null : money(c.cap), 'USD']].concat(pick.map(l => {
      const f = getFig(c, l); if (!f || f.v == null) return [short[l] || l, null, ''];
      const u = f.u || ''; return [short[l] || l, fig(Object.assign({}, f, { u: null })), u.length > 14 ? u.split(' ')[0] : u];
    }));
  };
  function card(c) {
    const on = state.compare.includes(c.id);
    return `<article class="card">
      <button class="card-main" data-open="${c.id}" aria-label="${esc(c.name)}, ${c.rating ? 'rating ' + c.rating + ' of 10' : 'not rated yet'}. Open profile">
        <span class="core">${coreArt(c.id)}</span>
        <span class="card-head">${elTile(c.com)}<span class="card-name"><b>${esc(c.name)}</b><i>${esc(c.ticker || '')} · ${c.type}</i></span>${rate(c.rating)}</span>
        <span class="card-stats">${cardStats(c).map(([l, v, u]) => `<span><i>${l}</i><b>${v == null ? '—' : v}</b><em>${v == null ? 'no data' : esc(u)}</em></span>`).join('')}</span>
        <span class="mini" style="grid-template-columns:repeat(${c.dims.length},1fr)" data-tip="${esc(profileTip(c))}">${c.dims.map(d => d.v == null
          ? '<i class="none"></i>' : `<i style="--v:${d.v}%"></i>`).join('')}</span>
      </button>
      <button class="cmp-toggle" data-cmp="${c.id}" aria-pressed="${on}">${on ? 'In comparison' : 'Add to compare'}</button>
    </article>`;
  }
  const chip = (group, val, label, set) => `<button class="chip" data-chip="${group}" data-val="${val}" aria-pressed="${set.has(val)}">${label}</button>`;
  const comChips = (group, set) => MAIN_COMS.map(k => chip(group, k, `<b>${k}</b> ${COM[k].name}`, set)).join('') + chip(group, 'other', 'Other', set);
  const head = (title, sub) => `<div class="view-head"><h1>${title}</h1><p>${sub}</p></div>`;

  /* ---------- tooltip + toast ---------- */
  const tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const r = tip.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    tip.style.left = Math.max(8, Math.min(W - r.width - 8, x + 14)) + 'px';
    tip.style.top = (y + 18 + r.height > H ? y - r.height - 12 : y + 18) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };
  const tipFor = el => el.dataset.term ? `<b>${esc(el.textContent.trim()) || 'Rating'}</b>${TERMS[el.dataset.term]}` : esc(el.dataset.tip);
  const coTip = c => `<b>${esc(c.name)}</b>${COM[c.com].name} · ${c.type} · ${esc(c.ticker || '')}<br>${c.rating ? 'Rating ' + c.rating + ' of 10' : 'Not rated yet'}${c.cap ? ' · Market cap ' + money(c.cap) : ''}<br>${esc(c.juris || '')}`;
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[data-term],[data-tip]'), co = e.target.closest && e.target.closest('.tile[data-co]');
    if (co) showTip(coTip(byId[co.dataset.co]), e.clientX, e.clientY);
    else if (el) showTip(tipFor(el), e.clientX, e.clientY); else if (!e.target.closest('canvas,[data-hov]')) hideTip();
  });
  document.addEventListener('focusin', e => {
    const el = e.target.closest && e.target.closest('[data-term]');
    if (el) { const r = el.getBoundingClientRect(); showTip(tipFor(el), r.left, r.bottom - 10); }
  });
  document.addEventListener('focusout', hideTip);
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }

  /* ---------- charts ---------- */
  const svgEl = (w, h, body, label) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const rated = companies.filter(c => c.rating);

  function ratingChart(el) {
    const w = el.clientWidth, h = 210, L = 30, B = 44, T = 10, counts = Array.from({ length: 10 }, (_, i) => rated.filter(c => c.rating === i + 1).length);
    const max = Math.max(...counts, 3), band = (w - L - 8) / 10, bw = Math.min(24, band * 0.62), y = v => T + (h - T - B) * (1 - v / max);
    const step = max > 12 ? 5 : max > 6 ? 2 : 1;
    let s = '';
    for (let t = 0; t <= max; t += step) s += `<line class="grid" x1="${L}" x2="${w}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
    counts.forEach((k, i) => {
      const x = L + band * i + band / 2, top = y(k), names = rated.filter(c => c.rating === i + 1).map(c => c.name).sort().join(', ');
      if (k) s += `<path d="M${x - bw / 2} ${y(0)}V${top + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z" fill="${ratingColor(i + 1).bg}"/>`;
      s += `<text class="tick" x="${x}" y="${h - B + 18}" text-anchor="middle">${i + 1}</text>
        <rect data-hov="1" data-tip="Rating ${i + 1}: ${n(k, 'company', 'companies')}${k ? ' (' + esc(names) + ')' : ''}" x="${x - band / 2}" y="${T}" width="${band}" height="${h - T - B}" fill="transparent"/>`;
    });
    s += `<line class="axis" x1="${L}" x2="${w}" y1="${y(0)}" y2="${y(0)}"/><text class="tick" x="${L}" y="${h - 6}">Rating, 1 to 10</text><text class="tick" x="${w}" y="${h - 6}" text-anchor="end">Companies</text>`;
    el.innerHTML = svgEl(w, h, s, 'Number of companies at each rating from 1 to 10');
  }

  const goldCurve = companies.filter(c => c.type === 'Producer' && c.com === 'Au').map(c => {
    const p = getFig(c, 'Annual production'), a = getFig(c, 'AISC'), rp = getFig(c, 'Realized price');
    return p && a && p.v && a.v && p.u === 'koz' && /oz Au/.test(a.u || '') ? { c, prod: p.v, aisc: a.v, price: rp && rp.v } : null;
  }).filter(Boolean).sort((a, b) => a.aisc - b.aisc);
  const medPrice = (() => { const v = goldCurve.map(x => x.price).filter(Boolean).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; })();
  const shortName = s => s.replace(/\b(Corporation|Corp|Inc|Limited|Ltd|plc|Mines|Mining|Company|Co|Resources|Group|NL)\b\.?/gi, '').replace(/\s+/g, ' ').trim();
  function costCurve(el) {
    const list = goldCurve, w = el.clientWidth, h = 320, L = 54, R = 12, T = 26, B = 44, total = list.reduce((a, x) => a + x.prod, 0);
    const ymax = Math.ceil(Math.max(medPrice || 0, ...list.map(x => x.aisc)) / 1000) * 1000 + 500;
    const x = v => L + (w - L - R) * v / total, y = v => T + (h - T - B) * (1 - v / ymax);
    let s = '';
    for (let t = 0; t <= ymax; t += 1000) s += `<line class="grid" x1="${L}" x2="${w - R}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${comma(t)}</text>`;
    let cum = 0;
    list.forEach(({ c, prod, aisc }) => {
      const x0 = x(cum) + 0.5, x1 = x(cum + prod) - 0.5, bw = Math.max(1, x1 - x0), top = y(aisc), r = Math.min(4, bw / 2);
      s += `<path class="blk" data-hov="1" data-open="${c.id}" tabindex="0" role="button" aria-label="${esc(c.name)}, AISC $${comma(aisc)} per ounce"
        data-tip="${esc(c.name)}: AISC $${comma(aisc)}/oz, ${comma(prod)} koz a year (as reported, annualised)"
        d="M${x0} ${y(0)}V${top + r}q0-${r} ${r}-${r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y(0)}z" fill="var(--s1)"/>`;
      if (bw > 70) s += `<text class="lbl" x="${x0 + bw / 2}" y="${top - 8}" text-anchor="middle">${esc(shortName(c.name))}</text>`;
      cum += prod;
    });
    const step = total > 20000 ? 5000 : total > 8000 ? 2000 : 1000;
    for (let t = 0; t <= total; t += step) s += `<text class="tick" x="${x(t)}" y="${h - B + 18}" text-anchor="middle">${comma(t)}</text>`;
    s += `<line class="axis" x1="${L}" x2="${w - R}" y1="${y(0)}" y2="${y(0)}"/>`;
    if (medPrice) s += `<line x1="${L}" x2="${w - R}" y1="${y(medPrice)}" y2="${y(medPrice)}" stroke="var(--accent)" stroke-width="1.5"/>
      <text class="lbl" x="${w - R}" y="${y(medPrice) - 8}" text-anchor="end">Median realised gold price $${comma(medPrice)}/oz</text>`;
    s += `<text class="tick" x="${L - 46}" y="12">AISC, $/oz</text><text class="tick" x="${w - R}" y="${h - 6}" text-anchor="end">Cumulative annual production, koz</text>`;
    el.innerHTML = svgEl(w, h, s, 'Cost curve for gold producers: AISC against cumulative production');
  }

  const DIM_FIG = { Grade: 'Reserve grade', IRR: 'After-tax IRR', 'Permit status': 'Permits', 'Funding coverage': 'Cash / capex', 'Share dilution': 'Share dilution, 12 months',
    'Capex intensity': 'Initial capex', 'Resource growth': 'Resource growth, 12 months', 'Attributable GEOs': 'Attributable GEOs, 12 months', 'GEO growth guided': 'GEO guidance, next 12 months',
    'Long-term outlook': 'Long-term GEO outlook', 'Largest asset share': 'Largest asset, share of revenue', Advancement: 'Stage' };
  const dimFig = (c, label) => {
    if (label === 'Management') return c.mgmt ? c.mgmt.score.toFixed(1) + ' / 5' : null;
    if (label === 'Jurisdiction') return c.juris || null;
    let f;
    if (label === 'Unit cost') f = getFig(c, 'C1 cash cost') || getFig(c, 'AISC');
    else if (label === 'Cost margin') f = getFig(c, 'C1 margin') || getFig(c, 'AISC margin');
    else if (label === 'Mine life' && c.type === 'Producer') f = getFig(c, 'Reserve life');
    else if (label === 'AISC' && c.type === 'Developer') f = getFig(c, 'AISC (study)');
    else f = getFig(c, DIM_FIG[label] || label);
    if (!f || f.v == null || f.v === '') return null;
    const name = label === 'Unit cost' || label === 'Cost margin' ? (f.l.startsWith('C1') ? 'C1 ' : 'AISC ') : '';
    return name + fig(f).replace(/<[^>]+>/g, '');
  };
  // what each profile measure means, and which way is better
  const DIM_INFO = {
    'Unit cost': 'Cost to produce one unit of metal (AISC; C1 cash cost for copper). Lower is better.',
    'Cost margin': 'Share of the metal price left after unit cost. Higher is better.',
    'Grade': 'Metal per tonne of ore in reserves. Higher means more metal for the same mining effort.',
    'Recovery': 'Share of the metal in the ore that the plant gets out. Higher is better.',
    'Mine life': 'Years of production left in reserves (or in the study plan). Longer is better.',
    'G&A per unit': 'Head-office cost per unit produced. Lower is better.',
    'Net debt / EBITDA': 'Years of earnings needed to repay net debt. Lower is safer.',
    'FCF yield': 'Free cash flow as a share of market value. Higher means more cash for each dollar invested.',
    'Management': 'Track record of the people running the company, scored out of 5. Higher is better.',
    'EV / EBITDA': 'Company value against yearly earnings. Lower means cheaper.',
    'Study stage': 'How far the engineering studies have gone (PEA, PFS, FS). Further along is less risky.',
    'Permit status': 'How far the permits needed to build are. Further along is less risky.',
    'NPV / market cap': 'Study value of the project against what the market pays. Higher means cheaper.',
    'IRR': 'Yearly return the study expects on the build cost. Higher is better.',
    'Capex intensity': 'Build cost for each unit of yearly production. Lower is better.',
    'AISC': 'Expected all-in cost per unit from the study. Lower is better.',
    'Funding coverage': 'Cash on hand against the build cost. Higher means less money to raise.',
    'Share dilution': 'Growth in the share count over 12 months. Lower is better for existing holders.',
    'Jurisdiction': 'How safe and predictable the country is for mining. Higher is safer.',
    'Cash runway': 'Years the cash lasts at the current spending rate. Longer is better.',
    'G&A share of spend': 'Share of spending that goes to overhead instead of the ground. Lower is better.',
    'Dilution overhang': 'Options and warrants that could add shares later. Lower is better.',
    'Best intercept': 'Best drill result (grade × width). Higher points to a richer deposit.',
    'Drill hit rate': 'Share of holes that hit meaningful mineralisation. Higher is better.',
    'Resource growth': 'Change in contained metal over 12 months. Higher is better.',
    'Discovery cost': 'Exploration spent per ounce of resource found. Lower is better.',
    'EV per resource oz': 'What the market pays per ounce in the ground. Lower means cheaper.',
    'Advancement': 'How far the project has moved toward a mine. Further along is less risky.',
    'Attributable GEOs': 'Gold-equivalent ounces received in a year. More means a bigger cash flow.',
    'GEO growth guided': 'Growth the company guides for next year. Higher is better.',
    'Long-term outlook': 'Growth the company sees over five years or so. Higher is better.',
    'EBITDA margin': 'Share of revenue kept as cash earnings. Higher is better.',
    'G&A per attributable oz': 'Overhead per ounce received. Lower is better.',
    'Largest asset share': 'Share of revenue from the single biggest asset. Lower means better spread risk.',
    'Producing interests': 'Number of royalties and streams already paying. More is better.',
    'EV per attributable oz': 'What the market pays per ounce received each year. Lower means cheaper.',
    'Price / NAV': 'Share price against net asset value. Lower means cheaper.',
    'Dividend yield': 'Yearly dividend as a share of the price. Higher is better.',
  };
  // 0 = dark red, 50 = yellow, 100 = dark green
  const scoreCol = v => { if (v == null) return 'var(--surface-3)'; const stops = [[0, [139, 26, 26]], [25, [214, 80, 40]], [50, [230, 194, 41]], [75, [120, 180, 70]], [100, [26, 122, 58]]];
    let i = 0; while (i < stops.length - 2 && v > stops[i + 1][0]) i++; const [a, ca] = stops[i], [b, cb] = stops[i + 1], t = (v - a) / (b - a);
    return `rgb(${ca.map((x, k) => Math.round(x + (cb[k] - x) * t)).join(',')})`; };
  const verdict = v => v == null ? 'No data' : v >= 67 ? 'Good' : v >= 34 ? 'Average' : 'Weak';
  function radar(el, sel) {
    if (!el) return;
    const dims = sel.length ? sel[0].c.dims.map(d => d.label) : [];
    const w = el.clientWidth, size = Math.min(w, 540), h = size * 0.84, cx = w / 2, cy = h / 2 + 4, R = Math.max(64, Math.min(size * 0.3, (w / 2 - 110) / 1.06)), k = dims.length;
    if (k < 3) { el.innerHTML = '<p class="empty">Not enough measures for a profile.</p>'; return; }
    const pt = (i, v) => { const a = (-90 + i * 360 / k) * Math.PI / 180; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
    const ring = v => dims.map((_, i) => pt(i, v).map(x => x.toFixed(1)).join(',')).join(' ');
    let s = '';
    [25, 50, 75, 100].forEach(v => { s += `<polygon points="${ring(v)}" fill="none" class="${v === 50 ? 'axis' : 'grid'}"/>`; });
    dims.forEach((d, i) => {
      const e = pt(i, 100), l = pt(i, 118), anchor = Math.abs(l[0] - cx) < 8 ? 'middle' : l[0] > cx ? 'start' : 'end';
      s += `<line class="grid" x1="${cx}" y1="${cy}" x2="${e[0]}" y2="${e[1]}"/><text class="lbl sm" x="${l[0]}" y="${l[1] + 4}" text-anchor="${anchor}">${esc(d)}</text>`;
    });
    sel.forEach(({ c, col }) => {
      const P = c.dims.map((d, i) => pt(i, d.v == null ? 0 : d.v));
      s += `<polygon points="${P.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity=".1" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
    });
    sel.forEach(({ c, col }) => c.dims.forEach((d, i) => {
      const p = pt(i, d.v == null ? 0 : d.v);
      const pc = sel.length === 1 ? scoreCol(d.v) : col;
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="${sel.length === 1 ? 5 : 4}" fill="${d.v == null ? 'var(--surface)' : pc}" stroke="${d.v == null ? col : 'var(--surface)'}" stroke-width="2"/>
        <circle data-hov="1" data-tip="${esc(c.name)}, ${esc(d.label)}: ${dimFig(c, d.label) ? esc(dimFig(c, d.label)) + ', ' : ''}${d.v == null ? 'no score' : 'score ' + d.v + ' of 100 vs peers (' + verdict(d.v).toLowerCase() + ')'}. ${esc(DIM_INFO[d.label] || '')}" cx="${p[0]}" cy="${p[1]}" r="12" fill="transparent"/>`;
    }));
    el.innerHTML = svgEl(w, h, s, 'Radar chart of profile scores against companies of the same type');
  }

  /* ---------- risk and potential ---------- */
  const POT = { Developer: ['After-tax NPV', 'NPV / market cap', 'After-tax IRR', 'Cash / capex'], Explorer: ['Resource, contained metal', 'EV per resource oz', 'Resource growth, 12 months', 'Cash runway'],
    Royalty: ['Attributable GEOs, 12 months', 'GEO guidance, next 12 months', 'Price / NAV', 'Dividend yield'], Holding: ['Portfolio NAV', 'Price / NAV', 'NAV per share growth, 12 months', 'Largest holding'] };
  function testsList(c) {
    const keys = Object.keys(TEST_TEXT);
    return `<ul class="checks">${keys.map(k => {
      const v = c.tests[k];
      return `<li class="${v === 'Fail' ? 'fail' : v === 'Pass' ? 'pass' : 'blank'}"><span>${TEST_TEXT[k]}</span><b>${v === 'Fail' ? 'Concern' : v === 'Pass' ? 'Clear' : 'No data'}</b></li>`;
    }).join('')}</ul>`;
  }
  const itemVal = (c, it) => it.l === 'Management' || it.l === 'Management score' ? (c.mgmt ? c.mgmt.score.toFixed(1) + ' <small>/ 5</small>' : NA)
    : it.l === 'Jurisdiction' ? esc(c.juris || '') : it.fig && getFig(c, it.fig) ? fig(getFig(c, it.fig)) : NA;
  const fmtM = m => !m || m.v == null ? NA : m.l === 'EV / in-ground value' ? (m.v * 100).toFixed(m.v < 0.01 ? 2 : 1) + '%' : m.l === 'His rank' ? String(m.v) : m.v.toFixed(m.v >= 10 ? 1 : 2) + '×';
  const hisTxt = h => !h ? '' : h.stance === 'Suspended' ? 'The expert suspended his rank' : h.stance === 'Pass' ? 'The expert declined to rank it'
    : h.stance === 'Sold' ? 'The expert sold it' + (h.rank ? ` (last rank ${h.rank}, ${date(h.date)})` : '')
    : h.rank ? `The expert ranked it ${h.rank} on ${date(h.date)}${h.chg != null ? `; the share price is ${h.chg >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(h.chg * 100))}% since, which at one step per doubling makes it about ${h.now} today` : ''}`
    : h.stance === 'Owns' ? 'The expert owns shares but has not ranked it publicly' : '';
  const MEASURE_INFO = { 'EV / NPV': 'Below 1× the price pays for the reserves and the upside is free: "slightly cheap" in the method.',
    'Fully funded price / NAV': 'Market value once the build money is raised, against project value plus cash. The method compares on the fully funded share count.',
    'EV / cash flow': 'The method values a streamer\'s cash flow at about 15 to 17 times.', 'EV / forward cash flow': 'The method values a streamer\'s cash flow at about 15 to 17 times, and counts royalties on mines being built rather than only last year\'s cash.', 'EV / value of its streams': 'The method pays about 1.1 to 1.2 times what a royalty company\'s streams are worth.', 'Price / NAV': 'What the shares cost against the net value of everything the company holds. The method pays more than 1.1 to 1.2 times NAV only for royalties on large, long-lived assets.' };
  const BAND_INFO = { 'EV / NPV': 'Below about 0.77× is 4 (3 at 0.65× or less for a top-quality producer with no doubts), up to 2.2× is 5, up to 4.5× is 6, above is 7',
    'Fully funded price / NAV': 'Below about 0.77× is 4, up to 2.2× is 5, up to 4.5× is 6, above is 7. A project not yet built does not start better than 4',
    'EV / cash flow': 'Below about 10× is 4 (3 at 8.5× or less with no doubts), up to 29× is 5, up to 60× is 6, above is 7. A fair price is about 17×', 'EV / forward cash flow': 'Below about 10× is 4 (3 at 8.5× or less with no doubts), up to 29× is 5, up to 60× is 6, above is 7. A fair price is about 17×',
    'Price / NAV': 'Below about 0.77× is 4, up to 2.2× is 5, up to 4.5× is 6, above is 7',
    'EV / value of its streams': 'Below about 0.7× is 4 (3 at 0.6× or less with no doubts), up to 2× is 5, up to 4.2× is 6, above is 7. A fair price is about 1.2×' };
  const valueInfo = (c, r) => { const k = r.calc;
    if (r.nav) return 'What its streams will pay over their contract terms at today\'s metal prices, discounted 5% a year to today, less ten years of overhead. Each stream is in the rows below.';
    if (c.type === 'Producer' && OG(c)) return 'The company\'s own reserves report: oil and gas still to be produced, after costs, discounted at 10% a year (the rate the market uses for oil and gas). The note below says which reserves, which prices and whether before or after tax.';
    if (c.type === 'Producer') return 'Reserves at today\'s prices and costs, after tax, plus a discounted share of reserves at projects not yet producing.';
    if (k && k.basis === 'case') return k.info;
    if (k && k.basis === 'today') return `The study's output and costs at today's ${k.unit === 'Cu' ? 'copper' : k.unit === 'Au' ? 'gold' : 'silver'} price (US$${num(k.price)}), after 30% tax, discounted at ${(k.rate * 100).toFixed(0)}% from year ${k.t}, less the ${money(k.capex)} build cost. The study's own NPV: ${k.snpv == null ? 'not recorded' : money(k.snpv)}.`;
    if (k) return 'The study\'s own after-tax NPV (no metal price is recorded here for this metal).';
    return ''; };
  const paidInfo = (c, r) => r.calc ? `Market cap ${money(r.calc.mc)} plus ${money(r.calc.raise_)} still to raise (cash ${money(r.calc.cash)} against the build cost)` : c.type === 'Producer' || /^Enterprise value/.test(r.paid.l) ? 'Market cap plus net debt' + (r.nav ? ` (debt US$${num(r.nav.debt)}M drawn after 30 Sep 2026 to buy the Tongon stream; cash and metal held US$${num(r.nav.cash)}M after paying for it)` : '') : 'Share price times shares';
  const stepLab = s => s.n === 0 ? 'No change' : s.n >= 99 ? 'Set to 10' : s.n > 0 ? `${s.n} step${s.n > 1 ? 's' : ''} worse` : `${-s.n} step${s.n < -1 ? 's' : ''} better`;
  const stepNum = s => s.n === 0 ? '0' : s.n >= 99 ? '10' : (s.n > 0 ? '+' : '−') + Math.abs(s.n);
  const PLAIN_BAND = { 3: 'a low price for what you get', 4: 'somewhat below what it is worth', 5: 'about what it is worth', 6: 'a bit more than it is worth', 7: 'well above what it is worth' };
  const xTimes = v => v >= 10 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '');
  const plainStep = w => { w = w.replace(/^Open question:\s*/, '').replace(/^High risk:\s*/, '');
    if (/^Share count up/.test(w)) return 'the company issued many new shares in the past year, which shrinks each existing holder’s slice';
    if (/^Cash covers about/.test(w)) return 'its cash runs out within a year, so it will soon need to raise money, usually by selling new shares';
    if (/^Project return below/.test(w)) return 'the planned mine’s return is lower than the method likes (it wants roughly a 25% yearly return and a value at least twice the build cost)';
    if (/^Net debt/.test(w)) return 'it carries a lot of debt compared with the cash it makes';
    if (/^Quality/.test(w)) return 'its business or balance sheet is weak compared with other producers';
    if (/^Management/.test(w)) return 'its management has not yet shown success at this kind of task';
    return w.charAt(0).toLowerCase() + w.slice(1).replace(/\.$/, ''); };
  // Main risk / open question and greatest strength (theses.js, window.CL_THESIS)
  const thesisPanel = c => { const T = (window.CL_THESIS || {})[c.id]; if (!T) return '';
    const srcs = a => (a || []).length ? `<p class="th-src">Source: ${a.map(x => x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.l || 'link')}</a>` : esc(x.l)).join(' · ')}</p>` : '';
    const news = (T.news || []).map(n => `<li><span class="th-d">${date(n.d)}</span> ${esc(n.t)}${n.check ? `<p class="th-chk"><b>Rating check:</b> ${esc(n.check)}</p>` : ''}${srcs(n.src)}</li>`).join('');
    return `<section class="panel span-6 thesis th-risk"><p class="eyebrow">${T.risk.q ? 'The unanswered question' : 'The main risk'}</p><p class="th-t">${esc(T.risk.t)}</p>${srcs(T.risk.src)}</section>
      <section class="panel span-6 thesis th-bull"><p class="eyebrow">The greatest strength</p><p class="th-t">${esc(T.bull.t)}</p>${srcs(T.bull.src)}</section>
      ${news ? `<section class="panel span-12 thesis th-news"><h2>In the news</h2><ul class="th-list">${news}</ul></section>` : ''}
      <p class="span-12 th-note">Updated ${date(T.asof)}. CoreLens treats every piece of company news as a possible rating change: each story is checked against the rating method, and most do not move the rating.</p>`; };
  const plainSummary = c => { const r = c.rate; if (!r || r.basis === 'his' || r.measure.v == null && !(r.value && r.value.v <= 0)) return '';
    const m = r.measure.v, out = [];
    if (r.measure.l === 'EV / NPV') out.push(`${esc(c.name)} runs operating mines. Buying the whole company would cost about ${money(r.paid.v)} (its shares plus debt, minus cash). The metal its mines can still produce is worth about ${money(r.value.v)} today, after costs and tax. So you would pay ${xTimes(m)}× what its mines are worth: ${PLAIN_BAND[r.band]}.`);
    else if (r.measure.l === 'Fully funded price / NAV') out.push(`${esc(c.name)} ${c.type === 'Explorer' ? 'has found a deposit and published a study of a mine on it' : 'plans to build a mine'}. ${r.calc && r.calc.basis === 'today' ? 'At today’s metal price that mine is worth' : 'The company’s own study values that mine at'} about ${money(r.value.v)} after tax. Buying the company and paying the ${r.calc ? money(r.calc.raise_) : ''} still needed to build it would cost about ${money(r.paid.v)}. So you would pay ${xTimes(m)}× what the mine is worth: ${PLAIN_BAND[r.band]}.`);
    else if (r.measure.l === 'EV / cash flow') out.push(r.value.v != null && r.value.v > 0
      ? (r.fwd ? `${esc(c.name)} earns a share of other companies’ mines without running them itself. Over the past year that brought in about ${money(r.value.v)} of cash. Counting the royalties it already owns on mines that are being built, the company’s own outlook points to about ${money(r.fwd.cf)} a year in today’s money. Buying the whole company would cost about ${money(r.paid.v)}, which is ${xTimes(r.fwd.v)} years of that future cash. The method treats about 15 to 17 years as a fair price, so this is ${PLAIN_BAND[r.band]}.`
        : `${esc(c.name)} earns a share of other companies’ mines without running them itself. Over the past year that brought in about ${money(r.value.v)} of cash. Buying the whole company would cost about ${money(r.paid.v)}, which is ${xTimes(m)} years of that cash. It has published no outlook beyond that, so only delivered cash counts. The method treats about 15 to 17 years as a fair price, so this is ${PLAIN_BAND[r.band]}.`)
      : `${esc(c.name)} earns a share of other companies’ mines without running them itself, but it is not yet bringing in more cash than it spends. With no cash flow yet, you are paying only for hopes, so the method starts it at the expensive end.`);
    else if (r.measure.l === 'EV / value of its streams') out.push(`${esc(c.name)} earns a share of other companies’ mines without running them itself. Its streams pay less in the years ahead by contract, so CoreLens adds up what they will actually pay at today’s metal prices instead of using last year’s cash: about ${money(r.value.v)} in today’s money, after overhead. Buying the whole company, including the debt it took on to buy its newest stream, would cost about ${money(r.paid.v)}, ${xTimes(m)}× that value. The method treats about 1.2× as a fair price, so this is ${PLAIN_BAND[r.band]}.`);
    else if (r.measure.l === 'Price / NAV') out.push(`${esc(c.name)} holds stakes in other companies. Its shares cost ${xTimes(m)}× what those holdings are worth, less what it owes: ${PLAIN_BAND[r.band]}.`);
    if (r.parts && r.parts.westinghouse) out.push(`That value counts about ${money(r.parts.uranium)} for its uranium mines and about ${money(r.parts.westinghouse)} for its 49% stake in Westinghouse, the nuclear reactor and fuel company; without Westinghouse the shares would look far more expensive.`);
    const st = (r.stepList || []).filter(x => x.n > 0), up = (r.stepList || []).filter(x => x.n < 0);
    if (up.length) out.push('It gets one step of credit for being one of the best-run, best-financed businesses in its group.');
    if (st.length) out.push(`The rating is then marked down ${st.length === 1 ? 'one step' : st.length + ' steps'} because ${st.map(x => plainStep(x.why)).join('; and ')}.`);
    if (c.tier && c.tier.n) out.push(`Its deposit is <b>Tier ${c.tier.n}</b>: ${c.tier.n === 1 ? 'big enough to matter to a large miner' : 'smaller than the size large miners usually look for, which leaves fewer buyers if it is ever sold'} (${esc(c.tier.size)}).`);
    out.push(`That makes it <b>${r.v} of 10, ${esc((r.reading || '').toLowerCase())}</b>${r.v === 3 && r.band + st.length < 3 ? ' (3 is the best rating CoreLens gives while metal prices are this high)' : ''}.`);
    let txt = out.join(' ');
    if (r.parts && r.parts.westinghouse) txt = txt.replace('The metal its mines can still produce is worth about', 'Its uranium mines and its stake in Westinghouse together are worth about').replace('what its mines are worth', 'what those are worth');
    if (!OG(c) && r.value && /latest quarter/.test(r.value.l || '')) txt = txt.replace('Over the past year that brought in about', 'At the rate of its latest quarter that brings in about').replace(' of cash. Buying', ' of cash a year. Buying').replace('It has published no outlook beyond that, so only delivered cash counts.', 'Its newer royalties only began paying in full this year, so CoreLens uses its latest quarter rather than the last 12 months.');
    if (OG(c)) txt = txt.replace('runs operating mines', 'produces oil and gas from its own wells').replace('The metal its mines can still produce is worth about ' + money(r.value.v) + ' today, after costs and tax', 'The oil and gas in its reserves is worth about ' + money(r.value.v) + ' in its latest reserves report, after costs' + (/after tax/.test(r.value.l) ? ' and tax' : '')).replace('what its mines are worth', 'what its reserves are worth')
      .replace('earns a share of other companies’ mines without running them itself', 'earns a share of the oil and gas that other companies pump from its land, without paying for the drilling').replace('Over the past year that brought in about', 'At the rate of its latest quarter that brings in about').replace(' of cash. Buying', ' of cash a year. Buying').replace('which is ' + xTimes(m) + ' years of that cash. It has published no outlook beyond that, so only delivered cash counts.', 'which is ' + xTimes(m) + ' years of that cash.');
    return `<section class="panel span-12 plain"><h2>In plain words</h2><p class="lede">${txt}</p><p class="note">A rating compares today’s price with the value in the company’s latest reported figures. It is not a forecast and not advice to buy or sell; ${OG(c) ? 'oil and gas' : 'mining'} shares can move sharply either way.</p></section>`; };
  const UNRATED = [
    [/^No economic study yet/, 'This company is still exploring. Until it publishes a study showing a mine could make money, nobody can say what its discovery is worth, so CoreLens does not guess.', 'It will be rated once it publishes an economic study (a PEA or a more detailed one).'],
    [/^A prospect generator/, 'This company finds new projects and brings in partners who pay to explore them, keeping a share or a royalty. Its value depends on those deals, which this rating method does not measure.', 'This method will not rate it; look at its partners and royalties instead.'],
    [/^Its only economic study \((\d{4})/, (c, mm) => `Its only mine study dates from ${mm[1]}, when metal prices and building costs were very different, so it cannot tell you what the project is worth today.`, 'It will be rated once it publishes an updated study.'],
    [/^Integrated oil company/, 'Much of this company’s value is in refining, chemicals and fuel sales, not only in its oil and gas reserves, and its published reserve value counts only proved reserves at last year’s prices. Setting the share price against that alone would make it look far more expensive than it is, so CoreLens does not rate it yet.', 'It will be rated once CoreLens can value its refining and chemicals business alongside its reserves.'],
    [/^Merged with/, 'It completed a large merger this year, and the combined company has not yet published its reserves. Its last reserves report covers only about half of today’s company, so it would make the shares look far too expensive.', 'It will be rated when the combined reserves come out with its 2026 annual report, usually in February.'],
    [/^No reserves value published/, 'It publishes how much oil and gas it has, but not what those reserves are worth, and much of its value is in its LNG plants. There is nothing reliable to set the price against yet.', 'It will be rated once a value for its reserves and plants is available.'],
    [/^Oil exploration/, 'This company is drilling for oil in an area where no commercial oil has been proven yet. Until a well flows and reserves are booked, nobody can say what it is worth, so CoreLens does not guess.', 'It will be rated once it books reserves or resources with a value.'],
    [/^Restarting/, 'It is restarting an old mine that is still ramping up and has not yet reported steady costs, so nobody can yet say what the mine earns.', 'It will be rated once it reports a full quarter of steady production with costs.'],
    [/^Diversified/, 'Much of its value rests on newer businesses, such as rare earths and mineral sands, that have no published value at today’s prices, so the price cannot be set against what it owns.', 'It will be rated once those projects have published economics, or once its uranium reserves can be valued on their own.'],
    [/^Rating suspended/, 'Its mine is in Niger, which is under military rule and has taken over assets from mining companies. While that lasts, no one can rely on what the project is worth, so the rating is paused.', 'It will be rated again once the situation there settles.'],
    [/^Study prices well above/, 'Its mine study values the project at forecast prices well above what these rare earths sell for today, and it publishes no case at today\u2019s prices. Rating it on those forecasts would flatter it, so CoreLens does not rate it yet.', 'It will be rated once there is a value at prices close to today\u2019s, or once prices reach the study\u2019s levels.'],
    [/^Mostly a magnet and metals maker/, 'Most of this company is factories that turn rare earths into metals and magnets, plus a mine it has only just bought. There is no published value for the mine or its other deposit yet, so there is nothing reliable to set the share price against.', 'It will be rated once its mine has a published reserve value or its Texas deposit has a study.'],
    [/^Mineral sands business/, 'Most of its money today comes from mineral sands (zircon and rutile), and it has not published what its reserves are worth at today\u2019s prices. Its rare earths refinery is still being built, so it earns nothing yet. There is nothing reliable to set the share price against.', 'It will be rated once a reserve value is available or the refinery is running.'],
    [/^Buys its ore from its state-owned parent/, 'It refines rare earths but does not own the mine its ore comes from, and China\u2019s government sets how much it may produce each year. With no reserves of its own, there is nothing to set the share price against under this method.', 'This method is unlikely to rate it; its results move with Chinese rare earth prices and quotas.'],
    [/^Its feasibility study NPV is not yet entered/, 'The company has a detailed mine study, but its value figures have not yet been added to CoreLens.', 'It will be rated as soon as those figures are added.'],
    [/Sweetwater/, 'It recently made a large purchase that changed the business, and it has not yet reported a full quarter that includes it. Most of its income is also from selling uranium it holds, not from royalties.', 'It will be rated after its first full quarter including the purchase is reported.'],
    [/^No published reserves/, 'It has not published reserves, the proven amount of metal it can mine at a profit, so there is nothing to set the price against.', 'It will be rated once it publishes reserves.'],
    [/going-concern/, 'Its latest accounts warn of substantial doubt that it can keep going without new money, and its mine is not yet running at a full commercial rate. Until that is settled there is no reliable value to compare the price with.', 'It will be rated once it is refinanced and in commercial production.'],
    [/study data/, 'There is not yet enough detail from its mine study to work out what the project is worth.', 'It will be rated once the study figures are complete.'],
    [/./, 'There is not yet enough reported data to work out what the company is worth.', 'It will be rated once the missing figures are reported.']];
  const unratedTxt = c => { const n = c.ratingNote || ''; for (const [re, a, b] of UNRATED) { const mm = n.match(re); if (mm) return { why: typeof a === 'function' ? a(c, mm) : a, next: b }; } return { why: n, next: '' }; };
  const buildPanel = c => { const r = c.rate, h = c.his;
    const scr = c.screen && c.screen.verdict ? `<p class="note">Screen against the expert\'s tests: <b>${esc(c.screen.verdict)}</b>. ${esc(c.screen.reason || '')}</p>` : '';
    if (!r) { const u = unratedTxt(c); return `<section class="panel span-12"><h2>Why there is no rating yet</h2><p class="lede">${esc(u.why)}</p>${u.next ? `<p class="sub"><b>What would change it:</b> ${esc(u.next)}</p>` : ''}<p class="note">Technical note: ${esc(c.ratingNote || 'not rated yet')}.</p>${h && hisTxt(h) ? `<p class="note">${esc(hisTxt(h))}.</p>` : ''}${scr}</section>`; }
    const rows = [];
    if (r.basis === 'his') rows.push(['Expert rank', String(r.band), `The expert's own rank on ${date(r.his.date)}. ${esc(r.note || '')}`]);
    else {
      rows.push([r.paid.l, r.paid.v == null ? NA : money(r.paid.v), paidInfo(c, r)]);
      rows.push([r.value.l, r.value.v == null ? NA : money(r.value.v), valueInfo(c, r)]);
      rows.push([r.measure.l, r.measure.v == null && r.value && r.value.v != null && r.value.v <= 0 ? 'no positive cash flow' : fmtM(r.measure), r.fwd ? 'Last year\'s delivered cash flow only; shown for reference, not used for the band.' : MEASURE_INFO[r.measure.l] || '']);
      if (r.fwd) { rows.push(['Forward cash flow a year', money(r.fwd.cf), `Last 12 months' cash flow × ${r.fwd.growth.toFixed(2)} (the company's ${esc(r.fwd.basis)})${r.fwd.disc < 1 ? `, discounted 5% a year to today (× ${r.fwd.disc.toFixed(2)})` : ''}. <a class="link" href="${esc(r.fwd.src)}" target="_blank" rel="noopener">Source</a>`]);
        rows.push([r.fwd.l, fmtM(r.fwd), MEASURE_INFO[r.fwd.l]]); }
      if (r.nav) r.nav.rows.forEach(([l, v, t, u]) => rows.push([esc(l), (v.startsWith('-') ? '−' : '') + money(Math.abs(+v)), `${esc(t)}. <a class="link" href="${esc(u)}" target="_blank" rel="noopener">Source</a>`]));
      if (c.tier && c.tier.n) rows.push(['Deposit size', `Tier ${c.tier.n}`, esc(c.tier.size + '. ' + c.tier.note) + '. A label only: it does not change the rating.']);
      if (r.pnav) rows.push(['Price / NAV, for reference', r.pnav.toFixed(2) + '×', 'As recorded from the company or analysts; not used for the band']);
      if (c.type === 'Producer' && r.quality != null) rows.push(['Quality', r.quality.toFixed(2) + ' <small>/ 5</small>', 'Margins, debt, reserve life, cash flow and management. It counts only when weak (below 2.5).']);
      rows.push(['Starting band', String(r.band), BAND_INFO[bm(r).l] || '']);
    }
    (r.stepList || []).forEach(s => rows.push([stepLab(s), stepNum(s), esc(s.why)]));
    const raw = r.band + (r.stepList || []).reduce((a, s) => a + (s.n >= 99 ? 0 : s.n), 0);
    const floorNote = raw < 3 && r.v === 3 ? ' Held at 3: a 2 also needs a metal that is not at a cyclical high, and gold, silver and copper are marked at one.' : '';
    return `<section class="panel span-12"><h2>How the rating is built</h2><p class="sub">The CoreLens method, built on a veteran resource investor's published approach: the gap between price and value sets a starting band (a fair price is 5, and it takes roughly a doubling of price against value to move a step), then each open doubt costs one step.${floorNote}</p>${c.price && c.price.date ? `<p class="note">Inputs: share price at the close of ${date(c.price.date)}; financial figures from the latest reported period (to ${date(c.source.date)}), with sources under Key figures.</p>` : ''}
      <div class="table-wrap"><table class="tbl build"><thead><tr><th scope="col">Step</th><th scope="col" class="n">Number</th><th scope="col">What it means</th></tr></thead><tbody>
      ${rows.map(([a, b, d]) => `<tr><th scope="row">${tl(a)}</th><td class="n">${b}</td><td class="muted">${d}</td></tr>`).join('')}
      <tr class="total"><th scope="row">Rating</th><td class="n">${r.v} <small>/ 10</small></td><td class="muted">${esc(r.reading || '')}</td></tr></tbody></table></div>
      ${r.note && r.basis !== 'his' ? `<p class="note">${esc(r.note)}</p>` : ''}${h && hisTxt(h) && r.basis !== 'his' ? `<p class="note">For comparison: ${esc(hisTxt(h).replace(/^The /, 'the '))}.</p>` : ''}${scr}</section>`; };
  const riskLine = c => c.fails.length ? `Concerns: ${c.fails.map(f => TEST_TEXT[f].toLowerCase()).join(', ')}` : 'No concern raised by the risk checks';

  /* ---------- dashboard ---------- */
  let mini;
  function renderDashboard() {
    const countries = new Set(companies.map(c => c.loc && c.loc[2].split(', ').pop())), cap = companies.reduce((a, c) => a + (c.cap || 0), 0);
    const featured = rated.filter(c => c.rating <= 3).sort(byName);
    const countRows = (items, total) => items.map(([label, k, pre]) => `<div class="crow">${pre || ''}<span class="crow-l">${label}</span>
      <span class="track"><i style="width:${100 * k / total}%"></i></span><b>${k}</b></div>`).join('');
    $('#view-dashboard').innerHTML = `
    <div class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Mining equities, side by side</p>
        <h1>Find the miners worth a closer look.</h1>
        <p class="lede">CoreLens puts each company's assets, costs, balance sheet and management record in one place, with its investment potential and the risks that stand against it. Every figure shows its source and date.</p>
        <div class="cta"><a class="btn primary" href="#companies">Browse companies</a><a class="btn" href="#ratings">See ratings</a><a class="btn" href="#map">Explore the map</a></div>
        <dl class="tiles">
          <div><dt>Companies covered</dt><dd>${companies.length}</dd></div>
          <div><dt>Companies rated</dt><dd>${rated.length}</dd></div>
          <div><dt>Countries</dt><dd>${countries.size}</dd></div>
          <div><dt>Combined ${term('mcap', 'market value')}</dt><dd>${money(cap)}</dd></div>
        </dl>
      </div>
      <div class="hero-globe">
        <div id="miniGlobe" class="globe-host"></div>
        <p class="cap">Each point is a company's main asset, placed at its region. <a href="#map">Open the full map</a>.</p>
      </div>
    </div>
    <div class="grid">
      <section class="panel span-5"><h2>Ratings spread</h2><p class="sub">How many companies sit at each rating, all types together.</p><div class="chart" id="chRatings"></div></section>
      <section class="panel span-4"><h2>How to read a rating</h2>
        <div class="scale">${Array.from({ length: 10 }, (_, i) => { const c = ratingColor(i + 1); return `<i style="background:${c.bg};color:${c.ink}">${i + 1}</i>`; }).join('')}</div>
        <div class="scale-ends"><span>Highest potential,<br>lowest perceived risk</span><span>Lowest potential,<br>highest perceived risk</span></div>
        <p class="sub">A rating compares a company's price with the value of what it owns, then steps worse for each open doubt. Most companies sit between 4 and 6; a 3 is rare. Companies that share a rating are not ordered against each other. Developers, explorers with an economic study and royalty companies are rated the same way on their own measures; each page shows how.</p>
      </section>
      <section class="panel span-3"><h2>Coverage</h2>
        <h3>By type</h3>${countRows(TYPES.map(t => [PLURAL[t], companies.filter(c => c.type === t).length]), companies.length)}
        <h3>By commodity</h3>${countRows(MAIN_COMS.map(k => [COM[k].name, companies.filter(c => c.com === k).length, elTile(k, 'sm')]).concat([['Other', companies.filter(c => comGroup(c) === 'other').length]]), companies.length)}
      </section>
      <section class="panel span-12"><div class="panel-head"><div><h2>Gold cost curve</h2>
        <p class="sub">Each block is one gold producer. Width is annual production, height is ${term('aisc', 'AISC')}. The space under the price line is the margin. ${goldCurve.length} producers that report AISC per gold ounce.</p></div></div>
        <div class="chart" id="chCurve"></div></section>
      <section class="span-12"><div class="panel-head bare"><div><h2>Rated 1 to 3</h2><p class="sub">The highest potential for the lowest perceived risk, across all types. Listed alphabetically.</p></div><a class="btn" href="#ratings">All ratings</a></div>
        <div class="cards">${featured.map(card).join('') || '<p class="empty">No producer is rated 1 to 3 at present.</p>'}</div></section>
    </div>`;
    ratingChart($('#chRatings')); costCurve($('#chCurve'));
    mini = new Globe($('#miniGlobe'), { wheel: false, autoResume: 2500, pad: 34, rot: [100, -18],
      label: 'Rotating globe showing where the main assets of the covered companies are',
      onSelect: m => { if (m) goMine(m.id); }, onHover: mineTip });
    mini.setMines(mines); if (geoLo) mini.setGeo(geoLo);
  }
  function mineTip(m, x, y) {
    if (!m) return hideTip();
    const c = byId[m.co];
    showTip(`<b>${esc(m.asset)}</b>${esc(c.name)} · ${c.type}<br>${m.basis === 'document' ? 'Location from the company\'s technical report' : 'Approximate location (region)'}${m.con.town ? '<br>' + m.con.town[0] + ' km from ' + esc(m.con.town[1]) : ''}`, x, y);
  }

  /* ---------- map ---------- */
  let globe, geoLo, geoHi;
  const mapMines = () => mines.filter(m => { const c = byId[m.co]; return (!state.map.com.size || state.map.com.has(comGroup(c))) && (!state.map.stage.size || state.map.stage.has(c.type)); });
  function renderMap() {
    $('#view-map').innerHTML = `${head('World map', 'Every company’s properties. 51 main points come from coordinates in the company’s own reports; the rest sit at the region of the asset until located. Select a point to see how far it is from the nearest town, city, road, railway, port, airport and power plant, and which smelters or refineries the company uses (distances from Natural Earth, public domain, and the WRI Global Power Plant Database, CC BY 4.0). Drag to rotate, scroll to zoom, select a point to open it.')}
    <div class="map-wrap">
      <div class="globe-stage" id="globe">
        <div class="hud tl"><span><i class="dot"></i>Producing</span><span><i class="dot open"></i>Project or other</span></div>
        
        <div class="hud bl"><span id="coords"></span><span class="scalebar"><i id="sbar"></i><b id="slabel"></b></span></div>
        <div class="hud br">
          <button class="ctl" id="zIn" aria-label="Zoom in">+</button><button class="ctl" id="zOut" aria-label="Zoom out">−</button>
          <button class="ctl wide" id="zReset">Whole globe</button><button class="ctl wide" id="spinBtn" aria-pressed="true">Spin</button>
        </div>
      </div>
      <aside class="panel map-panel">
        <div class="filters">
          <div class="chips" role="group" aria-label="Filter by commodity">${comChips('map.com', state.map.com)}</div>
          <div class="chips" role="group" aria-label="Filter by type">${TYPES.map(t => chip('map.stage', t, PLURAL[t], state.map.stage)).join('')}</div>
        </div>
        <div id="mapBody" class="map-body"></div>
      </aside>
    </div>`;
    globe = new Globe($('#globe'), {
      rot: [100, -22], onHover: mineTip,
      onSelect: m => { if (m) selectMine(m.id); },
      onSpin: on => { const b = $('#spinBtn'); if (b) b.setAttribute('aria-pressed', on); },
      onView: v => {
        $('#coords').textContent = `${Math.abs(v.lat).toFixed(2)}°${v.lat >= 0 ? 'N' : 'S'}  ${Math.abs(v.lon).toFixed(2)}°${v.lon >= 0 ? 'E' : 'W'}`;
        const km = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(k => k / v.kmPerPx <= 120).pop() || 1;
        $('#sbar').style.width = km / v.kmPerPx + 'px'; $('#slabel').textContent = comma(km) + ' km';
      }
    });
    if (geoLo) globe.setGeo(geoLo, geoHi);
    $('#zIn').onclick = () => globe.zoomBy(1.8); $('#zOut').onclick = () => globe.zoomBy(1 / 1.8);
    $('#zReset').onclick = () => { selectMine(null); globe.reset(); };
    $('#spinBtn').onclick = () => { if (!globe.spin && state.map.sel) selectMine(null, true); globe.setSpin(!globe.spin); };
    renderMapBody();
  }
  const conRows = con => [['Nearest town', con.town && `${con.town[0]} km <small>${esc(con.town[1])}</small>`], ['City over 100,000', con.city && `${con.city[0]} km <small>${esc(con.city[1])}</small>`],
    ['Road', km(con.road)], ['Major highway', km(con.highway)], ['Railway', km(con.rail)], ['Port', con.port && `${con.port[0]} km <small>${esc(con.port[1])}</small>`],
    ['Airport', con.airport && `${con.airport[0]} km <small>${esc(con.airport[2] || con.airport[1])}</small>`], ['Power plant, 50 MW or more', con.power && `${con.power[0]} km <small>${esc(con.power[1])}, ${con.power[2]} MW ${esc((con.power[3] || '').toLowerCase())}</small>`]];
  const km = v => v === undefined ? null : v == null || v > 400 ? '<span class="na">none within 400 km</span>' : v < 1 ? 'under 1 km' : v + ' km';
  const conTable = con => `<dl class="con">${conRows(con).map(([l, v]) => `<div><dt>${l}</dt><dd>${v || NA}</dd></div>`).join('')}</dl>`;
  const facList = (c, mid) => c.fac && c.fac.length ? `<h3>Smelters, refineries and plants</h3><ul class="fac-list">${c.fac.map(f => `<li><i class="sw fac"></i><span><b>${esc(f.name)}</b> · ${f.rel === 'owned' ? 'owned' : 'takes its concentrate'}${mid && f.km[mid] != null ? ` · ${f.km[mid]} km` : ''}<small>${esc(f.note)}${f.year ? ` (report from ${f.year})` : ''}. Position approximate.</small></span></li>`).join('')}</ul>` : '';
  function renderMapBody() {
    const shown = mapMines(), list = shown.filter(m => m.main).sort((a, b) => a.name.localeCompare(b.name)), m = state.map.sel && mines.find(x => x.id === state.map.sel), body = $('#mapBody');
    globe.setMines(shown); globe.select(m ? m.id : null); globe.setFocus(m ? byId[m.co].mines : null); globe.setFacilities(m ? byId[m.co].fac : []);
    body.scrollTop = 0;
    $$('[data-chip^="map."]').forEach(b => b.setAttribute('aria-pressed', state.map[b.dataset.chip.split('.')[1]].has(b.dataset.val)));
    if (!m) {
      body.innerHTML = `<p class="count">${list.length} companies · ${shown.length} properties</p>` + (list.length ? list.map(x => { const c = byId[x.co], k = c.mines.length; return `<button class="mrow" data-mine="${x.id}">
        ${elTile(c.com, 'sm')}<span class="mrow-t"><b>${esc(c.name)}</b><i>${esc(x.asset)}${k > 1 ? ' + ' + (k - 1) + ' more' : ''}</i></span><span class="mrow-r">${rate(c.rating, 'sm')}</span></button>`; }).join('')
        : '<p class="empty">No companies match these filters. Clear a filter to see more.</p>');
      return;
    }
    const c = byId[m.co], others = c.mines.filter(x => x !== m);
    body.innerHTML = `<button class="back" data-back="1">← All companies</button>
      <div class="mine-head">${elTile(c.com)}<div><h2>${esc(m.asset)}</h2><p><a class="link" href="${coHref(c.id)}">${esc(c.name)}</a> · ${c.type}</p></div>${rate(c.rating, 'sm')}</div>
      <p class="note">${m.basis === 'document' ? `Location stated in <i>${esc(m.doc)}</i>.${m.note ? ' ' + esc(m.note) + '.' : ''}` : 'Approximate: placed at the region of the main asset, not yet confirmed from a document.'}</p>
      <h3>How connected it is <small>straight-line distance</small></h3>${conTable(m.con)}${facList(byId[m.co], m.id)}
      ${others.length ? `<h3>Other properties</h3><ul class="plist">${others.map(o => `<li><button class="link" data-mine="${o.id}">${esc(o.asset)}</button><small>${o.basis === 'document' ? 'from report' : 'approximate'}</small></li>`).join('')}</ul>` : ''}
      <div class="cta"><button class="btn" data-zoomsite="1">Zoom in</button><a class="btn primary" href="${coHref(c.id)}">Open company page</a></div>`;
  }
  function selectMine(id, keepView) {
    state.map.sel = id;
    const m = id && mines.find(x => x.id === id);
    if (m) {
      if (!mapMines().includes(m)) { state.map.com.clear(); state.map.stage.clear(); }
      globe.flyToMine(m);
    }
    renderMapBody();
    if (!keepView && !m) hideTip();
  }
  function goMine(id) { if (location.hash !== '#map') location.hash = 'map'; route(); selectMine(id); }

  /* ---------- compare ---------- */
  function renderCompare() {
    const sel = state.compare.map((id, i) => id ? { c: byId[id], col: SERIES[i], i } : null).filter(Boolean);
    const free = companies.filter(c => !state.compare.includes(c.id)).sort(byName);
    const slots = state.compare.map((id, i) => {
      if (!id) return `<label class="slot empty" for="slot${i}"><span>Add a company</span><select id="slot${i}" data-slot="${i}"><option value="">Choose…</option>
        ${TYPES.map(t => `<optgroup label="${PLURAL[t]}">${free.filter(c => c.type === t).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
      const c = byId[id];
      return `<div class="slot" style="--c:${SERIES[i]}">${elTile(c.com)}<a class="slot-name link" href="${coHref(c.id)}"><b>${esc(c.name)}</b><i>${esc(c.ticker || '')} · ${c.type}</i></a>
        ${rate(c.rating)}<button class="x" data-rm="${i}" aria-label="Remove ${esc(c.name)}">×</button></div>`;
    }).join('');
    const sameType = sel.length > 0 && sel.every(x => x.c.type === sel[0].c.type);
    const rows = [
      ['Rating', 'rating', c => rate(c.rating, 'sm')],
      ['Commodity', null, c => COM[c.com].name],
      ['Type', null, c => c.type],
      ['Market cap', 'mcap', c => c.cap == null ? NA : money(c.cap)],
      ['Management', 'mgmt', c => c.mgmt ? c.mgmt.score.toFixed(1) + ' <small>/ 5</small>' : NA],
      ['Risk checks', 'tests', c => c.fails.length ? c.fails.map(f => TEST_TEXT[f]).join(', ') : '<span class="muted">No concern</span>'],
      ['Open question', null, c => c.flag ? esc(c.flag.reason) : '<span class="muted">None recorded</span>']
    ].concat(sameType ? sel[0].c.figs.map(f => [f.l, f.t, c => fig(getFig(c, f.l))]) : [])
      .concat([['Data as of', null, c => date(c.source.date)]]);
    const sw = sel.map(({ c, col }) => {
      const hi = c.dims.filter(d => d.v != null && d.v >= 67), lo = c.dims.filter(d => d.v != null && d.v <= 33);
      const li = (arr, cls) => arr.length ? arr.map(d => `<li class="${cls}"><span>${esc(d.label)}${dimFig(c, d.label) ? ` <em class="dfig">${esc(dimFig(c, d.label))}</em>` : ''}</span><small style="color:${scoreCol(d.v)}">${d.v}</small></li>`).join('') : '<li class="none">Nothing stands out</li>';
      return `<div class="sw"><h3><i style="background:${col}"></i>${esc(c.name)}</h3>
        <h4>Strengths among ${PLURAL[c.type].toLowerCase()}</h4><ul>${li(hi, 'plus')}</ul><h4>Weaknesses</h4><ul>${li(lo, 'minus')}</ul></div>`;
    }).join('');
    $('#view-compare').innerHTML = `${head('Compare', `Pick up to three companies. Profile scores are ${term('pct', 'scores against peers')} of the same type, so the profile chart needs companies of one type.`)}
      <div class="slots">${slots}</div>
      <div class="grid">
        <section class="panel span-6"><div class="panel-head"><div><h2>Profile against peers</h2><p class="sub">Further from the centre is better on every axis.</p></div>
          <div class="legend">${sel.map(({ c, col }) => `<span><i style="background:${col}"></i>${esc(c.name)}</span>`).join('')}</div></div>
          <div class="chart" id="chRadar"></div><p class="note">A hollow dot at the centre means there is no data for that measure.</p></section>
        <section class="panel span-6"><h2>Strengths and weaknesses</h2><p class="sub">Top third and bottom third against companies of the same type, with the score.</p>
          <div class="sw-grid">${sw || '<p class="empty">Add a company above to see where it stands out.</p>'}</div></section>
        <section class="panel span-12"><h2>Key figures</h2>${sameType ? '' : '<p class="sub">Choose companies of one type to see all their figures side by side.</p>'}
          <div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Figure</th>${sel.map(({ c, col }) => `<th scope="col"><i class="key" style="background:${col}"></i>${esc(c.name)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(r => `<tr><th scope="row">${r[1] ? term(r[1], r[0]) : r[0]}</th>${sel.map(({ c }) => `<td>${r[2](c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
      </div>`;
    drawCompareRadar();
  }
  function drawCompareRadar() {
    const el = $('#chRadar'); if (!el) return;
    const sel = state.compare.map((id, i) => id ? { c: byId[id], col: SERIES[i] } : null).filter(Boolean);
    if (!sel.length) { el.innerHTML = '<p class="empty">Add a company above to see its profile.</p>'; return; }
    if (!sel.every(x => x.c.type === sel[0].c.type)) { el.innerHTML = '<p class="empty">These companies are of different types, so they are measured on different things. Choose companies of one type to compare profiles.</p>'; return; }
    radar(el, sel);
  }
  function toggleCompare(id) {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare[i] = null;
    else { const f = state.compare.indexOf(null); if (f < 0) return toast('The comparison holds three companies. Remove one first.'); state.compare[f] = id; toast(byId[id].name + ' added to the comparison.'); }
    saveCompare(); refreshCompareButtons(); renderCompare();
  }
  function refreshCompareButtons() {
    $$('[data-cmp]').forEach(b => { const on = state.compare.includes(b.dataset.cmp); b.setAttribute('aria-pressed', on); b.textContent = on ? 'In comparison' : 'Add to compare'; });
  }

  /* ---------- ratings ---------- */
  const bm = r => r.fwd || r.measure;
  const rnums = c => { const r = c.rate; const st = (r.stepList || []).map(x => stepLab(x).toLowerCase() + ': ' + esc(x.why.split(':')[0])).join(' · ');
    return (r.basis === 'his' ? `expert rank ${r.band} (${date(r.his.date)})` : `${esc(bm(r).l)} ${fmtM(bm(r))} → band ${r.band}`) + (c.tier && c.tier.n ? ` · Tier ${c.tier.n} deposit` : '') + (st ? ' · ' + st : ''); };
  /* ---------- four separate readings (plan 07) ---------- */
  const meanDims = c => { const v = (c.dims || []).map(d => d.v).filter(x => x != null); return v.length ? { v: Math.round(v.reduce((a, b) => a + b, 0) / v.length), n: v.length, of: c.dims.length } : null; };
  function peerValue(c) {
    const r = c.rate; if (!r || r.basis === 'his' || !bm(r) || bm(r).v == null) return null;
    const L = bm(r).l, peers = companies.filter(x => x.type === c.type && x.rate && x.rate.basis !== 'his' && bm(x.rate) && bm(x.rate).l === L && bm(x.rate).v != null);
    if (peers.length < 3) return { L, v: bm(r), n: peers.length };
    const vals = peers.map(x => bm(x.rate).v).sort((a, b) => a - b), med = vals[Math.floor(vals.length / 2)];
    return { L, v: bm(r), n: peers.length, cheaper: peers.filter(x => bm(x.rate).v > bm(r).v).length, med };
  }
  const ev_high = (ok, total, diff, desc) => total > 0 && ok / total >= 0.5 && !diff && desc;
  function evidence(c) {
    const withV = c.figs.filter(f => f.v != null && f.v !== ''), chk = withV.filter(f => f.chk), ok = chk.filter(f => f.chk.s === 'ok' || f.chk.s === 'fixed').length;
    const diff = chk.filter(f => f.chk.s === 'diff').length, desc = c.descCheck && c.descCheck.status !== 'flagged';
    const level = ev_high(ok, withV.length, diff, desc) ? 'High' : ok >= 1 || desc ? 'Medium' : 'Low';
    return { level, ok, diff, total: withV.length, desc, d: c.figCheck && c.figCheck.checked };
  }
  function readingsPanel(c) {
    const r = c.rate, p = c.price, q = OG(c) ? null : meanDims(c), pv = peerValue(c), ev = evidence(c);
    const LV = { High: 'var(--good, #4c9f6a)', Medium: '#e6c229', Low: 'var(--text-3)' };
    const box = (h, big, col, body, when) => `<div class="rd"><h4>${h}</h4><b style="color:${col}">${big}</b><p>${body}</p><small>${when}</small></div>`;
    return `<section class="panel span-12 readings"><h2>Four separate readings</h2>
      <p class="sub">The rating is the overall view. The other three are kept apart so you can see what drives it, and each carries its own date. Missing evidence is shown as missing, never counted as a weakness.</p>
      <div class="rd-grid">
      ${box('Rating', r ? r.v + ' <small>of 10</small>' : 'Not rated', r ? ratingColor(r.v).bg : 'var(--text-3)', r ? esc(r.reading || '') + '. 1 is best, 5 a fair price.' : 'Not enough to set the price against yet; see the rating panel above.', p && p.date ? 'Share price at the close of ' + date(p.date) : '')}
      ${box('Operating quality', q ? q.v + ' <small>/ 100</small>' : '—', q ? scoreCol(q.v) : 'var(--text-3)', q ? `${verdict(q.v)} against other ${PLURAL[c.type].toLowerCase()}: the average of ${q.n} ${q.n === 1 ? 'measure' : 'measures'} in the peer profile below${q.n < q.of ? ` (${q.of - q.n} more have no data yet)` : ''}.` : OG(c) ? 'Not built yet for oil and gas companies.' : 'No peer measures with data yet.', 'Reported figures to ' + date(c.source.date))}
      ${box('Value against peers', pv && pv.cheaper != null ? fmtM(pv.v) : pv ? fmtM(pv.v) : '—', pv && pv.cheaper != null ? (pv.cheaper / (pv.n - 1 || 1) >= 0.5 ? 'rgb(66,153,245)' : 'rgb(238,98,96)') : 'var(--text-3)', pv && pv.cheaper != null ? `${esc(pv.L)}. Cheaper than ${pv.cheaper} of the other ${pv.n - 1} ${PLURAL[c.type].toLowerCase()} measured the same way (middle of the group: ${fmtM({ l: pv.L, v: pv.med })}).` : pv ? `${esc(pv.L)}. Too few ${PLURAL[c.type].toLowerCase()} are measured the same way to compare fairly.` : 'No price-against-value measure yet.', p && p.date ? 'Price of ' + date(p.date) + ', figures to ' + date(c.source.date) : '')}
      ${box('Evidence', ev.level, LV[ev.level], `${ev.ok} of ${ev.total} key figures matched in the company's own filing${ev.diff ? `, ${ev.diff} differ` : ''}. Description ${ev.desc ? 'checked' : 'not yet checked'}${c.mgmt && c.mgmt.evidence ? `; management evidence ${esc(c.mgmt.evidence.toLowerCase())}` : ''}. Low evidence means less is confirmed, not that the company is weak.`, ev.d ? 'Checked ' + date(ev.d) : 'Not yet checked')}
      </div></section>`;
  }
  const sizeOf = c => c.cap >= 5000 ? 'large' : c.cap >= 500 ? 'mid' : 'small';
  /* ---------- ratings intro: lead line, scale legend, one card per company type, short notes ---------- */
  const SCALE = [[3, 'Cheap'], [4, 'Slightly cheap'], [5, 'Fairly valued'], [6, 'Slightly expensive'], [7, 'Expensive'], [8, 'Avoid']];
  function ratingsIntro(rated, others) {
    const og = c => c.com === 'Oil' || c.com === 'Gas';
    const cnt = fn => rated.filter(fn).length;
    const maxN = Math.max(1, ...SCALE.map(([v]) => cnt(c => c.rating === v)));
    const scale = SCALE.map(([v, w]) => { const k = cnt(c => c.rating === v), col = ratingColor(v);
      return `<li>${rate(v)}<b>${w}</b><span class="ri-bar" aria-hidden="true"><i style="width:${Math.round(100 * k / maxN)}%;background:${col.bg}"></i></span><small>${n(k, 'company', 'companies')}</small></li>`; }).join('');
    const TYPES_M = [
      ['Producers', 'Mines already producing', cnt(c => c.type === 'Producer' && !og(c)),
        `${term('ev', 'Enterprise value')} against the value of its ${term('reserve', 'reserves')}`, 'at today\'s metal prices', '≈1.3×',
        'Counts only metal already proven to be mineable at a profit.'],
      ['Developers', 'Building, or about to build, a first mine', cnt(c => c.type === 'Developer'),
        `${term('ffp', 'Fully funded price')} against the project's ${term('npv', 'value')}`, 'at today\'s metal price', '≈1.3×',
        'Adds the build cost still to be paid, because shareholders will fund it.'],
      ['Explorers', 'Drilling to find and define a deposit', cnt(c => c.type === 'Explorer'),
        `Same as developers, <em>only once an economic ${term('study', 'study')} exists</em>`, 'using the study case nearest today\'s prices', '≈1.3×',
        'A discovery has no value until a study shows it can be mined at a profit.'],
      ['Royalty companies', 'Paid a share of other companies\' mines', cnt(c => c.type === 'Royalty' && !og(c)),
        `${term('ev', 'Enterprise value')} against yearly ${term('cashflow', 'cash flow')}`, 'from the company\'s own multi-year outlook where it publishes one (so royalties on mines being built count, discounted 5% a year), otherwise the last 12 months', '≈17×',
        `Where payments step down by contract: against what the streams will pay over their terms, less ten years of overhead (${term('evnav', 'fair ≈1.2×')}).`],
      ['Oil & gas producers', 'Wells and fields already producing', cnt(c => c.type === 'Producer' && og(c)),
        `${term('ev', 'Enterprise value')} against the company's own reserves report`, 'discounted at 10%, the rate the oil and gas market uses', '≈1.3×',
        'Uses the independent reserves report the company must publish each year.'],
      ['Oil & gas royalty', 'Paid a share of other companies\' wells', cnt(c => c.type === 'Royalty' && og(c)),
        `${term('ev', 'Enterprise value')} against the latest quarter's cash flow`, 'times four, for a yearly rate', '≈17×',
        'Uses the newest quarter, because oil and gas income moves fast.'],
      ['Holding companies', 'Own shares in other mining companies', cnt(c => c.type === 'Holding'),
        `Market value against ${term('nav', 'net asset value')}`, 'what its holdings are worth, less what it owes', '≈1.3×',
        'Values what the company owns, not what it earns.']];
    const cards = TYPES_M.filter(t => t[2]).map(([h, who, k, what, how, fair, diff]) => `<article class="ri-type">
      <header><h3>${h}</h3><small>${n(k, 'rated', 'rated')}</small></header><p class="ri-who">${who}</p>
      <p class="ri-what">${what}</p><p class="ri-how">${how}</p>
      <p class="ri-diff"><i>Key difference</i>${diff}</p><p class="ri-fair"><i>Fair price</i><b>${fair}</b></p></article>`).join('');
    const asOf = window.CL_RAW && window.CL_RAW.pricesAsOf;
    const notes = [
      ['Data', 'Only the market price and each company\'s latest reported figures.'],
      ['Prices', asOf ? `Refreshed every weekend. Latest: close of <b>${date(asOf)}</b>. Each company page shows its own price date.` : 'Share prices from the close of 8 December 2026.'],
      ['Tiers', `Explorers and developers also show a ${term('tier', 'deposit-size tier')}. It is a label, not a penalty.`],
      ['Not rated', `${others ? `<b>${others} ${others === 1 ? 'company' : 'companies'}</b>` : 'Companies'} with no study, a study too old to trust, or a business the method can't measure. Each page says why.`],
      ['Suspended', 'A rating is paused while the company\'s country is in limbo.'],
      ['Ceiling', 'Nothing rates better than 3 while gold, silver and copper sit at a cyclical high.']];
    return `<div class="view-head"><h1>Ratings</h1><p class="ri-lead">Every ${term('rating', 'rating')} answers one question: <b>is the share price low or high compared with what the company is worth?</b> Lower is better.</p></div>
    <section class="ri" aria-label="How ratings work">
      <div class="panel ri-scale"><h2>The scale</h2>
        <ol class="ri-steps"><li><b>1</b><span><b>Price against value</b> sets a ${term('band', 'starting band')}. A fair price starts at 5. It takes a big gap, roughly a doubling, to move one step.</span></li>
          <li><b>2</b><span><b>Each open doubt</b>, such as funding, a weak study or the country, adds one step; a serious one adds two. The strongest producers with no doubts earn one step back.</span></li></ol>
        <ul class="ri-legend">${scale}</ul></div>
      <div class="panel ri-measure"><h2>What each type is measured on</h2><p class="sub">Same scale for all; the yardstick changes with the kind of business.</p>
        <div class="ri-types">${cards}</div></div>
      <ul class="ri-notes">${notes.map(([k, t]) => `<li><i>${k}</i><span>${t}</span></li>`).join('')}</ul>
    </section>`;
  }

  function renderRatings() {
    const f = state.ratings;
    const list = rated.filter(c => c.type === f.type && (!f.com.size || f.com.has(comGroup(c))) && (f.size === 'all' || sizeOf(c) === f.size));
    const sorter = f.sort === 'cap' ? (a, b) => b.cap - a.cap : byName;
    let body;
    if (!list.length) body = '<p class="empty">No companies match these filters. Clear a filter to see more.</p>';
    else if (f.view === 'grid') {
      body = Array.from({ length: 10 }, (_, i) => i + 1).map(r => {
        const g = list.filter(c => c.rating === r).sort(sorter);
        return g.length ? `<section class="rgroup"><header>${rate(r, 'lg')}<div><h2>Rating ${r}</h2>${pips(r)}</div><span class="count">${n(g.length, 'company', 'companies')}</span></header>
          <div class="cards">${g.map(card).join('')}</div></section>` : '';
      }).join('');
    } else {
      const cols = [['name', 'Company', c => c.name], ['com', 'Commodity', c => COM[c.com].name], ['juris', 'Where', c => c.juris || ''],
        ['cap', 'Market cap', c => c.cap], ['meas', 'Price against value', c => c.rate.basis === 'his' ? null : bm(c.rate).v], ['band', 'Starting band', c => c.rate.band],
        ['steps', 'Steps', c => (c.rate.stepList || []).reduce((a, s) => a + (s.n >= 99 ? 0 : s.n), 0)], ['rating', 'Rating', c => c.rating]];
      const cell = (c, k) => { const r = c.rate; if (k === 'meas') return r.basis === 'his' ? '<small>expert rank</small>' : `${fmtM(bm(r))} <small>${esc(bm(r).l)}</small>`;
        if (k === 'band') return String(r.band); const n = (r.stepList || []).reduce((a, s) => a + (s.n >= 99 ? 0 : s.n), 0); return n ? (n > 0 ? '+' : '−') + Math.abs(n) : '0'; };
      const col = cols.find(c => c[0] === f.tsort), val = col[2];
      const sorted = [...list].sort((a, b) => { const x = val(a), y = val(b); return (x == null) - (y == null) || (typeof x === 'string' ? x.localeCompare(y) : x - y) * f.tdir || byName(a, b); });
      body = `<div class="panel"><div class="table-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th scope="col" aria-sort="${f.tsort === c[0] ? (f.tdir > 0 ? 'ascending' : 'descending') : 'none'}">
        <button class="th" data-tsort="${c[0]}">${c[1]}<span>${f.tsort === c[0] ? (f.tdir > 0 ? '▲' : '▼') : ''}</span></button></th>`).join('')}</tr></thead>
        <tbody>${sorted.map(c => `<tr><th scope="row"><a class="link" href="${coHref(c.id)}">${esc(c.name)}</a> <small>${esc(c.ticker || '')}</small><span class="rnums">${rnums(c)}</span></th><td>${elTile(c.com, 'sm')} ${COM[c.com].name}</td><td class="muted">${esc(c.juris || '')}</td>
          <td class="n">${c.cap == null ? NA : money(c.cap)}</td>${cols.slice(4, -1).map(([k]) => `<td class="n">${cell(c, k)}</td>`).join('')}<td>${rate(c.rating, 'sm')}</td></tr>`).join('')}</tbody></table></div></div>`;
    }
    const others = companies.length - rated.length;
    $('#view-ratings').innerHTML = `${ratingsIntro(rated, others)}
      <div class="toggle lead" role="group" aria-label="Company type">${['Producer', 'Developer', 'Explorer', 'Royalty', 'Holding'].map(t => `<button data-rtype="${t}" aria-pressed="${f.type === t}">${PLURAL[t]}</button>`).join('')}</div>
      <div class="toolbar">
        <div class="chips" role="group" aria-label="Filter by commodity">${comChips('ratings.com', f.com)}</div>
        <label class="field" for="fSize">Size<select id="fSize"><option value="all">Any</option><option value="large">Large, over $5B</option><option value="mid">Mid, $500M to $5B</option><option value="small">Small, under $500M</option></select></label>
        <label class="field" for="fSort" ${f.view === 'table' ? 'hidden' : ''}>Order within a rating<select id="fSort"><option value="name">Name, A to Z</option><option value="cap">Market cap, largest first</option></select></label>
        <div class="toggle" role="group" aria-label="View"><button data-view="grid" aria-pressed="${f.view === 'grid'}">Cards</button><button data-view="table" aria-pressed="${f.view === 'table'}">Table</button></div>
      </div>
      <p class="count">${list.length} of ${rated.filter(c => c.type === f.type).length} rated ${PLURAL[f.type].toLowerCase()}</p>${body}`;
    $('#fSize').value = f.size; $('#fSort').value = f.sort;
    $('#fSize').onchange = e => { f.size = e.target.value; renderRatings(); };
    $('#fSort').onchange = e => { f.sort = e.target.value; renderRatings(); };
  }

  /* ---------- companies grid ---------- */
  const tile = c => `<a class="tile" href="${coHref(c.id)}" data-co="${c.id}" aria-label="${esc(c.name)}, ${COM[c.com].name} ${c.type.toLowerCase()}">
    <span class="tile-bg">${coreArt(c.id)}</span>${crest(c)}<span class="tile-name">${esc(c.name)}</span></a>`;
  function renderCompanies() {
    const g = state.grid, cnt = l => n(l.length, 'company', 'companies');
    const groups = g.group === 'type'
      ? TYPES.map(t => { const l = companies.filter(c => c.type === t); return { head: `<div><h2>${PLURAL[t]}</h2><p>${TYPE_NOTE[t]} · ${cnt(l)}</p></div>`, l }; })
      : MAIN_COMS.map(k => { const l = companies.filter(c => c.com === k); return { head: `${elTile(k)}<div><h2>${COM[k].name}</h2><p>${cnt(l)}</p></div>`, l }; })
        .concat([{ head: '<div><h2>Other metals</h2><p>Zinc, nickel, tin, iron ore, platinum, rutile and graphite, and diversified royalty portfolios · ' + cnt(companies.filter(c => comGroup(c) === 'other')) + '</p></div>', l: companies.filter(c => comGroup(c) === 'other') }]);
    const chips = g.group === 'type' ? TYPES.map(t => chip('grid.stage', t, PLURAL[t], g.stage)).join('') : comChips('grid.com', g.com);
    $('#view-companies').innerHTML = `${head('Companies', 'Every company in coverage, grouped by type. Select a company to open its page.')}
      <div class="toolbar">
        <div class="toggle lead" role="group" aria-label="Group by"><button data-ggroup="type" aria-pressed="${g.group === 'type'}">By type</button><button data-ggroup="com" aria-pressed="${g.group === 'com'}">By commodity</button></div>
        <div class="chips" role="group" aria-label="Highlight">${chips}</div>
        <label class="field" for="gq">Find a company<input id="gq" type="search" placeholder="Name or ticker" autocomplete="off"></label>
        <p class="count" id="gcount"></p>
      </div>
      <div class="hgrid">${groups.map(x => `<section class="hgroup"><header>${x.head}</header><div class="tiles-grid">${x.l.sort(byName).map(tile).join('')}</div></section>`).join('')}</div>
      <p class="note">Crests show each company's ticker until its official logo is added.</p>`;
    $('#gq').value = g.q; $('#gq').oninput = e => { g.q = e.target.value; updateGrid(); saveViews(); };
    updateGrid();
  }
  function updateGrid() {
    const g = state.grid, q = g.q.trim().toLowerCase(); let k = 0;
    $$('#view-companies .tile').forEach(t => {
      const c = byId[t.dataset.co];
      const ok = (!g.stage.size || g.stage.has(c.type)) && (!g.com.size || g.com.has(comGroup(c))) && (!q || (c.name + ' ' + (c.ticker || '')).toLowerCase().includes(q));
      t.classList.toggle('dim', !ok); k += ok;
    });
    $$('[data-chip^="grid."]').forEach(b => b.setAttribute('aria-pressed', g[b.dataset.chip.split('.')[1]].has(b.dataset.val)));
    $('#gcount').textContent = k === companies.length ? `${k} companies` : `${k} of ${companies.length} highlighted`;
  }

  /* ---------- description verification ---------- */
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  function descCheck(c) {
    const v = c.descCheck, site = c.site ? ` Company website: <a href="${esc(c.site)}" rel="noopener">${esc(host(c.site))}</a>.` : '';
    if (!v) return `<p class="draft-note">Draft, not yet checked. Source: ${esc(c.descSrc || '')}.${site}</p>`;
    const ok = v.status !== 'flagged';
    const d = new Date(v.checked + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return `<p class="vcheck ${ok ? 'ok' : 'part'}"><b>${ok ? '✓ Checked' : '! Partly checked'}</b> ${d} against ${v.src.map(u => `<a href="${esc(u)}" rel="noopener">${esc(host(u))}</a>`).join(', ')}.${site}
      <span class="vnote">${esc(v.note)}</span></p>`;
  }


  const CHK = { ok: ['✓', 'Matches the latest filing'], fixed: ['✓', 'Corrected to the latest filing'], diff: ['≠', 'Latest filing differs'], nf: ['–', 'Not in the latest release'] };
  function figChk(f) {
    const k = f.chk; if (!k) return '';
    const [ic, lab] = CHK[k.s];
    const fv = k.s === 'diff' && k.v != null ? ` Filing: ${num(k.v)}.` : '';
    return `<small class="fchk ${k.s}"><b>${ic} ${lab}.</b>${fv} ${esc(k.note.replace(/workbook/g, 'CoreLens'))} <a href="${esc(k.src)}" rel="noopener">${esc(host(k.src))}</a></small>`;
  }
  function figSummary(c) {
    const s = c.figCheck;
    if (!s) return `<p class="note">The figures behind this rating have not yet been checked against the latest filings.</p>`;
    const parts = [s.ok + s.fixed ? `${s.ok + s.fixed} match${s.fixed ? ` (${s.fixed} corrected)` : ''}` : '', s.diff ? `${s.diff} differ` : '', s.nf ? `${s.nf} not in the latest release` : ''].filter(Boolean);
    return `<p class="vcheck ${s.diff ? 'part' : 'ok'}"><b>${s.diff ? '! Figures partly confirmed' : '✓ Figures checked'}</b> 9 Dec 2026 against the latest company release or filing: ${parts.join(', ')}. Details under each figure.${s.extra && s.extra.length ? ' Also found: ' + s.extra.map(e => `${esc(e.l)} ${e.v != null ? num(e.v) : ''} (${esc(e.note.replace(/workbook/g, 'CoreLens'))})`).join('; ') + '.' : ''}</p>`;
  }
  /* ---------- company page ---------- */
  let coGlobe;
  function renderCompany(c) {
    if (coGlobe) { coGlobe.dead = true; coGlobe = null; }
    const on = state.compare.includes(c.id), all = companies.filter(x => x.type === c.type).sort(byName), i = all.indexOf(c);
    const prev = all[(i + all.length - 1) % all.length], next = all[(i + 1) % all.length], peers = all.length - 1;
    const hi = c.dims.filter(d => d.v != null && d.v >= 67), lo = c.dims.filter(d => d.v != null && d.v <= 33);
    const li = (arr, cls) => arr.length ? arr.map(d => `<li class="${cls}"><span>${esc(d.label)}${dimFig(c, d.label) ? ` <em class="dfig">${esc(dimFig(c, d.label))}</em>` : ''}</span><small style="color:${scoreCol(d.v)}">${d.v}</small></li>`).join('') : '<li class="none">Nothing stands out against peers</li>';
    const r = c.rate, m = c.mgmt;
    const ratingBox = r
      ? `<div class="d-rating">${rate(r.v, 'xl')}<b>Rating ${r.v} of 10</b>${pips(r.v)}<p>${esc(r.reading || '')}, on the CoreLens 1 to 10 scale (1 best).</p>${c.tier && c.tier.n ? `<p class="his">${term('tier', 'Tier ' + c.tier.n + ' deposit')}</p>` : ''}${c.his && hisTxt(c.his) ? `<p class="his">${esc(hisTxt(c.his))}.</p>` : ''}</div>`
      : `<div class="d-rating">${rate(null, 'xl')}<b>Not rated yet</b><p>${esc(unratedTxt(c).next || unratedTxt(c).why)}</p>${c.tier && c.tier.n ? `<p class="his">${term('tier', 'Tier ' + c.tier.n + ' deposit')}</p>` : ''}${c.his && hisTxt(c.his) ? `<p class="his">${esc(hisTxt(c.his))}.</p>` : ''}</div>`;
    const p = c.price;
    $('#view-company').innerHTML = `
      <div class="co-hero"><span class="core">${coreArt(c.id)}</span>
        <a class="back" href="#companies">← All companies</a>
        <div class="co-main">${crest(c)}
          <div class="co-id"><p class="eyebrow">${COM[c.com].name} · ${c.type}</p><h1>${esc(c.name)}</h1>
            <p class="co-meta">${esc(c.ticker || 'Ticker not recorded')}${p && p.last != null ? ` · Last ${p.last} ${esc(p.cur)}${p.date ? `, close of ${date(p.date)}` : ''}` : ''}${c.cap ? ' · Market cap ' + money(c.cap) : ''}</p>
            <p class="lede">${esc(c.desc)}</p>
            ${descCheck(c)}
            <div class="cta"><button class="btn primary" data-cmp="${c.id}" aria-pressed="${on}">${on ? 'In comparison' : 'Add to compare'}</button>${c.mines.length ? `<button class="btn" data-mine="${c.id}">Show on map</button>` : ''}</div></div>
          ${ratingBox}
        </div></div>
      <div class="grid">
        ${thesisPanel(c)}
        ${readingsPanel(c)}
        ${plainSummary(c)}
        <section class="panel span-4"><h2>Potential</h2>
          ${r ? `<dl class="stats two">${r.basis === 'his' ? `<div><dt>Expert rank</dt><dd>${r.band} <small>${date(r.his.date)}</small></dd></div>
              <div><dt>Share price since</dt><dd>${r.his.chg == null ? NA : (r.his.chg >= 0 ? '+' : '−') + Math.abs(Math.round(r.his.chg * 100)) + '%'}</dd></div>`
            : `<div><dt>${tl(bm(r).l)}</dt><dd>${fmtM(bm(r))}</dd></div>
              <div><dt>${term('band', 'Starting band')}</dt><dd>${r.band}</dd></div>
              <div><dt>${tl(r.value.l.split(',')[0])}</dt><dd>${r.value.v == null ? NA : money(r.value.v)}</dd></div>
              <div><dt>${tl(r.paid.l)}</dt><dd>${r.paid.v == null ? NA : money(r.paid.v)}</dd></div>`}</dl>
            ${c.tier && c.tier.n ? `<p class="sub">${term('tier', 'Deposit size')}: <b>Tier ${c.tier.n}</b> (${esc(c.tier.size)})</p>` : ''}<p class="note">${r.basis === 'his' ? esc(r.note || '') : esc(MEASURE_INFO[bm(r).l] || '')}${(r.stepList || []).length ? ` Then ${(r.stepList || []).map(s => stepLab(s).toLowerCase()).join(', ')} (details below).` : ''}</p>`
            : `${c.tier && c.tier.n ? `<p class="sub">${term('tier', 'Deposit size')}: <b>Tier ${c.tier.n}</b> (${esc(c.tier.size)}). ${esc(c.tier.note)}.</p>` : ''}<p class="sub">Not rated yet. The figures that carry the upside for ${PLURAL[c.type].toLowerCase()}:</p><dl class="stats two">${(POT[c.type] || []).map(l => getFig(c, l)).filter(Boolean).map(f => `<div><dt>${tl(f.l, f.t)}</dt><dd>${fig(f)}</dd></div>`).join('')}</dl>`}
        </section>
        <section class="panel span-4"><h2>Perceived risk</h2><p class="sub">${term('tests', 'Risk checks')}</p>${testsList(c)}
          ${c.flag ? `<div class="flag lvl${c.flag.level}"><b>${c.flag.level >= 2 ? 'High risk' : 'Open question'}</b><p>${esc(c.flag.reason.replace(/^Open question:\s*/, ''))}</p></div>` : ''}</section>
        <section class="panel span-4"><h2>Management</h2>
          ${m ? `<div class="mscore"><b>${m.score.toFixed(1)}</b><small>/ 5</small>${m.evidence ? `<span class="tagx">Evidence: ${esc(m.evidence)}</span>` : ''}</div>
            ${m.task ? `<h4>The task ahead</h4><p class="sub">${esc(m.task)}</p>` : ''}
            ${m.why || m.against ? `<details class="more"><summary>Why this score</summary>${m.why ? `<p class="sub">${esc(m.why)}</p>` : ''}${m.against ? `<h4>Points against</h4><p class="sub">${esc(m.against)}</p>` : ''}</details>` : ''}`
            : '<p class="sub">No management assessment yet.</p>'}</section>
        ${OG(c) ? `<section class="panel span-5"><h2>Profile against peers</h2><p class="sub">Not built yet for oil and gas companies. For now CoreLens compares them only on what the shares cost against their reserves or cash flow, shown above.</p></section>` : `<section class="panel span-5"><h2>Profile against peers</h2><p class="sub">${term('pct', 'Scores')} against ${c.type === 'Producer' ? 'other ' + c.comName.toLowerCase() + ' producers' : n(peers, 'other ' + c.type.toLowerCase(), 'other ' + PLURAL[c.type].toLowerCase())}. Further from the centre is better.</p>
          <div class="chart" id="coRadar"></div>
          <p class="legend-score"><span>Weak</span><i></i><span>Good</span></p>
          ${c.dims.map(x => `<div class="prow prow-x"><span>${esc(x.label)}${dimFig(c, x.label) ? ` <em class="dfig">${esc(dimFig(c, x.label))}</em>` : ''}</span><span class="track med">${x.v == null ? '' : `<i style="width:${Math.max(x.v, 2)}%;background:${scoreCol(x.v)}"></i>`}</span><b style="color:${x.v == null ? 'inherit' : scoreCol(x.v)}">${x.v == null ? NA : x.v}</b>
            <p class="pnote"><span class="verdict" style="color:${scoreCol(x.v)}">${verdict(x.v)}.</span> ${esc(DIM_INFO[x.label] || '')}</p></div>`).join('')}</section>`}
        <section class="panel span-3"><h2>Strengths and weaknesses</h2><p class="sub">Top and bottom third among ${PLURAL[c.type].toLowerCase()}.</p>
          <div class="sw"><h4>Strengths</h4><ul>${li(hi, 'plus')}</ul><h4>Weaknesses</h4><ul>${li(lo, 'minus')}</ul></div></section>
        <section class="panel span-4"><h2>Where it operates</h2><p class="sub">${esc(c.juris || '')}</p>
          <div id="coGlobe" class="co-globe"></div><p class="note">Distances to the nearest infrastructure are in the table below. Drag to look around.</p></section>
        ${buildPanel(c)}
        <section class="panel span-12"><h2>Location and access</h2>
          <p class="sub">How far each property is from the nearest town, city, road, railway, port, airport and power plant, in a straight line. Distances computed from Natural Earth (roads, rail, ports, airports, places; public domain) and the WRI Global Power Plant Database (CC BY 4.0).</p>
          <div class="table-wrap"><table class="tbl con-tbl"><thead><tr><th scope="col">Property</th><th scope="col">Located from</th>${conRows({}).map(([l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
          <tbody>${c.mines.map(m => `<tr><th scope="row"><button class="link" data-mine="${m.id}">${esc(m.asset)}</button></th><td class="muted">${m.basis === 'document' ? esc(m.doc) : 'Region, approximate'}</td>${conRows(m.con).map(([, v]) => `<td>${v || NA}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
          ${facList(c)}
          ${c.access ? `<h4>Access and infrastructure, as the company's report describes it</h4><blockquote class="quote">${esc(c.access.text)}<cite>${esc(c.access.src)}</cite></blockquote>` : '<p class="note">No access description found in the reports in the folder yet.</p>'}
          ${c.propText ? `<details class="more"><summary>Property and land tenure, from the report</summary><blockquote class="quote">${esc(c.propText.text)}<cite>${esc(c.propText.src)}</cite></blockquote></details>` : ''}
        </section>
        <section class="panel span-12"><h2>Key figures</h2><p class="sub">${esc(c.asset || '')}</p>
          ${p && p.date ? `<p class="note">Figures for the period to ${date(c.source.date)}. Market cap and the 52-week range use the share price at the close of ${date(p.date)}.</p>` : ''}
          ${figSummary(c)}<dl class="stats four">${c.figs.map(f => `<div><dt>${tl(f.l, f.t)}</dt><dd>${fig(f)}${f.src ? `<small class="fsrc">${esc(f.src)}</small>` : ''}${figChk(f)}</dd></div>`).join('')}
            <div><dt>${term('mcap', 'Market cap')}</dt><dd>${c.cap == null ? NA : money(c.cap)}</dd></div>
            ${p ? `<div><dt>52-week range</dt><dd>${p.lo != null ? num(p.lo) + '–' + num(p.hi) : NA} <small>${esc(p.cur || '')}</small></dd></div>` : ''}</dl></section>
        <section class="panel span-12"><h2>Sources</h2>
          <p class="sub">${esc(c.source.doc || 'Source not recorded')}${c.source.page && !/see /.test(c.source.page) ? ', page ' + esc(c.source.page) : ''}.</p>
          <p class="note">Figures as of ${date(c.source.date)}, annualised where the period is shorter than a year. ${p && p.date ? `Share price from the close of ${date(p.date)}.` : 'Share price date not recorded.'} ${c.source.verified === 'Yes' ? 'Checked against the source.' : 'Not yet checked a second time against the source.'}</p></section>
      </div>
      <nav class="pager" aria-label="Other ${PLURAL[c.type].toLowerCase()}"><a class="btn" href="${coHref(prev.id)}">← ${esc(prev.name)}</a><a class="btn" href="${coHref(next.id)}">${esc(next.name)} →</a></nav>`;
    radar($('#coRadar'), [{ c, col: SERIES[0] }]);
    if (c.mines.length) {
      const mm = c.mines.find(x => x.main) || c.mines[0];
      coGlobe = new Globe($('#coGlobe'), { wheel: true, spin: false, pad: 14, rot: [-mm.lon, -mm.lat], label: 'Map of ' + c.name + ' properties with nearby infrastructure',
        onHover: mineTip, onSelect: x => { if (x) goMine(x.id); } });
      coGlobe.k = 7; coGlobe.setMines(c.mines); coGlobe.setFocus(c.mines); coGlobe.setFacilities(c.fac); if (geoLo) coGlobe.setGeo(geoLo, geoHi);
    }
  }

  /* ---------- routing + events ---------- */
  const scrollMem = {};
  const ROUTES = ['dashboard', 'companies', 'map', 'compare', 'ratings'];
  function route() {
    const hsh = decodeURIComponent(location.hash.slice(1)), co = hsh.startsWith('company-') ? byId[hsh.slice(8)] : null;
    const r = co ? 'company' : ROUTES.includes(hsh) ? hsh : 'dashboard', key = co ? 'company-' + co.id : r;
    [...ROUTES, 'company'].forEach(x => { $('#view-' + x).hidden = x !== r; });
    $$('.tabs a').forEach(a => a.dataset.route === (co ? 'companies' : r) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    hideTip();
    if (co) { if (state.route !== key) renderCompany(co); else radar($('#coRadar'), [{ c: co, col: SERIES[0] }]); document.title = co.name + ' · CoreLens'; }
    else document.title = 'CoreLens';
    if (r === 'map' && globe) globe.resize();
    if (r === 'dashboard' && mini) { mini.resize(); ratingChart($('#chRatings')); costCurve($('#chCurve')); }
    if (r === 'compare') drawCompareRadar();
    if (state.route && state.route !== key) {
      scrollMem[state.route] = scrollY;
      scrollTo(0, co ? 0 : scrollMem[key] || 0);
    }
    state.route = key;
  }
  addEventListener('hashchange', route);

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open],[data-cmp],[data-mine],[data-rm],[data-chip],[data-view],[data-tsort],[data-back],[data-ggroup],[data-rtype],[data-zoomsite]');
    if (!t) return;
    const d = t.dataset;
    if (d.open) location.hash = coHref(d.open);
    else if (d.cmp) { toggleCompare(d.cmp); }
    else if (d.mine) goMine(d.mine);
    else if (d.rm) { state.compare[+d.rm] = null; saveCompare(); refreshCompareButtons(); renderCompare(); }
    else if (d.chip) {
      const [view, key] = d.chip.split('.'), set = state[view][key];
      set.has(d.val) ? set.delete(d.val) : set.add(d.val);
      if (view === 'map') { const m = state.map.sel && mines.find(x => x.id === state.map.sel); if (m && !mapMines().includes(m)) state.map.sel = null; renderMapBody(); }
      else if (view === 'grid') updateGrid();
      else renderRatings();
    }
    else if (d.ggroup) { const g = state.grid; g.group = d.ggroup; g.stage.clear(); g.com.clear(); renderCompanies(); }
    else if (d.view) { state.ratings.view = d.view; renderRatings(); }
    else if (d.rtype) { const f = state.ratings; f.type = d.rtype; if (f.tsort === 'evnpv' || f.tsort === 'quality' || /^p\d/.test(f.tsort)) f.tsort = 'rating'; renderRatings(); }
    else if (d.tsort) { const f = state.ratings; f.tdir = f.tsort === d.tsort ? -f.tdir : 1; f.tsort = d.tsort; renderRatings(); }
    else if (d.zoomsite) { const m = mines.find(x => x.id === state.map.sel); if (m) globe.flyTo(m.lon, m.lat, 14, 1300); }
    else if (d.back) { selectMine(null); globe.flyTo(-globe.rot[0], -globe.rot[1], Math.min(globe.k, 2.2), 1200); }
    if (d.chip || d.ggroup || d.view || d.rtype || d.tsort) saveViews();
  });
  document.addEventListener('change', e => {
    const s = e.target.closest('[data-slot]');
    if (s && s.value) { state.compare[+s.dataset.slot] = s.value; saveCompare(); refreshCompareButtons(); renderCompare(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hideTip();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.blk')) { e.preventDefault(); location.hash = coHref(e.target.dataset.open); }
  });
  /* ---------- find a company from any page ---------- */
  const jumpLabel = c => c.name + (c.ticker ? ' (' + c.ticker + ')' : '');
  $('#jumplist').innerHTML = companies.slice().sort(byName).map(c => `<option value="${esc(jumpLabel(c))}"></option>`).join('');
  function jumpFind(q) {
    q = q.trim().toLowerCase(); if (!q) return null;
    const sym = c => (c.ticker || '').toLowerCase(), bare = c => sym(c).split(':').pop();
    return companies.find(c => jumpLabel(c).toLowerCase() === q)
      || companies.find(c => sym(c) === q || bare(c) === q)
      || companies.find(c => c.name.toLowerCase().startsWith(q))
      || companies.find(c => (c.name + ' ' + sym(c)).toLowerCase().includes(q)) || null;
  }
  const jumpForm = $('.jump'), jumpIn = $('#jumpq');
  const jumpGo = c => { jumpIn.value = ''; jumpForm.classList.remove('miss'); jumpIn.blur(); location.hash = coHref(c.id); };
  jumpIn.addEventListener('input', () => { jumpForm.classList.remove('miss'); const c = companies.find(x => jumpLabel(x) === jumpIn.value); if (c) jumpGo(c); });
  jumpForm.addEventListener('submit', e => { e.preventDefault(); const c = jumpFind(jumpIn.value); if (c) jumpGo(c); else if (jumpIn.value.trim()) { jumpForm.classList.add('miss'); toast('No company in CoreLens matches "' + jumpIn.value.trim() + '".'); } });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault(); jumpIn.focus();
  });

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(route, 150); });

  /* ---------- boot ---------- */
  mines.forEach(m => { const c = byId[m.co]; m.r = m.main ? 3.5 + 4 * Math.sqrt(Math.min(1, (c.cap || 50) / 100000)) : 3.2; });

  renderDashboard(); renderCompanies(); renderMap(); renderCompare(); renderRatings(); route();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { route(); if (globe) globe.dirty = true; });

  const conv = t => ({ land: topojson.feature(t, t.objects.land), borders: topojson.mesh(t, t.objects.countries, (a, b) => a !== b) });
  fetch('data/countries-110m.json').then(r => r.json()).then(t => {
    geoLo = conv(t); mini.setGeo(geoLo); globe.setGeo(geoLo); if (coGlobe) coGlobe.setGeo(geoLo);
    return fetch('data/countries-50m.json');
  }).then(r => r.json()).then(t => { geoHi = conv(t); globe.setGeo(geoLo, geoHi); if (coGlobe) coGlobe.setGeo(geoLo, geoHi); }).catch(() => {});
})();
