// 这句话：查词、算倍数、拼成文字
import { RAID, TIERS, WORDS } from '../data/words.js';
import { DIRS, FACTS } from '../data/facts.js';
import { TRICKS } from '../data/tricks.js';
import { EVENTS } from '../data/events.js';
import { game } from './state.js';

/** 某个词的状态：-1 没用 | 0 改口 | 1 原话 | 2 嘴硬 */
export const level = id => { const w = game.words.find(w => w.id === id); return w ? w.l : -1; };
export const on = id => level(id) >= 1;
/** 某个槽位里的词 */
export const inSlot = s => game.words.filter(w => WORDS[w.id].s === s);

/* ---------- 后来补的话 ---------- */
/** 某种变化说过几回 */
export const told = k => game.facts.filter(f => f.k === k).length;
/** 故事里说过这样东西没有，词和变化都能查 */
export const has = k => on(k) || told(k) > 0;
/** 故事编到哪个尺度了，见 facts.js 的 SCALES */
export const scale = () => Math.max(0, ...game.facts.map(f => FACTS[f.k].s));
/** 顶住踢馆的那一句，没有就是 undefined */
export const raided = () => game.facts.find(f => f.tier === RAID);
/** 自己成句的补充。把开头的词说大的那种，已经写在开头那句里了 */
export const added = () => game.facts.filter(f => !f.of);
/** 接插曲的话，先说那天出了什么事，不然听不懂 */
const lead = f => (f.src?.startsWith('e.') ? EVENTS[f.src.split('.')[1]].t + '。' : '');
export const saying = f => lead(f) + (f.t.endsWith('？') ? f.t : f.t + '。') + (f.trick ? TRICKS[f.trick].line + '。' : '');

export const factMult = f => DIRS[f.d].m * TIERS[f.tier].m * (f.show ?? 1) * (f.trick ? 1.5 : 1);
/** 开头的一个词值几倍，算上把它说大的那句 */
export const wordMult = w => {
  const d = WORDS[w.id];
  return game.facts.filter(f => f.of === w.id).reduce((a, f) => a * factMult(f), w.l === 0 ? (d.am ?? 1) : d.m);
};
export const mult = () => added().reduce((a, f) => a * factMult(f), game.words.reduce((a, w) => a * wordMult(w), 1));
/** 这条故事讲圆了值几文。朋友编好的那部分不算你的 */
export const pay = () => Math.max(1, Math.round(10 * mult() / game.base));
/** 现在就停下，能拿几文：讲完的几拨全归你，正讲的这一拨按打发了几成算 */
export const earned = () => {
  const { banked, out, total } = game.round;
  return Math.round(banked + Math.max(0, pay() - banked) * Math.min(1, out / Math.max(1, total)));
};

export const count = () => { const w = inSlot('nu')[0]; return WORDS[w.id].c[w.l]; };
export const foeKind = () => inSlot('fo')[0].id;
export const method = () => inSlot('me')[0].id;
/** 对手的量词：只 / 个 */
export const unit = () => { const f = inSlot('fo')[0]; return f ? WORDS[f.id].u : ''; };

export const wordText = w => {
  const d = WORDS[w.id];
  const huge = d.s === 'fo' && level('three') === 2 ? WORDS.three.pf : '';
  if (w.l === 2) return huge + (d.bs ?? (d.s === 'fo' ? d.b : d.t + '，' + d.b));
  return huge + (w.l === 0 ? (d.as ?? d.a) : d.t);
};

export function story() {
  return '我' + [...inSlot('st'), ...inSlot('me')].map(wordText).join('，')
    + '，打发了' + wordText(inSlot('nu')[0]) + unit() + wordText(inSlot('fo')[0]) + '。'
    + inSlot('ex').map(w => '而且' + wordText(w) + '。').join('')
    + added().map(saying).join('')
    + (raided()?.won ? `连来踢馆的${raided().who}都服了。` : '');
}
