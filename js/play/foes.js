// 对手：造出来、放上台、怎么走
import { TAU, clamp, rand } from '../core/util.js';
import { RAID, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { count, foeKind, inSlot, level, on } from '../core/sentence.js';
import { tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { shout } from './combat.js';

const RADIUS = { wolf: 17, goose: 16, moon: 21, bug: 9 };
/** 候场队列里的三种：普通的、狼王或太阳、踢馆的大块头 */
export const PLAIN = 0, KING = 1, RAIDER = 2;

/** 造一个对手。boss 见上面三种，o.gen 第几代分裂，o.z 额外缩放，o.stn 出场发愣几秒 */
export function makeFoe(boss, x, y, o = {}) {
  const k = foeKind(), huge = level('three') === 2, ox = k === 'bug' && level('bug') === 2;
  let z = count() >= 60 ? .82 : 1;
  if (k === 'moon' && level('moon') === 0) z *= .7;
  if (huge) z *= 1.75;
  if (ox) z *= 2.5;
  if (boss) z = 2.3;
  z *= o.z || 1;

  let hp = k === 'goose' && level('goose') ? 2 : 1;
  if (huge) hp += 2;
  if (ox) hp += 1;
  if (boss) hp = boss === RAIDER ? TIERS[RAID].hp : 6;
  if (o.gen) hp = 1;

  return {
    k, x, y, z, r: RADIUS[k] * z, hp, m: hp, boss, raid: boss === RAIDER, gen: o.gen || 0, stn: o.stn || 0,
    t: 0, ph: rand(0, TAU),   // 活了多久、晃动相位
    st: 0, an: 0,             // 狼的扑击阶段、鹅有没有生气
    kx: 0, ky: 0,             // 被打退的速度
    tk: 0,                    // 被说服的进度 0~1
    heard: 0,                 // 到几秒为止，旁边都有人在劝
    g: on('gran') && Math.random() < .4, // 冲着奶奶去
    pt: rand(0, 1), sd: Math.random() < .5 ? -1 : 1, // 闭眼时的动静、重影在哪边
  };
}

/** 从哪边上台。主角离哪边太近，就从另一边来，免得在脸上冒出来 */
function pickSide(G, H) {
  const { x } = G.hero;
  if (x < FAIR_GAP) return 1;
  if (x > H.w - FAIR_GAP) return -1;
  return Math.random() < .5 ? -1 : 1;
}
const FAIR_GAP = 130;

/** 从候场队列里放一批上台 */
export function spawn() {
  const G = game.round, H = game.stage, k = foeKind();
  const group = G.total >= 40 ? 4 : 1, many = group > 1;
  const side = pickSide(G, H), by = rand(H.h * .36, H.h - 80), bx = rand(40, H.w - 40);
  for (let i = 0; i < group && G.queue.length; i++) {
    const boss = G.queue.shift();
    let x, y;
    if (k === 'moon') {
      x = clamp(bx + rand(-60, 60) * many, 20, H.w - 20);
      y = -30 - rand(0, 50) * many;
    } else {
      x = (side < 0 ? -24 : H.w + 24) + side * rand(0, 46) * many;
      y = by + rand(-46, 46) * many;
      if (k === 'bug' && Math.random() < .4) { x = bx + rand(-30, 30); y = -20; }
    }
    G.foes.push(makeFoe(boss, x, y));
    if (boss === RAIDER) {
      shout('踢馆的来了！', clamp(x, 120, H.w - 120), clamp(y, 90, H.h - 90), 1);
      tone(120, .6, .25, 'sawtooth', 60);
      G.hint = 2.6; emit('hint', '放倒大块头，全场就泄气');
    }
  }
  G.spawnIn = (G.total <= 3 ? 1.9 : G.total <= 30 ? 1.12 : .3) * group;
}

/** 踢馆的要来：候场或台上已经有大块头，就让它来踢；没有就新来一个，排在第 at 个 */
export function sendRaider(at = 0) {
  const G = game.round, i = G.queue.indexOf(KING), king = G.foes.find(e => e.boss);
  if (i >= 0) G.queue[i] = RAIDER;
  else if (king) { king.raid = true; king.hp = king.m = TIERS[RAID].hp; }
  else { G.queue.splice(at, 0, RAIDER); G.total++; }
  G.boss = 1;
}
/** 嘴硬顶住这一档质疑，要多来几个 */
export function extra(w) {
  const { add } = TIERS[w.tier ?? 0];
  return w.l === 2 && add ? Math.max(1, Math.round(WORDS[inSlot('nu')[0].id].c[1] * add)) : 0;
}

/** 每种对手的走法：返回朝目标的速度 v 和额外的侧向速度 sx, sy */
const STEER = {
  wolf(e, ux, uy, d, dt) {
    const dog = level('wolf') === 0;
    let v = dog ? 44 : 68, sx = 0, sy = 0;
    if (e.boss) v = 46;
    if (dog) return { v, sx, sy };
    if (e.st === 0 && d < 118 && !e.boss) { e.st = 1; e.w = .6; }   // 蹲下蓄力，留够反应时间
    if (e.st === 1) {
      v = 0; e.w -= dt;
      if (e.w <= 0) { e.st = 2; e.w = .55; e.lx = ux; e.ly = uy; tone(240, .16, .07, 'sawtooth', 160); }
    } else if (e.st === 2) {                                          // 扑出去
      v = 0; sx = e.lx * 265; sy = e.ly * 265; e.w -= dt;
      if (e.w <= 0) e.st = 0;
    }
    return { v, sx, sy };
  },
  goose(e, ux, uy) {
    let v = (level('goose') === 0 ? 40 : 54) * (e.an ? 1.65 : 1);
    if (level('goose') !== 2) return { v, sx: 0, sy: 0 };
    const w = Math.sin(e.t * 3 + e.ph) * 105;
    return { v: v * 1.25, sx: -uy * w, sy: ux * w };
  },
  moon(e) {
    return { v: (level('moon') === 0 ? 38 : 46 + e.t * 20) * (e.boss ? .6 : 1), sx: 0, sy: 0 };
  },
  bug(e, ux, uy) {
    const l = level('bug'), w = Math.sin(e.t * 6 + e.ph) * (l === 2 ? 50 : 115);
    return { v: l === 0 ? 36 : l === 2 ? 50 : 66, sx: -uy * w, sy: ux * w };
  },
};

export function steer(e, ux, uy, d, dt) {
  if (e.stn > 0) { e.stn -= dt; return { v: 0, sx: 0, sy: 0 }; }
  return STEER[e.k](e, ux, uy, d, dt);
}
