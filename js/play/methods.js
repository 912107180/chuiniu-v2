// 四种打法。每种可以有：
//   down 按下、move 划动、up 松手、step 每一帧
//   talkTo 说服单个对手
import { calm, clamp, hypot, pick } from '../core/util.js';
import { game } from '../core/state.js';
import { level, method, on } from '../core/sentence.js';
import { hiss, tone } from '../core/audio.js';
import { applaud, bowOut, dismiss, hit, shout } from './combat.js';

/** 三个数依次对应：改口 | 原话 | 嘴硬 */
const by = (id, soft, plain, hard) => [soft, plain, hard][level(id)];

/** 打法的全部数值都在这里，调手感只改这张表 */
export const TUNE = {
  broom: {
    ink: () => by('broom', 430, 340, 340),   // 一笔能划多长
    reach: () => by('broom', 46, 22, 7),     // 判定半宽
    width: () => by('broom', 80, 38, 10),    // 画出来多宽
    rest: () => (on('one') ? .55 : .1),
    power: 2,
    lead: 36,                                // 人跟在扫帚头后面多远
    dash: .5,                                // 每一笔的头几秒是冲着走的，碰不着
    safe: () => (on('one') ? .75 : .5),      // 收笔后几秒碰不着
    clear: 105,                              // 收笔时，多近的会被震开
    shove: 420,                              // 震开的力道（约五分之一这个数）
    bowl: 2,                                 // 扫飞的能撞倒几个，最多传几层
  },
  roar: {
    full: () => by('roar', .7, .95, 1.6),    // 憋满要几秒
    crack: .7,                               // 憋满后再过几秒破音
    reach: () => by('roar', 260, 200, 200),
    rest: () => (on('one') ? .4 : .15),
    loud: .75,                               // 憋到几成算吼得响：伤害翻倍，没倒的也震飞
    blast: 560,                              // 震飞的力道（约五分之一这个数）
    hoarse: .55,                             // 嗓子哑了，下一声的圈只剩几成
    squeak: 150,                             // 破音时，多近的会被吓退一步
  },
  butt: {
    air: () => by('butt', .29, .29, .5),     // 滞空几秒
    reach: () => by('butt', 84, 58, 58),
    safe: .3,                                // 坐中了，落地后几秒内碰不着
    missStun: () => .5,                      // 坐空了要疼几秒，这期间没有保护。设成 0 就是怎么跳都不疼
    rest: () => (on('one') ? .42 : .03),
  },
  talk: {
    reach: () => by('talk', 86, 48, 48),
    time: () => by('talk', .48, .48, .95),   // 说服一个要几秒
    rest: () => (on('one') ? .4 : 0),
    tooClose: () => 48,                      // 离主角多近就听不进去了
  },
};

/** 嘴硬“这只手还老去挠背”：每 6 秒里有一阵不听使唤 */
export const itching = () => level('one') === 2 && game.round.t % 6 > 4.7;
export const ready = () => game.round.cd <= 0 && game.round.stun <= 0 && !itching();
export const roarReach = () => TUNE.roar.reach() * (game.round.hoarse ? TUNE.roar.hoarse : 1) * clamp(game.round.charge / TUNE.roar.full(), .25, 1);

function sweepEnd() {
  const G = game.round, T = TUNE.broom;
  if (!G.trail.length) return;
  G.fx.push({ k: 's', p: G.trail, l: .22, m: .22, w: T.width() });
  if (G.trail.length > 1) { // 收笔，震开人要落脚的地方
    const [x, y] = G.hero.go ?? [G.hero.x, G.hero.y];
    G.hero.safe = T.safe();
    for (const e of G.foes) if (!e.dead && hypot(e.x - x, e.y - y) < T.clear) pushAway(e, { x, y }, T.shove);
    G.fx.push({ k: 'r', x, y, r: 95, l: .22, m: .22 });
  }
  if (G.ptr.d) G.queued = { pts: [G.trail.at(-1)], done: false }; // 一笔划到头手还没松，接着划就是下一笔
  G.trail = []; G.ink = 0; G.cd = T.rest();
  applaud(G.swept);
}

function sweepStart(G, x, y) {
  G.ink = TUNE.broom.ink(); G.trail = [[x, y]]; G.struck = new Set(); G.swept = 0; G.stroke = 0;
}

function sweepTo(G, x, y) {
  if (G.ink <= 0) return;
  const [ox, oy] = G.trail.at(-1), dx = x - ox, dy = y - oy, l = hypot(dx, dy);
  if (l < 1) return;
  G.ink -= l; G.trail.push([x, y]);
  const { reach, power, bowl, lead } = TUNE.broom, H = game.stage, turn = Math.min(1, l / 30);
  const aim = G.aim ??= [dx / l, dy / l]; // 扫帚朝哪边，慢慢转过去
  aim[0] += (dx / l - aim[0]) * turn; aim[1] += (dy / l - aim[1]) * turn;
  G.hero.go = [clamp(x - aim[0] * lead, 24, H.w - 24), clamp(y - aim[1] * lead, H.h * .33, H.h - 62)];
  for (const e of G.foes) {
    if (G.struck.has(e) || e.dead) continue;
    const t = clamp(((e.x - ox) * dx + (e.y - oy) * dy) / (l * l), 0, 1);
    if (hypot(e.x - ox - dx * t, e.y - oy - dy * t) < e.r + reach()) {
      G.struck.add(e);
      G.swept += hit(e, dx / l + (e.x - G.hero.x) / 160, dy / l + (e.y - G.hero.y) / 160, power, { bowl });
    }
  }
  if (G.trail.length === 6) hiss(.16, .14, 900);
  if (G.ink <= 0) sweepEnd();
}

/** 歇手时划的一笔先记着，一能动就补上；隔太久就不算了 */
function sweepQueued(G) {
  const q = G.queued;
  if (!q || !ready()) return;
  if (q.done && (q.pts.length < 2 || G.t - q.at > QUEUE_TIME)) { G.queued = null; return; }
  if (q.pts.length < 2) return;
  G.queued = null;
  sweepStart(G, ...q.pts[0]);
  for (const p of q.pts.slice(1)) sweepTo(G, ...p);
  if (q.done) sweepEnd();
}
const QUEUE_TIME = .5;

/** 扫飞的撞倒后面的，一层一层传下去 */
function bowlOver(G) {
  for (const f of [...G.flying]) {
    if (!f.bowl) continue;
    for (const e of [...G.foes]) {
      if (f.hits >= TUNE.broom.bowl) break;
      if (e.dead || e.boss || e.stn > 0 || f.last === e || hypot(e.x - f.e.x, e.y - f.e.y) >= e.r + f.e.r) continue;
      f.hits++; f.last = e;
      hit(e, f.vx, f.vy, 1, { bowl: f.bowl - 1 });
    }
  }
}

const broom = {
  down(G, x, y) {
    if (ready()) { G.queued = null; sweepStart(G, x, y); }
    else G.queued = { pts: [[x, y]], done: false };
  },
  move(G, x, y) {
    if (G.queued) G.queued.pts.push([x, y]); else sweepTo(G, x, y);
  },
  up(G) {
    if (G.queued) Object.assign(G.queued, { done: true, at: G.t }); else sweepEnd();
  },
  step(G, dt) {
    const h = G.hero;
    if (h.go) {
      const k = 1 - Math.exp(-dt * 38);
      h.x += (h.go[0] - h.x) * k; h.y += (h.go[1] - h.y) * k;
      if (hypot(h.go[0] - h.x, h.go[1] - h.y) < 3) h.go = null;
    }
    sweepQueued(G);
    if (G.trail.length > 1) G.stroke += dt;
    h.dash = G.trail.length > 1 && G.stroke < TUNE.broom.dash;
    bowlOver(G);
  },
};

/** 把对手从 h 那里往外推 */
function pushAway(e, h, force) {
  const dx = e.x - h.x, dy = e.y - h.y, d = hypot(dx, dy) || 1, f = e.boss ? force * .6 : force;
  e.kx = dx / d * f; e.ky = dy / d * f; e.st = 0;
}

/** 憋过头：破音了。不伤人，只把贴身的吓退一步；嗓子哑了，下一声会变小 */
function crack(G) {
  const h = G.hero;
  G.charge = 0; G.ptr.d = 0; G.hoarse = 1; G.cd = .3;
  for (const e of G.foes) if (hypot(e.x - h.x, e.y - h.y) < TUNE.roar.squeak + e.r) pushAway(e, h, 420);
  G.fx.push({ k: 'r', x: h.x, y: h.y, r: TUNE.roar.squeak, l: .3, m: .3 });
  shout('咳咳，破音了', h.x, h.y - 64, 1); tone(700, .3, .12, 'square', 300);
}

const roar = {
  down(G) { if (ready()) G.charge = .001; },
  /** 圈里的都挨一下，圈有多大就打多远。憋得够响，没倒的也震飞 */
  up(G) {
    if (G.charge <= 0) return;
    const r = roarReach(), h = G.hero, f = G.charge / TUNE.roar.full(), loud = f > TUNE.roar.loud && !G.hoarse;
    G.charge = 0; G.hoarse = 0;
    let n = 0;
    for (const e of [...G.foes]) {
      if (hypot(e.x - h.x, e.y - h.y) >= r + e.r * .6) continue;
      n += hit(e, e.x - h.x, e.y - h.y, loud ? 2 : 1);
      if (loud && !e.dead) pushAway(e, h, TUNE.roar.blast);
    }
    if (loud) for (const q of G.flying) if (q.l === .9) { q.vx *= 1.6; q.vy *= 1.3; } // 这一嗓子刚震飞的，飞得更远
    G.fx.push({ k: 'r', x: h.x, y: h.y, r, l: .4, m: .4 });
    G.cd = TUNE.roar.rest(); G.shake = calm ? 0 : 3 + f * (loud ? 9 : 4);
    hiss(.4, .25 + .2 * f, 500); tone(170 - 60 * f, .45, .2, 'sawtooth', 60);
    applaud(n);
  },
  step(G, dt) {
    if (G.charge <= 0 && G.ptr.d && ready()) G.charge = .001; // 歇手时就按住了，歇完自动开始憋
    if (G.charge <= 0) return;
    G.charge += dt;
    if (G.charge > TUNE.roar.full() + TUNE.roar.crack) crack(G);
  },
};

/** 一屁股坐空：愣住，而且没有落地保护 */
function missed(G, h) {
  G.stun = TUNE.butt.missStun(); G.sore = G.stun; h.safe = 0; h.next = null;
  G.shake = calm ? 0 : 6;
  shout('坐空了！', h.x, h.y - 64, 1);
  tone(150, .12, .22, 'square', 60); tone(720, .32, .1, 'triangle', 420, 0, .08);
}

const butt = {
  down(G, x, y) {
    const H = game.stage;
    G.hero.next = [clamp(x, 24, H.w - 24), clamp(y, H.h * .33, H.h - 62)];
  },
  step(G, dt) {
    const h = G.hero, a = h.jump;
    if (!a) {
      if (!h.next || !ready()) return;
      h.jump = { x0: h.x, y0: h.y, x1: h.next[0], y1: h.next[1], t: 0, T: TUNE.butt.air() };
      h.next = null;
      tone(300, .2, .1, 'sine', 620);
      return;
    }
    a.t += dt / a.T;
    if (a.t < 1) {
      h.x = a.x0 + (a.x1 - a.x0) * a.t; h.y = a.y0 + (a.y1 - a.y0) * a.t; h.z = Math.sin(a.t * Math.PI) * 70;
      return;
    }
    h.x = a.x1; h.y = a.y1; h.z = 0; h.jump = null; h.safe = TUNE.butt.safe;
    const r = TUNE.butt.reach();
    let n = 0, touched = 0;
    for (const e of [...G.foes]) {
      if (hypot(e.x - h.x, (e.y - h.y) * 1.1) < r + e.r * .5) { touched++; n += hit(e, e.x - h.x + .1, e.y - h.y, 2); }
    }
    if (!touched && TUNE.butt.missStun() > 0) return missed(G, h);
    G.fx.push({ k: 'r', x: h.x, y: h.y + 12, r, l: .25, m: .25 });
    G.cd = TUNE.butt.rest(); G.shake = calm ? 0 : 4;
    tone(110, .2, .22, 'sine', 50);
    applaud(n);
  },
};

/** 有的对手难说服，要多讲几倍时间 */
const stubborn = e => (e.boss ? 3 : e.k === 'goose' && level('goose') ? 1.35 : 1) * (e.m > 2 && !e.boss ? 1.6 : 1);

const talk = {
  /** 手指圈里的停下来听讲；已经冲到跟前的听不进去。在听的返回 true */
  talkTo(G, e, dt, fdt, go, talking) {
    e.deaf = 0;
    if (!talking || hypot(e.x - G.ptr.x, e.y - G.ptr.y) >= TUNE.talk.reach() + e.r) return false;
    if (hypot(e.x - G.hero.x, e.y - G.hero.y) < TUNE.talk.tooClose() + e.r) { e.deaf = 1; return false; }
    e.tk += dt / (TUNE.talk.time() * stubborn(e));
    go.v *= .25; go.sx *= .25; go.sy *= .25;
    if (e.st === 1) e.w += fdt * .7;
    return true;
  },
  /** 说服了，客气地走掉 */
  won(G, e) {
    dismiss(e); bowOut(e, e.x < G.hero.x ? -1 : 1);
    shout(pick(['有道理', '服了', '打扰了', '我错了']), e.x, e.y - 26);
    G.cd = TUNE.talk.rest();
  },
};

export const METHODS = { broom, roar, butt, talk };
export const current = () => METHODS[method()];
