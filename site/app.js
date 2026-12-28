(async () => {
'use strict';
if (window.top !== window.self) return; // never shown inside someone else's page
const $ = (s, e = document) => e.querySelector(s), app = $('#app'), native = window.EcoHome;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = await epVault();
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { home: svg('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), visits: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'), docs: svg('<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>'), me: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'), call: svg('<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>'), chat: svg('<path d="M21 11.500a8.500 8.500 0 0 1-12.600 7.400L3 21l2.100-5.400A8.500 8.500 0 1 1 21 11.500z"/>'), tool: svg('<path d="M14.500 5.500a4 4 0 0 0-5 5L4 16v4h4l5.500-5.500a4 4 0 0 0 5-5L16 12l-3-1-1-3z"/>'), ref: svg('<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>') };
const ERR = { wrong: 'Customer ID or password is wrong.', locked: 'Too many wrong tries. Wait 15 minutes and try again.', net: 'No connection. Check your internet and try again.', failed: 'It did not work. Try again in a minute.', asked: 'We already have your request. We will contact you.', many: 'You have sent several requests this week. Please call our helpline.', wrongpass: 'Your current password is wrong.', short: 'Use at least 8 characters.', easy: 'Choose a password that is harder to guess, not only numbers.' };
const HELP = '923291787439', PAGES = [['home', 'Home'], ['visits', 'Visits'], ['docs', 'Invoices'], ['me', 'Account']];
let S = store.get('session'), M = store.get('me'), D = null, page = 'home', busy = false, docFail = false, openDoc = '';

async function api(action, body = {}) {
  let r;
  try { r = await (await fetch(window.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: 'customer', action, token: S, ...body }) })).json(); } catch { return { ok: false, error: 'net' }; }
  if (r.error === 'signin' && S) { out(); toast('Please sign in again.'); }
  return r;
}
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); };
const day = (s, y) => s ? new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: y ? 'numeric' : undefined }) : '';
const on = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const clock = s => { if (!s) return ''; const [h, m] = s.split(':'); return `, ${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`; };
const rs = n => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
const today = () => new Date().toLocaleDateString('en-CA');
function out() { S = M = D = null; page = 'home'; ['session', 'me'].forEach(k => store.set(k, null)); native && native.remind('[]'); render(); }
function got(me) {
  M = me; store.set('me', M);
  if (native) native.remind(JSON.stringify(M.units.filter(u => u.due).map(u => ({ id: u.id, due: +new Date(u.due + 'T10:00'), text: `Filters of your ${u.p} are due for change` })))); // the phone reminds by itself, also without internet
}
async function load(show) {
  if (!S || busy) return; busy = true; const b = $('#ref'); b && b.classList.add('spin');
  const r = await api('me'); busy = false; const c = $('#ref'); c && c.classList.remove('spin');
  if (!S) return; if (!r.ok) { if (show) toast(ERR[r.error] || ERR.failed); return; }
  got(r.me); if (!$('.sheet')) render();
}
async function loadDocs() { docFail = false; const r = await api('docs'); if (!S) return; if (r.ok) D = r.docs; else docFail = true; if (page === 'docs') render(); }

/* ---------- pages ---------- */
const word = h => h === null ? 'Not recorded yet' : h > 35 ? 'Good' : h > 10 ? 'Change soon' : 'Change now', col = h => h === null ? 'na' : h > 35 ? 'ok' : h > 10 ? 'mid' : 'bad';
function ring(h) { const R = 52, C = 2 * Math.PI * R; return `<svg class="ring ${col(h)}" viewBox="0 0 120 120" role="img" aria-label="Filter health ${h === null ? 'not recorded yet' : h + ' percent'}"><circle cx="60" cy="60" r="${R}"/><circle class="v" cx="60" cy="60" r="${R}" stroke-dasharray="${(h || 0) / 100 * C} ${C}" transform="rotate(-90 60 60)"/><text x="60" y="${h === null ? 68 : 66}">${h === null ? '–' : h + '%'}</text></svg>`; }
function chart(rows) {
  const L = rows.filter(r => r.ep !== '').slice(-8); if (L.length < 2) return '';
  const W = 320, H = 118, max = Math.max(...L.map(r => Math.max(r.ep, r.line || 0)), 10), x = i => 26 + i * (W - 52) / (L.length - 1), y = v => 14 + (1 - v / max) * 74, line = k => L.map((r, i) => r[k] === '' ? '' : `${x(i)},${y(r[k])}`).filter(Boolean).join(' ');
  const short = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `<h3>TDS over time</h3><svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="TDS readings over time"><polyline class="l" points="${line('line')}"/><polyline class="e" points="${line('ep')}"/>${L.map((r, i) => `${r.line === '' ? '' : `<circle class="l" cx="${x(i)}" cy="${y(r.line)}" r="3"/>`}<circle class="e" cx="${x(i)}" cy="${y(r.ep)}" r="3.500"/>`).join('')}<text x="26" y="112">${short(L[0].at)}</text><text x="${W - 26}" y="112" text-anchor="end">${short(L[L.length - 1].at)}</text></svg><p class="key"><i class="l"></i>Line water <i class="e"></i>EcoPurify</p>`;
}
function unit(u) {
  const t = u.readings.filter(r => r.ep !== '' || r.line !== '').slice(-1)[0], cut = t && t.line > 0 && t.ep !== '' && t.ep < t.line * .9 ? Math.round((1 - t.ep / t.line) * 100) : 0;
  return `<section class="card"><div class="uh"><h2>${esc(u.p)}</h2><span>${esc(u.id)}</span></div>
    <div class="fh">${ring(u.health)}<div><b>Filter health</b><strong class="${col(u.health)}">${word(u.health)}</strong><p>${u.health === null ? 'It will show after your next filter change.' : u.due < today() ? `Was due on ${day(u.due)}` : `Next change by ${day(u.due)}`}</p>${u.why === 'tds' ? '<p>EcoPurify TDS has gone up, so we suggest an earlier change.</p>' : ''}</div></div>
    <div class="tds"><div><span>Line water TDS</span><b>${t && t.line !== '' ? t.line : '–'}</b></div><div class="e"><span>EcoPurify TDS</span><b>${t && t.ep !== '' ? t.ep : '–'}</b></div></div>
    <p class="sub">${t ? `Checked by our technician on ${on(t.at)}${cut ? `. TDS reduced by ${cut}%` : ''}.` : 'No reading yet. Our technician adds it on the next visit.'} TDS is in ppm.</p>${chart(u.readings)}
    ${u.health !== null && u.health <= 35 && !M.request && !M.next ? `<button class="btn go w" data-ask="Filter change" data-unit="${esc(u.id)}">${I.tool}Book a filter change</button>` : ''}</section>`;
}
const P = {
  home() {
    const n = M.next;
    return `<p class="hi">Hello, <b>${esc(M.name)}</b></p>${n ? `<section class="card nx"><span>Next visit</span><b>${esc(n.type)}, ${n.date === today() ? 'today' : day(n.date)}${clock(n.time)}</b><p>${esc(n.status)}${n.tech ? '. Technician: ' + esc(n.tech) : ''}</p></section>` : M.request ? `<section class="card nx"><span>Your request</span><b>We have received it</b><p>Sent on ${on(M.request.at)}. We will contact you to fix a time.</p></section>` : ''}
      ${M.units.map(unit).join('') || '<section class="card"><h2>No unit yet</h2><p class="sub">Your unit will show here after installation.</p></section>'}
      ${M.request || n ? '' : `<button class="btn w" data-ask="Other">${I.tool}Request a visit</button>`}`;
  },
  visits() {
    return `<h1>Visits</h1>${M.visits.length ? M.visits.map(v => `<section class="card vs"><div class="uh"><h2>${esc(v.type)}</h2><span>${on(v.at)}</span></div><p class="sub">${v.tech ? 'Technician: ' + esc(v.tech) : ''}</p>${v.line !== '' || v.ep !== '' ? `<p>Line water TDS <b>${v.line === '' ? '–' : v.line}</b>, EcoPurify TDS <b>${v.ep === '' ? '–' : v.ep}</b></p>` : ''}${v.filters ? '<p><em>Filters changed</em></p>' : ''}</section>`).join('') : '<div class="empty"><strong>No visits yet</strong>Completed visits will show here.</div>'}`;
  },
  docs() {
    const w = M.units.filter(u => u.warranty).map(u => `<section class="card"><div class="uh"><h2>Warranty</h2><span class="${u.warranty >= today() ? 'okt' : ''}">${u.warranty >= today() ? 'Active' : 'Ended'}</span></div><p>${esc(u.p)}, ${esc(u.id)}</p><p class="sub">Installed ${day(u.on, 1)}. 1 year, until ${day(u.warranty, 1)}. Warranty conditions apply.</p></section>`).join('');
    const l = D ? D.map(d => `<section class="card dc"><button data-doc="${esc(d.no)}" aria-expanded="${openDoc === d.no}"><span><b>${d.t === 'ack' ? 'Payment received' : 'Invoice'}</b><small>${esc(d.no)}, ${day(d.date, 1)}</small></span><strong>${rs(d.t === 'ack' ? d.now : d.total)}</strong></button>${openDoc === d.no ? `<div>${d.lines.map(x => `<p class="ln"><span>${esc(x.name)}${x.qty > 1 ? ' × ' + x.qty : ''}</span><span>${rs(x.qty * x.price)}</span></p>`).join('')}${d.disc ? `<p class="ln"><span>Discount</span><span>- ${rs(d.disc)}</span></p>` : ''}${d.ref ? `<p class="sub">For invoice ${esc(d.ref)}</p>` : ''}<a class="btn w" href="https://wa.me/${HELP}?text=${encodeURIComponent(`Please send me the PDF of ${d.no}. Customer ID: ${M.id}`)}" target="_blank" rel="noopener">${I.chat}Ask for the PDF</a></div>` : ''}</section>`).join('') || '<div class="empty"><strong>No invoices here</strong>If one is missing, ask our helpline.</div>' : docFail ? '<div class="empty"><strong>Invoices could not load</strong><button class="btn" data-again>Try again</button></div>' : '<div class="empty"><strong>Loading invoices…</strong></div>';
    return `<h1>Invoices and warranty</h1>${w}${l}`;
  },
  me() {
    return `<h1>Account</h1><section class="card"><dl><dt>Name</dt><dd>${esc(M.name)}</dd><dt>Customer ID</dt><dd>${esc(M.id)}</dd><dt>Phone</dt><dd>${esc(M.phone)}</dd><dt>Address</dt><dd>${esc(M.address || '–')}</dd></dl><p class="sub">Something to correct? Tell our helpline.</p></section>
      <section class="card"><h2>Help</h2><div class="two"><a class="btn go" href="tel:+${HELP}">${I.call}Call</a><a class="btn" href="https://wa.me/${HELP}" target="_blank" rel="noopener">${I.chat}WhatsApp</a></div></section>
      <section class="card"><h2>Change password</h2><form id="pw"><label for="po">Current password</label><input id="po" type="password" autocomplete="current-password" required><label for="pn">New password, 8 or more characters</label><input id="pn" type="password" autocomplete="new-password" minlength="8" required><button class="btn w">Change password</button></form></section>
      <button class="btn w red" id="out">Log out</button><p class="foot">© 2026 All rights reserved by EcoPurify.<br>Powered by ARZ</p>`;
  }
};
function shell(p) { return `<header><img src="logo.png" alt="EcoPurify"><button id="ref" aria-label="Refresh"${busy ? ' class="spin"' : ''}>${I.ref}</button></header><main class="page">${P[p]()}</main>`; }
function render() {
  if (!S) return login();
  if (!M) { app.innerHTML = '<div class="empty wait"><strong>Opening…</strong></div>'; return; }
  app.innerHTML = shell(page) + `<nav aria-label="Pages">${PAGES.map(([k, t]) => `<button data-page="${k}"${page === k ? ' class="on" aria-current="page"' : ''}>${I[k]}<span>${t}</span></button>`).join('')}</nav>`;
}
function go(p) { if (p === page) return scrollTo(0, 0); page = p; try { history.pushState({ p }, ''); } catch {} render(); scrollTo(0, 0); if (p === 'docs' && !D) loadDocs(); }
function login(msg = '', u = '') {
  app.innerHTML = `<div class="login"><form id="login"><img src="logo.png" alt="EcoPurify"><label for="lu">Customer ID</label><input id="lu" autocapitalize="characters" autocomplete="username" spellcheck="false" value="${esc(u)}" required><label for="lp">Password</label><input id="lp" type="password" autocomplete="current-password" required><p class="err" role="alert">${esc(msg)}</p><button class="btn go w">Sign in</button></form></div>`;
  window.epWater && epWater($('.login'));
  $('#login').onsubmit = async e => {
    e.preventDefault(); const b = $('.btn.go'), id = $('#lu').value, password = $('#lp').value.trim(); b.disabled = true; b.textContent = 'Please wait…';
    const r = await api('login', { id, password }); if (!r.ok) return login(ERR[r.error] || ERR.failed, id);
    S = r.token; store.set('session', S); got(r.me); page = 'home'; render(); scrollTo(0, 0);
  };
}
function ask(kind, uid) {
  const el = document.createElement('div'); el.className = 'sheet';
  el.innerHTML = `<form class="box" role="dialog" aria-modal="true" aria-label="Request a visit"><h2>Request a visit</h2><label for="rk">What do you need?</label><select id="rk">${M.kinds.map(k => `<option${k === kind ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>${M.units.length > 1 ? `<label for="ru">Which unit?</label><select id="ru">${M.units.map(u => `<option value="${esc(u.id)}"${u.id === uid ? ' selected' : ''}>${esc(u.p)}</option>`).join('')}</select>` : ''}<label for="rt">Details, if any</label><textarea id="rt" maxlength="300" placeholder="Best day and time, or what is wrong"></textarea><button class="btn go w">Send request</button><button type="button" class="link">Cancel</button></form>`;
  document.body.append(el); const end = () => el.remove(); $('.link', el).onclick = end; el.onclick = e => { if (e.target === el) end(); };
  $('form', el).onsubmit = async e => { e.preventDefault(); const b = $('.btn.go', el); b.disabled = true; b.textContent = 'Sending…'; const r = await api('request', { kind: $('#rk').value, text: $('#rt').value, unit: ($('#ru') || {}).value }); if (r.ok) { end(); got(r.me); render(); toast('Request sent. We will contact you.'); } else { toast(ERR[r.error] || ERR.failed); b.disabled = false; b.textContent = 'Send request'; } };
}
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.page) go(b.dataset.page); else if (b.id === 'ref') { load(true); if (page === 'docs') loadDocs(); } else if (b.id === 'out') out(); else if (b.dataset.ask) ask(b.dataset.ask, b.dataset.unit);
  else if (b.dataset.doc) { openDoc = openDoc === b.dataset.doc ? '' : b.dataset.doc; render(); } else if ('again' in b.dataset) { docFail = false; render(); loadDocs(); }
});
app.addEventListener('submit', async e => {
  if (e.target.id !== 'pw') return; e.preventDefault(); const b = $('#pw .btn'); b.disabled = true;
  const r = await api('password', { old: $('#po').value.trim(), next: $('#pn').value.trim() }); if (!S) return; b.disabled = false;
  if (r.ok) { S = r.token; store.set('session', S); $('#pw').reset(); toast('Password changed'); } else toast(ERR[r.error] || ERR.failed);
});
addEventListener('popstate', e => { const s = $('.sheet'); if (s) s.remove(); if (S) { page = e.state && e.state.p || 'home'; render(); if (page === 'docs' && !D) loadDocs(); } });
// swipes follow the finger, as in the team's app
const next = d => PAGES[PAGES.findIndex(p => p[0] === page) + d]; let peek = null; const unpeek = () => { if (peek) { peek.remove(); peek = null; } };
epSwipe(document, { on: t => S && M && !$('.sheet') && !!t.closest('main.page'), has: d => !!next(d), el: () => $('#app > main.page'),
  begin(d) { unpeek(); if (!d) return; peek = document.createElement('div'); peek.className = 'peek'; peek.style.top = $('header').getBoundingClientRect().bottom + 'px'; peek.innerHTML = `<main class="page">${P[next(d)[0]]()}</main>`; peek.dataset.d = d; peek.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); peek.style.transform = `translate3d(${d * innerWidth}px,0,0)`; app.append(peek); },
  move(x, W) { if (peek) peek.style.transform = `translate3d(${x + peek.dataset.d * W}px,0,0)`; }, go(d) { go(next(d)[0]); }, after: unpeek });
async function checkVersion() { try { const v = (await (await fetch('version.txt?' + Date.now(), { cache: 'no-store' })).text()).trim(); if (/^[\w.-]{1,20}$/.test(v) && v !== window.APP_VERSION && !$('.sheet') && sessionStorage.tried !== v) { sessionStorage.tried = v; location.replace('./?v=' + v); } } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(); checkVersion(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render(); if (S) load(!M); checkVersion();
})();
