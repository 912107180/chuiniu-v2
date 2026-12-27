// 打中、打飞、丢脸
import { calm, hypot, rand } from '../core/util.js';
import { COMBOS } from '../data/words.js';
import { game } from '../core/state.js';
import { level, method, raided, told } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, muted, pop, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { makeFoe } from './foes.js';
import { snapBelt } from './methods.js';
import { end } from './round.js';

/** 台上飘一行字，big 为 1 是大字，2 是绝活的名字 */
export const shout = (s, x, y, big) => {
  const G = game.round;
  if (G.texts.length < 14) G.texts.push({ s, x, y, l: big === 2 ? 1.8 : big ? 1.3 : .75, b: big });
};

/** 被说服的客气地离场 */
export const bowOut = (e, dx) => game.round.flying.push({ e, vx: dx * 50, vy: -20, a: 0, va: 0, l: 1.1, nice: 1 });

/** 打飞一个，(dx, dy) 是飞出去的方向。bowl：飞出去还能撞倒几层后面的；flat：不飞，原地压扁 */
export function kill(e, dx, dy, { bowl = 0, flat = false } = {}) {
  game.round.flying.push(flat && !e.boss
    ? { e, vx: 0, vy: 0, a: 0, va: 0, l: .55, flat }
    : { e, vx: dx * rand(300, 460), vy: dy * 300 - rand(120, 220), a: 0, va: rand(-12, 12), l: .9, bowl, hits: 0 });
  dismiss(e);
}

/** 算作打发了：记数，会分裂的在这里分裂 */
export function dismiss(e) {
  const G = game.round;
  e.dead = 1; G.out++; chain(G); pop(Math.min(G.combo, 24) * 26);
  if (G.show) G.show.got++;
  if (e.raid) beatRaid(G);
  if (told('power')) shockwave(e);
  const maxGen = level('split') === 2 ? 2 : level('split') === 1 ? 1 : 0;
  if (e.gen < maxGen && !e.boss) for (const s of [-1, 1]) {
    const c = makeFoe(0, e.x + s * 14, e.y, { gen: e.gen + 1, z: Math.pow(.72, e.gen + 1), stn: .45 });
    c.kx = s * 190; c.ky = -60;
    G.foes.push(c); G.total++;
  }
  emit('hud');
}

/** 踢馆的点名要看的领头放倒了 */
function beatRaid(G) {
  const f = raided();
  if (f) f.won = true;
  game.st.raidWin++; save('st', game.st);
  G.slow = .8; G.freeze = .12; G.cheer = 1.6; clap();
  shout((f?.who ?? '踢馆的') + '服了！', G.hero.x, G.hero.y - 98, 1);
}

/** 连着打发，断了就从头数 */
function chain(G) {
  G.combo++; G.comboLeft = COMBO_TIME; G.best = Math.max(G.best, G.combo);
  const s = COMBOS[G.combo];
  if (s) { G.cheer = .8; shout(s, G.hero.x, G.hero.y - 70, 1); clap(); }
}
const COMBO_TIME = 1.1; // 几秒内打发下一个才算连着

/** 打一下，power 是几点伤害，how 传给 kill。打发掉了返回 1，否则返回 0 */
export function hit(e, dx, dy, power, how) {
  if (e.dead) return 0;
  e.hp -= power;
  const q = hypot(dx, dy) || 1;
  if (e.hp <= 0) { kill(e, dx / q, dy / q, how); return 1; }
  const push = e.raid ? 330 : e.boss ? 120 : 210;
  e.kx = dx / q * push; e.ky = dy / q * push;
  e.an = 1; e.st = 0; e.fl = .16;
  tone(180, .1, .12, 'square', 90);
  return 0;
}

/** 一招打发一片：台上停一下，台下叫好 */
export function applaud(n) {
  const G = game.round;
  if (n < 4) return;
  G.cheer = .6; G.freeze = Math.max(G.freeze, n >= 8 ? .09 : .05);
  if (!calm) G.shake = Math.max(G.shake, n >= 8 ? 9 : 6);
  shout(`一招${n}个！`, G.hero.x, G.hero.y - 98, 1);
  clap();
}

/** 力气大：打发一个，旁边的也震开 */
function shockwave(e) {
  const G = game.round;
  for (const o of G.foes) {
    const dx = o.x - e.x, dy = o.y - e.y, d = hypot(dx, dy);
    if (o.dead || !d || d > 85 || o.boss) continue;
    o.kx += dx / d * 260; o.ky += dy / d * 260; o.st = 0;
  }
  G.fx.push({ k: 'r', x: e.x, y: e.y, r: 80, l: .2, m: .2 });
}

/** 挨了一下：说过自己硬，就先硬挨；不然丢脸 */
export function hurt(why) {
  const G = game.round;
  if (G.inv > 0) return;
  if (G.show) G.show.hit = true;
  if (method() === 'belt' && G.trail.length && level('belt') !== 0) snapBelt(G, '腰带断了！');
  if (G.iron <= 0) return loseFace(why);
  G.iron--; G.inv = 1;
  shout('当！没事', G.hero.x, G.hero.y - 60, 1); tone(1100, .4, .16, 'square', 900);
}

export function loseFace(why) {
  const G = game.round, st = game.st;
  if (G.inv > 0) return;
  G.face--; G.inv = 1; G.by = why; G.shake = calm ? 0 : 8;
  shout('丢脸！', G.hero.x, G.hero.y - 60, 1);
  tone(220, .35, .18, 'sawtooth', 70);
  try { muted || navigator.vibrate?.(80); } catch { /* 不支持震动 */ }
  emit('hud');
  if (G.face <= 0 && G.lives > 0) return comeBack(G);
  if (G.face <= 0) return end(false, why + '，面子丢光');
  if (!st.tip || (G.face === 1 && st.n < 4)) {
    st.tip = 1; save('st', st);
    G.hint = 2.8; emit('hint', '撑不住？点最上面的词改口');
  }
}

/** 说过自己死过一回：面子丢光了还能站起来一次 */
function comeBack(G) {
  G.lives--; G.face = 1; G.inv = 2; G.freeze = .3; G.cheer = 1;
  for (const e of G.foes) { const dx = e.x - G.hero.x, dy = e.y - G.hero.y, d = hypot(dx, dy) || 1; e.kx = dx / d * 520; e.ky = dy / d * 520; e.st = 0; }
  shout('又活过来了！', G.hero.x, G.hero.y - 98, 1);
  [262, 392, 523].forEach((n, i) => tone(n, .35, .14, 'triangle', 0, 0, i * .1));
  emit('hud');
}
