// Home: the tools, laid out like the "services" section of bghagency.github.io.
import { start, S, t, esc, ic } from './core.js';
import { isMine } from './perms.js';
import { money as fmtMoney } from './i18n.js';

start({
  id: 'hub',
  render() {
    const m = S.me, d = S.data;
    const earned = d.work.filter(w => w.person_id === m.id).reduce((a, w) => a + +w.price, 0);
    const paid = d.payments.filter(p => p.person_id === m.id).reduce((a, p) => a + +p.amount, 0);
    const teamOwed = d.work.reduce((a, w) => a + +w.price, 0) - d.payments.reduce((a, p) => a + +p.amount, 0);
    const mine = d.videos.filter(v => isMine(m, v)).length;
    const seeAll = ['admin', 'ceo'].includes(m.role);
    const cards = [
      { href: 'manage.html', icon: 'film', title: 'toolManage', desc: 'toolManageDesc', stats: [`${t('myTasks')}: <b>${mine}</b>`, `${t('inProgress')}: <b>${d.videos.filter(v => v.status !== 'posted').length}</b>`] },
      { href: 'review.html', icon: 'play', title: 'toolReview', desc: 'toolReviewDesc', stats: [`${t('versions')}: <b>${(d.cuts || []).length}</b>`] },
      { href: 'earnings.html', icon: 'wallet', title: 'toolEarnings', desc: 'toolEarningsDesc', stats: [seeAll ? `${t('totalOwed')}: <b>${fmtMoney(teamOwed)}</b>` : `${t('owed')}: <b>${fmtMoney(earned - paid)}</b>`] },
    ];
    if (['admin', 'manager', 'smm', 'ceo'].includes(m.role)) cards.push({ href: 'team.html', icon: 'users', title: 'toolTeam', desc: 'toolTeamDesc', stats: m.role === 'admin' ? [`${t('requests')}: <b>${d.profiles.filter(p => p.role === 'pending' && p.active).length}</b>`] : [] });
    return `<div class="hub">
      <div class="hub-hero"><p class="kicker">BGH Agency · ${t('tools')}</p>
        <h2 class="hub-t">${t('hello')} <em>${esc(m.full_name.split(' ')[0])}</em></h2><p class="sub">${t('tagline')}</p><span class="dots"></span></div>
      <div class="hub-band"><div class="hub-grid">${cards.map((c, i) => `<a class="svc ${i === 0 ? 'dark' : ''}" href="${c.href}" style="--i:${i}">
        <div class="svc-top"><span class="num">${String(i + 1).padStart(2, '0')}</span><span class="ico">${ic(c.icon, 26)}</span></div>
        <h3>${t(c.title)}</h3><p class="txt">${t(c.desc)}</p>
        ${c.stats.length ? `<ul>${c.stats.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}<span class="svc-go">→</span></a>`).join('')}</div></div></div>`;
  },
});
