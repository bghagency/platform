// Tool 3 — Final-cut review, Frame.io style: play the original, comment on an exact frame, download it.
import { start, S, t, esc, ic, avatar, who, run, api, toast, fail, pname, clientName, render } from './core.js';
import { fmtDateTime } from './i18n.js';
import { STATUS_COLORS, can } from './perms.js';
import { tc, frameOf, frameStart, FPS, isDrive } from './media.js';

const X = S.extra;
const params = new URLSearchParams(location.search);
X.cutId = params.get('cut');
const startAt = params.has('t') ? +params.get('t') : null;
X.comments ??= [];
X.showResolved ??= true;

// The <video> element lives outside the page re-renders, so playback never stops when data refreshes.
const vid = document.createElement('video');
vid.playsInline = true; vid.preload = 'metadata'; vid.className = 'rv-video';
let srcFor = null, src = null, seekedStart = false;

const cut = () => S.data.cuts?.find(c => c.id === X.cutId);
const videoOf = c => S.data.videos.find(v => v.id === c.video_id);
const stChip = s => `<span class="st" style="--c:${STATUS_COLORS[s]}"><i></i>${t('st_' + s)}</span>`;
const fps = () => +(cut()?.fps || 25);
const canResolve = v => can.editVideo(S.me) || v.editor_id === S.me.id;

function listView() {
  const cuts = S.data.cuts || [];
  const byVideo = [...new Set(cuts.map(c => c.video_id))].map(id => [S.data.videos.find(v => v.id === id), cuts.filter(c => c.video_id === id)]).filter(([v]) => v);
  return `<div class="head"><div><p class="kicker">${t('toolReview')}</p><h2>${t('reviewTitle')}</h2><p class="sub">${t('reviewSub')}</p></div></div>
    ${byVideo.length ? `<div class="task-grid">${byVideo.map(([v, cs], i) => `<article class="task" style="--c:${STATUS_COLORS[v.status]};--i:${i}">
      <div class="task-top">${stChip(v.status)}</div>
      <a class="task-t" href="review.html?cut=${cs[0].id}">${esc(v.title)}</a>
      <div class="meta">${v.client_id ? `<span>${esc(clientName(v.client_id))}</span>` : ''}<span class="spacer"></span>${who(v.editor_id)}</div>
      <div class="refs-row">${cs.map(c => `<a class="ref-chip k-fio" href="review.html?cut=${c.id}"><span>▶</span>V${c.version}</a>`).join('')}</div>
    </article>`).join('')}</div>` : `<div class="empty big">${t('noCuts')}</div>`}`;
}

function playerView(c) {
  const v = videoOf(c); if (!v) return `<div class="empty big">${t('empty')}</div>`;
  const versions = (S.data.cuts || []).filter(x => x.video_id === c.video_id).sort((a, b) => a.version - b.version);
  const open = X.comments.filter(x => !x.resolved).length;
  const list = X.comments.filter(x => X.showResolved || !x.resolved);
  return `<div class="rv-head">
      <a class="xbtn" href="manage.html?v=${v.id}#mine" title="${t('back')}">${ic('chev', 16)}</a>
      <div class="grow"><p class="kicker">${t('toolReview')} · ${esc(clientName(v.client_id))}</p><h2 class="rv-t">${esc(v.title)}</h2></div>
      <div class="rv-vers" role="group" aria-label="${t('versions')}">${versions.map(x => `<a class="${x.id === c.id ? 'on' : ''}" href="review.html?cut=${x.id}">V${x.version}</a>`).join('')}</div>
      <a class="btn" id="rv-dl" href="#" target="_blank" rel="noopener" download>⇩ ${t('downloadOriginal')}</a>
    </div>
    <div class="rv">
      <section class="rv-player">
        <div class="rv-stage" id="vslot">${vid.readyState ? '' : `<div class="rv-msg" id="rv-msg">${t('loadingVideo')}</div>`}</div>
        <div class="rv-track" id="rv-track" dir="ltr" role="slider" aria-label="${t('timeline')}" tabindex="0">
          <div class="rv-fill" id="rv-fill"></div>
          ${X.comments.map(x => `<button class="rv-mark ${x.resolved ? 'ok' : ''}" data-act="seek" data-t="${x.at_sec}" data-pct="${x.at_sec}" title="${tc(x.at_sec, fps())} · ${esc(x.body.slice(0, 60))}"></button>`).join('')}
          <div class="rv-head-line" id="rv-line"></div>
        </div>
        <div class="rv-ctl" dir="ltr">
          <button class="rv-b" data-act="frame" data-d="-1" title="${t('prevFrame')} (←)">⏮</button>
          <button class="rv-b play" data-act="play" id="rv-play" title="${t('play')} (Space)">▶</button>
          <button class="rv-b" data-act="frame" data-d="1" title="${t('nextFrame')} (→)">⏭</button>
          <span class="rv-tc" dir="ltr"><b id="rv-now">${tc(0, fps())}</b> / <span id="rv-dur">--:--:--:--</span></span>
          <span class="chip" dir="ltr">${c.fps} fps</span>
          <span class="spacer"></span>
          <button class="rv-b" data-act="fs" title="${t('fullscreen')}">⛶</button>
        </div>
        <form class="rv-add" data-form="cut-comment">
          <label class="rv-at" dir="ltr">💬 <b id="rv-at">${tc(0, fps())}</b></label>
          <textarea class="input" name="body" required rows="2" placeholder="${t('commentHere')}" data-act-change="pause-on-type"></textarea>
          <input type="hidden" name="at_sec" value="0">
          <button class="btn primary">${t('send')}</button>
        </form>
        ${c.note ? `<p class="small muted">📝 ${esc(c.note)} · ${esc(pname(c.created_by))}</p>` : ''}
      </section>
      <aside class="rv-side">
        <div class="rv-side-h"><b>${t('comments')}</b><span class="count">${open}</span><span class="spacer"></span>
          <label class="check small"><input type="checkbox" data-act-change="show-resolved" ${X.showResolved ? 'checked' : ''}> ${t('showResolved')}</label></div>
        <div class="rv-list">${list.map((x, i) => `<div class="rv-c ${x.resolved ? 'ok' : ''}" style="--i:${i}">
            <button class="rv-c-tc" data-act="seek" data-t="${x.at_sec}" dir="ltr">${tc(x.at_sec, fps())}</button>
            <div class="grow"><div class="rv-c-who">${avatar(x.created_by)}<b>${esc(pname(x.created_by))}</b><small class="muted">${fmtDateTime(x.created_at)}</small></div>
              <p>${esc(x.body)}</p>
              <div class="row">${canResolve(v) ? `<label class="check small"><input type="checkbox" data-act-change="resolve" data-id="${x.id}" ${x.resolved ? 'checked' : ''}> ${t('done')}</label>` : x.resolved ? `<span class="tiny">✓ ${t('done')}</span>` : ''}
              ${x.created_by === S.me.id || can.anyMove(S.me) ? `<button class="linkbtn small" data-act="del-comment" data-id="${x.id}">${t('delete')}</button>` : ''}</div></div>
          </div>`).join('') || `<div class="empty">${t('noComments')}</div>`}</div>
      </aside>
    </div>`;
}

// ── player wiring ──
const $ = id => document.getElementById(id);
function paintTime() {
  const d = vid.duration || 0, cur = vid.currentTime || 0, f = fps();
  if ($('rv-now')) $('rv-now').textContent = tc(cur, f);
  if ($('rv-fill')) $('rv-fill').style.transform = `scaleX(${d ? cur / d : 0})`;
  if ($('rv-line')) $('rv-line').style.insetInlineStart = (d ? cur / d * 100 : 0) + '%';
  const ta = document.querySelector('[data-form=cut-comment] textarea');
  if (ta && document.activeElement !== ta && !ta.value) { $('rv-at').textContent = tc(cur, f); ta.form.at_sec.value = cur.toFixed(3); }
}
function placeMarks() {
  const d = vid.duration; if (!d) return;
  document.querySelectorAll('.rv-mark').forEach(m => { m.style.insetInlineStart = (+m.dataset.pct / d * 100) + '%'; });
  if ($('rv-dur')) $('rv-dur').textContent = tc(d, fps());
}
let raf = 0;
const loop = () => { paintTime(); if (!vid.paused) raf = requestAnimationFrame(loop); };
vid.addEventListener('play', () => { if ($('rv-play')) $('rv-play').textContent = '❚❚'; cancelAnimationFrame(raf); loop(); });
vid.addEventListener('pause', () => { if ($('rv-play')) $('rv-play').textContent = '▶'; paintTime(); });
vid.addEventListener('seeked', paintTime);
vid.addEventListener('loadedmetadata', () => {
  $('rv-msg')?.remove(); placeMarks(); paintTime();
  if (startAt != null && !seekedStart) { seekedStart = true; vid.currentTime = startAt; }
});
vid.addEventListener('error', () => { const m = $('rv-msg'); if (m) m.innerHTML = t('videoError'); });
vid.addEventListener('click', () => (vid.paused ? vid.play() : vid.pause()));

async function attach() {
  const slot = $('vslot'), c = cut(); if (!slot || !c) return;
  slot.append(vid);   // same task as the re-render, so playback is not interrupted
  if (srcFor !== c.id) {
    srcFor = c.id;
    try {
      src = await api.cutSrc(c);
      vid.src = src.play;
      if (!isDrive(c.url) && !c.url.startsWith('idb:')) vid.removeAttribute('crossorigin');
    } catch (e) { fail(e); }
  }
  if (src && $('rv-dl')) $('rv-dl').href = src.download;
  placeMarks(); paintTime();
}
function seekTrack(e) {
  const tr = $('rv-track'), r = tr.getBoundingClientRect(), rtl = getComputedStyle(tr).direction === 'rtl';
  const x = Math.min(1, Math.max(0, ((rtl ? r.right - e.clientX : e.clientX - r.left)) / r.width));
  if (vid.duration) vid.currentTime = x * vid.duration;
}
let dragging = false;
document.addEventListener('pointerdown', e => { if (e.target.closest('#rv-track') && !e.target.closest('.rv-mark')) { dragging = true; seekTrack(e); } });
document.addEventListener('pointermove', e => { if (dragging) seekTrack(e); });
document.addEventListener('pointerup', () => { dragging = false; });
document.addEventListener('keydown', e => {
  if (!X.cutId || e.target.closest('input,textarea,select')) return;
  if (e.key === ' ') { e.preventDefault(); vid.paused ? vid.play() : vid.pause(); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? Math.round(fps()) : 1)); }
});
function step(d) { vid.pause(); const f = fps(); vid.currentTime = Math.max(0, frameStart(frameOf(vid.currentTime, f) + d, f)); }

start({
  id: 'review', title: 'toolReview',
  async load() { if (X.cutId) { try { X.comments = await api.cutComments(X.cutId); } catch { X.comments = []; } } },
  render: () => { const c = X.cutId && cut(); return c ? playerView(c) : listView(); },
  afterRender: attach,
  onClick(a, el) {
    switch (a) {
      case 'play': return vid.paused ? vid.play() : vid.pause();
      case 'frame': return step(+el.dataset.d);
      case 'seek': vid.pause(); vid.currentTime = frameStart(frameOf(+el.dataset.t, fps()), fps()); return;
      case 'fs': { const st = $('vslot'); return (document.fullscreenElement ? document.exitFullscreen() : (st.requestFullscreen?.() || vid.webkitEnterFullscreen?.())); }
      case 'del-comment': if (confirm(t('confirmDelete'))) run(() => api.deleteCutComment(el.dataset.id), t('deleted')); return;
    }
  },
  onChange(a, el) {
    if (a === 'resolve') run(() => api.resolveCutComment(el.dataset.id, el.checked));
    if (a === 'show-resolved') { X.showResolved = el.checked; render(); }
  },
  onInput(el) {
    // Typing a comment pins it to the frame on screen now.
    if (el.dataset.actChange === 'pause-on-type' && !vid.paused) vid.pause();
  },
  async onSubmit(kind, form, f) {
    if (kind !== 'cut-comment') return;
    const c = cut(), body = f.get('body').trim(); if (!body) return;
    const at = +f.get('at_sec') || 0;
    if (await run(() => api.addCutComment({ cut_id: c.id, video_id: c.video_id, at_sec: at, body }), t('saved'))) {
      const ta = document.querySelector('[data-form=cut-comment] textarea'); if (ta) { ta.value = ''; ta.blur(); } paintTime();
    }
  },
});
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-form=cut-comment] textarea')) vid.pause(); });
