import { start, S, t, esc, ic, avatar, run, api } from './core.js';
import { ROLES, REQUESTABLE, can } from './perms.js';
import { fmtDateTime } from './i18n.js';

// Sign-up requests: the person chose a job; the CEO accepts (job can be changed) or refuses.
function requests() {
  const all = S.data.profiles.filter(p => p.role === 'pending');
  const open = all.filter(p => p.active), refused = all.filter(p => !p.active);
  const card = (p, i) => `<article class="req ${p.active ? '' : 'refused'}" style="--i:${i}">
    <div class="row nowrap">${avatar(p.id, true)}<div class="grow"><b>${esc(p.full_name)}</b><small class="muted d-block" dir="ltr">${esc(p.email || '')}</small></div>
      <small class="dim">${fmtDateTime(p.created_at)}</small></div>
    <label class="field"><span>${t('asksFor')}</span><select class="input" id="job-${p.id}">${REQUESTABLE.map(r => `<option value="${r}" ${(p.requested_role || 'editor') === r ? 'selected' : ''}>${t('role_' + r)}</option>`).join('')}</select></label>
    <div class="row">${p.active
      ? `<button class="btn primary" data-act="accept" data-id="${p.id}">✓ ${t('accept')}</button><button class="btn danger" data-act="refuse" data-id="${p.id}">✕ ${t('refuse')}</button>`
      : `<span class="chip late">${t('refused')}</span><span class="spacer"></span><button class="btn sm" data-act="accept" data-id="${p.id}">✓ ${t('accept')}</button><button class="btn sm danger" data-act="del-profile" data-id="${p.id}">${t('delete')}</button>`}</div>
  </article>`;
  return `<section class="sec"><h3 class="sec-h ${open.length ? 'late' : ''}">${t('requests')}<span>${open.length}</span></h3>
    ${open.length ? `<div class="req-grid">${open.map(card).join('')}</div>` : `<div class="empty">${t('noRequests')}</div>`}</section>
    ${refused.length ? `<section class="sec"><h3 class="sec-h">${t('refusedList')}<span>${refused.length}</span></h3><div class="req-grid">${refused.map(card).join('')}</div></section>` : ''}`;
}

start({
  id: 'team', title: 'toolTeam',
  allowed: m => can.manageClients(m) || can.manageTeam(m),
  tabs: m => [
    can.manageTeam(m) && { id: 'people', icon: 'users', label: 'e_people', count: S.data.profiles.filter(p => p.role === 'pending' && p.active).length },
    can.manageClients(m) && { id: 'clients', icon: 'list', label: 'clients' },
  ].filter(Boolean),
  render(tab) {
    if (tab === 'people') {
      const list = S.data.profiles.filter(p => p.role !== 'pending').sort((a, b) => a.full_name.localeCompare(b.full_name));
      return `<div class="head"><div><p class="kicker">${t('toolTeam')}</p><h2>${t('e_people')}</h2><p class="sub">${t('teamHint')}</p></div></div>
      ${requests()}
      <section class="sec"><h3 class="sec-h">${t('members')}<span>${list.length}</span></h3>
      <div class="panel wrapx"><table class="tbl"><thead><tr><th>${t('fullName')}</th><th>${t('email')}</th><th>${t('role')}</th><th>${t('active')}</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr class="${p.role === 'pending' ? 'hl' : ''}">
        <td><div class="row nowrap">${avatar(p.id)}<input class="input sm" value="${esc(p.full_name)}" data-act-change="rename" data-id="${p.id}"></div></td>
        <td class="muted small" dir="ltr">${esc(p.email || '')}</td>
        <td><select class="input sm" data-act-change="role" data-id="${p.id}" ${p.id === S.me.id ? 'disabled' : ''}>
          ${ROLES.map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${t('role_' + r)}</option>`).join('')}</select></td>
        <td><input type="checkbox" class="cb" ${p.active ? 'checked' : ''} ${p.id === S.me.id ? 'disabled' : ''} data-act-change="active" data-id="${p.id}"></td>
        <td class="num">${p.id !== S.me.id ? `<button class="btn sm danger" data-act="del-profile" data-id="${p.id}">${t('delete')}</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div></section>`;
    }
    const d = S.data;
    return `<div class="head"><div><h2>${t('clients')}</h2></div><span class="spacer"></span>
      <form class="row" data-form="client"><input class="input" name="name" placeholder="${t('clientName')}" required style="width:220px"><button class="btn primary">${ic('plus')} ${t('add')}</button></form></div>
      <div class="panel"><div class="list">${d.clients.map(c => `<div class="item"><div class="grow"><input class="input sm" style="max-width:320px" value="${esc(c.name)}" data-act-change="client-name" data-id="${c.id}"></div>
        <span class="chip">${d.videos.filter(v => v.client_id === c.id).length} ${t('videosCount')}</span>
        <button class="btn sm danger" data-act="del-client" data-id="${c.id}">${t('delete')}</button></div>`).join('') || `<div class="empty">${t('empty')}</div>`}</div></div>`;
  },
  onClick(a, el) {
    const id = el.dataset.id;
    if (a === 'accept') { const role = document.getElementById('job-' + id)?.value || 'editor'; run(() => api.saveProfile(id, { role, active: true }), t('accepted')); }
    if (a === 'refuse' && confirm(t('confirmRefuse'))) run(() => api.saveProfile(id, { active: false }), t('refused'));
    if (a === 'del-profile' && confirm(t('confirmDelete'))) run(() => api.deleteProfile(id), t('deleted'));
    if (a === 'del-client' && confirm(t('confirmDelete'))) run(() => api.deleteClient(id), t('deleted'));
  },
  onChange(a, el) {
    const id = el.dataset.id;
    if (a === 'rename') run(() => api.saveProfile(id, { full_name: el.value.trim() }), t('saved'));
    if (a === 'role') run(() => api.saveProfile(id, { role: el.value }), t('saved'));
    if (a === 'active') run(() => api.saveProfile(id, { active: el.checked }), t('saved'));
    if (a === 'client-name') run(() => api.saveClient({ id, name: el.value.trim() }), t('saved'));
  },
  async onSubmit(kind, form, f) {
    if (kind === 'client' && await run(() => api.saveClient({ name: f.get('name').trim() }), t('saved'))) form.reset();
  },
});
