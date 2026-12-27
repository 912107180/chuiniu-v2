// 绝活：前头随口说的几句忽然接上了，台上马上演出来。内容见 data/tricks.js
import { hypot } from '../core/util.js';
import { TRICKS } from '../data/tricks.js';
import { game } from '../core/state.js';
import { has } from '../core/sentence.js';
import { jot } from '../core/knowledge.js';
import { clap, hiss, tone } from '../core/audio.js';
import { bowOut, dismiss, hit, shout } from './combat.js';

const DAZE = 2; // 滑倒、捆住几秒
const daze = e => { if (!e.boss) { e.stn = Math.max(e.stn, DAZE); e.st = 0; } };

/** 台上怎么演 */
const ACTS = {
  slip(G) { for (const e of G.foes) { daze(e); if (!e.boss) e.slip = DAZE; } },
  bind(G) { for (const e of G.foes) { daze(e); G.fx.push({ k: 'r', x: e.x, y: e.y, r: e.r + 8, l: .6, m: .6 }); } },
  zap(G) { for (const e of closest(G, 6)) { G.fx.push({ k: 'l', x: e.x, y: e.y, l: .4, m: .4 }); hit(e, e.x - G.hero.x, e.y - G.hero.y, 3); } hiss(.6, .4, 500); },
  fling(G) { for (const e of closest(G, 99)) { const dx = e.x - G.hero.x, dy = e.y - G.hero.y, d = hypot(dx, dy) || 1; hit(e, dx, dy, 1); if (!e.dead) { e.kx = dx / d * 620; e.ky = dy / d * 620; } } },
  bow(G) { for (const e of closest(G, 5)) if (!e.boss) { dismiss(e); bowOut(e, e.x < G.hero.x ? -1 : 1); } },
};
const closest = (G, n) => G.foes.filter(e => !e.dead).sort((a, b) => hypot(a.x - G.hero.x, a.y - G.hero.y) - hypot(b.x - G.hero.x, b.y - G.hero.y)).slice(0, n);

/** 刚补的这句要是凑齐了哪个绝活，就触发。一个故事里每样一次 */
export function tryTrick(f) {
  const G = game.round, id = Object.keys(TRICKS).find(id => {
    const { need } = TRICKS[id];
    return need.flat().includes(f.k) && need.every(n => [n].flat().some(has)) && !game.facts.some(v => v.trick === id);
  });
  if (!id) return;
  f.trick = id; jot('tricks', id);
  shout(TRICKS[id].t + '！', G.hero.x, G.hero.y - 126, 2);
  G.freeze = .7; G.cheer = 1.8; clap();
  [392, 523, 659, 784].forEach((n, i) => tone(n, .3, .13, 'square', 0, 0, i * .08));
  ACTS[TRICKS[id].act](G);
}
