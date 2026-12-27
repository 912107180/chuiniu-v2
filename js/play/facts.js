// 圆谎编出来的东西在台上怎么起作用。每种变化的说明见 data/facts.js
import { calm, clamp, hypot, pick, rand } from '../core/util.js';
import { game } from '../core/state.js';
import { told } from '../core/sentence.js';
import { hiss, tone } from '../core/audio.js';
import { hit, hurt, shout } from './combat.js';

/** 全部数值都在这里 */
export const FX = {
  fist: { near: 150, side: 75, slow: .5 },            // 多近开始扑偏、往旁边偏多快、朝人走剩几成
  bolt: { gap: 2.4, reach: 175 },
  storm: { gap: 3, warn: .9, reach: 60, clear: 95 },  // clear：不往主角这么近的地方劈
  snow: { slip: .28, down: .7, from: 170, slide: 150 }, // 每秒多大机会摔、躺几秒、离主角多远才会滑过来
  demon: { grow: .7, time: 5 },                       // 大几成、走几秒长满
  quake: { gap: 4.2, down: .8 },
  laser: { reach: 175, spin: 1.3, gap: .6 },
  alien: { side: 70 },
  ship: { half: 38, up: 26 },
  giant: 1.35,                                        // 招式变大几倍
  manual: 1.18,
  palm: { gap: 3, see: 230, reach: 215, half: 40 },   // 多近才出掌、推多远、半宽
  clone: { r: 62, spin: 2.4, touch: 15, gap: .5 },    // 离多远绕着转、转多快、多近算碰到、多久碰一次
};

/** 每隔 gap 秒轮到一次。刚说出口时很快就来第一次，让人马上看见 */
function due(G, k, gap, dt) {
  G.tick[k] = (G.tick[k] ?? .5) - dt;
  if (G.tick[k] > 0) return false;
  G.tick[k] = gap / told(k);
  return true;
}

/** 说过自己是巨人、捡过秘籍，招式就变大 */
export const big = () => (told('giant') ? FX.giant : 1) * (told('manual') ? FX.manual : 1);
/** 两个分身现在在哪 */
export const clones = () => {
  const n = told('clone') * 2, { x, y } = game.round.hero;
  return Array.from({ length: n }, (_, i) => { const a = game.round.t * FX.clone.spin + i / n * Math.PI * 2; return [x + Math.cos(a) * FX.clone.r, y + Math.sin(a) * FX.clone.r * .8]; });
};
/** 飞船的光现在照着哪 */
export const shipX = () => game.stage.w * (.5 + Math.sin(game.round.t * .7) * .36);
/** 第 i 道光现在朝哪边 */
export const laserAngle = i => game.round.t * FX.laser.spin + i / told('laser') * Math.PI * 2;

/** 改变单个对手这一帧怎么走 */
export function bend(e, go, ux, uy, d, forGran) {
  if (e.stn > 0 || e.boss) return;
  if (told('alien')) { const s = Math.cos(e.t * 2 + e.ph) * FX.alien.side; go.sx -= uy * s; go.sy += ux * s; }
  if (told('fist') && !forGran && d < FX.fist.near) {
    go.v *= FX.fist.slow; go.sx -= uy * e.sd * FX.fist.side; go.sy += ux * e.sd * FX.fist.side;
  }
}

export function stepFacts(G, dt) {
  if (told('bolt') && due(G, 'bolt', FX.bolt.gap, dt)) zap(G);
  if (told('palm') && due(G, 'palm', FX.palm.gap, dt)) push(G);
  if (told('clone')) brawl(G);
  if (told('storm')) thunder(G, dt);
  G.quake -= dt;
  if (told('quake') && due(G, 'quake', FX.quake.gap, dt)) shake(G);
  if (told('laser')) for (let i = 0; i < told('laser'); i++) shine(G, laserAngle(i));
  const light = told('ship') ? shipX() : null;
  for (const e of G.foes) {
    e.slip -= dt;
    if (told('snow')) slip(G, e, dt);
    if (told('demon') && !e.boss) { const k = 1 + FX.demon.grow * clamp(e.t / FX.demon.time, 0, 1); e.z = e.z0 * k; e.r = e.r0 * k; }
    const lit = light !== null && !e.boss && Math.abs(e.x - light) < FX.ship.half;
    if (lit) e.stn = Math.max(e.stn, .1);
    e.lift += ((lit ? FX.ship.up : 0) - e.lift) * (1 - Math.exp(-dt * 6));
  }
}

/** r 以内最近的一个 */
function closest(G, r) {
  let best = null, min = r;
  for (const e of G.foes) { const d = hypot(e.x - G.hero.x, e.y - G.hero.y); if (!e.dead && d < min) { min = d; best = e; } }
  return best;
}

function zap(G) {
  const h = G.hero, best = closest(G, FX.bolt.reach);
  if (!best) { G.tick.bolt = .3; return; } // 够不着就等一会儿再看
  G.fx.push({ k: 'z', x: h.x, y: h.y - 10, X: best.x, Y: best.y, l: .25, m: .25 });
  hiss(.12, .2, 3000);
  hit(best, best.x - h.x, best.y - h.y, 2);
}

/** 降龙十八掌：朝最近的那个推一掌，一条线上的全掀开 */
function push(G) {
  const h = G.hero, P = FX.palm, best = closest(G, P.see);
  if (!best) { G.tick.palm = .3; return; }
  const a = Math.atan2(best.y - h.y, best.x - h.x), c = Math.cos(a), s = Math.sin(a);
  G.fx.push({ k: 'p', x: h.x, y: h.y, a, r: P.reach, l: .45, m: .45 });
  hiss(.35, .3, 700); tone(200, .35, .2, 'sawtooth', 70);
  for (const e of [...G.foes]) {
    const dx = e.x - h.x, dy = e.y - h.y, along = dx * c + dy * s;
    if (e.dead || along < 0 || along > P.reach || Math.abs(dy * c - dx * s) > P.half + e.r) continue;
    hit(e, c, s, 2);
    if (!e.dead) { e.kx = c * 460; e.ky = s * 460; }
  }
}

/** 分身碰到谁就给谁一下 */
function brawl(G) {
  for (const [x, y] of clones()) for (const e of [...G.foes]) {
    if (e.dead || G.t < e.cl || hypot(e.x - x, e.y - y) > e.r + FX.clone.touch) continue;
    e.cl = G.t + FX.clone.gap;
    hit(e, e.x - G.hero.x, e.y - G.hero.y, 1);
  }
}

/** 先亮个圈，过一会儿才劈，对手和主角都躲得开 */
function thunder(G, dt) {
  const h = G.hero, T = FX.storm;
  if (!G.strike) {
    if (!due(G, 'storm', T.gap, dt)) return;
    const at = pick(G.foes.filter(e => e.x > 0 && e.x < game.stage.w && e.y > 0 && hypot(e.x - h.x, e.y - h.y) > T.clear));
    if (at) G.strike = { x: at.x, y: at.y, l: T.warn };
    return;
  }
  G.strike.l -= dt;
  if (G.strike.l > 0) return;
  const { x, y } = G.strike;
  G.strike = null;
  G.fx.push({ k: 'l', x, y, l: .3, m: .3 });
  if (!calm) G.shake = Math.max(G.shake, 6);
  hiss(.5, .4, 400); tone(90, .5, .25, 'sawtooth', 40);
  for (const e of [...G.foes]) if (hypot(e.x - x, e.y - y) < T.reach + e.r * .5) hit(e, e.x - x + .1, e.y - y, 2);
  if (hypot(h.x - x, h.y - y) < T.reach * .8 && h.safe <= 0 && !h.jump && !h.dash) hurt('你被雷劈了');
}

function shake(G) {
  G.quake = FX.quake.down;
  if (!calm) G.shake = Math.max(G.shake, 8);
  hiss(.6, .35, 160); shout('地动山摇！', game.stage.w / 2, game.stage.h * .4, 1);
  for (const e of G.foes) if (!e.boss) { e.stn = Math.max(e.stn, FX.quake.down); e.st = 0; e.kx += rand(-240, 240); e.ky += rand(-110, 110); }
}

function shine(G, a) {
  const h = G.hero, c = Math.cos(a), s = Math.sin(a);
  for (const e of [...G.foes]) {
    const dx = e.x - h.x, dy = e.y - h.y, along = dx * c + dy * s;
    if (e.dead || G.t < e.lz || along < 0 || along > FX.laser.reach || Math.abs(dy * c - dx * s) > e.r + 5) continue;
    e.lz = G.t + FX.laser.gap;
    hit(e, dx, dy, 1);
  }
}

/** 走着走着摔一跤。离得远的会顺着地滑过来，近的只是摔倒 */
function slip(G, e, dt) {
  if (e.boss || e.stn > 0 || e.t < .6 || Math.random() > dt * FX.snow.slip) return;
  const dx = G.hero.x - e.x, dy = G.hero.y - e.y, d = hypot(dx, dy) || 1;
  e.stn = e.slip = FX.snow.down; e.st = 0;
  if (d > FX.snow.from) { e.kx += dx / d * FX.snow.slide; e.ky += dy / d * FX.snow.slide; }
}
