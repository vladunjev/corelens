/* Turns the workbook extract (companies.js) into the model the pages use. */
(function () {
  const RAW = window.CL_RAW;
  const COM = {
    Au: { name: 'Gold', z: 79 }, Ag: { name: 'Silver', z: 47 }, Cu: { name: 'Copper', z: 29 }, Zn: { name: 'Zinc', z: 30 },
    Ni: { name: 'Nickel', z: 28 }, U: { name: 'Uranium', z: 92 }, REE: { name: 'Rare earths', z: '57+' }, W: { name: 'Tungsten', z: 74 }, Ti: { name: 'Rutile and graphite', z: 22 }, Fe: { name: 'Iron ore', z: 26 }, Sn: { name: 'Tin', z: 50 }, Pt: { name: 'Platinum group metals', z: 78 },
    Oil: { name: 'Oil', z: '·' }, Gas: { name: 'Natural gas', z: '·' }, Div: { name: 'Diversified', z: '·' }
  };
  const KEY = Object.fromEntries(Object.entries(COM).map(([k, v]) => [v.name, k]));
  const MINE_STAGE = { Producer: 'Operating', Developer: 'Development', Explorer: 'Exploration', Royalty: 'Royalty interest', Holding: 'Head office' };
  const companies = RAW.companies.map(r => {
    const com = KEY[r.com] || 'Div';
    const c = Object.assign({}, r, { com, comName: r.com, stage: r.type, rating: r.rating ? r.rating.v : null, rate: r.rating, mines: [] });
    const sym = (r.ticker || '').split(':').pop().replace(/[^A-Z0-9]/gi, '');
    c.mono = (/^\d+$/.test(sym) || !sym ? r.name.split(/\s+/).map(w => w[0]).join('').slice(0, 3) : sym.slice(0, 4)).toUpperCase();
    c.fails = Object.entries(r.tests || {}).filter(([, v]) => v === 'Fail').map(([k]) => k);
    c.passes = Object.entries(r.tests || {}).filter(([, v]) => v === 'Pass').map(([k]) => k);
    return c;
  });
  const byId = Object.fromEntries(companies.map(c => [c.id, c]));
  const mines = [];
  companies.forEach(c => {
    (c.props || []).forEach((p, i) => {
      const m = { id: p.main ? c.id : c.id + '~' + i, co: c.id, name: p.main && p.basis === 'approximate' ? c.name : p.name, asset: p.name, label: p.label || p.name,
        lat: p.lat, lon: p.lon, basis: p.basis, doc: p.doc || null, con: p.con || {}, links: p.links || [], note: p.note || null, main: !!p.main, com: c.com,
        stage: c.type === 'Producer' && !/project|exploration|refinery|resource|PEA/i.test(p.name) ? 'Operating' : MINE_STAGE[c.type], cells: [], cellSet: new Set() };
      mines.push(m); c.mines.push(m);
    });
    c.fac = (c.facilities || []).map(f => ({ ...f, mines: f.props.map(([i]) => c.mines[i] && c.mines[i].id).filter(Boolean),
      km: Object.fromEntries(f.props.filter(([i]) => c.mines[i]).map(([i, k]) => [c.mines[i].id, k])) }));
  });
  // profile dimensions differ by company type: keep those with data for at least one company of the type
  const TYPES = ['Producer', 'Developer', 'Explorer', 'Royalty', 'Holding'];
  const DIMS = {};
  TYPES.forEach(t => {
    const list = companies.filter(c => c.type === t);
    if (!list.length) return;
    DIMS[t] = list[0].profile.map((d, i) => ({ label: d.l, i })).filter(d => list.some(c => c.profile[d.i].v != null));
  });
  companies.forEach(c => { c.dims = DIMS[c.type].map(d => ({ label: d.label, v: c.profile[d.i].v })); });
  window.CL_DATA = { COM, companies, mines, byId, DIMS, TYPES, built: RAW.built };
})();
