// Shared frame for every tool page: login, header + tabs, modals, toasts, helpers.
import { api, mode } from './api.js';
import { REQUESTABLE } from './perms.js';
import { t, setLang, getLang, LANGS, fmtDate, fmtDateTime } from './i18n.js';

export const S = { user: null, me: null, data: null, tab: null, filters: {}, extra: {}, notifs: [], bell: false };
const $app = document.getElementById('app');
const $modal = document.getElementById('modal-root');
let TOOL = null, lastTab = null;

// ── helpers ──
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const todayIso = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const person = id => (S.data?.profiles || S.loginPeople || []).find(p => p.id === id);
export const pname = id => person(id)?.full_name || t('none');
export const clientName = id => S.data?.clients.find(c => c.id === id)?.name || '';
const AV = ['#9c301e', '#3d5a80', '#6a4c93', '#2a7f62', '#b5651d', '#7d3c98', '#1f6f8b', '#8c2f39'];
export function avatar(id, lg) {
  const n = (person(id)?.full_name || '?').trim();
  const ini = n.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  const c = AV[[...(id || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AV.length];
  return `<span class="av${lg ? ' lg' : ''}" style="--c:${c}" title="${esc(n)}">${esc(ini)}</span>`;
}
export const who = id => id ? `<span class="who">${avatar(id)}<span>${esc(pname(id))}</span></span>` : `<span class="muted">${t('none')}</span>`;
export const daysTo = date => Math.round((new Date(date + 'T00:00:00') - new Date(todayIso() + 'T00:00:00')) / 864e5);
export function dueChip(date, quiet) {
  if (!date) return '';
  if (quiet) return `<span class="chip">${fmtDate(date)}</span>`;
  const d = daysTo(date);
  const cls = d < 0 ? 'late' : d <= 1 ? 'soon' : 'ok';
  const txt = d < 0 ? t('dueAgo', { n: -d }) : d === 0 ? t('dueToday') : t('dueIn', { n: d });
  return `<span class="chip ${cls}" title="${fmtDate(date)}">${txt}</span>`;
}
export const linkOut = (url) => url ? `<a class="lnk" href="${esc(url)}" target="_blank" rel="noopener" dir="ltr" title="${esc(url)}">${esc(url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 26))}${url.replace(/^https?:\/\/(www\.)?/, '').length > 26 ? '…' : ''}</a>` : '';

const ICON = {
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
  board: '<path d="M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  dash: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
  wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  money: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  play: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
};
export const ic = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

export function toast(msg, err) {
  const el = document.createElement('div'); el.className = 'toast' + (err ? ' err' : ''); el.textContent = msg;
  document.getElementById('toasts').append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 230); }, 2600);
}
export function fail(e) {
  console.error(e); const m = String(e?.message || e);
  toast(/invalid login/i.test(m) ? t('badLogin') : /already registered|already been registered/i.test(m) ? t('emailTaken') : /not allowed|permission|policy|only admin|locked|own admin/i.test(m) ? t('notAllowed') : t('error') + ': ' + m, true);
}
export async function run(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); await refresh(); return true; } catch (e) { fail(e); return false; }
}

// ── modal ──
export function openModal(html, wide) {
  $modal.innerHTML = `<div class="overlay" data-act="overlay"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  $modal.querySelector('.modal input:not([type=checkbox]):not([type=date]),.modal textarea')?.focus();
}
export function closeModal() {
  const o = $modal.querySelector('.overlay'); if (!o) return;
  o.classList.add('out'); setTimeout(() => { if (o.isConnected) o.remove(); }, 220);
}
export const modalOpen = () => !!$modal.querySelector('.overlay:not(.out)');
export const mh = title => `<div class="modal-h"><h3>${title}</h3><button type="button" class="xbtn" data-act="close" aria-label="${t('close')}">${ic('x')}</button></div>`;
export const langSwitch = () => `<div class="langs">${Object.entries(LANGS).map(([k, l]) => `<button class="${getLang() === k ? 'on' : ''}" data-act="lang" data-l="${k}" lang="${k}">${l}</button>`).join('')}</div>`;

// ── data ──
export async function refresh() {
  if (!S.user) return;
  try { S.me = await api.me(S.user.id); if (S.me && S.me.role !== 'pending' && S.me.active) { S.data = await api.load(); await TOOL.load?.(); await loadNotifs(); } } catch (e) { fail(e); }
  render();
  TOOL.afterRefresh?.();
}
async function enter() {
  if (!S.user) { S.me = null; S.data = null; return render(); }
  try { S.me = await api.me(S.user.id); } catch (e) { fail(e); }
  if (S.me && S.me.role !== 'pending' && S.me.active) await refresh(); else render();
}

// ── notifications ──
const seen = new Set(); let seenReady = false;
const vTitle = id => S.data?.videos.find(v => v.id === id)?.title || '';
function notifText(n) {
  const who = n.actor_id ? pname(n.actor_id) : 'BGH';
  if (n.kind === 'new') return t('n_new', { who });
  if (n.kind === 'posted') return t('n_posted');
  if (n.kind === 'cut') return t('n_cut', { who });
  if (n.kind === 'comment') return t('n_comment', { who });
  if (n.to_status === 'editor_revision') return t('n_changes', { who });
  return t('n_handoff', { who });
}
async function loadNotifs() {
  try {
    const list = await api.notifications();
    if (seenReady) list.filter(n => !n.read && !seen.has(n.id)).forEach(sysNotify);
    list.forEach(n => seen.add(n.id)); seenReady = true; S.notifs = list;
  } catch { S.notifs = []; }
}
// A system notification while the website is open in another tab or in the background.
function sysNotify(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const x = new Notification(notifText(n), { body: vTitle(n.video_id) + (n.note ? ' — ' + n.note : ''), icon: 'img/favicon.png', tag: String(n.id) });
    x.onclick = () => { window.focus(); openNotif(n); x.close(); };
  } catch { /* some phones only allow notifications from an installed app */ }
}
function openNotif(n) {
  api.markRead([n.id]).catch(() => {});
  location.href = n.cut_id ? 'review.html?cut=' + encodeURIComponent(n.cut_id) + (n.at_sec != null ? '&t=' + n.at_sec : '') : 'manage.html?v=' + encodeURIComponent(n.video_id) + '#mine';
}
const unread = () => S.notifs.filter(n => !n.read).length;
function bellHtml() {
  const u = unread();
  return `<div class="bell-w"><button class="xbtn bell ${u ? 'has' : ''}" data-act="bell" aria-expanded="${S.bell}" title="${t('notifs')}">${ic('bell', 17)}${u ? `<span class="badge">${u > 9 ? '9+' : u}</span>` : ''}</button>
    ${S.bell ? `<div class="notif-panel" role="dialog" aria-label="${t('notifs')}">
      <div class="np-h"><b>${t('notifs')}</b><span class="spacer"></span>${u ? `<button class="linkbtn small" data-act="notif-all">${t('markAllRead')}</button>` : ''}</div>
      ${'Notification' in window && Notification.permission === 'default' ? `<button class="np-perm" data-act="notif-perm">🔔 ${t('enableDeviceNotifs')}</button>` : ''}
      <div class="np-list">${S.notifs.map((n, i) => `<button class="np-i ${n.read ? '' : 'new'}" style="--i:${i}" data-act="notif-open" data-id="${n.id}">
        ${n.actor_id ? avatar(n.actor_id) : '<span class="av">B</span>'}<span class="grow"><b>${esc(notifText(n))}</b><span class="np-t">${esc(vTitle(n.video_id))}</span>
        ${n.note ? `<small class="np-note">${esc(n.note)}</small>` : ''}<small class="muted">${fmtDateTime(n.created_at)}${n.deadline ? ` · ⏱ ${fmtDate(n.deadline)}` : ''}</small></span></button>`).join('') || `<div class="empty">${t('noNotifs')}</div>`}</div>
    </div>` : ''}</div>`;
}

// ── render ──
export function render() {
  document.title = (unread() ? `(${unread()}) ` : '') + (TOOL.title ? t(TOOL.title) + ' · ' : '') + 'BGH';
  if (!S.user) return renderAuth();
  if (!S.me || S.me.role === 'pending' || !S.me.active) return renderPending();
  if (!S.data) return;
  if (TOOL.allowed && !TOOL.allowed(S.me)) { location.href = 'index.html'; return; }
  const tabs = (TOOL.tabs?.(S.me) || []);
  const hashTab = location.hash.slice(1);
  S.tab = tabs.find(x => x.id === hashTab)?.id || tabs[0]?.id || null;
  const still = lastTab === S.tab; lastTab = S.tab;
  const keepScroll = [...document.querySelectorAll('[data-keep-scroll]')].map(el => [el.dataset.keepScroll, el.scrollLeft, el.scrollTop]);
  $app.innerHTML = `
    ${mode === 'demo' ? `<div class="demo-bar">${t('demoTitle')} · ${t('demoText').split(/[.:]/)[0]}. <button class="linkbtn" data-act="demo-reset">${t('demoReset')}</button></div>` : ''}
    <header class="top">
      <a class="brand" href="index.html" title="${t('home')}"><img src="img/logo-800.png" alt="BGH"></a>
      ${TOOL.title ? `<span class="crumb">/</span><h1 class="tool-name">${t(TOOL.title)}</h1>` : ''}
      <span class="spacer"></span>
      ${TOOL.id !== 'hub' ? `<nav class="tool-switch">${toolLinks()}</nav>` : ''}
      ${langSwitch()}
      ${bellHtml()}
      <div class="me">${avatar(S.me.id)}<span class="me-txt"><b>${esc(S.me.full_name)}</b><small>${t('role_' + S.me.role)}</small></span>
        <button class="xbtn" data-act="signout" title="${t('signOut')}">${ic('out', 16)}</button></div>
    </header>
    ${tabs.length ? `<nav class="tabs" aria-label="${t(TOOL.title)}">${tabs.map(x => `<a class="tab ${S.tab === x.id ? 'on' : ''}" href="#${x.id}">${ic(x.icon, 16)}<span>${t(x.label)}</span>${x.count ? `<span class="count">${x.count}</span>` : ''}</a>`).join('')}</nav>` : ''}
    <main class="main ${still ? 'noanim' : ''}"><div class="view">${TOOL.render(S.tab)}</div></main>`;
  keepScroll.forEach(([k, l, tp]) => { const el = document.querySelector(`[data-keep-scroll="${k}"]`); if (el) { el.scrollLeft = l; el.scrollTop = tp; } });
  TOOL.afterRender?.();
}
function toolLinks() {
  const m = S.me; const L = [['earnings.html', 'wallet', 'toolEarnings', 'earnings'], ['manage.html', 'film', 'toolManage', 'manage'], ['review.html', 'play', 'toolReview', 'review']];
  if (m.role === 'admin' || m.role === 'manager' || m.role === 'smm' || m.role === 'ceo') L.push(['team.html', 'users', 'toolTeam', 'team']);
  return L.map(([href, icon, label, id]) => `<a class="tsw ${TOOL.id === id ? 'on' : ''}" href="${href}" title="${t(label)}">${ic(icon, 16)}<span>${t(label)}</span></a>`).join('');
}
function renderAuth() {
  const up = S.authMode === 'up';
  $app.innerHTML = `<div class="auth"><form class="auth-card stack" data-form="auth">
    <img class="logo" src="img/logo-800.png" alt="BGH"><h2 class="auth-t">${t('tagline')}</h2>
    <p class="auth-h">${up ? t('signUpTitle') : t('signInTitle')}</p>
    ${up ? `<label class="field"><span>${t('fullName')}</span><input class="input" name="name" required autocomplete="name" placeholder="${t('fullNamePh')}"></label>
    <label class="field"><span>${t('yourJob')}</span><select class="input" name="job" required><option value="">${t('pickJob')}</option>${REQUESTABLE.map(r => `<option value="${r}">${t('role_' + r)}</option>`).join('')}</select></label>` : ''}
    <label class="field"><span>${t('email')}</span><input class="input" name="email" type="email" required autocomplete="email" dir="ltr"></label>
    <label class="field"><span>${t('password')}</span><input class="input" name="password" type="password" required minlength="6" autocomplete="${up ? 'new-password' : 'current-password'}" dir="ltr"></label>
    <button class="btn primary">${up ? t('signUp') : t('signIn')}</button>
    <div class="switch"><button type="button" class="linkbtn" data-act="auth-toggle">${up ? t('haveAccount') : t('noAccount')}</button>
    ${up ? '' : `<br><button type="button" class="linkbtn small" data-act="forgot">${t('forgot')}</button>`}</div>
    ${up ? `<p class="small muted" style="margin:0;text-align:center">${t('signUpNote')}</p>` : ''}
    ${mode === 'demo' ? `<p class="small dim" style="margin:0;text-align:center">${t('demoTitle')} · ${t('demoLocal')} <button type="button" class="linkbtn small" data-act="demo-reset">${t('demoReset')}</button></p>` : ''}
    ${langSwitch()}
  </form></div>`;
}
function renderPending() {
  const off = S.me && !S.me.active, refused = off && S.me.role === 'pending';
  $app.innerHTML = `<div class="auth"><div class="auth-card stack" style="text-align:center">
    <img class="logo" src="img/logo-800.png" alt="BGH"><h3 style="margin:0">${refused ? t('refusedTitle') : off ? t('inactive') : t('pendingTitle')}</h3>
    ${S.me ? `<p style="margin:0"><b>${esc(S.me.full_name)}</b>${S.me.requested_role ? ` · <span class="chip">${t('role_' + S.me.requested_role)}</span>` : ''}</p>` : ''}
    ${refused ? `<p class="muted" style="margin:0">${t('refusedText')}</p>` : off ? '' : `<p class="muted" style="margin:0">${t('pendingText')}</p>`}
    <div class="row" style="justify-content:center"><button class="btn" data-act="refresh">${t('refresh')}</button><button class="btn ghost" data-act="signout">${t('signOut')}</button></div>
    ${langSwitch()}</div></div>`;
}

// ── events ──
document.addEventListener('click', async e => {
  if (S.bell && !e.target.closest('.bell-w')) { S.bell = false; render(); }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'overlay' && e.target !== el) return;
  switch (a) {
    case 'overlay': case 'close': return closeModal();
    case 'lang': setLang(el.dataset.l); closeModal(); return render();
    case 'signout': closeModal(); S.authMode = 'in'; return api.signOut();
    case 'refresh': return refresh();
    case 'bell': S.bell = !S.bell; return render();
    case 'notif-open': { const n = S.notifs.find(x => String(x.id) === id); if (n) openNotif(n); return; }
    case 'notif-all': { const ids = S.notifs.filter(n => !n.read).map(n => n.id); S.notifs.forEach(n => { n.read = true; }); render(); return api.markRead(ids).catch(fail); }
    case 'notif-perm': return Notification.requestPermission().then(() => render());
    case 'demo-reset': return api.resetDemo();
    case 'auth-toggle': S.authMode = S.authMode === 'up' ? 'in' : 'up'; return render();
    case 'forgot': {
      const i = document.querySelector('[name=email]'); if (!i.value.trim()) return i.focus();
      try { await api.reset(i.value.trim()); toast(t('resetSent')); } catch (err) { fail(err); } return;
    }
  }
  TOOL.onClick?.(a, el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.filter) { S.filters[el.dataset.filter] = el.type === 'checkbox' ? el.checked : el.value; return render(); }
  TOOL.onChange?.(el.dataset.actChange, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.filter === 'q') {
    S.filters.q = el.value; clearTimeout(el._t);
    el._t = setTimeout(() => { render(); const i = document.querySelector('[data-filter=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220);
    return;
  }
  TOOL.onInput?.(el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOpen()) closeModal();
  else if (e.key === 'Escape' && S.bell) { S.bell = false; render(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('submit', async e => {
  const form = e.target.closest('form[data-form]'); if (!form) return;
  e.preventDefault();
  const f = new FormData(form), kind = form.dataset.form, btn = form.querySelector('button:not([type=button])');
  if (btn) btn.disabled = true;
  try {
    if (kind === 'auth') {
      if (S.authMode === 'up') { const r = await api.signUp(f.get('name').trim(), f.get('email').trim(), f.get('password'), f.get('job')); if (r.needsConfirm) { toast(t('checkEmail')); S.authMode = 'in'; render(); } }
      else await api.signIn(f.get('email').trim(), f.get('password'));
    } else await TOOL.onSubmit?.(kind, form, f);
  } catch (err) { fail(err); }
  if (btn && btn.isConnected) btn.disabled = false;
});
window.addEventListener('hashchange', () => { closeModal(); render(); scrollTo(0, 0); });

// ── start a tool page ──
export async function start(tool) {
  TOOL = tool;
  api.onAuth(async u => { S.user = u; await enter(); });
  S.user = await api.session();
  await enter();
  let timer; api.subscribe(() => { clearTimeout(timer); timer = setTimeout(refresh, 250); });
}
export { api, mode, t };
