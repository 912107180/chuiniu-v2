// 五种打法。每种可以有：
//   down 按下、move 划动、up 松手、step 每一帧
//   sway 改变单个对手这一帧怎么走
//   talkTo 说服单个对手
import { calm, clamp, hypot, pick } from '../core/util.js';
import { game } from '../core/state.js';
import { level, method, on } from '../core/sentence.js';
import { hiss, tone } from '../core/audio.js';
import { applaud, bowOut, dismiss, hit, shout } from './combat.js';
import { big } from './facts.js';

/** 三个数依次对应：改口 | 原话 | 嘴硬 */
const by = (id, soft, plain, hard) => [soft, plain, hard][level(id)];

/** 打法的全部数值都在这里，调手感只改这张表 */
export const TUNE = {
  broom: {
    ink: () => by('broom', 430, 340, 340),   // 一笔能划多长
    reach: () => by('broom', 46, 22, 7) * big(),  // 判定半宽
    width: () => by('broom', 80, 38, 10) * big(), // 画出来多宽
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
    full: () => by('roar', .6, .85, 1.45),   // 憋满要几秒
    best: .27,                               // 憋满后再过几秒，松手就是满堂吼
    leak: .55,                               // 憋满后再过几秒漏气
    reach: () => by('roar', 260, 200, 200) * big(),
    bestReach: 1.35, leakReach: .6,          // 满堂吼、漏气时，圈变成几倍
    rest: () => (on('one') ? .75 : .2),
    safe: () => (on('one') ? .85 : .6),      // 吼完几秒碰不着，满堂吼再多 .3 秒
    leakStun: .35,
    loud: .75,                               // 憋到几成算吼得响：2 点伤害，没倒的也震飞
    blast: 560,                              // 震飞的力道（约五分之一这个数）
    pull: 85, pullFrom: 280,                 // 憋气时吸多快、从多远吸
    walk: 90,                                // 憋气时人朝手指走多快
  },
  butt: {
    air: () => by('butt', .29, .29, .5),     // 滞空几秒
    reach: () => (by('butt', 84, 58, 58) + (game.round.hero.big ? 24 : 0)) * big(),
    flat: .6,                                // 离中心多近（占范围几成）算正中，直接压扁
    grow: 4,                                 // 一次坐到几个，下一坐更大
    squash: .16,                             // 落地时人扁几秒
    safe: () => (on('one') ? .4 : .3),       // 坐中了，落地后几秒内碰不着
    missStun: () => .5,                      // 坐空了要疼几秒，这期间没有保护。设成 0 就是怎么跳都不疼
    rest: () => (on('one') ? .42 : .03),
  },
  talk: {
    reach: () => by('talk', 86, 48, 48) * big(),
    time: () => by('talk', .48, .48, .95),   // 说服一个要几秒
    rest: () => (on('one') ? .4 : 0),
    tooClose: () => 48,                      // 离主角多近就听不进去了
    spread: 2,                               // 讲服的能去劝几个，最多传几层
    help: { time: .8, stay: 2.2, walk: 140, max: 24 }, // 帮忙劝：劝一个几秒、最多留几秒、走多快、同时几个
  },
  belt: {
    reach: () => by('belt', 620, 620, 470) * big(), // 腰带有多长
    time: () => by('belt', 3, 2.6, 1.6),     // 几秒内要画完
    loop: 120,                               // 至少画多长才算一圈
    close: 34,                               // 离起点多近算合上；松手时放宽到两倍
    power: 3,
    rest: () => (on('one') ? .6 : .25),
    safe: .7,                                // 甩出去后几秒碰不着
    clear: 110,                              // 甩出去时，多近的会被震开
    snap: .5,                                // 断了要愣几秒
  },
};

/** 嘴硬“这只手还老去挠背”：每 6 秒里有一阵不听使唤 */
export const itching = () => level('one') === 2 && game.round.t % 6 > 4.7;
export const ready = () => game.round.cd <= 0 && game.round.stun <= 0 && !itching();
/** 现在松手就是满堂吼 */
export const roarBest = () => game.round.charge > TUNE.roar.full() + TUNE.roar.best;
export const roarReach = () => TUNE.roar.reach() * (roarBest() ? TUNE.roar.bestReach : clamp(game.round.charge / TUNE.roar.full(), .25, 1));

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

/** 吼出去，圈里的都挨一下。leak：憋过头漏了气，圈小，自己还愣一下 */
function letOut(G, leak) {
  const T = TUNE.roar, h = G.hero, f = clamp(G.charge / T.full(), 0, 1);
  const best = !leak && roarBest(), loud = !leak && f > T.loud, r = leak ? T.reach() * T.leakReach : roarReach();
  G.charge = 0;
  let n = 0;
  for (const e of [...G.foes]) {
    if (hypot(e.x - h.x, e.y - h.y) >= r + e.r * .6) continue;
    n += hit(e, e.x - h.x, e.y - h.y, best ? 3 : loud ? 2 : 1);
    if (loud && !e.dead) pushAway(e, h, T.blast);
  }
  if (loud) for (const q of G.flying) if (q.l === .9) { q.vx *= 1.6; q.vy *= 1.3; } // 这一嗓子刚震飞的，飞得更远
  G.fx.push({ k: 'r', x: h.x, y: h.y, r, l: .4, m: .4 });
  G.cd = T.rest(); h.safe = T.safe() + (best ? .3 : 0); G.shake = calm ? 0 : 3 + f * 5 + (best ? 5 : 0);
  hiss(.4, .25 + .2 * f, 500); tone(170 - 60 * f, .45, .2, 'sawtooth', best ? 40 : 60);
  if (best) {
    shout('满堂吼！', h.x, h.y - 126, 1);
    G.freeze = .07; if (n >= 4) G.slow = .35;
  } else if (leak) {
    G.stun = T.leakStun;
    shout('咳咳，漏气了', h.x, h.y - 126, 1); tone(700, .3, .12, 'square', 300);
  }
  applaud(n);
}

const roar = {
  down(G) { if (ready()) G.charge = .001; },
  up(G) { if (G.charge > 0) letOut(G, false); },
  step(G, dt) {
    if (G.charge <= 0 && G.ptr.d && ready()) G.charge = .001; // 歇手时就按住了，歇完自动开始憋
    if (G.charge <= 0) return;
    G.charge += dt;
    const h = G.hero, dx = G.ptr.x - h.x, dy = G.ptr.y - h.y, d = hypot(dx, dy);
    if (d > 20) { h.x += dx / d * TUNE.roar.walk * dt; h.y += dy / d * TUNE.roar.walk * dt; }
    if (G.charge > TUNE.roar.full() + TUNE.roar.leak) { letOut(G, true); G.ptr.d = 0; } // 得松手重按，不会自己又憋上
  },
  /** 憋气时把附近的吸过来，它们自己走得很慢 */
  sway(G, e, go, ux, uy, d, forGran) {
    const T = TUNE.roar;
    if (forGran || G.charge <= 0 || d >= T.pullFrom) return;
    const f = Math.min(1, G.charge / T.full()) * (e.boss ? .4 : 1);
    go.v *= .25; go.sx *= .25; go.sy *= .25;
    if (d > e.r + 62) { go.sx += ux * T.pull * f; go.sy += uy * T.pull * f; }
  },
};

/** 一屁股坐空：愣住，而且没有落地保护 */
function missed(G, h) {
  G.stun = TUNE.butt.missStun(); G.sore = G.stun; h.safe = 0; h.next = null; h.big = false;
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
    h.squash = Math.max(0, h.squash - dt);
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
    const T = TUNE.butt, r = T.reach();
    h.x = a.x1; h.y = a.y1; h.z = 0; h.jump = null; h.safe = T.safe(); h.squash = T.squash;
    let n = 0, touched = 0;
    for (const e of [...G.foes]) {
      const d = hypot(e.x - h.x, (e.y - h.y) * 1.1);
      if (d < r + e.r * .5) { touched++; n += hit(e, e.x - h.x + .1, e.y - h.y, 2, { flat: d < r * T.flat }); }
    }
    if (!touched && T.missStun() > 0) return missed(G, h);
    h.big = n >= T.grow;
    if (h.big) shout('下一坐更大！', h.x, h.y + 50);
    G.fx.push({ k: 'r', x: h.x, y: h.y + 12, r, l: .25, m: .25 });
    G.cd = T.rest(); G.shake = calm ? 0 : 4;
    tone(110, .2, .22, 'sine', 50);
    applaud(n);
  },
};

/** 有的对手难说服，要多讲几倍时间 */
const tough = e => (e.boss ? 3 : e.m > 2 ? 1.6 : 1);
const stubborn = e => tough(e) * (e.k === 'goose' && !e.boss && level('goose') ? 1.35 : 1);

/** 讲服了：还能往下传，就先去劝别人；不然客气地走掉 */
function convince(G, e, spread, words) {
  dismiss(e);
  shout(pick(words), e.x, e.y - 26);
  if (spread > 0 && G.helpers.length < TUNE.talk.help.max) G.helpers.push({ e, spread, left: spread, l: TUNE.talk.help.stay, to: null });
  else leave(G, e);
}
const leave = (G, e) => bowOut(e, e.x < G.hero.x ? -1 : 1);

/** 找最近的去劝，已经有人在劝的往后排 */
function nearest(G, from) {
  let best = null, min = 1e9;
  for (const e of G.foes) {
    if (e.dead) continue;
    const d = hypot(e.x - from.x, e.y - from.y) + (G.t < e.heard ? 80 : 0);
    if (d < min) { min = d; best = e; }
  }
  return best;
}

function persuade(G, dt) {
  const T = TUNE.talk.help;
  for (const c of [...G.helpers]) {
    c.l -= dt; c.e.t += dt;
    if (!c.to || c.to.dead) c.to = nearest(G, c.e);
    const e = c.to;
    if (!e || c.left <= 0) continue;
    const dx = e.x - c.e.x, dy = e.y - c.e.y, d = hypot(dx, dy) || 1;
    if (d > c.e.r + e.r + 8) { c.e.x += dx / d * T.walk * dt; c.e.y += dy / d * T.walk * dt; continue; }
    e.heard = G.t + .15;
    e.tk += dt / (T.time * tough(e));
    if (e.tk < 1) continue;
    c.left--; c.to = null;
    convince(G, e, c.spread - 1, ['有道理', '服了', '我也服了', '说得对']);
  }
  G.helpers = G.helpers.filter(c => {
    if (c.l > 0 && c.left > 0) return true;
    leave(G, c.e);
    return false;
  });
}

const talk = {
  step: persuade,
  /** 有人在旁边劝，走得慢 */
  sway(G, e, go) {
    if (G.t < e.heard) { go.v *= .3; go.sx *= .3; go.sy *= .3; }
  },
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
  won(G, e) {
    convince(G, e, TUNE.talk.spread, ['有道理', '服了', '打扰了', '我错了']);
    G.cd = TUNE.talk.rest();
  },
};

/** 点 (x, y) 在不在圈里 */
function inside(loop, x, y) {
  let yes = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i], [bx, by] = loop[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) yes = !yes;
  }
  return yes;
}

/** 腰带断了、散了：愣一下，得重新画 */
export function snapBelt(G, why) {
  G.trail = []; G.ptr.d = 0; G.stun = Math.max(G.stun, TUNE.belt.snap);
  shout(why, G.hero.x, G.hero.y - 98, 1); tone(500, .15, .14, 'square', 200);
}

/** 首尾合上：圈里的捆成一串，全甩出去 */
function tighten(G) {
  const T = TUNE.belt, h = G.hero, p = G.trail, cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
  G.trail = []; G.ptr.d = 0; G.cd = T.rest(); h.safe = T.safe;
  G.fx.push({ k: 'b', p, x: cx, y: cy, l: .35, m: .35 });
  let n = 0, caught = 0;
  for (const e of [...G.foes]) {
    if (e.dead) continue;
    if (inside(p, e.x, e.y) || p.some(q => hypot(e.x - q[0], e.y - q[1]) < e.r * .8)) { caught++; n += hit(e, cx - h.x + (e.x - cx) * .3, cy - h.y + (e.y - cy) * .3, T.power); if (!e.dead) e.stn = Math.max(e.stn, .8); }
    else if (hypot(e.x - h.x, e.y - h.y) < T.clear) pushAway(e, h, 420);
  }
  hiss(.2, .25, 1800); tone(240, .2, .16, 'square', 520);
  shout(caught ? `捆了${caught}个！` : '捆了个空', cx, cy, 1);
  if (!calm && caught) G.shake = Math.max(G.shake, 4);
  applaud(n);
}

const start = (G, x, y) => { G.trail = [[x, y]]; G.ink = TUNE.belt.reach(); G.stroke = 0; };
/** 画出去的够一圈了，而且回到了起点附近 */
const closed = (G, near) => {
  const [x, y] = G.trail.at(-1), [x0, y0] = G.trail[0];
  return TUNE.belt.reach() - G.ink > TUNE.belt.loop && hypot(x - x0, y - y0) < near;
};
const belt = {
  down(G, x, y) { if (ready()) start(G, x, y); },
  move(G, x, y) {
    if (!G.trail.length) { if (ready()) start(G, x, y); return; } // 歇手时就按住了，歇完接着画
    const [ox, oy] = G.trail.at(-1), l = hypot(x - ox, y - oy);
    if (l < 3) return;
    G.ink -= l; G.trail.push([x, y]);
    if (closed(G, TUNE.belt.close)) tighten(G);
    else if (G.ink <= 0) snapBelt(G, '腰带不够长');
  },
  up(G) {
    if (G.trail.length && closed(G, TUNE.belt.close * 2)) tighten(G);
    G.trail = [];
  },
  step(G, dt) {
    if (!G.trail.length) return;
    G.stroke += dt;
    if (G.stroke > TUNE.belt.time()) snapBelt(G, '画慢了，散了');
  },
};

export const METHODS = { broom, roar, butt, talk, belt };
export const current = () => METHODS[method()];
/** 台上要停下来听人说话了，手里的招式先放下 */
export function handsOff(G) { G.ptr.d = 0; G.charge = 0; G.trail = []; G.ink = 0; G.queued = null; }
