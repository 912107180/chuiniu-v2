// 对手：造出来、放上台、怎么走
import { TAU, clamp, rand } from '../core/util.js';
import { BOSSES, RAID, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { count, foeKind, inSlot, level, on, raided, told } from '../core/sentence.js';
import { tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { shout } from './combat.js';

const RADIUS = { wolf: 17, tiger: 18, goose: 16, moon: 21, bug: 9 };
/** 候场队列里的三种：普通的、领头的、踢馆的点名要看的领头 */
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
  const arm = !boss && !o.gen && told('armor') > 0 && (count() < 60 || Math.random() < .4); // 人太多时只有一部分披甲，不然打不完
  if (arm) hp += 2;
  if (boss) hp = boss === RAIDER ? TIERS[RAID].hp : 6;
  if (o.gen) hp = 1;

  return {
    k, x, y, z, r: RADIUS[k] * z, hp, m: hp, boss, raid: boss === RAIDER, gen: o.gen || 0, stn: o.stn || 0,
    arm, z0: z, r0: RADIUS[k] * z, // 披着铁甲；成精变大之前的大小
    slip: 0, lift: 0, lz: 0, cl: 0, // 摔倒还剩几秒、被飞船照得飘多高、几秒之后才能再被光扫到、再被分身碰到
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
  const flank = told('pack') > 0 && G.hero.x > FAIR_GAP && G.hero.x < H.w - FAIR_GAP; // 两边包抄，主角贴边时不来，免得躲不开
  const group = G.total >= 40 ? 4 : flank ? 2 : 1, many = group > 1;
  const side = pickSide(G, H), by = rand(H.h * .36, H.h - 80), bx = rand(40, H.w - 40);
  for (let i = 0; i < group && G.queue.length; i++) {
    const boss = G.queue.shift();
    let x, y;
    if (k === 'moon') {
      x = clamp(bx + rand(-60, 60) * many, 20, H.w - 20);
      y = -30 - rand(0, 50) * many;
    } else {
      const from = flank && i % 2 ? -side : side;
      x = (from < 0 ? -24 : H.w + 24) + from * rand(0, 46) * many;
      y = by + rand(-46, 46) * many;
      if (k === 'bug' && Math.random() < .4) { x = bx + rand(-30, 30); y = -20; }
    }
    G.foes.push(makeFoe(boss, x, y));
    if (boss === RAIDER) {
      shout(BOSSES[k] + '来了！', clamp(x, 120, H.w - 120), clamp(y, 90, H.h - 90), 1);
      tone(120, .6, .25, 'sawtooth', 60);
      G.hint = 2.6; emit('hint', `放倒${BOSSES[k]}，给${raided()?.who ?? '他'}看看`);
    }
  }
  G.spawnIn = (G.total <= 3 ? 1.9 : G.total <= 30 ? 1.12 : .3) * group;
}

/** 狼王、虎王、太阳、舰队领头的：说到了才来，一拨只来一个，排在第 at 个 */
export function callKing(at = 0) {
  const G = game.round, k = foeKind();
  if (G.boss || !(told('fleet') || (level(k) === 2 && ['wolf', 'tiger', 'moon'].includes(k)))) return;
  G.boss = 1; G.queue.splice(at, 0, KING); G.total++;
}
/** 踢馆的点名要看领头的：候场或台上已经有大块头，就是它；没有就新来一个，排在第 at 个 */
export function sendRaider(at = 0) {
  const G = game.round, i = G.queue.indexOf(KING), king = G.foes.find(e => e.boss);
  if (i >= 0) G.queue[i] = RAIDER;
  else if (king) { king.raid = true; king.hp = king.m = TIERS[RAID].hp; }
  else { G.queue.splice(at, 0, RAIDER); G.total++; }
  G.boss = 1;
}
/** 补的这句话要多来几个对手 */
export function extra(f) {
  const share = { pack: .25, fleet: .3 }[f.k];
  return share ? Math.max(2, Math.round(WORDS[inSlot('nu')[0].id].c[1] * share)) : 0;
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
  /** 比狼蹲得久、扑得远，扑完趴下喘一会儿，那时候最好打 */
  tiger(e, ux, uy, d, dt) {
    if (level('tiger') === 0) return { v: 42, sx: 0, sy: 0 }; // 大猫不扑人
    if (e.boss) return { v: 48, sx: 0, sy: 0 };
    if (e.st === 0 && d < 165) { e.st = 1; e.w = .9; }
    if (e.st === 0) return { v: 56, sx: 0, sy: 0 };
    e.w -= dt;
    if (e.st === 1) {
      if (e.w <= 0) { e.st = 2; e.w = .6; e.lx = ux; e.ly = uy; tone(150, .3, .12, 'sawtooth', 90); }
      return { v: 0, sx: 0, sy: 0 };
    }
    if (e.w <= 0) { e.st = 0; e.stn = .9; }
    return { v: 0, sx: e.lx * 330, sy: e.ly * 330 };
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
