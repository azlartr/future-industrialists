/* The league and cup page: what comes next, the table, the tree, the scorers. Draws only; the rules are in season.js. */
import { CUP, mine, winner, table, scorers } from './season.js';
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const ROUND = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة'];
export const HOME = [0, 2, 3, 1, 1, 3, 0, 2];   // the ground of each team, in the order of the teams
export const ground = (s, g) => s.kind === 'cup' && s.rounds[s.round].length === 1 ? 3 : HOME[g.a] ?? 0;   // the cup final is played at night on the roof
const count = n => n === 1 ? 'هدف' : n === 2 ? 'هدفان' : n < 11 ? n + ' أهداف' : n + ' هدفاً', signed = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';

/* o: { shirt(team, width), name(team), kid(team, i), colour(team), place(i) } */
export function page(s, o, tab, onTab) {
  const team = (t, w = 26) => el('span', 'tn', o.shirt(t, w * 2), el('span', '', o.name(t))), out = { title: s.kind === 'league' ? 'الدوري' : 'البطولة' }, g = mine(s), last = s.rounds.length > 1 || s.over;
  const round = s.kind === 'league' ? 'الجولة ' + ROUND[s.round] : s.over && s.best === s.me ? 'فزت بالبطولة' : CUP[s.round];
  if (s.over) {
    const won = s.best === s.me, rank = s.kind === 'league' ? table(s).findIndex(q => q.t === s.me) + 1 : 0, fell = s.kind === 'cup' && !won ? s.rounds.findIndex(r => r.some(q => (q.a === s.me || q.b === s.me) && winner(q) !== s.me)) : -1;
    out.sub = won ? 'فريق ' + o.name(s.me) + ' يرفع الكأس!' : s.kind === 'league' ? `أنهيت الدوري في المركز ${rank} من ${s.str.length}` : 'توقفت رحلتك في ' + CUP[fell];
    const cup = new Image(); cup.src = 'img/cup.webp'; cup.alt = ''; const b = el('div', 'champ' + (won ? ' won' : ''), cup, el('div', '', el('small', '', s.kind === 'league' ? 'بطل الدوري' : 'بطل البطولة'), team(s.best, 44))); b.style.setProperty('--k', o.colour(s.best)); out.next = b; out.go = s.kind === 'league' ? 'دوري جديد' : 'بطولة جديدة';
  } else {
    out.sub = round + (s.kind === 'league' ? ` من ${s.rounds.length}` : ''); if (s.kind === 'league') out.sub = `${round} من أصل ${s.rounds.length}`;
    const foe = g.a === s.me ? g.b : g.a, home = ground(s, g); out.next = el('div', 'duel', el('span', 'side', o.shirt(s.me, 150), o.name(s.me)), el('b', '', 'ضد'), el('span', 'side', o.shirt(foe, 150), o.name(foe)), el('small', '', `ملعب ${o.place(home)}` + (s.kind === 'league' ? g.a === s.me ? '، أرضك' : '، أرض الخصم' : ''))); out.go = s.kind === 'cup' && s.round === 2 ? 'العب النهائي' : 'العب المباراة';
  }
  const tabs = s.kind === 'league' ? [['table', 'الترتيب'], ['round', 'النتائج'], ['goals', 'الهدّافون']] : [['tree', 'المواجهات'], ['goals', 'الهدّافون']]; if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0]; out.tab = tab;
  out.tabs = tabs.map(([k, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === tab); b.onclick = () => onTab(k); return b; });
  const game = q => { const w = winner(q), side = (t, x, i) => { const d = el('div', 'tm' + (t === s.me ? ' me' : '') + (w >= 0 && w !== t ? ' lost' : ''), team(t), el('b', '', q.sa === undefined ? '' : x + '', ...(q.p ? [el('small', '', `(${q.p[i]})`)] : []))); return d; }; return el('div', 'tie', side(q.a, q.sa, 0), side(q.b, q.sb, 1)); };
  if (tab === 'table') {
    const head = el('tr', '', ...['', 'الفريق', 'لعب', 'فاز', 'تعادل', 'خسر', 'الفارق', 'نقاط'].map((t, i) => { const h = el('th', i > 2 && i < 6 ? 'x' : '', t); h.scope = 'col'; return h; }));
    const rows = table(s).map((q, i) => { const r = el('tr', q.t === s.me ? 'me' : '', el('td', 'no', i + 1 + ''), el('td', 'nm', team(q.t)), ...[q.n, q.w, q.d, q.l].map((v, j) => el('td', j ? 'x' : '', v + '')), el('td', 'df', signed(q.f - q.g)), el('td', 'pt', q.p + '')); if (q.t === s.me) r.style.setProperty('--k', o.colour(s.me)); return r; }); out.view = el('table', 'league', el('thead', '', head), el('tbody', '', ...rows));
  } else if (tab === 'tree') {
    out.view = el('div', 'tree', ...[4, 2, 1].map((n, c) => el('div', 'col', el('h3', '', CUP[c]), ...Array.from({ length: n }, (_, i) => { const q = s.rounds[c]?.[i]; return el('div', 'cell', q ? game(q) : el('div', 'tie none', el('div', 'tm'), el('div', 'tm'))); })))); out.view.style.setProperty('--k', o.colour(s.me));
  } else if (tab === 'round') {
    const played = s.over ? s.round : s.round - 1, box = (n, r) => el('section', 'fix', el('h3', '', n), ...r.map(q => el('div', 'row1' + (q.a === s.me || q.b === s.me ? ' me' : ''), team(q.a), el('b', '', q.sa === undefined ? '–' : `${q.sb} - ${q.sa}`), team(q.b)))); out.view = el('div', 'fixes', ...(played >= 0 ? [box('الجولة ' + ROUND[played], s.rounds[played])] : []), ...(s.over ? [] : [box((played >= 0 ? 'القادمة: ' : '') + 'الجولة ' + ROUND[s.round], s.rounds[s.round])])); out.view.style.setProperty('--k', o.colour(s.me));
  } else {
    const l = scorers(s, 7); out.view = l.length ? el('ol', 'goals', ...l.map((q, i) => { const e = el('li', q.t === s.me ? 'me' : '', el('span', 'no', i + 1 + ''), o.shirt(q.t, 52), el('span', 'who', o.kid(q.t, q.i), el('small', '', o.name(q.t))), el('b', '', count(q.c))); if (q.t === s.me) e.style.setProperty('--k', o.colour(s.me)); return e; })) : el('p', 'note', 'لم تُسجَّل أهداف بعد. القائمة تبدأ مع أول مباراة.');
  }
  return out;
}
