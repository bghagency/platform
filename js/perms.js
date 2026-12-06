// Who can do what. Mirrors the database rules in supabase/schema.sql.
export const STATUSES = ['to_film', 'ready_to_edit', 'editing', 'internal_review', 'editor_revision', 'client_review', 'ready_to_post', 'posted'];
export const ROLES = ['admin', 'ceo', 'manager', 'smm', 'filmmaker', 'editor'];
export const REQUESTABLE = ['editor', 'filmmaker', 'smm', 'manager', 'ceo'];
export const STATUS_COLORS = {
  to_film: '#e0675a', ready_to_edit: '#9b7bf0', editing: '#9b7bf0', internal_review: '#b77be0',
  editor_revision: '#e06a8c', client_review: '#4f8fe8', ready_to_post: '#e0a43a', posted: '#4fb87a',
};

const PLANNERS = ['admin', 'manager', 'smm', 'ceo'];
export const can = {
  createVideo: p => PLANNERS.includes(p.role),
  editVideo: p => PLANNERS.includes(p.role),
  editLinks: (p, v) => PLANNERS.includes(p.role) || p.id === v.editor_id || p.id === v.filmmaker_id,
  deleteVideo: p => ['admin', 'manager'].includes(p.role),
  manageClients: p => PLANNERS.includes(p.role),
  seeAllMoney: p => ['admin', 'ceo'].includes(p.role),
  pay: p => p.role === 'admin',
  manageTeam: p => p.role === 'admin',
  anyMove: p => ['admin', 'manager'].includes(p.role),
};

export function canMove(p, v, to) {
  const r = p.role, me = p.id, from = v.status;
  if (r === 'admin' || r === 'manager') return true;
  if (from === 'to_film' && to === 'ready_to_edit' && (me === v.filmmaker_id || r === 'smm')) return true;
  if (from === 'ready_to_edit' && to === 'editing' && me === v.editor_id) return true;
  if ((from === 'editing' || from === 'editor_revision') && to === 'internal_review' && me === v.editor_id) return true;
  if (from === 'internal_review' && (to === 'client_review' || to === 'editor_revision') && r === 'ceo') return true;
  if (from === 'client_review' && (to === 'ready_to_post' || to === 'editor_revision') && (r === 'smm' || r === 'ceo')) return true;
  if (from === 'ready_to_post' && to === 'posted' && (r === 'smm' || r === 'ceo')) return true;
  return false;
}

// Hand-off buttons for each status: [target, label key, style]
export const NEXT = {
  to_film: [['ready_to_edit', 'act_filmed', 'primary']],
  ready_to_edit: [['editing', 'act_startEdit', 'primary']],
  editing: [['internal_review', 'act_toReview', 'primary']],
  editor_revision: [['internal_review', 'act_fixed', 'primary']],
  internal_review: [['client_review', 'act_toClient', 'primary'], ['editor_revision', 'act_changes', 'warn']],
  client_review: [['ready_to_post', 'act_clientOk', 'primary'], ['editor_revision', 'act_changes', 'warn']],
  ready_to_post: [['posted', 'act_posted', 'primary']],
  posted: [],
};

// Who has the video now: a person id, or a role.
export function holder(v) {
  switch (v.status) {
    case 'to_film': return v.filmmaker_id ? { id: v.filmmaker_id } : { role: 'filmmaker' };
    case 'ready_to_edit': case 'editing': case 'editor_revision': return v.editor_id ? { id: v.editor_id } : { role: 'editor' };
    case 'internal_review': return { role: 'manager' };
    case 'client_review': case 'ready_to_post': return v.smm_id ? { id: v.smm_id } : { role: 'smm' };
    default: return null;
  }
}
export function isMine(p, v) {
  const h = holder(v); if (!h) return false;
  if (h.id) return h.id === p.id;
  return h.role === p.role || (h.role === 'manager' && p.role === 'ceo');
}
// The deadline that matters for the current status.
export function currentDeadline(v) {
  if (v.step_deadline && v.status !== 'posted') return v.step_deadline;   // written at the last hand-off
  if (v.status === 'to_film') return v.film_date;
  if (['ready_to_edit', 'editing', 'editor_revision', 'internal_review'].includes(v.status)) return v.edit_deadline;
  if (['client_review', 'ready_to_post'].includes(v.status)) return v.post_date;
  return null;
}

// Which planned date a hand-off deadline defaults to, per target status.
export const PLANNED = { to_film: 'film_date', ready_to_edit: 'edit_deadline', editing: 'edit_deadline', editor_revision: 'edit_deadline', internal_review: 'edit_deadline', client_review: 'post_date', ready_to_post: 'post_date' };
