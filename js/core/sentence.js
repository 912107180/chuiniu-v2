// 这句话：查词、算倍数、拼成文字
import { RAID, TIERS, WORDS } from '../data/words.js';
import { game } from './state.js';

/** 某个词的状态：-1 没用 | 0 改口 | 1 原话 | 2 嘴硬 */
export const level = id => { const w = game.words.find(w => w.id === id); return w ? w.l : -1; };
export const on = id => level(id) >= 1;
/** 某个槽位里的词 */
export const inSlot = s => game.words.filter(w => WORDS[w.id].s === s);

export const wordMult = w => { const d = WORDS[w.id]; return w.l === 0 ? (d.am ?? 1) : w.l === 1 ? d.m : d.m * d.n * TIERS[w.tier ?? 0].m; };
export const mult = () => game.words.reduce((a, w) => a * wordMult(w), 1);
export const pay = () => Math.max(1, Math.round(10 * mult()));

export const count = () => { const w = inSlot('nu')[0]; return WORDS[w.id].c[w.l]; };
/** 这句话有没有顶住过踢馆 */
export const raided = () => game.words.some(w => w.l === 2 && w.tier === RAID);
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
    + (raided() ? '连来踢馆的都服了。' : '');
}
