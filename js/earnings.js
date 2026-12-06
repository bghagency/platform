// Tool 1 — Editor earnings: what each person earned, was paid, and is owed.
// A payment is just an amount. It covers the person's videos one by one, oldest first,
// so everyone can see exactly which videos are paid, which are half paid, and which wait.
import { start, S, t, esc, ic, avatar, run, api, openModal, closeModal, mh, todayIso, pname, clientName, render, toast } from './core.js';
import { money, fmtDate } from './i18n.js';
import { can } from './perms.js';

const X = S.extra;
const EARNERS = ['editor', 'filmmaker'];
const seeAll = () => can.seeAllMoney(S.me);
const byDate = (a, b, k) => (a[k] || '').localeCompare(b[k] || '') || (a.created_at || '').localeCompare(b.created_at || '');

function totals(pid) {
  const w = S.data.work.filter(x => x.person_id === pid), p = S.data.payments.filter(x => x.person_id === pid);
  const earned = w.reduce((a, x) => a + +x.price, 0), paid = p.reduce((a, x) => a + +x.amount, 0);
  const month = todayIso().slice(0, 7);
  return { earned, paid, owed: earned - paid, count: w.length, pendingCount: w.filter(x => !x.approved).length, month: w.filter(x => x.done_on.slice(0, 7) === month).reduce((a, x) => a + +x.price, 0), work: w, payments: p };
}

// Payments, in date order, cover videos in date order. Returns what each video still needs
// and what each payment covered.
function alloc(pid) {
  const work = S.data.work.filter(x => x.person_id === pid).sort((a, b) => byDate(a, b, 'done_on'));
  const pays = S.data.payments.filter(x => x.person_id === pid).sort((a, b) => byDate(a, b, 'paid_on'));
  const left = work.map(w => +w.price || 0); let i = 0; const perPay = {};
  for (const p of pays) {
    let amt = +p.amount || 0; const parts = [];
    while (amt > 0 && i < work.length) {
      if (left[i] <= 0) { i++; continue; }
      const take = Math.min(amt, left[i]); left[i] -= take; amt -= take;
      parts.push({ w: work[i], take, done: left[i] === 0 });
    }
    perPay[p.id] = { parts, extra: amt };
  }
  const perWork = {}; work.forEach((w, k) => { perWork[w.id] = { left: left[k], covered: (+w.price || 0) - left[k] }; });
  return { work, perWork, perPay };
}
const paidChip = (w, A) => {
  const s = A.perWork[w.id]; if (!s) return '';
  if (s.left <= 0) return `<span class="chip ok">✓ ${t('paidFull')}</span>`;
  if (s.covered > 0) return `<span class="chip soon">◐ ${t('paidPart', { b: money(s.left) })}</span>`;
  return `<span class="chip">○ ${t('unpaid')}</span>`;
};

const people = () => S.data.profiles.filter(p => p.role !== 'pending' && (EARNERS.includes(p.role) || S.data.work.some(w => w.person_id === p.id) || S.data.payments.some(x => x.person_id === p.id)));
const stat = (label, val, cls = '') => `<div class="stat ${cls}"><span>${label}</span><b>${val}</b></div>`;
const head = (kicker, title, sub = '', end = '') => `<div class="head"><div><p class="kicker">${kicker}</p><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div><span class="spacer"></span>${end}</div>`;

function statement(pid) {
  const T = totals(pid), A = alloc(pid); const admin = S.me.role === 'admin'; const mine = pid === S.me.id;
  const rows = [...T.work.map(x => ({ k: 'w', d: x.done_on, at: x.created_at, x })), ...T.payments.map(x => ({ k: 'p', d: x.paid_on, at: x.created_at, x }))]
    .sort((a, b) => a.d.localeCompare(b.d) || a.at.localeCompare(b.at));
  let bal = 0; rows.forEach(r => { bal += r.k === 'w' ? +r.x.price : -r.x.amount; r.bal = bal; }); rows.reverse();
  return `<div class="panel"><div class="panel-h"><h3>${t('ledger')}</h3></div><div class="list">${rows.map(r => r.k === 'w' ? `
    <div class="item">
      <span class="kind">${ic('film', 15)}</span>
      <div class="grow"><b>${esc(r.x.title)}</b><small>${fmtDate(r.x.done_on)}${r.x.client_id ? ' · ' + esc(clientName(r.x.client_id)) : ''}${r.x.video_id ? ' · ' + t('fromManage') : ''}${r.x.approved ? '' : ` · <span class="warn-t">${t('pending')}</span>`}</small></div>
      ${paidChip(r.x, A)}
      <span class="amt plus">+${money(r.x.price)}</span><span class="bal">${money(r.bal)}</span>
      ${admin ? `<button class="btn sm ghost" data-act="toggle-approve" data-id="${r.x.id}">${r.x.approved ? t('unapprove') : t('approve')}</button>` : ''}
      ${(admin || (mine && !r.x.approved)) ? `<button class="btn sm ghost" data-act="edit-work" data-id="${r.x.id}" aria-label="${t('editWork')}">✎</button>` : ''}
    </div>` : `
    <div class="item pay">
      <span class="kind ok">${ic('money', 15)}</span>
      <div class="grow"><b>${t('payment')}${r.x.note ? ' · ' + esc(r.x.note) : ''}</b><small>${fmtDate(r.x.paid_on)}</small>${coveredList(A.perPay[r.x.id])}</div>
      <span class="amt minus">−${money(r.x.amount)}</span><span class="bal">${money(r.bal)}</span>
      ${can.pay(S.me) ? `<button class="btn sm danger" data-act="del-payment" data-id="${r.x.id}" aria-label="${t('delete')}">✕</button>` : ''}
    </div>`).join('') || `<div class="empty">${t('empty')}</div>`}</div></div>`;
}
// "Covered: A ✓ · B 2 000 / 4 000"
function coveredList(c) {
  if (!c || (!c.parts.length && !c.extra)) return '';
  return `<div class="covered"><span>${t('coveredBy')}</span>${c.parts.map(p => `<span class="cov ${p.done ? 'full' : 'part'}">${p.done ? '✓' : '◐'} ${esc(p.w.title)}${p.done ? '' : ` · ${money(p.take)}`}</span>`).join('')}${c.extra ? `<span class="cov extra">+${money(c.extra)} ${t('credit')}</span>` : ''}</div>`;
}

// ───────── The payment page ─────────
function payPerson() {
  const list = people();
  if (!list.some(p => p.id === X.payPerson)) X.payPerson = [...list].sort((a, b) => totals(b.id).owed - totals(a.id).owed)[0]?.id;
  return X.payPerson;
}
function payPreview(pid, amount) {
  const A = alloc(pid), T = totals(pid);
  let rem = Math.max(0, +amount || 0);
  const open = A.work.filter(w => A.perWork[w.id].left > 0);
  if (!open.length) return `<div class="empty">${t('nothingOwed')}</div>${rem ? `<p class="note">${t('extraCredit', { a: money(rem) })}</p>` : ''}`;
  let full = 0;
  const rows = open.map((w, k) => {
    const s = A.perWork[w.id], price = +w.price || 0, take = Math.min(rem, s.left); rem -= take;
    const done = take > 0 && take === s.left; if (done) full++;
    const state = done ? 'full' : take > 0 ? 'part' : 'wait';
    const before = s.covered / price * 100, now = take / price * 100;
    return `<div class="alloc ${state}" style="--i:${k}">
      <span class="alloc-n">${String(k + 1).padStart(2, '0')}</span>
      <div class="grow"><b>${esc(w.title)}</b><small>${fmtDate(w.done_on)}${w.client_id ? ' · ' + esc(clientName(w.client_id)) : ''}${s.covered ? ` · ${t('alreadyPaid', { a: money(s.covered) })}` : ''}</small>
        <div class="abar"><i class="was" style="width:${before}%"></i><i class="now" style="width:${now}%"></i></div></div>
      <div class="alloc-r"><span class="amt">${money(price)}</span>
        <small>${state === 'full' ? `✓ ${t('covFull')}` : state === 'part' ? `◐ ${t('covPart', { a: money(take), b: money(s.left - take) })}` : `○ ${t('covNone')}`}</small></div>
    </div>`;
  }).join('');
  const after = T.owed - (+amount || 0);
  return `<div class="pay-sum">
      <div><span>${t('owed')}</span><b>${money(T.owed)}</b></div>
      <div><span>${t('thisPayment')}</span><b class="minus">−${money(+amount || 0)}</b></div>
      <div class="hl"><span>${t('balanceAfter')}</span><b>${money(Math.max(0, after))}</b></div>
    </div>
    ${+amount ? `<p class="pay-say">${t('payCovers', { n: full })}${rem > 0 ? ' · ' + t('extraCredit', { a: money(rem) }) : ''}</p>` : `<p class="pay-say muted">${t('typeAmount')}</p>`}
    <div class="alloc-list">${rows}</div>`;
}
function payView() {
  const list = people(), pid = payPerson();
  if (!pid) return head(t('e_pay'), t('e_pay')) + `<div class="empty">${t('empty')}</div>`;
  const T = totals(pid);
  return `${head(t('toolEarnings'), t('e_pay'), t('payPageSub'))}
    <form class="pay" data-form="pay" autocomplete="off">
      <section class="pay-step"><div class="pay-h"><span class="pay-n">01</span><h3>${t('payStep1')}</h3></div>
        <div class="pick-row">${list.map(p => { const o = totals(p.id).owed; return `<button type="button" class="pick ${p.id === pid ? 'on' : ''}" data-act="pay-pick" data-id="${p.id}" aria-pressed="${p.id === pid}">${avatar(p.id, true)}<span><b>${esc(p.full_name)}</b><small>${o > 0 ? `${t('owed')} ${money(o)}` : t('nothingOwedShort')}</small></span></button>`; }).join('')}</div>
        <input type="hidden" name="person_id" value="${pid}"></section>
      <section class="pay-step"><div class="pay-h"><span class="pay-n">02</span><h3>${t('payStep2')}</h3></div>
        <div class="amount"><input class="input big-in" id="pay-amount" name="amount" type="number" inputmode="numeric" min="1" step="1" required dir="ltr" placeholder="5000" value="${X.payAmount || ''}"><span>${t('currency')}</span></div>
        <div class="quick">${[2000, 5000, 10000, 20000].map(n => `<button type="button" class="btn sm" data-act="pay-quick" data-n="${n}">${money(n)}</button>`).join('')}
          ${T.owed > 0 ? `<button type="button" class="btn sm line-red" data-act="pay-quick" data-n="${T.owed}">${t('allOwed')} · ${money(T.owed)}</button>` : ''}</div>
        <div class="grid2"><label class="field"><span>${t('paidOn')}</span><input class="input" type="date" name="paid_on" required value="${todayIso()}"></label>
          <label class="field"><span>${t('payNote')}</span><input class="input" name="note" placeholder="Cash, BaridiMob, CCP…"></label></div></section>
      <section class="pay-step"><div class="pay-h"><span class="pay-n">03</span><h3>${t('payStep3')}</h3></div>
        <div id="pay-preview">${payPreview(pid, X.payAmount)}</div></section>
      <div class="pay-go"><button class="btn primary big">${ic('money', 18)} ${t('recordPayment')}</button></div>
    </form>`;
}

const VIEWS = {
  overview() {
    if (!seeAll()) {
      const T = totals(S.me.id);
      return `${head(t('toolEarnings'), t('myAccount'), esc(S.me.full_name), `<button class="btn primary" data-act="add-work">${ic('plus')} ${t('addWork')}</button>`)}
        <div class="stats">${stat(t('earned'), money(T.earned))}${stat(t('paid'), money(T.paid))}${stat(t('owed'), money(T.owed), 'red')}${stat(t('thisMonth'), money(T.month))}</div>
        ${statement(S.me.id)}`;
    }
    const rows = people().map(p => ({ p, ...totals(p.id) })).sort((a, b) => b.owed - a.owed);
    const sum = k => rows.reduce((a, r) => a + r[k], 0);
    return `${head(t('toolEarnings'), t('e_overview'), t('payHint'), `<button class="btn" data-act="add-work">${ic('plus')} ${t('addWork')}</button>${can.pay(S.me) ? `<a class="btn primary" href="#pay">${ic('money')} ${t('e_pay')}</a>` : ''}`)}
      <div class="stats">${stat(t('totalOwed'), money(sum('owed')), 'red')}${stat(t('totalPaid'), money(sum('paid')))}${stat(t('totalEarned'), money(sum('earned')))}</div>
      <div class="panel wrapx"><table class="tbl"><thead><tr><th>${t('person')}</th><th class="num">${t('videosCount')}</th><th class="num">${t('earned')}</th><th class="num">${t('paid')}</th><th class="num">${t('owed')}</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-act="open-ledger" data-id="${r.p.id}">
        <td><div class="row nowrap">${avatar(r.p.id)}<div><b class="nm">${esc(r.p.full_name)}</b><br><small class="muted">${t('role_' + r.p.role)}${r.pendingCount ? ` · <span class="chip soon">${r.pendingCount} ${t('pending')}</span>` : ''}</small></div></div></td>
        <td class="num">${r.count}</td><td class="num amt">${money(r.earned)}</td><td class="num amt minus">${money(r.paid)}</td><td class="num amt ${r.owed > 0 ? 'owe' : ''}">${money(r.owed)}</td>
        <td class="num">${can.pay(S.me) && r.owed > 0 ? `<button class="btn sm primary" data-act="pay" data-id="${r.p.id}">${t('e_pay')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="6" class="empty">${t('empty')}</td></tr>`}
      </tbody></table></div>`;
  },
  pay: payView,
  videos() {
    const f = S.filters, all = seeAll();
    const allocs = {}; const A = pid => allocs[pid] ??= alloc(pid);
    const list = S.data.work.filter(w => (all ? (!f.person || w.person_id === f.person) : w.person_id === S.me.id) && (!f.client || w.client_id === f.client)
      && (!f.paidState || (A(w.person_id).perWork[w.id].left <= 0 ? 'paid' : 'open') === f.paidState)
      && (!f.q || w.title.toLowerCase().includes(f.q.toLowerCase()))).sort((a, b) => byDate(b, a, 'done_on'));
    const total = list.reduce((a, w) => a + +w.price, 0);
    return `${head(t('toolEarnings'), t('e_videos'), '', `<button class="btn primary" data-act="add-work">${ic('plus')} ${t('addWork')}</button>`)}
      <div class="filters">
        <input class="input" data-filter="q" placeholder="${t('search')}" value="${esc(f.q || '')}">
        ${all ? `<select class="input" data-filter="person"><option value="">${t('allPeople')}</option>${people().map(p => `<option value="${p.id}" ${f.person === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select>` : ''}
        <select class="input" data-filter="client"><option value="">${t('allClients')}</option>${S.data.clients.map(c => `<option value="${c.id}" ${f.client === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select class="input" data-filter="paidState"><option value="">${t('all')}</option><option value="open" ${f.paidState === 'open' ? 'selected' : ''}>${t('unpaid')}</option><option value="paid" ${f.paidState === 'paid' ? 'selected' : ''}>${t('paidFull')}</option></select>
        <span class="spacer"></span><span class="chip big">${list.length} ${t('videosCount')} · ${money(total)}</span>
      </div>
      <div class="panel wrapx"><table class="tbl"><thead><tr><th>${t('workTitle')}</th>${all ? `<th>${t('person')}</th>` : ''}<th>${t('client')}</th><th>${t('date')}</th><th class="num">${t('price')}</th><th>${t('paidStatus')}</th><th></th></tr></thead><tbody>
      ${list.map(w => `<tr><td><b class="nm">${esc(w.title)}</b>${w.video_id ? ` <span class="chip">${t('fromManage')}</span>` : ''}${w.approved ? '' : ` <span class="chip soon">${t('pending')}</span>`}</td>${all ? `<td><div class="row nowrap">${avatar(w.person_id)}${esc(pname(w.person_id))}</div></td>` : ''}
        <td class="muted">${esc(clientName(w.client_id))}</td><td class="muted nowrap">${fmtDate(w.done_on)}</td><td class="num amt">${money(w.price)}</td>
        <td class="nowrap">${paidChip(w, A(w.person_id))}</td>
        <td class="num nowrap">${S.me.role === 'admin' ? `<button class="btn sm ghost" data-act="toggle-approve" data-id="${w.id}">${w.approved ? t('unapprove') : t('approve')}</button>` : ''}
          ${(S.me.role === 'admin' || (w.person_id === S.me.id && !w.approved)) ? `<button class="btn sm ghost" data-act="edit-work" data-id="${w.id}">✎</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="empty">${t('empty')}</td></tr>`}
      </tbody></table></div>`;
  },
  payments() {
    const all = seeAll(), f = S.filters;
    const list = S.data.payments.filter(p => all ? (!f.person || p.person_id === f.person) : p.person_id === S.me.id).sort((a, b) => byDate(b, a, 'paid_on'));
    const allocs = {}; const A = pid => allocs[pid] ??= alloc(pid);
    return `${head(t('toolEarnings'), t('e_payments'), t('payHint'), can.pay(S.me) ? `<a class="btn primary" href="#pay">${ic('plus')} ${t('e_pay')}</a>` : '')}
      ${all ? `<div class="filters"><select class="input" data-filter="person"><option value="">${t('allPeople')}</option>${people().map(p => `<option value="${p.id}" ${f.person === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select>
        <span class="spacer"></span><span class="chip big">${money(list.reduce((a, p) => a + +p.amount, 0))}</span></div>` : ''}
      <div class="panel"><div class="list">${list.map(p => `<div class="item">
        <span class="kind ok">${ic('money', 15)}</span>${all ? avatar(p.person_id) : ''}
        <div class="grow"><b>${all ? esc(pname(p.person_id)) : t('payment')}${p.note ? ' · ' + esc(p.note) : ''}</b><small>${fmtDate(p.paid_on)}</small>${coveredList(A(p.person_id).perPay[p.id])}</div>
        <span class="amt minus">${money(p.amount)}</span>
        ${can.pay(S.me) ? `<button class="btn sm danger" data-act="del-payment" data-id="${p.id}" aria-label="${t('delete')}">✕</button>` : ''}</div>`).join('') || `<div class="empty">${t('empty')}</div>`}</div></div>`;
  },
};

function openWork(w, pid) {
  const admin = S.me.role === 'admin';
  pid = w?.person_id || pid || (admin && S.filters.person) || S.me.id;
  const vids = S.data.videos.filter(v => [v.editor_id, v.filmmaker_id].includes(pid));
  openModal(`<form class="stack" data-form="work" data-id="${w?.id || ''}">${mh(w ? t('editWork') : t('addWork'))}
    ${admin ? `<label class="field"><span>${t('person')}</span><select class="input" name="person_id">${S.data.profiles.filter(p => p.role !== 'pending').map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.full_name)} · ${t('role_' + p.role)}</option>`).join('')}</select></label>` : `<input type="hidden" name="person_id" value="${pid}">`}
    ${vids.length ? `<label class="field"><span>${t('fromManage')}</span><select class="input" name="video_id" data-act-change="pick-video"><option value="">${t('none')}</option>${vids.map(v => `<option value="${v.id}" data-client="${v.client_id || ''}" ${w?.video_id === v.id ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}</select></label>` : ''}
    <label class="field"><span>${t('workTitle')}</span><input class="input" name="title" required value="${esc(w?.title)}"></label>
    <div class="grid3">
      <label class="field"><span>${t('client')}</span><select class="input" name="client_id"><option value="">${t('none')}</option>${S.data.clients.map(c => `<option value="${c.id}" ${w?.client_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>${t('price')} (${t('currency')})</span><input class="input" type="number" min="0" step="100" name="price" required dir="ltr" value="${w?.price ?? ''}"></label>
      <label class="field"><span>${t('date')}</span><input class="input" type="date" name="done_on" required value="${w?.done_on || todayIso()}"></label>
    </div>
    <div class="modal-f">${w ? `<button type="button" class="btn danger" data-act="del-work" data-id="${w.id}">${t('delete')}</button>` : ''}<span class="spacer"></span>
      <button type="button" class="btn ghost" data-act="close">${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`);
}

let ledgerPid = null;
function openLedger(pid) {
  ledgerPid = pid; const T = totals(pid);
  const body = document.getElementById('ledger-body');
  const inner = `
    <div class="stats tight">${stat(t('earned'), money(T.earned))}${stat(t('paid'), money(T.paid))}${stat(t('owed'), money(T.owed), 'red')}</div>
    <div class="row" style="margin-bottom:12px">${S.me.role === 'admin' ? `<button class="btn" data-act="add-work" data-id="${pid}">${ic('plus')} ${t('addWork')}</button>` : ''}
      ${can.pay(S.me) ? `<button class="btn primary" data-act="pay" data-id="${pid}">${ic('money')} ${t('e_pay')}</button>` : ''}</div>
    ${statement(pid)}`;
  if (body) { body.innerHTML = inner; return; }
  openModal(`${mh(`${avatar(pid)} ${esc(pname(pid))}`)}<div id="ledger-body">${inner}</div>`, true);
}
function goPay(pid) {
  if (pid) X.payPerson = pid;
  X.payAmount = '';
  if (location.hash === '#pay') { closeModal(); render(); } else location.hash = 'pay';
}
function setAmount(v) {
  X.payAmount = v;
  const i = document.getElementById('pay-amount'); if (i && i.value !== String(v)) i.value = v;
  const box = document.getElementById('pay-preview'); if (box) box.innerHTML = payPreview(payPerson(), v);
}

start({
  id: 'earnings', title: 'toolEarnings',
  tabs: m => [
    { id: 'overview', icon: 'dash', label: seeAll() ? 'e_overview' : 'myAccount' },
    ...(can.pay(m) ? [{ id: 'pay', icon: 'money', label: 'e_pay' }] : []),
    { id: 'videos', icon: 'film', label: 'e_videos' },
    { id: 'payments', icon: 'wallet', label: 'e_payments' },
  ],
  render: tab => VIEWS[tab](),
  afterRefresh() { if (ledgerPid && document.querySelector('.overlay:not(.out) #ledger-body')) openLedger(ledgerPid); },
  onClick(a, el) {
    const id = el.dataset.id;
    switch (a) {
      case 'add-work': return openWork(null, id);
      case 'edit-work': return openWork(S.data.work.find(w => w.id === id));
      case 'del-work': if (confirm(t('confirmDelete'))) { closeModal(); run(() => api.deleteWork(id), t('deleted')); } return;
      case 'toggle-approve': { const w = S.data.work.find(x => x.id === id); return run(() => api.saveWork({ ...w, approved: !w.approved }), t('saved')); }
      case 'pay': return goPay(id);
      case 'pay-pick': X.payPerson = id; X.payAmount = ''; return render();
      case 'pay-quick': return setAmount(el.dataset.n);
      case 'open-ledger': return openLedger(id);
      case 'del-payment': if (confirm(t('confirmDelete'))) run(() => api.deletePayment(id), t('deleted')); return;
    }
  },
  onChange(a, el) {
    if (a === 'pick-video') { const o = el.selectedOptions[0]; const f = el.form; if (el.value && !f.title.value) f.title.value = o.textContent; if (o.dataset.client) f.client_id.value = o.dataset.client; }
  },
  onInput(el) { if (el.id === 'pay-amount') setAmount(el.value); },
  async onSubmit(kind, form, f) {
    if (kind === 'work') {
      const ok = await run(() => api.saveWork({ id: form.dataset.id || undefined, person_id: f.get('person_id'), video_id: f.get('video_id') || null, client_id: f.get('client_id') || null, title: f.get('title').trim(), price: +f.get('price'), done_on: f.get('done_on') }), t('saved'));
      if (ok) closeModal();
    }
    if (kind === 'pay') {
      const amount = +f.get('amount'); if (!(amount > 0)) return;
      const ok = await run(() => api.addPayment({ person_id: f.get('person_id'), amount, paid_on: f.get('paid_on'), note: f.get('note').trim() }));
      if (ok) { X.payAmount = ''; toast(t('paySaved', { a: money(amount) })); render(); }
    }
  },
});
