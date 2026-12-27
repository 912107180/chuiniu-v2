// 每句台词的出处。圆谎、踢馆、插曲都从这里取，分享链接里也只放出处，不放文字
//   w.词.方向  开头那个词怎么圆    f.变化.方向  补的那句再怎么圆
//   t.变化     自己站得住的一句    e.插曲.第几种  插曲的接法
import { WORDS } from '../data/words.js';
import { FACTS, kindAt } from '../data/facts.js';
import { EVENTS } from '../data/events.js';
import { unit } from './sentence.js';

const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);

/** 出处 → { src, k 台上的变化, t 台词, d 方向, of 把哪个词说大的, show 要当场演的 }，找不到就是 null */
export function line(src) {
  const [from, id, n] = src.split('.');
  let a = null;
  if (from === 'w') {
    const w = own(WORDS, id), u = w?.up[n];
    if (u) a = { k: u[0], t: u[1] };
    else if (u === 0) a = { k: n === '1' ? 'tough' : 'mess', t: w.b + (w.s === 'nu' && id !== 'three' ? unit() : ''), of: id };
  } else if (from === 'f') {
    const f = own(FACTS, id), t = f?.up?.[n];
    if (t) a = { k: kindAt(f.s + 1, +n), t };
  } else if (from === 't') {
    const t = own(FACTS, id)?.t;
    if (t) a = { k: id, t };
  } else if (from === 'e') {
    const u = own(EVENTS, id)?.up[n];
    if (u) a = { k: u[0], t: u[1], show: u[2] };
  }
  return a && { ...a, src, d: FACTS[a.k].d };
}
