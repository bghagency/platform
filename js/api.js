// Data layer. Cloud mode = Supabase (shared database, real login).
// Demo mode = the same API on localStorage, for local testing without any account.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { canMove, can, REQUESTABLE } from './perms.js';
import { playUrl, downloadUrl } from './media.js';

export const mode = SUPABASE_URL && SUPABASE_ANON_KEY ? 'cloud' : 'demo';
function check({ data, error }) { if (error) throw error; return data; }
const PROGRESS_FIELDS = ['edit_started_on', 'edit_progress', 'progress_note'];
const VIDEO_FIELDS = ['title', 'client_id', 'smm_id', 'filmmaker_id', 'editor_id', 'raw_footage', 'content_url', 'format', 'edit_style', 'brief', 'film_date', 'edit_deadline', 'post_date'];
export const MAX_FILE = 50 * 1024 * 1024; // Supabase free plan: 50 MB per file
const safeName = n => n.normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-80);
const pick = (o, keys) => Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k] === '' && /(_id|_date|_on|deadline)$/.test(k) ? null : o[k]]));

// ───────────────────────── Cloud (Supabase) ─────────────────────────
async function cloudApi() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true } });
  const all = (table, order) => sb.from(table).select('*').order(order, { ascending: false }).then(check);
  return {
    async session() { const { data } = await sb.auth.getSession(); return data.session?.user || null; },
    onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => cb(s?.user || null)); },
    async signIn(email, password) { check(await sb.auth.signInWithPassword({ email, password })); },
    async signUp(full_name, email, password, requested_role) { const d = check(await sb.auth.signUp({ email, password, options: { data: { full_name, requested_role } } })); return { needsConfirm: !d.session }; },
    async reset(email) { check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async signOut() { await sb.auth.signOut(); },
    async me(uid) { return check(await sb.from('profiles').select('*').eq('id', uid).maybeSingle()); },
    async load() {
      const [profiles, clients, videos, work, payments, refs, cuts] = await Promise.all([
        all('profiles', 'created_at'), all('clients', 'created_at'), all('videos', 'updated_at'), all('work_items', 'done_on'), all('payments', 'paid_on'), all('video_refs', 'created_at'),
        sb.from('cuts').select('*').order('version', { ascending: false }).then(r => r.error ? [] : r.data)]);
      return { profiles, clients, videos, work, payments, refs, cuts };
    },
    async events(videoId) { return check(await sb.from('video_events').select('*').eq('video_id', videoId).order('created_at', { ascending: false })); },
    async notes() { return check(await sb.from('video_events').select('video_id,actor_id,note,to_status,created_at').neq('note', '').order('created_at', { ascending: false }).limit(2000)); },
    async saveProfile(id, patch) { check(await sb.from('profiles').update(patch).eq('id', id)); },
    async deleteProfile(id) { check(await sb.from('profiles').delete().eq('id', id)); },
    async saveClient(c) { c.id ? check(await sb.from('clients').update({ name: c.name }).eq('id', c.id)) : check(await sb.from('clients').insert({ name: c.name })); },
    async deleteClient(id) { check(await sb.from('clients').delete().eq('id', id)); },
    async createVideo(v, status) {
      const row = check(await sb.from('videos').insert({ ...pick(v, VIDEO_FIELDS), status }).select().single());
      await sb.from('video_events').insert({ video_id: row.id, actor_id: row.created_by, note: '' });
      return row;
    },
    async updateVideo(id, patch) { check(await sb.from('videos').update(pick(patch, VIDEO_FIELDS)).eq('id', id)); },
    async deleteVideo(id) { check(await sb.from('videos').delete().eq('id', id)); },
    async moveVideo(id, to, note, deadline) { check(await sb.rpc('move_video', { p_video: id, p_to: to, p_note: note || '', p_deadline: deadline || null })); },
    async addRefLink(video_id, url, label) { check(await sb.from('video_refs').insert({ video_id, kind: 'link', url, label: label || '' })); },
    async uploadRef(video_id, file, label) {
      if (file.size > MAX_FILE) throw new Error('file too big');
      const path = `${video_id}/${crypto.randomUUID()}-${safeName(file.name)}`;
      check(await sb.storage.from('refs').upload(path, file, { contentType: file.type || 'application/octet-stream' }));
      const { error } = await sb.from('video_refs').insert({ video_id, kind: 'file', path, label: label || file.name, mime: file.type || '' });
      if (error) { await sb.storage.from('refs').remove([path]); throw error; }
    },
    async deleteRef(ref) {
      check(await sb.from('video_refs').delete().eq('id', ref.id));
      if (ref.kind === 'file') await sb.storage.from('refs').remove([ref.path]);
    },
    async refUrl(ref) {
      if (ref.kind === 'link') return ref.url;
      const d = check(await sb.storage.from('refs').createSignedUrl(ref.path, 3600));
      return d.signedUrl;
    },
    async saveProgress(id, p) {
      const row = { ...pick(p, PROGRESS_FIELDS), edit_progress: Math.max(0, Math.min(100, +p.edit_progress || 0)), progress_at: new Date().toISOString() };
      check(await sb.from('videos').update(row).eq('id', id));
      if (p.log) await sb.from('video_events').insert({ video_id: id, note: p.log });
    },
    async addCut(c) { return check(await sb.from('cuts').insert({ video_id: c.video_id, url: c.url, fps: +c.fps || 25, note: c.note || '' }).select().single()); },
    async deleteCut(id) { check(await sb.from('cuts').delete().eq('id', id)); },
    async cutSrc(cut) { return { play: playUrl(cut.url), download: downloadUrl(cut.url) }; },
    async cutComments(cut_id) { return check(await sb.from('cut_comments').select('*').eq('cut_id', cut_id).order('at_sec')); },
    async addCutComment(c) { check(await sb.from('cut_comments').insert({ cut_id: c.cut_id, video_id: c.video_id, at_sec: c.at_sec, body: c.body })); },
    async resolveCutComment(id, resolved) { check(await sb.from('cut_comments').update({ resolved }).eq('id', id)); },
    async deleteCutComment(id) { check(await sb.from('cut_comments').delete().eq('id', id)); },
    async notifications() { return check(await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(60)); },
    async markRead(ids) { if (ids.length) check(await sb.from('notifications').update({ read: true }).in('id', ids)); },
    async comment(videoId, note, actor) { check(await sb.from('video_events').insert({ video_id: videoId, actor_id: actor, note })); },
    async saveWork(w) {
      const row = { person_id: w.person_id, client_id: w.client_id || null, video_id: w.video_id || null, title: w.title, price: w.price, done_on: w.done_on };
      if ('approved' in w) row.approved = w.approved;
      w.id ? check(await sb.from('work_items').update(row).eq('id', w.id)) : check(await sb.from('work_items').insert(row));
    },
    async deleteWork(id) { check(await sb.from('work_items').delete().eq('id', id)); },
    async addPayment(p) { check(await sb.from('payments').insert(p)); },
    async deletePayment(id) { check(await sb.from('payments').delete().eq('id', id)); },
    subscribe(cb) { sb.channel('bgh-all').on('postgres_changes', { event: '*', schema: 'public' }, () => cb()).subscribe(); },
  };
}

// ───────────────────────── Demo (localStorage) ─────────────────────────
const KEY = 'bgh-platform-demo-v4';
// Test password for the seeded demo accounts (demo mode only, never a real account).
const DEMO_PW = 'bgh-demo-2026';
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const uid = () => crypto.randomUUID();
const iso = (days = 0) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
const nowIso = () => new Date().toISOString();

function seed() {
  const P = (id, full_name, role, requested_role = null) => ({ id, full_name, email: full_name.split(' ')[0].toLowerCase() + '@bgh.test', role, requested_role, active: true, created_at: nowIso() });
  const profiles = [
    P('u-admin', 'Aymen Boughaba', 'admin'), P('u-ceo', 'Mohamed', 'ceo'), P('u-manager', 'Sara', 'manager'),
    P('u-smm', 'Lina', 'smm'), P('u-film', 'Yacine', 'filmmaker'), P('u-editor', 'Imad Souain', 'editor'),
    P('u-editor2', 'Walid', 'editor'), P('u-new', 'Rayan Belkacem', 'pending', 'editor'),
  ];
  const clients = [['c1', 'Tenpo'], ['c2', 'Résidence La Brise'], ['c3', 'Dr. Smile'], ['c4', 'Close CRM']].map(([id, name]) => ({ id, name, created_at: nowIso() }));
  const V = (title, client_id, status, editor_id, x = {}) => ({
    id: uid(), title, client_id, status, smm_id: 'u-smm', filmmaker_id: 'u-film', editor_id,
    raw_footage: 'https://drive.google.com/drive/folders/demo', content_url: ['editing', 'to_film', 'ready_to_edit'].includes(status) ? '' : 'https://f.io/demo',
    format: 'Reel 9:16', edit_style: 'Talking head + MG', brief: '', film_date: iso(-6), edit_deadline: iso(2), post_date: iso(5), revisions: 0,
    created_by: 'u-smm', created_at: nowIso(), updated_at: nowIso(), ...x,
  });
  const videos = [
    V('Reel promo Ramadan', 'c1', 'to_film', 'u-editor', { film_date: iso(1), edit_deadline: iso(4), post_date: iso(7), raw_footage: '' }),
    V('Visite appartement F4', 'c2', 'to_film', 'u-editor2', { film_date: iso(-1), raw_footage: '' }),
    V('Témoignage patient', 'c3', 'ready_to_edit', 'u-editor', { edit_deadline: iso(3), raw_footage: 'https://www.swisstransfer.com/d/demo' }),
    V('Tutoriel gérant', 'c1', 'editing', 'u-editor2', { edit_deadline: iso(-2) }),
    V('Golden angle - Close CRM', 'c4', 'editing', 'u-editor', { edit_deadline: iso(1), format: 'YouTube 16:9' }),
    V('Avant / après blanchiment', 'c3', 'internal_review', 'u-editor', { edit_deadline: iso(0) }),
    V('Drone résidence', 'c2', 'editor_revision', 'u-editor2', { revisions: 1, edit_deadline: iso(1) }),
    V('Who looks after my child?', 'c4', 'client_review', 'u-editor', { post_date: iso(3) }),
    V('Offre fin d’année', 'c1', 'ready_to_post', 'u-editor2', { post_date: iso(1) }),
    V('Instagram history', 'c4', 'posted', 'u-editor', { post_date: iso(-4), edit_deadline: iso(-6) }),
    V('Top 5 bourses', 'c4', 'posted', 'u-editor', { post_date: iso(-9), edit_deadline: iso(-11) }),
  ];
  const events = videos.map(v => ({ id: uid(), video_id: v.id, actor_id: 'u-smm', from_status: null, to_status: null, note: '', created_at: v.created_at }));
  const drone = videos.find(v => v.title === 'Drone résidence');
  events.push({ id: uid(), video_id: drone.id, actor_id: 'u-manager', from_status: 'internal_review', to_status: 'editor_revision', note: 'Musique trop forte au début, et le logo à la fin doit rester 2s.', created_at: nowIso() });
  const W = (person_id, title, client_id, price, done_on, approved = true) => ({ id: uid(), person_id, client_id, video_id: null, title, price, done_on, approved, created_by: person_id, created_at: nowIso() });
  const work = [
    W('u-editor', 'Reel Tenpo #1', 'c1', 5000, iso(-30)), W('u-editor', 'Reel Tenpo #2', 'c1', 5000, iso(-25)),
    W('u-editor', 'Dentist MG reel', 'c3', 8000, iso(-12)), W('u-editor', 'Promo La Brise', 'c2', 7000, iso(-4), false),
    W('u-editor2', 'Tutoriel partie 1', 'c1', 6000, iso(-10)), W('u-film', 'Tournage Dr. Smile', 'c3', 10000, iso(-8)),
  ];
  const payments = [
    { id: uid(), person_id: 'u-editor', amount: 8000, paid_on: iso(-20), note: 'Cash', created_by: 'u-admin', created_at: nowIso() },
    { id: uid(), person_id: 'u-film', amount: 10000, paid_on: iso(-2), note: 'BaridiMob', created_by: 'u-admin', created_at: nowIso() },
  ];
  const film = videos.find(v => v.title === 'Reel promo Ramadan');
  const refs = [
    { id: uid(), video_id: film.id, kind: 'link', url: 'https://www.instagram.com/reel/demo/', label: 'Style de référence', path: '', created_by: 'u-smm', created_at: nowIso() },
    { id: uid(), video_id: film.id, kind: 'link', url: 'https://www.youtube.com/watch?v=demo', label: 'Musique', path: '', created_by: 'u-smm', created_at: nowIso() },
    { id: uid(), video_id: videos.find(v => v.title === 'Tutoriel gérant').id, kind: 'link', url: 'https://drive.google.com/drive/folders/demo', label: 'Logos + charte', path: '', created_by: 'u-manager', created_at: nowIso() },
  ];
  const accounts = profiles.map(p => ({ id: p.id, email: p.email, hash: null })); // null = DEMO_PW
  const tut = videos.find(v => v.title === 'Tutoriel gérant'); Object.assign(tut, { edit_started_on: iso(-3), edit_progress: 60, progress_note: 'Montage fini jusqu’à 2:10, reste les captions et la musique.', progress_at: nowIso() });
  const gold = videos.find(v => v.title.startsWith('Golden')); Object.assign(gold, { edit_started_on: iso(-1), edit_progress: 20, progress_note: 'Dérushage fait, début du montage.', progress_at: nowIso() });
  const notifs = [{ id: uid(), user_id: 'u-editor', video_id: videos.find(v => v.title === 'Témoignage patient').id, kind: 'handoff', from_status: 'to_film', to_status: 'ready_to_edit', actor_id: 'u-film', note: 'Rushes sur le Drive', deadline: iso(3), read: false, created_at: nowIso() }];
  return { profiles, accounts, clients, videos, events, work, payments, refs, notifs, session: null };
}

// Demo files live in IndexedDB (localStorage is too small for video).
function idb(op, key, val) {
  return new Promise((res, rej) => {
    const o = indexedDB.open('bgh-demo-files', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('f');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => {
      const tx = o.result.transaction('f', op === 'get' ? 'readonly' : 'readwrite'); const st = tx.objectStore('f');
      const r = op === 'put' ? st.put(val, key) : op === 'get' ? st.get(key) : st.delete(key);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    };
  });
}

// Same rule as notify_holders() in schema.sql: who must act when a video reaches its status.
function holdersOf(db, v, actor) {
  const ok = p => p.active && p.role !== 'pending' && p.id !== actor;
  const pick1 = (id, role) => db.profiles.filter(p => ok(p) && (id ? p.id === id : p.role === role));
  switch (v.status) {
    case 'to_film': return pick1(v.filmmaker_id, 'filmmaker');
    case 'ready_to_edit': case 'editing': case 'editor_revision': return pick1(v.editor_id, 'editor');
    case 'internal_review': return db.profiles.filter(p => ok(p) && ['ceo', 'manager'].includes(p.role));
    case 'client_review': case 'ready_to_post': return pick1(v.smm_id, 'smm');
    case 'posted': return db.profiles.filter(p => ok(p) && [v.editor_id, v.smm_id].includes(p.id));
  }
  return [];
}
function demoApi() {
  let db = JSON.parse(localStorage.getItem(KEY) || 'null') || seed();
  const listeners = [];
  const commit = () => { localStorage.setItem(KEY, JSON.stringify(db)); setTimeout(() => listeners.forEach(f => f()), 0); };
  const me = () => db.profiles.find(p => p.id === db.session);
  const need = ok => { if (!ok) throw new Error('not allowed'); };
  let authCb = () => {};
  const notify = (v, kind, from, note, deadline) => holdersOf(db, v, db.session).forEach(p => (db.notifs ||= []).push({ id: uid(), user_id: p.id, video_id: v.id, kind, from_status: from, to_status: v.status, actor_id: db.session, note: note || '', deadline: deadline || null, read: false, created_at: nowIso() }));
  window.addEventListener('storage', e => { if (e.key === KEY) { db = JSON.parse(e.newValue) || seed(); listeners.forEach(f => f()); } });
  return {
    demo: true,
    resetDemo() { db = seed(); commit(); location.reload(); },
    async session() { return db.session ? { id: db.session } : null; },
    onAuth(cb) { authCb = cb; },
    async signIn(email, pw) {
      const a = (db.accounts ||= []).find(x => x.email === email.toLowerCase());
      if (!a || (a.hash ? a.hash !== await sha(pw) : pw !== DEMO_PW)) throw new Error('Invalid login credentials');
      db.session = a.id; commit(); authCb({ id: a.id });
    },
    async signUp(full_name, email, pw, requested_role) {
      email = email.toLowerCase(); db.accounts ||= [];
      if (db.accounts.some(a => a.email === email)) throw new Error('User already registered');
      const id = uid(); db.accounts.push({ id, email, hash: await sha(pw) });
      db.profiles.push({ id, full_name, email, role: db.profiles.length ? 'pending' : 'admin', requested_role: REQUESTABLE.includes(requested_role) ? requested_role : null, active: true, created_at: nowIso() });
      db.session = id; commit(); authCb({ id }); return { needsConfirm: false };
    },
    async reset() { throw new Error('demo'); },
    async signOut() { db.session = null; commit(); authCb(null); },
    async me(id) { return db.profiles.find(p => p.id === id) || null; },
    async load() {
      const m = me(); const all = m && can.seeAllMoney(m);
      return {
        profiles: db.profiles, clients: db.clients,
        videos: [...db.videos].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
        work: db.work.filter(w => all || w.person_id === m.id).sort((a, b) => b.done_on.localeCompare(a.done_on)),
        payments: db.payments.filter(p => all || p.person_id === m.id).sort((a, b) => b.paid_on.localeCompare(a.paid_on)),
        refs: [...(db.refs ||= [])].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        cuts: [...(db.cuts ||= [])].sort((a, b) => b.version - a.version),
      };
    },
    async events(videoId) { return db.events.filter(e => e.video_id === videoId).sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async notes() { return db.events.filter(e => e.note).sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async saveProfile(id, patch) {
      const m = me(); need(id === m.id || m.role === 'admin');
      if (('role' in patch || 'active' in patch) && m.role !== 'admin') need(false);
      if (id === m.id && (patch.role && patch.role !== 'admin' || patch.active === false)) throw new Error('you cannot remove your own admin access');
      Object.assign(db.profiles.find(p => p.id === id), patch); commit();
    },
    async deleteProfile(id) { need(me().role === 'admin' && id !== me().id); db.profiles = db.profiles.filter(p => p.id !== id); db.accounts = (db.accounts || []).filter(a => a.id !== id); commit(); },
    async saveClient(c) { need(can.manageClients(me())); if (c.id) db.clients.find(x => x.id === c.id).name = c.name; else db.clients.push({ id: uid(), name: c.name, created_at: nowIso() }); commit(); },
    async deleteClient(id) { need(can.manageClients(me())); db.clients = db.clients.filter(c => c.id !== id); [...db.videos, ...db.work].forEach(v => { if (v.client_id === id) v.client_id = null; }); commit(); },
    async createVideo(v, status) {
      need(can.createVideo(me()) && ['to_film', 'ready_to_edit'].includes(status));
      const row = { id: uid(), raw_footage: '', content_url: '', format: '', edit_style: '', brief: '', revisions: 0, ...pick(v, VIDEO_FIELDS), status, created_by: me().id, created_at: nowIso(), updated_at: nowIso() };
      db.videos.push(row); notify(row, 'new', null, '', null); db.events.push({ id: uid(), video_id: row.id, actor_id: me().id, from_status: null, to_status: null, note: '', created_at: nowIso() });
      commit(); return row;
    },
    async updateVideo(id, patch) {
      const v = db.videos.find(x => x.id === id); const m = me();
      if (can.editVideo(m)) Object.assign(v, pick(patch, VIDEO_FIELDS));
      else { need(can.editLinks(m, v)); Object.assign(v, pick(patch, ['raw_footage', 'content_url'])); }
      v.updated_at = nowIso(); commit();
    },
    async deleteVideo(id) { need(can.deleteVideo(me())); db.videos = db.videos.filter(v => v.id !== id); db.events = db.events.filter(e => e.video_id !== id); commit(); },
    async moveVideo(id, to, note, deadline) {
      const v = db.videos.find(x => x.id === id); need(canMove(me(), v, to));
      db.events.push({ id: uid(), video_id: id, actor_id: me().id, from_status: v.status, to_status: to, note: note || '', deadline: deadline || null, created_at: nowIso() });
      v.step_deadline = deadline || null;
      if (to === 'editor_revision') v.revisions = (v.revisions || 0) + 1;
      const from = v.status; v.status = to; v.updated_at = nowIso();
      if (to === 'editing' && !v.edit_started_on) v.edit_started_on = iso(0);
      if (!(from === 'ready_to_edit' && to === 'editing')) notify(v, to === 'posted' ? 'posted' : 'handoff', from, note, deadline);
      commit();
    },
    async addRefLink(video_id, url, label) { (db.refs ||= []).push({ id: uid(), video_id, kind: 'link', url, label: label || '', path: '', created_by: me().id, created_at: nowIso() }); commit(); },
    async uploadRef(video_id, file, label) {
      if (file.size > MAX_FILE) throw new Error('file too big');
      const id = uid(); await idb('put', id, file);
      (db.refs ||= []).push({ id, video_id, kind: 'file', url: '', path: id, label: label || file.name, mime: file.type || '', created_by: me().id, created_at: nowIso() }); commit();
    },
    async deleteRef(ref) { const m = me(); need(ref.created_by === m.id || can.anyMove(m)); db.refs = db.refs.filter(r => r.id !== ref.id); if (ref.kind === 'file') await idb('delete', ref.path); commit(); },
    async refUrl(ref) { if (ref.kind === 'link') return ref.url; const f = await idb('get', ref.path); if (!f) throw new Error('file missing'); return URL.createObjectURL(f); },
    async saveProgress(id, p) {
      const v = db.videos.find(x => x.id === id); const m = me(); need(can.editVideo(m) || v.editor_id === m.id);
      Object.assign(v, pick(p, PROGRESS_FIELDS), { edit_progress: +p.edit_progress || 0, progress_at: nowIso(), updated_at: nowIso() });
      if (p.log) db.events.push({ id: uid(), video_id: id, actor_id: m.id, from_status: null, to_status: null, note: p.log, created_at: nowIso() });
      commit();
    },
    async addCut(c, file) {
      const m = me(), v = db.videos.find(x => x.id === c.video_id); need(can.editVideo(m) || v.editor_id === m.id);
      let url = c.url;
      if (file) { const fid = uid(); await idb('put', fid, file); url = 'idb:' + fid; }
      const cut = { id: uid(), video_id: c.video_id, version: (db.cuts ||= []).filter(x => x.video_id === c.video_id).reduce((n, x) => Math.max(n, x.version), 0) + 1, url, fps: +c.fps || 25, note: c.note || '', created_by: m.id, created_at: nowIso() };
      db.cuts.push(cut);
      db.profiles.filter(p => p.active && p.id !== m.id && (['ceo', 'manager'].includes(p.role) || p.id === v.smm_id)).forEach(p => (db.notifs ||= []).push({ id: uid(), user_id: p.id, video_id: v.id, cut_id: cut.id, kind: 'cut', actor_id: m.id, note: cut.note, read: false, created_at: nowIso() }));
      commit(); return cut;
    },
    async deleteCut(id) { const m = me(), c = db.cuts.find(x => x.id === id); need(c.created_by === m.id || can.anyMove(m)); db.cuts = db.cuts.filter(x => x.id !== id); db.ccs = (db.ccs || []).filter(x => x.cut_id !== id); commit(); },
    async cutSrc(cut) {
      if (!cut.url.startsWith('idb:')) return { play: playUrl(cut.url), download: downloadUrl(cut.url) };
      const f = await idb('get', cut.url.slice(4)); if (!f) throw new Error('file missing'); const u = URL.createObjectURL(f); return { play: u, download: u };
    },
    async cutComments(cut_id) { return (db.ccs ||= []).filter(x => x.cut_id === cut_id).sort((a, b) => a.at_sec - b.at_sec); },
    async addCutComment(c) {
      const m = me(), v = db.videos.find(x => x.id === c.video_id);
      (db.ccs ||= []).push({ id: uid(), cut_id: c.cut_id, video_id: c.video_id, at_sec: +c.at_sec, body: c.body, resolved: false, created_by: m.id, created_at: nowIso() });
      if (v.editor_id && v.editor_id !== m.id) (db.notifs ||= []).push({ id: uid(), user_id: v.editor_id, video_id: v.id, cut_id: c.cut_id, kind: 'comment', actor_id: m.id, note: c.body, at_sec: +c.at_sec, read: false, created_at: nowIso() });
      commit();
    },
    async resolveCutComment(id, resolved) { db.ccs.find(x => x.id === id).resolved = resolved; commit(); },
    async deleteCutComment(id) { const m = me(), c = db.ccs.find(x => x.id === id); need(c.created_by === m.id || can.anyMove(m)); db.ccs = db.ccs.filter(x => x.id !== id); commit(); },
    async notifications() { return (db.notifs ||= []).filter(n => n.user_id === db.session).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 60); },
    async markRead(ids) { (db.notifs ||= []).forEach(n => { if (ids.includes(n.id) && n.user_id === db.session) n.read = true; }); commit(); },
    async comment(videoId, note) { db.events.push({ id: uid(), video_id: videoId, actor_id: me().id, from_status: null, to_status: null, note, created_at: nowIso() }); commit(); },
    async saveWork(w) {
      const m = me(); const admin = m.role === 'admin';
      const fields = { title: w.title, price: +w.price, done_on: w.done_on, client_id: w.client_id || null, video_id: w.video_id || null };
      if (w.id) {
        const old = db.work.find(x => x.id === w.id); need(admin || (old.person_id === m.id && !old.approved));
        Object.assign(old, fields, admin && 'approved' in w ? { approved: w.approved } : {});
      } else {
        need(admin || w.person_id === m.id);
        db.work.push({ id: uid(), person_id: w.person_id, ...fields, approved: admin ? !!w.approved : false, created_by: m.id, created_at: nowIso() });
      }
      commit();
    },
    async deleteWork(id) { const m = me(); const w = db.work.find(x => x.id === id); need(m.role === 'admin' || (w.person_id === m.id && !w.approved)); db.work = db.work.filter(x => x.id !== id); commit(); },
    async addPayment(p) { need(can.pay(me())); db.payments.push({ id: uid(), ...p, amount: +p.amount, created_by: me().id, created_at: nowIso() }); commit(); },
    async deletePayment(id) { need(can.pay(me())); db.payments = db.payments.filter(p => p.id !== id); commit(); },
    subscribe(cb) { listeners.push(cb); },
  };
}

export const api = mode === 'cloud' ? await cloudApi() : demoApi();
