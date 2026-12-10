// Tool 2 — Production management (Notion-style "Video editing fulfillment", with hand-offs).
import { start, S, t, esc, ic, avatar, who, run, api, openModal, closeModal, mh, todayIso, pname, clientName, dueChip, linkOut, daysTo, render, fail, toast, refresh } from './core.js';
import { fmtDate, fmtShort, fmtDateTime, getLang, locale } from './i18n.js';
import { STATUSES, STATUS_COLORS, ROLES, can, canMove, NEXT, holder, isMine, currentDeadline, PLANNED } from './perms.js';
import { MAX_FILE, mode } from './api.js';
import { FPS, isDrive } from './media.js';

const X = S.extra; X.collapsed ??= { posted: true }; X.sort ??= { k: 'updated_at', dir: -1 }; X.month ??= todayIso().slice(0, 7); X.notes ??= [];
const FORMATS = ['Reel 9:16', 'TikTok 9:16', 'Story 9:16', 'YouTube 16:9', 'Short 9:16', 'Post 1:1', 'Ad 4:5'];
const stChip = s => `<span class="st" style="--c:${STATUS_COLORS[s]}"><i></i>${t('st_' + s)}</span>`;
const late = v => { const d = currentDeadline(v); return d && v.status !== 'posted' && d < todayIso(); };
const notesOf = id => X.notes.filter(n => n.video_id === id);
const commentCount = id => notesOf(id).filter(n => !n.to_status).length;
const refsOf = id => (S.data.refs || []).filter(r => r.video_id === id);
function refKind(r) {
  if (r.kind === 'file') return ['file', '🎞', t('refFile')];
  const h = (r.url.match(/^https?:\/\/([^/]+)/i)?.[1] || '').replace(/^www\./, '').toLowerCase();
  if (/youtu/.test(h)) return ['yt', '▶', 'YouTube'];
  if (/instagram/.test(h)) return ['ig', '◎', 'Instagram'];
  if (/tiktok/.test(h)) return ['tt', '♪', 'TikTok'];
  if (/drive\.google|docs\.google/.test(h)) return ['drive', '▲', 'Drive'];
  if (/f\.io|frame\.io/.test(h)) return ['fio', '◆', 'Frame.io'];
  if (/swisstransfer|wetransfer/.test(h)) return ['tr', '⇩', h.split('.')[0]];
  return ['link', '🔗', h || t('refLink')];
}
const refChip = r => { const [k, i, name] = refKind(r); return `<button type="button" class="ref-chip k-${k}" data-act="open-ref" data-id="${r.id}" title="${esc(r.label || name)}"><span>${i}</span>${esc((r.label || name).slice(0, 22))}</button>`; };
const refsChips = (id, max = 3) => { const rs = refsOf(id); if (!rs.length) return ''; return `<div class="refs-row">${rs.slice(0, max).map(refChip).join('')}${rs.length > max ? `<span class="tiny">+${rs.length - max}</span>` : ''}</div>`; };
// ── Editor progress ──
const EDIT_STEPS = ['ready_to_edit', 'editing', 'editor_revision'];
const canProgress = v => EDIT_STEPS.includes(v.status) && (v.editor_id === S.me.id || can.editVideo(S.me));
const showProgress = v => v.status !== 'posted' && (v.edit_progress > 0 || v.edit_started_on) && STATUSES.indexOf(v.status) <= STATUSES.indexOf('internal_review');
function progressBar(v, mini) {
  if (!showProgress(v)) return '';
  const p = v.edit_progress || 0;
  if (mini) return `<span class="pmini" title="${t('progress')} ${p}%"><i style="width:${p}%"></i></span><span class="tiny">${p}%</span>`;
  return `<div class="prog"><div class="prog-top"><b>✂️ ${p}%</b>${v.edit_started_on ? `<small class="muted">${t('startedOn')} ${fmtShort(v.edit_started_on)}</small>` : ''}${v.progress_at ? `<small class="dim">· ${fmtDateTime(v.progress_at)}</small>` : ''}</div>
    <div class="pbar"><i style="width:${p}%"></i></div>${v.progress_note ? `<small class="prog-note">${esc(v.progress_note)}</small>` : ''}</div>`;
}
function openProgress(id) {
  const v = S.data.videos.find(x => x.id === id), p = v.edit_progress || 0;
  openModal(`<form class="stack" data-form="progress" data-id="${id}">${mh('✂️ ' + t('progressTitle'))}
    <p class="muted" style="margin:0"><b style="color:var(--paper)">${esc(v.title)}</b></p>
    <label class="field"><span>${t('startedOn')}</span><input class="input" type="date" name="edit_started_on" value="${v.edit_started_on || todayIso()}" required></label>
    <div class="field"><span>${t('howFar')} · <b class="pval">${p}%</b></span>
      <input type="range" class="range" name="edit_progress" min="0" max="100" step="5" value="${p}" data-act-change="prog-range">
      <div class="seg prog-quick">${[10, 25, 50, 75, 90].map(n => `<button type="button" class="btn sm ghost" data-act="prog-set" data-n="${n}">${n}%</button>`).join('')}</div></div>
    <label class="field"><span>${t('whereAt')}</span><textarea class="input" name="progress_note" placeholder="${t('whereAtPh')}">${esc(v.progress_note || '')}</textarea></label>
    <div class="modal-f"><button type="button" class="btn ghost" data-act="close">${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`);
}
const holderHtml = v => { const h = holder(v); return !h ? '' : h.id ? who(h.id) : `<span class="chip">${t('role_' + h.role)}</span>`; };

function filtered() {
  const f = S.filters;
  return S.data.videos.filter(v =>
    (!f.q || (v.title + ' ' + clientName(v.client_id)).toLowerCase().includes(f.q.toLowerCase())) &&
    (!f.editor || v.editor_id === f.editor) && (!f.client || v.client_id === f.client) && (!f.mine || isMine(S.me, v)));
}
// Who does each step (shown in the step strip).
const DOER = { to_film: 'filmmaker', ready_to_edit: 'editor', editing: 'editor', editor_revision: 'editor', internal_review: 'ceo', client_review: 'smm', ready_to_post: 'smm', posted: null };
const byStatus = v => !S.filters.status || v.status === S.filters.status;
function flowStrip() {
  const vids = filtered(), f = S.filters;
  return `<div class="flow" data-keep-scroll="flow" role="group" aria-label="${t('flowTitle')}">${STATUSES.map((s, i) => {
    const n = vids.filter(v => v.status === s).length, mine = vids.filter(v => v.status === s && isMine(S.me, v)).length;
    return `<button class="flow-s ${f.status === s ? 'on' : ''}" style="--c:${STATUS_COLORS[s]};--i:${i}" data-act="flow" data-s="${s}" aria-pressed="${f.status === s}">
      <span class="flow-top"><span class="flow-n">${n}</span>${mine ? `<span class="flow-me">${t('yourTurn')} ${mine}</span>` : ''}</span>
      <span class="flow-l">${t('st_' + s)}</span><small>${DOER[s] ? t('role_' + DOER[s]) : '✓'}</small></button>`; }).join('')}</div>
    ${f.status ? `<div class="row" style="margin:-4px 0 12px"><span class="small muted">${t('statusFilter')}:</span> ${stChip(f.status)}<button class="linkbtn small" data-act="flow" data-s="">${t('clearFilter')}</button></div>` : ''}`;
}
const linkChips = v => [v.raw_footage && `<a class="ref-chip k-drive" href="${esc(v.raw_footage)}" target="_blank" rel="noopener" title="${esc(v.raw_footage)}"><span>⇩</span>${t('rawShort')}</a>`,
  v.content_url && `<a class="ref-chip k-fio" href="${esc(v.content_url)}" target="_blank" rel="noopener" title="${esc(v.content_url)}"><span>◆</span>${t('contentShort')}</a>`].filter(Boolean).join('');
const moveBtns = (v, cls = '') => (NEXT[v.status] || []).filter(([to]) => canMove(S.me, v, to))
  .map(([to, label, style]) => `<button type="button" class="btn ${cls} ${style}" data-act="move" data-id="${v.id}" data-to="${to}" data-label="${label}">${t(label)}</button>`).join('');
function taskCard(v, other, i = 0) {
  const lastNote = notesOf(v.id).find(n => n.note);
  return `<article class="task ${late(v) ? 'late' : ''}" style="--c:${STATUS_COLORS[v.status]};--i:${i}">
    <div class="task-top">${stChip(v.status)}<span class="spacer"></span>${dueChip(currentDeadline(v))}</div>
    <button type="button" class="task-t" data-act="open-video" data-id="${v.id}">${esc(v.title)}</button>
    <div class="meta">${v.client_id ? `<span>${esc(clientName(v.client_id))}</span>` : ''}${v.format ? `<span class="chip">${esc(v.format)}</span>` : ''}${v.edit_style ? `<span class="chip">${esc(v.edit_style)}</span>` : ''}${other ? `<span class="spacer"></span>${holderHtml(v)}` : ''}</div>
    ${v.status === 'editor_revision' && lastNote ? `<div class="task-note"><b>↺ ${esc(pname(lastNote.actor_id))}:</b> ${esc(lastNote.note)}</div>` : v.brief ? `<p class="task-brief">${esc(v.brief.slice(0, 160))}${v.brief.length > 160 ? '…' : ''}</p>` : ''}
    ${progressBar(v)}
    ${linkChips(v) || refsOf(v.id).length ? `<div class="refs-row">${linkChips(v)}${refsOf(v.id).slice(0, 4).map(refChip).join('')}</div>` : ''}
    ${other ? '' : `<div class="task-act">${moveBtns(v)}${canProgress(v) ? `<button type="button" class="btn ghost" data-act="progress" data-id="${v.id}">✂️ ${t('progressBtn')}</button>` : ''}<button type="button" class="btn ghost" data-act="open-video" data-id="${v.id}">${t('open')}</button></div>`}
  </article>`;
}
function filterBar(extra = '') {
  const f = S.filters, editors = S.data.profiles.filter(p => p.role === 'editor' || S.data.videos.some(v => v.editor_id === p.id));
  return `<div class="filters">
    <select class="input pill ${f.editor ? 'on' : ''}" data-filter="editor"><option value="">${t('editor')}: ${t('all')}</option>${editors.map(p => `<option value="${p.id}" ${f.editor === p.id ? 'selected' : ''}>${t('editor')}: ${esc(p.full_name)}</option>`).join('')}</select>
    <select class="input pill ${f.client ? 'on' : ''}" data-filter="client"><option value="">${t('allClients')}</option>${S.data.clients.map(c => `<option value="${c.id}" ${f.client === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <label class="check pill-check"><input type="checkbox" data-filter="mine" ${f.mine ? 'checked' : ''}> ${t('onlyMine')}</label>
    <input class="input" data-filter="q" placeholder="${t('search')}" value="${esc(f.q || '')}">
    <span class="spacer"></span>${extra}
    ${can.createVideo(S.me) ? `<button class="btn primary" data-act="new-video">${ic('plus')} ${t('newVideo')}</button>` : ''}
  </div>`;
}
const cell = (url) => url ? linkOut(url) : '<span class="dim">—</span>';
function nameCell(v) {
  const c = commentCount(v.id);
  return `<button class="nm-btn" data-act="open-video" data-id="${v.id}">${esc(v.title)}</button>
    ${c ? `<span class="tiny" title="${t('comments')}">💬 ${c}</span>` : ''}${v.revisions ? `<span class="tiny warn" title="${t('revisionsN')}">↺ ${v.revisions}</span>` : ''}${refsOf(v.id).length ? `<span class="tiny" title="${t('refs')}">📎 ${refsOf(v.id).length}</span>` : ''}${showProgress(v) ? `<span class="d-block">${progressBar(v, true)}</span>` : ''}`;
}

const VIEWS = {
  mine() {
    const m = S.me, today = todayIso();
    const vids = S.data.videos.filter(v => isMine(m, v)), d = currentDeadline;
    const groups = [['secLate', vids.filter(v => d(v) && d(v) < today)], ['secSoon', vids.filter(v => d(v) && d(v) >= today && daysTo(d(v)) <= 7)],
      ['secLater', vids.filter(v => d(v) && daysTo(d(v)) > 7)], ['secNoDate', vids.filter(v => !d(v))]];
    const teamLate = can.anyMove(m) ? S.data.videos.filter(v => late(v) && !isMine(m, v)) : [];
    const sortD = (x, y) => (d(x) || '9').localeCompare(d(y) || '9');
    return `<div class="head"><div><p class="kicker">${t('toolManage')}</p><h2>${t('myTasks')}</h2><p class="sub">${t('myTasksSub')}</p></div><span class="spacer"></span>
        ${can.createVideo(m) ? `<button class="btn primary" data-act="new-video">${ic('plus')} ${t('newVideo')}</button>` : ''}</div>
      ${vids.length ? groups.filter(g => g[1].length).map(([k, list]) => `<section class="sec"><h3 class="sec-h ${k === 'secLate' ? 'late' : ''}">${t(k)}<span>${list.length}</span></h3>
        <div class="task-grid">${list.sort(sortD).map((v, i) => taskCard(v, false, i)).join('')}</div></section>`).join('') : `<div class="empty big">${t('mineEmpty')}</div>`}
      ${teamLate.length ? `<section class="sec"><h3 class="sec-h late">${t('teamLate')}<span>${teamLate.length}</span></h3>
        <div class="task-grid">${teamLate.sort(sortD).map((v, i) => taskCard(v, true, i)).join('')}</div></section>` : ''}`;
  },

  table() {
    const vids = filtered().filter(byStatus);
    return `${flowStrip()}${filterBar()}${STATUSES.map(s => {
      const list = vids.filter(v => v.status === s).sort((a, b) => (currentDeadline(a) || '9').localeCompare(currentDeadline(b) || '9'));
      if (!list.length) return '';
      const closed = X.collapsed[s] && S.filters.status !== s;
      return `<section class="grp" style="--c:${STATUS_COLORS[s]}">
        <button class="grp-h" data-act="toggle-group" data-s="${s}" aria-expanded="${!closed}"><span class="caret ${closed ? '' : 'open'}">${ic('chev', 14)}</span>${stChip(s)}<span class="muted small">${list.length}</span>
          <span class="grp-doer small dim">${DOER[s] ? t('whoDoes') + ': ' + t('role_' + DOER[s]) : ''}</span></button>
        ${closed ? '' : `<div class="panel wrapx tight"><table class="tbl notion"><thead><tr>
          <th>${t('title')}</th><th>${t('hasIt')}</th><th>${t('editor')}</th><th>${t('links')}</th><th>${t('format')}</th><th>${t('deadline')}</th><th></th></tr></thead><tbody>
          ${list.map(v => `<tr class="${isMine(S.me, v) ? 'mine' : ''}"><td class="name">${nameCell(v)}${v.client_id ? `<small class="muted d-block">${esc(clientName(v.client_id))}</small>` : ''}</td>
            <td>${holderHtml(v) || '<span class="dim">—</span>'}</td><td>${who(v.editor_id)}</td>
            <td><div class="refs-row">${linkChips(v) || '<span class="dim">—</span>'}</div></td>
            <td>${v.format ? `<span class="chip">${esc(v.format)}</span>` : ''}${v.edit_style ? `<small class="muted d-block">${esc(v.edit_style)}</small>` : ''}${!v.format && !v.edit_style ? '<span class="dim">—</span>' : ''}</td>
            <td class="nowrap">${v.status === 'posted' ? fmtShort(v.post_date) : dueChip(currentDeadline(v)) || '<span class="dim">—</span>'}</td>
            <td class="nowrap">${isMine(S.me, v) ? moveBtns(v, 'sm') : ''}</td></tr>`).join('')}</tbody></table></div>`}
      </section>`;
    }).join('') || `<div class="empty">${t('empty')}</div>`}`;
  },

  revisions() {
    const vids = filtered().filter(v => ['internal_review', 'editor_revision', 'client_review'].includes(v.status) || (v.revisions && v.status !== 'posted'))
      .sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
    return `${filterBar()}<p class="sub" style="margin:-4px 0 14px">${t('revisionHint')}</p>
      <div class="panel wrapx"><table class="tbl notion"><thead><tr><th>${t('title')}</th><th>${t('status')}</th><th>${t('editor')}</th><th class="num">${t('revisionsN')}</th><th>${t('lastNote')}</th><th>${t('contentUrl')}</th><th>${t('editDeadline')}</th></tr></thead><tbody>
      ${vids.map(v => { const n = notesOf(v.id).find(x => x.note); return `<tr class="${isMine(S.me, v) ? 'mine' : ''}"><td class="name">${nameCell(v)}</td><td>${stChip(v.status)}</td><td>${who(v.editor_id)}</td>
        <td class="num">${v.revisions || 0}</td><td class="note-cell">${n ? `<span>${esc(n.note)}</span><small class="muted d-block">${esc(pname(n.actor_id))} · ${fmtDateTime(n.created_at)}</small>` : '<span class="dim">—</span>'}</td>
        <td>${cell(v.content_url)}</td><td class="nowrap">${v.edit_deadline ? dueChip(v.edit_deadline) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="7" class="empty">${t('empty')}</td></tr>`}
      </tbody></table></div>`;
  },

  board() {
    const vids = filtered();
    return `${filterBar()}<div class="board" data-keep-scroll="board">${STATUSES.map(s => {
      const list = vids.filter(v => v.status === s).sort((a, b) => (currentDeadline(a) || '9').localeCompare(currentDeadline(b) || '9'));
      return `<section class="col" data-drop="${s}" style="--c:${STATUS_COLORS[s]}"><div class="col-h">${stChip(s)}<span class="n">${list.length}</span></div>
        <div class="cards">${list.map((v, i) => `<div class="card ${isMine(S.me, v) ? 'mine' : ''} ${late(v) ? 'late' : ''}" role="button" tabindex="0" style="--i:${i}" draggable="true" data-drag="${v.id}" data-act="open-video" data-id="${v.id}">
          <b>${esc(v.title)}</b>
          <div class="meta">${v.client_id ? `<span>${esc(clientName(v.client_id))}</span>` : ''}${v.format ? `<span class="chip">${esc(v.format)}</span>` : ''}</div>
          <div class="meta">${holderHtml(v)}<span class="spacer"></span>${v.status !== 'posted' ? dueChip(currentDeadline(v)) : ''}</div>
          ${showProgress(v) ? `<div class="meta">${progressBar(v, true)}</div>` : ''}
          ${refsChips(v.id)}
          ${commentCount(v.id) || v.revisions ? `<div class="meta">${commentCount(v.id) ? `<span class="tiny">💬 ${commentCount(v.id)}</span>` : ''}${v.revisions ? `<span class="tiny warn">↺ ${v.revisions}</span>` : ''}</div>` : ''}
        </div>`).join('')}</div></section>`;
    }).join('')}</div>`;
  },

  calendar() {
    const [y, mo] = X.month.split('-').map(Number);
    const first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // weeks start Monday
    const vids = filtered();
    const on = (d, k) => vids.filter(v => v[k] === d);
    const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(new Date(2024, 0, 1 + i)));
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push('<div class="cal-c out"></div>');
    for (let d = 1; d <= days; d++) {
      const ds = `${X.month}-${String(d).padStart(2, '0')}`;
      const items = [...on(ds, 'edit_deadline').map(v => ['edit', v]), ...on(ds, 'film_date').map(v => ['film', v]), ...on(ds, 'post_date').map(v => ['post', v])];
      cells.push(`<div class="cal-c ${ds === todayIso() ? 'today' : ''}"><span class="cal-d">${d}</span>
        ${items.map(([k, v]) => `<button class="cal-i k-${k} ${v.status === 'posted' ? 'done' : ''}" data-act="open-video" data-id="${v.id}" style="--c:${STATUS_COLORS[v.status]}" title="${esc(v.title)} · ${t('st_' + v.status)}">${k === 'film' ? '🎥 ' : k === 'post' ? '📤 ' : ''}${esc(v.title)}</button>`).join('')}</div>`);
    }
    const label = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(first);
    return `${filterBar(`<div class="row nowrap"><button class="xbtn" data-act="month" data-d="-1">‹</button><b class="cal-m">${label}</b><button class="xbtn" data-act="month" data-d="1">›</button><button class="btn sm ghost" data-act="month" data-d="0">${t('today')}</button></div>`)}
      <div class="cal-legend small muted"><span>■ ${t('editDeadline')}</span><span>🎥 ${t('filmDate')}</span><span>📤 ${t('postDate')}</span></div>
      <div class="cal"><div class="cal-wd">${wd.map(x => `<span>${x}</span>`).join('')}</div><div class="cal-g">${cells.join('')}</div></div>`;
  },

  all() {
    const { k, dir } = X.sort;
    const val = v => k === 'editor_id' ? pname(v.editor_id) : k === 'client_id' ? clientName(v.client_id) : k === 'status' ? STATUSES.indexOf(v.status) : (v[k] ?? '');
    const vids = filtered().filter(byStatus).sort((a, b) => { const A = val(a), B = val(b); return (A > B ? 1 : A < B ? -1 : 0) * dir || b.updated_at.localeCompare(a.updated_at); });
    const th = (key, label) => `<th><button class="sort ${k === key ? 'on' : ''}" data-act="sort" data-k="${key}">${t(label)}${k === key ? (dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
    return `${flowStrip()}${filterBar()}<div class="panel wrapx"><table class="tbl notion"><thead><tr>${th('title', 'title')}${th('status', 'status')}${th('client_id', 'client')}${th('editor_id', 'editor')}${th('format', 'format')}${th('film_date', 'filmDate')}${th('edit_deadline', 'editDeadline')}${th('post_date', 'postDate')}<th>${t('rawFootage')}</th><th>${t('contentUrl')}</th></tr></thead><tbody>
      ${vids.map(v => `<tr class="${isMine(S.me, v) ? 'mine' : ''}"><td class="name">${nameCell(v)}</td><td>${stChip(v.status)}</td><td class="muted">${esc(clientName(v.client_id))}</td><td>${who(v.editor_id)}</td>
        <td>${esc(v.format)}</td><td class="nowrap muted">${fmtShort(v.film_date)}</td><td class="nowrap">${v.edit_deadline ? fmtShort(v.edit_deadline) : ''}</td><td class="nowrap muted">${fmtShort(v.post_date)}</td>
        <td>${cell(v.raw_footage)}</td><td>${cell(v.content_url)}</td></tr>`).join('') || `<tr><td colspan="10" class="empty">${t('empty')}</td></tr>`}</tbody></table></div>`;
  },

  dashboard() {
    const vids = filtered(), act = vids.filter(v => v.status !== 'posted'), month = todayIso().slice(0, 7);
    const postedM = vids.filter(v => v.status === 'posted' && (v.post_date || v.updated_at).slice(0, 7) === month);
    const max = Math.max(1, ...STATUSES.map(s => vids.filter(v => v.status === s).length));
    const eds = S.data.profiles.filter(p => p.role === 'editor' || vids.some(v => v.editor_id === p.id));
    const soon = act.filter(v => currentDeadline(v) && daysTo(currentDeadline(v)) <= 7).sort((a, b) => currentDeadline(a).localeCompare(currentDeadline(b)));
    return `${filterBar()}
      <div class="stats">
        <div class="stat"><span>${t('inProgress')}</span><b>${act.length}</b></div>
        <div class="stat ${act.some(late) ? 'red' : ''}"><span>${t('overdue')}</span><b>${act.filter(late).length}</b></div>
        <div class="stat"><span>${t('myTasks')}</span><b>${vids.filter(v => isMine(S.me, v)).length}</b></div>
        <div class="stat"><span>${t('postedMonth')}</span><b>${postedM.length}</b></div>
      </div>
      <div class="dash">
        <div class="panel"><div class="panel-h"><h3>${t('perStatus')}</h3></div><div class="bars">${STATUSES.map(s => { const n = vids.filter(v => v.status === s).length; return `<div class="bar-r">${stChip(s)}<div class="bar"><i style="width:${n / max * 100}%;background:${STATUS_COLORS[s]}"></i></div><b>${n}</b></div>`; }).join('')}</div></div>
        <div class="panel"><div class="panel-h"><h3>${t('perEditor')}</h3></div><div class="wrapx"><table class="tbl"><thead><tr><th>${t('editor')}</th><th class="num">${t('inProgress')}</th><th class="num">${t('overdue')}</th><th class="num">${t('postedMonth')}</th></tr></thead><tbody>
          ${eds.map(p => { const mine = vids.filter(v => v.editor_id === p.id); return `<tr class="click" data-act="filter-editor" data-id="${p.id}"><td>${who(p.id)}</td><td class="num">${mine.filter(v => v.status !== 'posted').length}</td><td class="num ${mine.some(late) ? 'late-t' : ''}">${mine.filter(late).length}</td><td class="num">${mine.filter(v => v.status === 'posted' && (v.post_date || v.updated_at).slice(0, 7) === month).length}</td></tr>`; }).join('')}
          </tbody></table></div></div>
        <div class="panel span2"><div class="panel-h"><h3>${t('next7')}</h3></div><div class="list">${soon.map(v => `<div class="item click" data-act="open-video" data-id="${v.id}">${stChip(v.status)}<div class="grow"><b>${esc(v.title)}</b><small>${esc(clientName(v.client_id))}</small></div>${holderHtml(v)}${dueChip(currentDeadline(v))}</div>`).join('') || `<div class="empty">${t('empty')}</div>`}</div></div>
      </div>`;
  },
};

// ───────────────────────── Video window ─────────────────────────
function videoFields(v = {}, linksOnly) {
  const sel = (name, roles, val) => `<select class="input" name="${name}"><option value="">${t('none')}</option>${S.data.profiles.filter(p => (p.active && roles.includes(p.role)) || p.id === val).map(p => `<option value="${p.id}" ${val === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('')}</select>`;
  const links = `<div class="grid2">
      <label class="field"><span>${ic('link', 13)} ${t('rawFootage')}</span><input class="input" name="raw_footage" dir="ltr" value="${esc(v.raw_footage)}" placeholder="drive.google.com / swisstransfer.com"></label>
      <label class="field"><span>${ic('link', 13)} ${t('contentUrl')}</span><input class="input" name="content_url" dir="ltr" value="${esc(v.content_url)}" placeholder="f.io/…"></label></div>`;
  if (linksOnly) return links;
  return `<label class="field"><span>${t('title')}</span><input class="input" name="title" required value="${esc(v.title)}"></label>
    <div class="grid3">
      <label class="field"><span>${t('client')}</span><select class="input" name="client_id"><option value="">${t('none')}</option>${S.data.clients.map(c => `<option value="${c.id}" ${v.client_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>${t('format')}</span><input class="input" name="format" list="formats" value="${esc(v.format)}"><datalist id="formats">${FORMATS.map(x => `<option value="${x}">`).join('')}</datalist></label>
      <label class="field"><span>${t('editStyle')}</span><input class="input" name="edit_style" value="${esc(v.edit_style)}"></label>
    </div>
    <div class="grid3">
      <label class="field"><span>${t('editor')}</span>${sel('editor_id', ['editor'], v.editor_id)}</label>
      <label class="field"><span>${t('filmmaker')}</span>${sel('filmmaker_id', ['filmmaker'], v.filmmaker_id)}</label>
      <label class="field"><span>${t('smm')}</span>${sel('smm_id', ['smm', 'manager', 'ceo', 'admin'], v.smm_id ?? (S.me.role === 'smm' ? S.me.id : ''))}</label>
    </div>
    <div class="grid3">
      <label class="field"><span>${t('filmDate')}</span><input class="input" type="date" name="film_date" value="${v.film_date || ''}"></label>
      <label class="field"><span>${t('editDeadline')}</span><input class="input" type="date" name="edit_deadline" value="${v.edit_deadline || ''}"></label>
      <label class="field"><span>${t('postDate')}</span><input class="input" type="date" name="post_date" value="${v.post_date || ''}"></label>
    </div>
    ${links}
    <label class="field"><span>${t('brief')}</span><textarea class="input" name="brief">${esc(v.brief)}</textarea></label>`;
}
const readFields = f => Object.fromEntries(['title', 'client_id', 'format', 'edit_style', 'editor_id', 'filmmaker_id', 'smm_id', 'film_date', 'edit_deadline', 'post_date', 'raw_footage', 'content_url', 'brief'].filter(k => f.has(k)).map(k => [k, String(f.get(k)).trim()]));

function openNew() {
  openModal(`<form class="stack" data-form="new-video">${mh(t('newVideo'))}
    <div class="seg"><label><input type="radio" name="status" value="to_film" checked><span>🎥 ${t('needsFilming')}</span></label><label><input type="radio" name="status" value="ready_to_edit"><span>✂️ ${t('footageReady')}</span></label></div>
    ${videoFields()}
    <div class="field"><span>📎 ${t('addRefs')}</span><div class="ref-add">${refInputs()}</div></div>
    <div class="modal-f"><button type="button" class="btn ghost" data-act="close">${t('cancel')}</button><button class="btn primary">${t('save')}</button></div></form>`, true);
}

let openId = null;
async function openVideo(id, keepScroll) {
  const v = S.data.videos.find(x => x.id === id); if (!v) return closeModal();
  openId = id;
  const m = S.me, full = can.editVideo(m), links = !full && can.editLinks(m, v);
  const idx = STATUSES.indexOf(v.status);
  const moves = (NEXT[v.status] || []).filter(([to]) => canMove(m, v, to));
  const html = `${mh(`${esc(v.title)}`)}
    <div class="steps">${STATUSES.map((s, i) => `<div class="step ${i < idx ? 'done' : i === idx ? 'now' : ''}" style="--c:${STATUS_COLORS[s]}"><i></i><span>${t('st_' + s)}</span></div>`).join('')}</div>
    <div class="actions">
      ${stChip(v.status)}${holder(v) ? `<span class="small muted">${t('hasIt')}</span> ${holderHtml(v)}` : ''}
      ${v.status !== 'posted' ? dueChip(currentDeadline(v)) : ''}
      <span class="spacer"></span>
      ${moves.map(([to, label, style]) => `<button type="button" class="btn sm ${style}" data-act="move" data-id="${v.id}" data-to="${to}" data-label="${label}">${t(label)}</button>`).join('')}
      ${can.anyMove(m) ? `<select class="input sm" data-act-change="move-any" data-id="${v.id}"><option value="">${t('act_moveTo')}</option>${STATUSES.filter(s => s !== v.status).map(s => `<option value="${s}">${t('st_' + s)}</option>`).join('')}</select>` : ''}
    </div>
    <div class="vgrid">
      <div>${showProgress(v) || canProgress(v) ? `<div class="sec-t first">✂️ ${t('progressTitle')}</div>${progressBar(v) || `<p class="small muted">${t('noProgress')}</p>`}
          ${canProgress(v) ? `<button type="button" class="btn sm" data-act="progress" data-id="${v.id}" style="margin:8px 0 14px">${t('progressBtn')}</button>` : ''}` : ''}
        ${full || links ? `<form class="stack" data-form="edit-video" data-id="${v.id}">${videoFields(v, links)}
          ${links ? readOnly(v) : ''}
          <div class="modal-f">${can.deleteVideo(m) ? `<button type="button" class="btn danger" data-act="del-video" data-id="${v.id}">${t('delete')}</button>` : ''}<span class="spacer"></span><button class="btn primary">${t('save')}</button></div></form>`
        : `<div class="stack">${readOnly(v, true)}</div>`}</div>
      <div>${cutsBlock(v)}<div class="sec-t">📎 ${t('refs')} <span class="muted">${refsOf(v.id).length || ''}</span></div>
        ${refsBlock(v)}
        <div class="sec-t">${t('history')}</div>
        <form class="row" data-form="comment" data-id="${v.id}" style="margin-bottom:12px"><input class="input" name="note" placeholder="${t('addComment')}" style="flex:1" required><button class="btn sm">${t('add')}</button></form>
        <div class="hist" id="hist"><div class="muted small">…</div></div></div>
    </div>`;
  const body = document.querySelector('.overlay:not(.out) .modal[data-video]');
  if (body && body.dataset.video === id) body.innerHTML = html;
  else { openModal(html, true); document.querySelector('.overlay:not(.out) .modal').dataset.video = id; }
  try {
    const evs = await api.events(v.id); const el = document.getElementById('hist'); if (!el) return;
    el.innerHTML = evs.map(e => `<div class="ev">${avatar(e.actor_id)}<div class="txt"><b>${esc(pname(e.actor_id))}</b>
      ${e.to_status ? ` · ${stChip(e.from_status)} <span class="muted">${getLang() === 'ar' ? '←' : '→'}</span> ${stChip(e.to_status)}` : e.note ? '' : ` · <span class="muted">${t('created')}</span>`}
      <small>${fmtDateTime(e.created_at)}${e.deadline ? ` · ⏱ ${fmtDate(e.deadline)}` : ''}</small>${e.note ? `<div class="nt">${esc(e.note)}</div>` : ''}</div></div>`).join('') || `<div class="muted small">${t('empty')}</div>`;
  } catch (e) { fail(e); }
}
// ── Final cut versions (review page) ──
const cutsOf = id => (S.data.cuts || []).filter(c => c.video_id === id).sort((a, b) => b.version - a.version);
const canAddCut = v => can.editVideo(S.me) || v.editor_id === S.me.id;
const fpsSel = (val = 25) => `<select class="input sm" name="fps" title="fps">${FPS.map(f => `<option value="${f}" ${+val === f ? 'selected' : ''}>${f} fps</option>`).join('')}</select>`;
const cutInputs = () => `<input class="input sm" name="cut_url" type="url" dir="ltr" placeholder="${t('cutUrlPh')}">${fpsSel()}
  ${mode === 'demo' ? `<label class="btn sm file-btn">📁 ${t('uploadVideo')}<input type="file" name="cut_file" accept="video/*" data-act-change="file-picked" hidden></label><span class="file-name small muted"></span>` : ''}`;
function cutsBlock(v) {
  const cs = cutsOf(v.id);
  if (!cs.length && !canAddCut(v)) return '';
  return `<div class="sec-t first">🎬 ${t('finalCut')} <span class="muted">${cs.length || ''}</span></div>
    <div class="refs-list">${cs.map(c => `<div class="ref-item k-fio"><span class="ref-ic">▶</span><div class="grow"><b>V${c.version}${c.note ? ' · ' + esc(c.note.slice(0, 40)) : ''}</b><small>${esc(pname(c.created_by))} · ${fmtDateTime(c.created_at)} · ${c.fps} fps</small></div>
      <a class="btn sm primary" href="review.html?cut=${c.id}">${t('reviewOpen')}</a></div>`).join('') || `<div class="muted small">${t('noCuts')}</div>`}</div>
    ${canAddCut(v) ? `<form class="ref-add" data-form="add-cut" data-id="${v.id}">${cutInputs()}<input class="input sm" name="cut_note" placeholder="${t('cutNotePh')}"><button class="btn sm primary">${t('add')}</button></form>` : ''}`;
}
async function saveCut(videoId, f) {
  const url = (f.get('cut_url') || '').trim(), file = f.get('cut_file');
  if (!url && !(file && file.size)) return null;
  if (url && !/^https?:\/\//i.test(url)) throw new Error(t('badUrl'));
  return api.addCut({ video_id: videoId, url, fps: f.get('fps'), note: (f.get('cut_note') || f.get('note') || '').trim() }, file && file.size ? file : null);
}
function refsBlock(v) {
  const rs = refsOf(v.id), m = S.me;
  return `<div class="refs-list">${rs.map(r => { const [k, i, name] = refKind(r); return `<div class="ref-item k-${k}">
      <span class="ref-ic">${i}</span><div class="grow"><b>${esc(r.label || name)}</b><small>${r.kind === 'link' ? esc(r.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)) : t('refFile')} · ${esc(pname(r.created_by))}</small></div>
      <button type="button" class="btn sm" data-act="open-ref" data-id="${r.id}">${r.kind === 'file' ? '▶ ' + t('play') : t('open')}</button>
      ${r.created_by === m.id || can.anyMove(m) ? `<button type="button" class="btn sm danger" data-act="del-ref" data-id="${r.id}" aria-label="${t('delete')}">✕</button>` : ''}
    </div>`; }).join('') || `<div class="muted small">${t('noRefs')}</div>`}</div>
    <div id="ref-player"></div>
    <form class="ref-add" data-form="add-ref" data-id="${v.id}">${refInputs()}<button class="btn sm primary">${t('add')}</button></form>`;
}
const refInputs = () => `<input class="input sm" name="ref_url" type="url" dir="ltr" placeholder="${t('refUrlPh')}">
  <input class="input sm" name="ref_label" placeholder="${t('refLabel')}">
  <label class="btn sm file-btn">📁 ${t('uploadVideo')}<input type="file" name="ref_file" accept="video/*,image/*,audio/*,.pdf" data-act-change="file-picked" hidden></label>
  <span class="file-name small muted"></span>`;
async function saveRefs(videoId, f) {
  const url = (f.get('ref_url') || '').trim(), label = (f.get('ref_label') || '').trim(), file = f.get('ref_file');
  if (file && file.size) {
    if (file.size > MAX_FILE) throw new Error(t('fileTooBig'));
    toast(t('uploading'));
    await api.uploadRef(videoId, file, label);
  }
  if (url) await api.addRefLink(videoId, /^https?:\/\//i.test(url) ? url : 'https://' + url, file && file.size ? '' : label);
  return !!(url || (file && file.size));
}

function readOnly(v, withLinks) {
  const row = (k, val) => val ? `<div class="ro"><span>${t(k)}</span><div>${val}</div></div>` : '';
  return `<div class="ro-grid">
    ${row('client', esc(clientName(v.client_id)))}${row('format', esc(v.format))}${row('editStyle', esc(v.edit_style))}
    ${row('editor', who(v.editor_id))}${row('filmmaker', v.filmmaker_id ? who(v.filmmaker_id) : '')}${row('smm', v.smm_id ? who(v.smm_id) : '')}
    ${row('filmDate', fmtDate(v.film_date))}${row('editDeadline', fmtDate(v.edit_deadline))}${row('postDate', fmtDate(v.post_date))}
    ${withLinks ? row('rawFootage', linkOut(v.raw_footage)) + row('contentUrl', linkOut(v.content_url)) : ''}
    </div>${v.brief ? `<div class="ro"><span>${t('brief')}</span><div class="pre">${esc(v.brief)}</div></div>` : ''}`;
}

function nextHolderName(v, to) {
  const h = holder({ ...v, status: to }); if (!h) return '';
  return h.id ? who(h.id) : `<span class="chip">${t('role_' + h.role)}</span>`;
}
function openMove(id, to, label) {
  const v = S.data.videos.find(x => x.id === id);
  const changes = to === 'editor_revision';
  const logIt = to === 'internal_review' && v.editor_id === S.me.id && !S.data.work.some(w => w.video_id === v.id && w.person_id === S.me.id);
  openModal(`<form class="stack" data-form="move" data-id="${id}" data-to="${to}">${mh(`${t(label)}`)}
    <div class="move-line">${stChip(v.status)} <span class="muted">${getLang() === 'ar' ? '←' : '→'}</span> ${stChip(to)}</div>
    <p class="muted" style="margin:0"><b style="color:var(--paper)">${esc(v.title)}</b>${nextHolderName(v, to) ? ` · ${t('handTo')}: ${nextHolderName(v, to)}` : ''}</p>
    ${to === 'internal_review' && canAddCut(v) ? `<div class="field earn-box"><span>🎬 ${t('finalCut')} (${t('cutHint')})</span><div class="ref-add">${cutInputs()}</div></div>` : ''}
    ${to === 'internal_review' || to === 'client_review' ? fieldLink(v) : ''}
    ${to !== 'posted' ? `<label class="field"><span>⏱ ${t('nextDeadline')}</span><input class="input" type="date" name="deadline" value="${v[PLANNED[to]] || ''}"></label>` : ''}
    <label class="field"><span>${changes ? t('changesNote') : t('noteOptional')}</span><textarea class="input" name="note" ${changes ? 'required' : ''}></textarea></label>
    ${to !== 'posted' ? `<div class="field"><span>📎 ${t('addRefs')}</span><div class="ref-add">${refInputs()}</div></div>` : ''}
    ${logIt ? `<div class="earn-box"><label class="check"><input type="checkbox" name="log" checked data-act-change="log-toggle"> ${t('logEarning')}</label>
      <div class="grid2"><label class="field"><span>${t('price')} (${t('currency')})</span><input class="input" type="number" min="0" step="100" name="price" dir="ltr" required></label>
      <label class="field"><span>${t('date')}</span><input class="input" type="date" name="done_on" value="${todayIso()}"></label></div></div>` : ''}
    <div class="modal-f"><button type="button" class="btn ghost" data-act="close">${t('cancel')}</button><button class="btn ${changes ? 'warn' : 'primary'}">${t('send')}</button></div></form>`);
}
const fieldLink = v => `<label class="field"><span>${ic('link', 13)} ${t('contentUrl')}</span><input class="input" name="content_url" dir="ltr" value="${esc(v.content_url)}" placeholder="f.io/…"></label>`;

async function openRef(id) {
  const r = S.data.refs.find(x => x.id === id); if (!r) return;
  try {
    const url = await api.refUrl(r);
    const player = document.getElementById('ref-player');
    if (r.kind === 'file' && player && (/^video\//.test(r.mime || '') || /\.(mp4|mov|webm|m4v)$/i.test(r.path))) {
      player.innerHTML = `<video src="${esc(url)}" controls autoplay playsinline></video>`; player.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else window.open(url, '_blank', 'noopener');
  } catch (e) { fail(e); }
}

// ───────────────────────── Drag & drop on the board ─────────────────────────
let dragId = null;
document.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-drag]'); if (!c) return; dragId = c.dataset.drag; e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); });
document.addEventListener('dragend', e => { e.target.closest?.('[data-drag]')?.classList.remove('dragging'); document.querySelectorAll('.col.over,.col.no').forEach(c => c.classList.remove('over', 'no')); dragId = null; });
document.addEventListener('dragover', e => {
  const col = e.target.closest?.('[data-drop]'); if (!col || !dragId) return;
  const v = S.data.videos.find(x => x.id === dragId); const ok = v.status !== col.dataset.drop && canMove(S.me, v, col.dataset.drop);
  document.querySelectorAll('.col.over,.col.no').forEach(c => c !== col && c.classList.remove('over', 'no'));
  col.classList.toggle('over', ok); col.classList.toggle('no', !ok && v.status !== col.dataset.drop);
  if (ok) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
});
document.addEventListener('drop', e => {
  const col = e.target.closest?.('[data-drop]'); if (!col || !dragId) return; e.preventDefault();
  const v = S.data.videos.find(x => x.id === dragId), to = col.dataset.drop;
  const label = (NEXT[v.status] || []).find(([s]) => s === to)?.[1] || 'act_moveTo';
  col.classList.remove('over'); openMove(v.id, to, label);
});

// ───────────────────────── Tool ─────────────────────────
start({
  id: 'manage', title: 'toolManage',
  async load() { try { X.notes = await api.notes(); } catch { X.notes = []; } },
  tabs: m => [
    { id: 'mine', icon: 'home', label: 'myTasks', count: S.data.videos.filter(v => isMine(m, v)).length },
    { id: 'board', icon: 'board', label: 'm_board' },
    { id: 'table', icon: 'table', label: 'm_table' },
    { id: 'revisions', icon: 'pencil', label: 'm_revisions', count: S.data.videos.filter(v => v.status === 'editor_revision').length },
    { id: 'calendar', icon: 'calendar', label: 'm_calendar' },
    { id: 'all', icon: 'list', label: 'm_all' },
    { id: 'dashboard', icon: 'dash', label: 'm_dashboard' },
  ],
  render: tab => VIEWS[tab](),
  afterRefresh() {
    const q = new URLSearchParams(location.search).get('v');
    if (q) { history.replaceState(null, '', location.pathname + location.hash); if (S.data.videos.some(v => v.id === q)) return openVideo(q); }
    if (openId && document.querySelector(`.overlay:not(.out) .modal[data-video="${openId}"]`)) openVideo(openId); },
  onClick(a, el) {
    const id = el.dataset.id;
    switch (a) {
      case 'new-video': return openNew();
      case 'open-video': return openVideo(id);
      case 'move': return openMove(id, el.dataset.to, el.dataset.label);
      case 'del-video': if (confirm(t('confirmDelete'))) { closeModal(); run(() => api.deleteVideo(id), t('deleted')); } return;
      case 'toggle-group': X.collapsed[el.dataset.s] = !X.collapsed[el.dataset.s]; return render();
      case 'sort': X.sort = { k: el.dataset.k, dir: X.sort.k === el.dataset.k ? -X.sort.dir : 1 }; return render();
      case 'month': { const d = +el.dataset.d; if (!d) X.month = todayIso().slice(0, 7); else { const [y, m] = X.month.split('-').map(Number); const n = new Date(y, m - 1 + d, 1); X.month = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`; } return render(); }
      case 'open-ref': return openRef(id);
      case 'del-ref': { const r = S.data.refs.find(x => x.id === id); if (confirm(t('confirmDelete'))) run(() => api.deleteRef(r), t('deleted')); return; }
      case 'flow': S.filters.status = S.filters.status === el.dataset.s ? '' : el.dataset.s; return render();
      case 'progress': return openProgress(id);
      case 'prog-set': { const r = el.form.edit_progress; r.value = el.dataset.n; el.form.querySelector('.pval').textContent = r.value + '%'; return; }
      case 'filter-editor': S.filters.editor = id; location.hash = 'board'; return;
    }
  },
  onInput(el) { if (el.dataset.actChange === 'prog-range') el.form.querySelector('.pval').textContent = el.value + '%'; },
  onChange(a, el) {
    if (a === 'move-any' && el.value) openMove(el.dataset.id, el.value, 'act_moveTo');
    if (a === 'file-picked') { const n = el.closest('form, .ref-add').querySelector('.file-name'); const f = el.files[0]; if (n) n.textContent = f ? f.name + (f.size > MAX_FILE ? ' ⚠ ' + t('fileTooBig') : '') : ''; }
    if (a === 'log-toggle') el.form.price.required = el.checked;
    if (a === 'prog-range') el.form.querySelector('.pval').textContent = el.value + '%';
  },
  async onSubmit(kind, form, f) {
    const id = form.dataset.id;
    if (kind === 'new-video') { if (await run(async () => { const row = await api.createVideo(readFields(f), f.get('status')); await saveRefs(row.id, f); }, t('saved'))) closeModal(); }
    if (kind === 'edit-video') { if (await run(() => api.updateVideo(id, readFields(f)), t('saved'))) openVideo(id); }
    if (kind === 'add-cut') { try { const c = await saveCut(id, f); if (c) { toast(t('saved')); await refresh(); openVideo(id); } } catch (e) { fail(e); } }
    if (kind === 'add-ref') { try { if (await saveRefs(id, f)) { toast(t('saved')); await refresh(); openVideo(id); } } catch (e) { fail(e); } }
    if (kind === 'progress') {
      const pct = +f.get('edit_progress'), note = f.get('progress_note').trim();
      if (await run(() => api.saveProgress(id, { edit_started_on: f.get('edit_started_on'), edit_progress: pct, progress_note: note, log: `✂️ ${pct}%${note ? ' — ' + note : ''}` }), t('saved'))) {
        if (openId === id) openVideo(id); else closeModal();
      }
    }
    if (kind === 'comment') { if (await run(() => api.comment(id, f.get('note').trim(), S.me.id))) openVideo(id); }
    if (kind === 'move') {
      const v = S.data.videos.find(x => x.id === id), to = form.dataset.to;
      const ok = await run(async () => {
        if (f.has('content_url') && f.get('content_url').trim() !== (v.content_url || '')) await api.updateVideo(id, { content_url: f.get('content_url').trim() });
        await saveRefs(id, f);
        if (to === 'internal_review') await saveCut(id, f);
        await api.moveVideo(id, to, f.get('note').trim(), f.get('deadline') || null);
        if (to === 'internal_review' && v.editor_id === S.me.id && (v.edit_progress || 0) < 100) await api.saveProgress(id, { edit_started_on: v.edit_started_on || todayIso(), edit_progress: 100, progress_note: v.progress_note || '' });
        if (f.get('log') && +f.get('price') > 0) await api.saveWork({ person_id: S.me.id, video_id: id, client_id: v.client_id, title: v.title, price: +f.get('price'), done_on: f.get('done_on') || todayIso() });
      }, t('saved'));
      if (ok) { closeModal(); openId = null; }
    }
  },
});
