/* Notification bell: news that could change a rating (data in alerts.js). Read state is kept in this browser only. */
(function () {
  const A = window.CL_ALERTS || { items: [] }, RAW = window.CL_RAW || { companies: [] };
  const byId = Object.fromEntries(RAW.companies.map(c => [c.id, c]));
  const KEY = 'corelens-alerts-read', LIVE = { review: 1, watch: 1 };
  const read = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch (e) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const fdate = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const LAB = { review: ['Could change', 'Waiting for review'], watch: ['Could change', 'Watching'], counted: ['Already counted', 'In the rating'], none: ['No change expected', ''] };
  const items = A.items.slice().sort((a, b) => (LIVE[b.status] || 0) - (LIVE[a.status] || 0) || (b.d > a.d ? 1 : -1));
  const top = document.querySelector('header.top'); if (!top) return;
  const btn = document.createElement('button');
  btn.className = 'bell'; btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6zm0 18a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 21z" fill="currentColor"/></svg><span class="bell-n" hidden></span>';
  top.appendChild(btn);
  const pane = document.createElement('div');
  pane.className = 'bell-pane'; pane.setAttribute('role', 'dialog'); pane.setAttribute('aria-label', 'News that could change a rating'); pane.hidden = true;
  document.body.appendChild(pane);
  const count = () => { const r = read(), n = items.filter(i => LIVE[i.status] && !r.has(i.id)).length, b = btn.querySelector('.bell-n');
    b.hidden = !n; b.textContent = n; btn.setAttribute('aria-label', n ? `News alerts, ${n} new` : 'News alerts'); };
  const render = () => { const r = read();
    pane.innerHTML = `<div class="bell-head"><h2>News and ratings</h2><p>Stories from the latest weekly check that could move a rating. A rating changes only after the figures are checked against the method.${A.updated ? ' Updated ' + fdate(A.updated) + '.' : ''}</p></div>`
      + (items.length ? '<ul>' + items.map(i => { const c = byId[i.c] || { name: i.c }, rt = c.rating && c.rating.v, [tag, st] = LAB[i.status] || [i.status, ''];
        return `<li class="bell-item s-${esc(i.status)}${LIVE[i.status] && !r.has(i.id) ? ' unread' : ''}">
          <div class="bell-row"><a href="#company-${esc(i.c)}">${esc(c.name)}</a>${rt ? `<span class="bell-rt" title="Current rating">${rt}</span>` : ''}<span class="bell-tag">${esc(tag)}${i.dir === 'worse' ? ' ▼' : i.dir === 'better' ? ' ▲' : ''}</span></div>
          <p>${esc(i.t)}</p><p class="bell-could">${esc(i.could)}</p>
          <p class="bell-meta">${fdate(i.d)}${st ? ' · ' + esc(st) : ''} · ${(i.src || []).map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.l)}</a>`).join(' · ')}</p></li>`; }).join('') + '</ul>'
        : '<p class="bell-empty">No news in the latest weekly check could change a rating.</p>'); };
  const open = v => { pane.hidden = !v; btn.setAttribute('aria-expanded', String(v));
    if (v) { render(); const r = read(); items.forEach(i => r.add(i.id)); save(r); count(); } };
  btn.addEventListener('click', e => { e.stopPropagation(); open(pane.hidden); });
  pane.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) open(false); e.stopPropagation(); });
  document.addEventListener('click', () => { if (!pane.hidden) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pane.hidden) { open(false); btn.focus(); } });
  count();
})();
