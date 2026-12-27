// 分享链接：把一条故事变成网址 # 后面的一小串，朋友打开就能接着编
import { WORDS } from '../data/words.js';
import { game } from './state.js';
import { line } from './lines.js';

/** 现在这条故事 → 'drunk1,broom1,three1,tiger1~w.drunk.0,f.fist.1' */
export const encode = () => game.words.map(w => w.id + w.l).join() + '~' + game.facts.map(f => f.src).filter(Boolean).join();

/** 网址里的一串 → { words, facts }。只认词库里有的，对不上就当没有 */
export function decode(text) {
  const [a = '', b = ''] = text.replace(/^#/, '').split('~');
  const words = a.split(',').map(s => ({ id: s.slice(0, -1), l: +s.slice(-1) }));
  const slots = words.map(w => Object.hasOwn(WORDS, w.id) && [0, 1, 2].includes(w.l) && WORDS[w.id].s);
  const one = s => slots.filter(x => x === s).length === 1;
  if (slots.includes(false) || new Set(words.map(w => w.id)).size < words.length || !['me', 'nu', 'fo'].every(one)) return null;
  const facts = b.split(',').filter(Boolean).slice(0, 40).map(line).filter(Boolean)
    .map(({ src, k, t, d, of }) => ({ src, k, t, d, of, tier: 0, asked: true }));
  if (facts.length) facts.at(-1).asked = false; // 台下接着最后那句问
  words.forEach(w => { w.asked = facts.length > 0; });
  return { words, facts };
}
