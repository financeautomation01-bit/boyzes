{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('boyzes.' + k)) ?? d } catch { return d } },
              set(k, v) { try { localStorage.setItem('boyzes.' + k, JSON.stringify(v)) } catch {} } };

const CATS = [['','All'],['tshirts','T-shirts & polos'],['shirts','Shirts'],['hoodies','Hoodies & sweaters'],['jackets','Jackets'],['jeans','Jeans'],['pants','Pants'],['shorts','Shorts'],
  ['eastern','Kurta & shalwar kameez'],['waistcoats','Waistcoats'],['suits','Suits & blazers'],['fabric','Unstitched'],['shoes','Shoes'],['watches','Watches'],['fragrances','Perfumes'],['accessories','Accessories']];
const OCC = [['casual','Casual','Everyday, hangouts, travel','jackets'],['university','University','Classes and campus','hoodies'],['office','Office','Smart and simple','shirts'],['eid','Eid','Kurta and chappal','eastern'],['wedding','Wedding','Shaadi season','waistcoats'],['gym','Gym','Training and sports','shorts']];
const occName = Object.fromEntries(OCC.map(o => [o[0], o[1]]));
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>';

let ALL = [], byId = new Map(), META = {};
let saved = new Set(mem.get('saved', [])), fits = mem.get('fits', []);

/* photos: the live site uses the store's own photo; the preview unpacks small photos from packs of 100 */
const FILL = new Set(['tshirts','shirts','hoodies','jackets','jeans','pants','shorts','eastern','waistcoats','suits','fabric']);
const pic = (x, w = 420, now) => x.g ? `<img class="ph" alt="${esc(x.n)}" data-g="${+x.g[0]},${+x.g[1]}"${now ? ' data-now' : ''}>`
  : `<img class="ph${FILL.has(x.c) ? '' : ' fit'}" loading="${now ? 'eager' : 'lazy'}" alt="${esc(x.n)}" src="${esc(x.m)}?width=${w}">`;
const sheets = new Map(), urls = new Map(), want = new Map();
async function cut(n) { // cut the waiting photos out of one sheet, then let the big picture go
  if (!sheets.has(n)) sheets.set(n, fetch(`p/${n}.webp`).then(r => { if (!r.ok) throw 0; return r.blob() }).then(URL.createObjectURL));
  let im; try { im = new Image(); im.src = await sheets.get(n); await im.decode() } catch { sheets.delete(n); want.delete(n); return }
  const jobs = want.get(n) || new Map(); want.delete(n);
  await Promise.all([...jobs].map(([j, els]) => new Promise(ok => {
    const c = document.createElement('canvas'); c.width = 240; c.height = 300; c.getContext('2d').drawImage(im, j % 10 * 240, (j / 10 | 0) * 300, 240, 300, 0, 0, 240, 300);
    c.toBlob(z => { if (z) { urls.set(n + ',' + j, URL.createObjectURL(z)); els.forEach(show) } ok() }, 'image/jpeg', .85) })));
}
const show = el => { el.onload = () => el.classList.add('in'); el.src = urls.get(el.dataset.g) };
let line = Promise.resolve();
function hydrate(el) {
  if (urls.has(el.dataset.g)) return show(el); const [n, j] = el.dataset.g.split(',').map(Number);
  if (!want.has(n)) { want.set(n, new Map()); if (!sheets.has(n)) sheets.set(n, fetch(`p/${n}.webp`).then(r => { if (!r.ok) throw 0; return r.blob() }).then(URL.createObjectURL)); sheets.get(n).catch(() => {}); line = line.then(() => cut(n)) }
  const m = want.get(n); m.has(j) ? m.get(j).push(el) : m.set(j, [el]);
}
const seen = new IntersectionObserver(E => { for (const e of E) if (e.isIntersecting) { seen.unobserve(e.target); hydrate(e.target) } }, { rootMargin: '500px' });
new MutationObserver(M => { for (const m of M) for (const n of m.addedNodes) if (n.nodeType === 1) for (const el of n.matches('img[data-g]') ? [n] : n.querySelectorAll('img[data-g]')) 'now' in el.dataset ? hydrate(el) : seen.observe(el) }).observe(document.body, { childList: true, subtree: true });
const off = x => x.w ? Math.round((1 - x.p / x.w) * 100) : 0;
const card = x => `<article class="card"><button type="button" class="open" data-open="${esc(x.i)}">${pic(x)}<span class="tx"><small>${esc(x.b)}</small><span class="nm">${esc(x.n)}</span><span><b>${rs(x.p)}</b> ${x.w ? `<s>${rs(x.w)}</s>` : ''}</span></span></button>${off(x) >= 5 ? `<span class="off">-${off(x)}%</span>` : ''}${heart(x)}</article>`;
const heart = x => `<button type="button" class="heart${saved.has(x.i) ? ' on' : ''}" data-heart="${esc(x.i)}" aria-label="Save ${esc(x.n)}" aria-pressed="${saved.has(x.i)}">${HEART}</button>`;
let tt; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2200) };

/* ---------- outfit builder ---------- */
const NEUTRAL = new Set(['black','white','grey','navy','beige','brown','olive']);
const pair = (a, b) => { if (!a || !b) return -1.5; const n = NEUTRAL.has(a), m = NEUTRAL.has(b);
  if (a === b) return a === 'black' ? 1 : n ? -0.5 : -3;
  if (n && m) return (a === 'black' && b === 'brown') || (a === 'brown' && b === 'black') || (a === 'navy' && b === 'black') || (a === 'black' && b === 'navy') ? 0 : 2;
  return n || m ? 2 : -3 };
const st = { occ: 'casual', style: 'west', slots: [], budget: 10000 };
const LABEL = { main:'Suit', top:'Top', bottom:'Bottom', shoes:'Shoes', layer:'Layer', waistcoat:'Waistcoat', watch:'Watch', scent:'Perfume' };
const winter = [10,11,0,1].includes(new Date().getMonth());
function fits_(x, slot) {
  const T = $('szTop').value, W = $('szWaist').value, S = $('szShoe').value, s = x.s || [];
  if (slot === 'shoes') return !S || s.includes(S);
  if (slot === 'bottom') return (!W && !T) || (W && s.includes(W)) || (T && s.includes(T));
  if (['main','top','layer','waistcoat'].includes(slot)) return !T || s.includes(T);
  return true;
}
function pool(slot) {
  const o = st.occ, w = o === 'wedding', g = o === 'gym', has = x => x.o.includes(o);
  const test = {
    main: st.style === 'east' ? x => x.c === 'eastern' && x.f && has(x) : x => x.c === 'suits' && x.f,
    top: x => has(x) && (x.c === 'tshirts' || x.c === 'shirts' || (x.c === 'hoodies' && winter && !g)),
    bottom: x => has(x) && (x.c === 'pants' || x.c === 'jeans' || x.c === 'shorts'),
    shoes: x => x.c === 'shoes' && has(x),
    layer: x => x.c === 'jackets' && has(x),
    waistcoat: x => x.c === 'waistcoats',
    watch: x => x.c === 'watches' && has(x),
    scent: x => x.c === 'fragrances'
  }[slot];
  // western Eid: smart shirts and trousers
  const smart = { top: x => x.c === 'shirts', bottom: x => x.c === 'pants' && x.o.includes('office'), shoes: x => x.c === 'shoes' && x.o.includes('office') }[slot];
  const t = o === 'eid' && st.style === 'west' && smart ? smart : test;
  return ALL.filter(x => t(x) && fits_(x, slot) && x.p >= 500);
}
const core = () => st.style === 'east' ? ['main','shoes'] : st.occ === 'wedding' ? ['main','top','shoes'] : ['top','bottom','shoes'];
const extras = () => st.style === 'east' ? ['waistcoat','watch','scent'] : st.occ === 'gym' ? ['watch'] : st.occ === 'wedding' ? ['watch','scent'] : winter && st.occ !== 'office' ? ['layer','watch','scent'] : ['watch','scent'];
const rnd = L => L[Math.random() * L.length | 0];
function build(keep) {
  const B = st.budget, C = core(), locked = {};
  for (const s of st.slots) if (s.lock || keep === true) locked[s.slot] = s.x;
  const P = {}; for (const s of C) { P[s] = locked[s] ? [locked[s]] : pool(s); if (s === 'top' && st.occ === 'wedding' && !locked[s]) P[s] = pool('top').filter(x => x.c === 'shirts') .concat(ALL.filter(x => x.c === 'shirts' && x.o.includes('office') && fits_(x, 'top'))); }
  const miss = C.find(s => !P[s].length); if (miss) return { err: `No ${LABEL[miss].toLowerCase()} found in your size. Try "Any" size.` };
  const lockExtra = Object.entries(locked).filter(([s]) => !C.includes(s)).reduce((t, [, x]) => t + x.p, 0);
  const low = C.reduce((t, s) => t + Math.min(...P[s].map(x => x.p)), 0) + lockExtra;
  if (low > B) return { err: `This look starts at ${rs(low)}.`, need: Math.ceil(low * 1.15 / 500) * 500 };
  const cap = B - lockExtra, target = cap <= 15000 ? cap * .9 : cap * .68;
  const min = Object.fromEntries(C.map(s => [s, Math.min(...P[s].map(x => x.p))]));
  const tot = C.reduce((t, s) => t + min[s], 0);
  for (const s of C) P[s] = P[s].filter(x => x.p <= cap - (tot - min[s]));
  let best = null;
  for (let i = 0; i < 2500; i++) {
    const L = C.map(s => rnd(P[s])), sum = L.reduce((t, x) => t + x.p, 0); if (sum > cap) continue;
    let sc = -Math.abs(sum - target) / target * 5 + Math.random() * 1.6;
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) sc += pair(L[a].k, L[b].k);
    if (st.occ === 'wedding' && C[1] === 'top' && ['white','blue'].includes(L[1].k)) sc += 2.5;
    if (!best || sc > best.sc) best = { sc, L, sum };
  }
  if (!best) { const L = C.map(s => P[s].reduce((a, b) => b.p < a.p ? b : a)); best = { L, sum: L.reduce((t, x) => t + x.p, 0) } }
  const out = C.map((s, i) => ({ slot: s, x: best.L[i], lock: !!locked[s] }));
  let left = B - best.sum - lockExtra;
  for (const s of extras()) {
    if (locked[s]) { out.push({ slot: s, x: locked[s], lock: true }); continue }
    if (s === 'waistcoat' && /waist/i.test(best.L[0].n)) continue;
    const main = best.L[0].k, share = s === 'scent' ? 1 : .75;
    let L = pool(s).filter(x => x.p <= left && (x.p <= left * share || left < 9000));
    if (s === 'waistcoat' || s === 'layer') L = L.filter(x => pair(x.k, main) > 0);
    if (!L.length) continue;
    L.sort((a, b) => b.p - a.p); const x = rnd(L.slice(0, Math.max(3, L.length * .3 | 0)));
    out.push({ slot: s, x, lock: false }); left -= x.p;
  }
  return { slots: out };
}
function swap(i) {
  const s = st.slots[i], rest = st.slots.reduce((t, y, j) => j === i ? t : t + y.x.p, 0), left = st.budget - rest;
  const near = st.slots.filter((y, j) => j !== i && !['watch','scent'].includes(y.slot)).map(y => y.x.k);
  let L = (s.slot === 'top' && st.occ === 'wedding' ? ALL.filter(x => x.c === 'shirts' && x.o.includes('office')) : pool(s.slot)).filter(x => x.p <= left && x.i !== s.x.i);
  if (!L.length) return toast('No other option within this budget');
  const clash = x => ['watch','scent'].includes(s.slot) ? 0 : near.reduce((t, k) => t + pair(x.k, k), 0);
  const good = L.filter(x => clash(x) > 0); if (good.length > 3) L = good;
  s.x = rnd(L); s.lock = false; draw([i]);
}
function why() {
  const m = st.slots.filter(s => !['watch','scent'].includes(s.slot) && s.x.k);
  return m.map(s => `${s.x.k} ${LABEL[s.slot].toLowerCase()}`).join(' + ');
}
function draw(spin) {
  const R = $('reels'); R.style.setProperty('--n', Math.min(st.slots.length, innerWidth > 1200 ? 5 : 3));
  R.innerHTML = st.slots.map((s, i) => `<article class="reel"><div class="win"><div class="strip">${pic(s.x, 420, 1)}</div></div>
    <div class="info"><small>${LABEL[s.slot]} · ${esc(s.x.b)}</small><span>${esc(s.x.n)}</span><b>${rs(s.x.p)}</b></div>
    <a class="btn hot" href="${esc(s.x.u)}" target="_blank" rel="noopener">Buy</a>
    <div class="acts"><button type="button" data-swap="${i}">Change</button><button type="button" class="lk${s.lock ? ' on' : ''}" data-lock="${i}" aria-pressed="${s.lock}">${s.lock ? 'Kept' : 'Keep'}</button></div></article>`).join('');
  const total = st.slots.reduce((t, s) => t + s.x.p, 0), left = st.budget - total;
  $('sum').innerHTML = `<span class="tot">${rs(total)}</span><p>${left >= 0 ? `${rs(left)} left over. ` : ''}${why() ? `Colours: ${esc(why())}. ` : ''}Delivery charges are extra and each brand delivers separately.</p>
    <button type="button" class="btn" id="saveFit">Save outfit</button><a class="btn" target="_blank" rel="noopener" href="${esc(share(st.slots.map(s => s.x), total))}">Send on WhatsApp</a>`;
  if (!calm) R.querySelectorAll('.strip').forEach((el, i) => {
    if (spin && !spin.includes(i) || st.slots[i].lock) return;
    const L = pool(st.slots[i].slot), n = 5; let h = '';
    for (let k = 0; k < n && L.length; k++) h += pic(rnd(near(L, st.slots[i].x)), 420, 1);
    el.insertAdjacentHTML('beforeend', h);
    el.animate([{ transform: `translateY(-${n * 100}%)` }, { transform: 'translateY(3%)', offset: .85 }, { transform: 'none' }], { duration: 700 + i * 260, easing: 'cubic-bezier(.15,.7,.2,1)' }).onfinish = () => { while (el.children.length > 1) el.lastChild.remove() };
  });
}
/* spin through photos that are already loaded with this one */
const near = (L, x) => { if (!x.g) return L.slice(0, 5); const M = L.filter(y => y.g[0] === x.g[0]); return M.length ? M : [x] };
const share = (L, total) => 'https://wa.me/?text=' + encodeURIComponent(`What do you think of this outfit? ${rs(total)}\n\n` + L.map(x => `${x.b}: ${x.n}, ${rs(x.p)}\n${x.u}`).join('\n\n'));
function go() {
  const r = build(); if (r.err) {
    st.slots = st.slots.filter(s => s.lock); $('reels').innerHTML = '';
    $('sum').innerHTML = `<p style="font-size:20px;color:var(--ink)">${esc(r.err)}</p>${r.need ? `<button type="button" class="btn hot" id="raise" data-b="${r.need}">Use ${rs(r.need)}</button>` : ''}`; return }
  st.slots = r.slots; draw();
}
function setBudget(n, from) {
  st.budget = Math.max(0, n | 0); if (from !== 'text') $('budget').value = st.budget.toLocaleString('en-US'); if (from !== 'slide') $('slide').value = st.budget; mem.set('budget', st.budget);
  document.querySelectorAll('#quick button').forEach(b => b.classList.toggle('on', +b.dataset.b === st.budget));
}
function setOcc(o, keepStyle) {
  st.occ = o; if (!keepStyle) st.style = o === 'eid' || o === 'wedding' ? 'east' : 'west';
  if (!st.slots.some(s => s.lock && s.pin)) st.slots = [];
  marks();
}
function marks() {
  document.querySelectorAll('#occ button').forEach(b => { const on = b.dataset.v === st.occ; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) });
  document.querySelectorAll('#sty button').forEach(b => { const on = b.dataset.v === st.style; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = b.dataset.v === 'east' && !['eid','wedding','casual'].includes(st.occ) });
}
/* start a fit from one product */
function around(x) {
  const east = ['eastern','waistcoats'].includes(x.c);
  const slot = { eastern:'main', suits:'main', waistcoats:'waistcoat', tshirts:'top', shirts:'top', hoodies:'top', jeans:'bottom', pants:'bottom', shorts:'bottom', shoes:'shoes', jackets:'layer', watches:'watch', fragrances:'scent' }[x.c];
  const o = x.c === 'suits' ? 'wedding' : x.o.includes(st.occ) ? st.occ : x.o.find(o => east || slot !== 'top' && slot !== 'bottom' && slot !== 'layer' || !['eid','wedding'].includes(o)) || x.o[0] || st.occ;
  st.occ = o; st.style = east ? 'east' : x.c === 'suits' || !['eid','wedding'].includes(o) || ['top','bottom','layer'].includes(slot) ? 'west' : 'east';
  st.slots = [{ slot, x, lock: true, pin: true }]; marks();
  if (st.budget < x.p * 1.5) setBudget(Math.ceil(x.p * 2.2 / 500) * 500);
  $('dlg').close(); location.hash = '#home'; go(); setTimeout(() => $('ctl').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }), 60);
}

/* ---------- shop ---------- */
const f = { cat: '', n: 48 }; let cur = [];
const mix = L => { const by = new Map(); for (const x of L) by.has(x.b) ? by.get(x.b).push(x) : by.set(x.b, [x]); const Q = [...by.values()], out = []; for (let i = 0; out.length < L.length; i++) for (const q of Q) if (q[i]) out.push(q[i]); return out };
function filter() {
  const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean).map(w => w.length > 3 ? w.replace(/s$/, '') : w), [lo, hi] = ($('fPrice').value || '0-99999999').split('-').map(Number);
  const b = $('fBrand').value, o = $('fOcc').value, s = $('fSize').value, k = $('fCol').value, sale = $('fSale').checked;
  let L = ALL.filter(x => (!f.cat || x.c === f.cat) && x.p >= lo && x.p <= hi && (!b || x.b === b) && (!o || x.o.includes(o)) && (!s || x.s?.includes(s)) && (!k || x.k === k) && (!sale || off(x) >= 5)
    && words.every(w => (x.t ??= `${x.b} ${x.n} ${x.k || ''} ${x.c} ${x.o.join(' ')}`.toLowerCase()).includes(w)));
  const m = $('fSort').value;
  if (m === 'lo') L.sort((a, b) => a.p - b.p); else if (m === 'hi') L.sort((a, b) => b.p - a.p); else if (m === 'off') L.sort((a, b) => off(b) - off(a)); 
  cur = L; f.n = 48; grid();
}
function grid() {
  $('count').textContent = `${cur.length.toLocaleString('en-US')} items`;
  $('grid').innerHTML = cur.slice(0, f.n).map(card).join('') || '<p class="none">Nothing found. Remove a filter or raise the budget.</p>';
  $('more').hidden = cur.length <= f.n;
}
function opts() { // sizes and brands that exist in this category
  const L = ALL.filter(x => !f.cat || x.c === f.cat), keep = (id, first, vals) => { const v = $(id).value; $(id).innerHTML = `<option value="">${first}</option>` + vals.map(([a, t]) => `<option value="${esc(a)}">${esc(t)}</option>`).join(''); $(id).value = vals.some(z => z[0] === v) ? v : '' };
  const cnt = g => { const m = new Map(); for (const x of L) for (const v of g(x)) if (v) m.set(v, (m.get(v) || 0) + 1); return m };
  keep('fBrand', 'All brands', [...cnt(x => [x.b])].sort((a, b) => a[0].localeCompare(b[0])).map(([v, n]) => [v, `${v} (${n})`]));
  const ord = ['XXS','XS','S','M','L','XL','XXL','3XL'];
  keep('fSize', 'Any size', [...cnt(x => x.s || [])].filter(z => z[1] > 2).map(z => z[0]).sort((a, b) => (ord.indexOf(a) + 1 || 90) - (ord.indexOf(b) + 1 || 90) || parseFloat(a) - parseFloat(b)).map(v => [v, v]));
  keep('fCol', 'Any colour', [...cnt(x => [x.k])].sort((a, b) => b[1] - a[1]).map(([v]) => [v, v[0].toUpperCase() + v.slice(1)]));
}
function setCat(c) { f.cat = c; document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.c === c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: calm ? 'auto' : 'smooth' }) }); opts(); filter() }
function reset() { for (const i of ['q','fPrice','fBrand','fOcc','fSize','fCol','fSort']) $(i).value = ''; $('fSale').checked = false }
function shopWith(set) { reset(); f.cat = ''; opts(); for (const k in set) k === 'fSale' ? $(k).checked = true : $(k).value = set[k]; setCat(''); location.hash = '#shop' }

/* ---------- saved ---------- */
function drawSaved() {
  $('savedN').textContent = saved.size + fits.length;
  const L = [...saved].map(i => byId.get(i)).filter(Boolean), F = fits.map((z, i) => ({ i, L: z.map(id => byId.get(id)).filter(Boolean) })).filter(z => z.L.length);
  $('savedMsg').textContent = L.length || F.length ? 'Saved on this device only.' : 'Nothing saved yet. Tap the heart on anything you like, or save a full outfit.';
  $('fits').innerHTML = F.map(z => { const t = z.L.reduce((a, x) => a + x.p, 0); return `<div class="fitrow"><div>${z.L.map(x => `<button type="button" data-open="${esc(x.i)}" style="border:0;padding:0;background:none;flex:none" aria-label="${esc(x.n)}">${pic(x, 160)}</button>`).join('')}<p>${rs(t)}</p></div><div class="do"><a class="btn" target="_blank" rel="noopener" href="${esc(share(z.L, t))}">WhatsApp</a><button type="button" class="btn" data-drop="${z.i}">Remove</button></div></div>` }).join('');
  $('savedGrid').innerHTML = L.map(card).join('');
}
function open(id) {
  const x = byId.get(id); if (!x) return;
  $('dlg').innerHTML = `<button type="button" class="x" data-close aria-label="Close">×</button><div class="dl"><div>${pic(x, 800)}</div><div class="bd"><small>${esc(x.b)}</small><h3 id="dName">${esc(x.n)}</h3>
   <p><span class="pr">${rs(x.p)}</span> ${x.w ? `<s>${rs(x.w)}</s>` : ''}</p>${x.s ? `<div><small>Sizes in stock</small><div class="ss">${x.s.map(s => `<span>${esc(s)}</span>`).join('')}</div></div>` : ''}
   ${x.o.length ? `<p>Good for ${esc(x.o.map(o => occName[o].toLowerCase()).join(', '))}.</p>` : ''}
   <a class="btn hot" href="${esc(x.u)}" target="_blank" rel="noopener">Buy at ${esc(x.b)}</a>
   ${['fabric','accessories'].includes(x.c) || x.c === 'eastern' && !x.f || x.c === 'suits' && !x.f ? '' : `<button type="button" class="btn" data-around="${esc(x.i)}">Build an outfit with this</button>`}
   <button type="button" class="btn" data-heart="${esc(x.i)}">${saved.has(x.i) ? 'Remove from saved' : 'Save'}</button></div></div>`;
  if (!$('dlg').open) $('dlg').showModal();
}

/* ---------- moving wall of brands: drifts, speeds up when you scroll, and can be dragged ---------- */
function lane(run, dir) {
  if (calm) return; let x = 0, v = dir * .7, drag = null, hover = false, vis = false, last = scrollY, moved = 0; const box = run.parentNode, half = () => run.scrollWidth / 2;
  const step = () => { if (!vis || $('home').hidden) return;
    const push = Math.max(-26, Math.min(26, scrollY - last)); last = scrollY;
    if (!drag) { const goal = (hover ? .12 : .7) * dir + push * .35 * dir; v += (goal - v) * .09; x -= v }
    const h = half(); if (h) x = ((x % h) - h) % h; run.style.transform = `translate3d(${x}px,0,0)`; requestAnimationFrame(step) };
  const io = new IntersectionObserver(e => { const w = vis; vis = e[0].isIntersecting; last = scrollY; if (vis && !w) requestAnimationFrame(step) }, { rootMargin: '80px' }); io.observe(box);
  box.addEventListener('pointerenter', e => hover = e.pointerType === 'mouse'); box.addEventListener('pointerleave', () => hover = false);
  box.addEventListener('pointerdown', e => { drag = { x: e.clientX }; moved = 0 });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; drag.x = e.clientX; moved += Math.abs(d); x += d; v = -d });
  for (const n of ['pointerup','pointercancel']) addEventListener(n, () => drag = null);
  box.addEventListener('click', e => { if (moved > 8) { e.stopPropagation(); e.preventDefault() } }, true); box.addEventListener('dragstart', e => e.preventDefault());
}

/* ---------- kinetic wordmark: letters trade width as the pointer or time moves ---------- */
function word() {
  const T = 'BOYZES'; $('word').innerHTML = [...T].map(c => `<span aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><text x="50" y="100" text-anchor="middle" textLength="98" lengthAdjust="spacingAndGlyphs" font-size="137">${c}</text></svg></span>`).join('');
  const S = [...$('word').children]; if (calm) return;
  let px = null, vis = true; const w = S.map(() => 1);
  $('word').addEventListener('pointermove', e => { const r = $('word').getBoundingClientRect(); px = (e.clientX - r.left) / r.width * T.length - .5 });
  $('word').addEventListener('pointerleave', () => px = null);
  const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) requestAnimationFrame(tick) }); io.observe($('word'));
  let on = false; function tick(t) {
    if (!vis || $('home').hidden) { on = false; return }
    S.forEach((el, i) => { const c = px ?? (Math.sin(t / 1700) * .5 + .5) * (T.length - 1); const goal = .55 + 2.1 * Math.exp(-((i - c) ** 2) / 1.1); w[i] += (goal - w[i]) * .08; el.style.setProperty('--g', w[i].toFixed(3)) });
    requestAnimationFrame(tick);
  }
}

/* ---------- views ---------- */
function route() {
  const v = ['shop','saved'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home', was = $(v).hidden;
  for (const i of ['home','shop','saved']) $(i).hidden = i !== v;
  document.querySelectorAll('[data-nav]').forEach(a => { a.classList.toggle('on', a.dataset.nav === v); a.dataset.nav === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') });
  if (v === 'saved') drawSaved(); if (was) scrollTo(0, 0);
}
function heartTap(id) {
  saved.has(id) ? saved.delete(id) : saved.add(id); mem.set('saved', [...saved]);
  document.querySelectorAll(`.heart[data-heart="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle('on', saved.has(id)); b.setAttribute('aria-pressed', saved.has(id)) });
  $('savedN').textContent = saved.size + fits.length; toast(saved.has(id) ? 'Saved' : 'Removed');
  if (!$('saved').hidden) drawSaved(); if ($('dlg').open) open(id);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-open]'); if (!b) return; const d = b.dataset;
  if (d.heart) heartTap(d.heart); else if (d.open) open(d.open); else if ('close' in d) $('dlg').close();
  else if (d.around) around(byId.get(d.around)); else if (d.swap) swap(+d.swap);
  else if (d.lock) { const s = st.slots[+d.lock]; s.lock = !s.lock; s.pin = false; b.classList.toggle('on', s.lock); b.textContent = s.lock ? 'Kept' : 'Keep'; b.setAttribute('aria-pressed', s.lock) }
  else if (d.cat) { reset(); setCat(d.cat); location.hash = '#shop' }
  else if (d.brand) shopWith({ fBrand: d.brand }); else if (d.occ) shopWith({ fOcc: d.occ });
  else if (d.drop) { fits.splice(+d.drop, 1); mem.set('fits', fits); drawSaved() }
  else if (b.id === 'saveFit') { fits.unshift(st.slots.map(s => s.x.i)); fits.length = Math.min(fits.length, 20); mem.set('fits', fits); $('savedN').textContent = saved.size + fits.length; toast('Outfit saved') }
  else if (b.id === 'surprise') { const o = rnd(OCC)[0], n = rnd([10000, 15000, 20000, 30000]); setBudget(o === 'wedding' ? Math.max(n, 20000) : n); setOcc(o); go() }
  else if (b.id === 'fBtn') { const on = $('filters').classList.toggle('on'); b.setAttribute('aria-expanded', on) }
  else if (b.id === 'raise') { setBudget(+d.b); go() }
});
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close() });
$('ctl').addEventListener('submit', e => { e.preventDefault(); if (ALL.length) go() });
$('budget').addEventListener('input', e => { const n = +e.target.value.replace(/\D/g, ''); setBudget(n, 'text') });
$('budget').addEventListener('blur', () => setBudget(st.budget));
$('slide').addEventListener('input', e => setBudget(+e.target.value, 'slide'));
$('slide').addEventListener('change', () => ALL.length && go());
$('quick').addEventListener('click', e => { const n = +e.target.dataset.b; if (n) { setBudget(n); if (ALL.length) go() } });
$('occ').innerHTML = OCC.map(o => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join('');
$('occ').addEventListener('click', e => { const v = e.target.dataset.v; if (v && ALL.length) { setOcc(v); go() } });
$('sty').addEventListener('click', e => { const v = e.target.dataset.v; if (v && ALL.length) { st.style = v; st.slots = []; marks(); go() } });
for (const i of ['szTop','szWaist','szShoe']) { $(i).value = mem.get(i, ''); $(i).addEventListener('change', () => { mem.set(i, $(i).value); note(); if (ALL.length) go() }) }
const note = () => { const s = ['szTop','szWaist','szShoe'].map(i => $(i).value).filter(Boolean); $('szNote').textContent = s.length ? s.join(' / ') : '(optional)' };
$('tabs').innerHTML = CATS.map(c => `<button type="button" data-c="${c[0]}">${c[1]}</button>`).join('');
$('tabs').addEventListener('click', e => { if (e.target.dataset.c !== undefined) { setCat(e.target.dataset.c); scrollTo(0, 0) } });
$('fOcc').innerHTML = '<option value="">Any occasion</option>' + OCC.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('');
let qt; $('q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(filter, 180) });
for (const i of ['fPrice','fBrand','fOcc','fSize','fCol','fSort','fSale']) $(i).addEventListener('change', filter);
$('clear').addEventListener('click', () => { reset(); setCat('') });
$('more').addEventListener('click', () => { const a = f.n; f.n += 48; $('grid').insertAdjacentHTML('beforeend', cur.slice(a, f.n).map(card).join('')); $('more').hidden = cur.length <= f.n });
$('allSale').addEventListener('click', e => { e.preventDefault(); shopWith({ fSale: 1, fSort: 'off' }) });
addEventListener('hashchange', route);

word(); setBudget(mem.get('budget', 10000)); setOcc('casual'); note(); route();
$('sum').innerHTML = '<p style="font-size:20px">Loading the collection...</p>';
(async () => {
  try {
    const [p, m] = await Promise.all([fetch('products.json').then(r => r.json()), fetch('meta.json').then(r => r.json())]);
    ALL = p; META = m[0]; byId = new Map(ALL.map(x => [x.i, x]));
  } catch { $('sum').innerHTML = '<p style="font-size:20px">Products did not load. Check your internet and refresh.</p>'; return }
  const tally = new Map(); for (const x of ALL) { const t = tally.get(x.b) || tally.set(x.b, { n: 0, x }).get(x.b); t.n++ }
  const B = [...tally], strip = L => { const h = L.map(([b, t]) => `<button type="button" data-brand="${esc(b)}">${pic(t.x, 240, 1)}<span><strong>${esc(b)}</strong><small>${t.n.toLocaleString('en-US')} items</small></span></button>`).join(''); return h + h.replaceAll('<button', '<button tabindex="-1" aria-hidden="true"') };
  $('run1').innerHTML = strip(B.filter((_, i) => i % 2 === 0)); $('run2').innerHTML = strip(B.filter((_, i) => i % 2)); lane($('run1'), 1); lane($('run2'), -1);
  $('brandNote').textContent = `${B.length} stores in one place. Tap a brand to see its products.`;
  $('cats').innerHTML = ['tshirts','shirts','hoodies','jackets','jeans','pants','eastern','suits','shoes','watches','fragrances','accessories'].map(c => { const L = ALL.filter(x => x.c === c); return `<button type="button" data-cat="${c}">${pic(L[1] || L[0], 400)}<strong>${CATS.find(z => z[0] === c)[1]}<small>${L.length.toLocaleString('en-US')} items</small></strong></button>` }).join('');
  $('panels').innerHTML = OCC.map((o, i) => { const L = ALL.filter(x => x.c === o[3] && x.o.includes(o[0])); return `<button type="button" data-occ="${o[0]}"${i === 0 ? ' class="open"' : ''}>${pic(L[2] || L[0], 700)}<strong>${o[1]}<em>${o[2]}</em></strong></button>` }).join('');
  $('panels').addEventListener('pointerenter', () => document.querySelector('#panels .open')?.classList.remove('open'));
  $('saleRail').innerHTML = mix(ALL.slice(0, 200).filter(x => off(x) >= 40 && !['accessories','fabric'].includes(x.c))).slice(0, 16).map(card).join('');
  $('stamp').textContent = `${META.shown < META.total ? `Preview with ${META.shown.toLocaleString('en-US')} of ${META.total.toLocaleString('en-US')} products` : `${META.total.toLocaleString('en-US')} products`} from ${META.stores} stores. Prices collected ${META.updated}.`;
  setCat(''); $('savedN').textContent = saved.size + fits.length; route(); go();
})();
}
