// 一局戏：开演、每一帧、收场
import { calm, clamp, hypot, rand } from '../core/util.js';
import { BOSSES, RAID, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { count, foeKind, inSlot, level, method, on, pay, raided, wordMult } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, hiss, startAudio, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { KING, PLAIN, extra, sendRaider, spawn, steer } from './foes.js';
import { applaud, loseFace, shout } from './combat.js';
import { current, ready } from './methods.js';
import { heckle } from './heckle.js';

export const maxFace = () => (level('frail') >= 1 ? 1 : 3);
/** 对手走多快：顶住的质疑越狠越快，踢馆那份只在大块头还站着时算 */
function speed() {
  let k = 1;
  for (const w of game.words) if (w.l === 2 && (w.tier !== RAID || game.round.foes.some(e => e.raid))) k *= TIERS[w.tier ?? 0].speed;
  return Math.min(1.9, Math.min(1.25, k) * (level('quick') === 2 ? 1.75 : level('quick') === 1 ? 1.38 : 1));
}
const NOODLE_TIME = 7; // 面几秒会坨

export function begin() {
  const H = game.stage;
  startAudio();
  game.st.n++; save('st', game.st);
  game.mode = 'play';
  game.round = {
    t: 0,
    queue: [], foes: [], flying: [],       // 候场的、台上的、正在飞出去的
    out: 0, total: 0, spawnIn: .9,         // 打发了几个、一共几个、几秒后再上人
    face: maxFace(), inv: 0, by: '',       // 面子、丢脸后的无敌时间、栽在谁手里
    cd: 0, stun: 0, sore: 0,               // 歇手、发愣、屁股疼
    asked: new Set(), ask: null,           // 被质问过的词、正在被质问的词
    ate: [NOODLE_TIME, NOODLE_TIME],       // 两碗面各剩几秒
    // 扫帚：go 往哪冲，dash 正在冲、碰不着；屁股：big 下一坐更大，squash 刚落地还扁几秒
    hero: { x: H.w / 2, y: H.h * .62, z: 0, jump: null, next: null, safe: 0, go: null, dash: false, big: false, squash: 0 },
    ptr: { d: 0, x: 0, y: 0 },             // 手指
    ink: 0, trail: [], struck: null, swept: 0, queued: null, // 扫帚这一笔，和歇手时先记着的下一笔
    stroke: 0, aim: null,                  // 这一笔划了几秒、扫帚朝哪边
    charge: 0,                             // 憋气几秒了
    helpers: [],                           // 讲服了、正在帮忙劝别人的
    combo: 0, comboLeft: 0, best: 0,       // 连着打发了几个、还剩几秒会断、这局最长多少
    freeze: 0,                             // 打中一片时，台上停住几秒
    fx: [], texts: [], cheer: 0, shake: 0, slow: 0, hint: 2.6,
  };
  addFoes(count() + game.words.reduce((n, w) => n + extra(w), 0));
  if (raided()) sendRaider(game.round.queue.length >> 1);
  emit('begin');
  tone(330, .18, .1); tone(494, .25, .1, 'triangle', 0, 0, .14);
}

/** 狼王、太阳混进候场队列里 */
export function addFoes(n) {
  const G = game.round;
  for (let i = 0; i < n; i++) G.queue.push(PLAIN);
  G.total += n;
  if (level(foeKind()) === 2 && (foeKind() === 'wolf' || foeKind() === 'moon') && !G.boss) {
    G.boss = 1; G.queue.splice(G.queue.length >> 1, 0, KING); G.total++;
  }
}

export const bowl = i => ({ x: i ? game.stage.w - 52 : 52, y: game.stage.h - 86 });
export const granny = () => {
  const H = game.stage;
  return {
    x: level('gran') === 2 ? H.w / 2 + Math.sin(game.round.t * .55 + 1) * H.w * .34 : clamp(H.w / 2 + 84, 0, H.w - 44),
    y: H.h * .62 + 34,
  };
};

/* ---------- 手指 ---------- */
export function down(x, y) {
  const G = game.round;
  if (!G || G.ask) return;
  for (let i = 0; i < level('noodle'); i++) {
    const b = bowl(i);
    if (hypot(x - b.x, y - b.y) < 40) { G.ate[i] = NOODLE_TIME; shout('吸溜', b.x, b.y - 36); hiss(.35, .2, 3200); return; }
  }
  G.ptr = { d: 1, x, y };
  current().down?.(G, x, y);
}
export function move(x, y) {
  const G = game.round;
  if (!G || G.ask || !G.ptr.d) return;
  const { x: ox, y: oy } = G.ptr;
  G.ptr.x = x; G.ptr.y = y;
  current().move?.(G, x, y, ox, oy);
}
export function up() {
  const G = game.round;
  if (!G || !G.ptr.d) return;
  G.ptr.d = 0;
  if (!G.ask) current().up?.(G);
}

/* ---------- 每一帧 ---------- */
export function step(dt) {
  const G = game.round, H = game.stage, h = G.hero, fdt = dt * speed(), M = current();
  G.t += dt; G.hint -= dt; G.inv = Math.max(0, G.inv - dt); G.cd -= dt; G.stun -= dt; G.sore -= dt; h.safe -= dt;
  G.shake = Math.max(0, G.shake - dt * 26); G.cheer -= dt;
  G.comboLeft -= dt; if (G.comboLeft <= 0) G.combo = 0;
  h.x = clamp(h.x, 20, H.w - 20); h.y = clamp(h.y, H.h * .33, H.h - 60);
  if (level('frail') === 2) h.x = clamp(h.x + Math.cos(G.t * .8) * 52 * dt, 40, H.w - 40);

  G.spawnIn -= fdt;
  if (G.spawnIn <= 0 && G.queue.length && G.foes.length < 46) spawn();
  else if (!G.foes.length && G.queue.length && G.spawnIn > .5) G.spawnIn = .5;

  for (let i = 0; i < level('noodle'); i++) {
    G.ate[i] -= dt;
    if (G.ate[i] <= 0) { G.ate[i] = NOODLE_TIME; loseFace('面坨了'); if (game.mode !== 'play') return; }
  }

  M.step?.(G, dt);
  if (!stepFoes(G, dt, fdt, M)) return;
  G.foes = G.foes.filter(e => !e.dead);

  if (!G.queue.length && !G.foes.length) return end(true);
  const k = G.out / G.total, marks = G.total <= 3 ? [.3] : G.total <= 30 ? [.28, .66] : [.2, .48, .76];
  const busy = h.jump || G.trail.length > 1 || G.charge > 0; // 一招使到一半不打断
  if (G.asked.size < marks.length && k >= marks[G.asked.size] && !busy) heckle();
}

/** 对手挨个走一步。这一局中途结束了就返回 false */
function stepFoes(G, dt, fdt, M) {
  const h = G.hero, H = game.stage, gran = on('gran') ? granny() : null;
  const es = G.foes, N = es.length, talking = G.ptr.d && ready();
  let served = 0;
  for (const e of es) {
    if (e.dead) continue;
    e.t += fdt; e.fl -= dt;
    const forGran = e.g && gran, T = forGran ? gran : h;
    let dx = T.x - e.x, dy = T.y - e.y, d = hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d, go = steer(e, ux, uy, d, fdt);
    M.sway?.(G, e, go, ux, uy, d, forGran);

    if (M.talkTo?.(G, e, dt, fdt, go, talking)) {
      if (e.tk >= 1) { M.won(G, e); served++; continue; }
    } else e.tk = Math.max(0, e.tk - dt * .4);

    e.x += (ux * go.v + go.sx) * fdt + e.kx * dt;
    e.y += (uy * go.v + go.sy) * fdt + e.ky * dt;
    e.kx *= Math.exp(-dt * 5); e.ky *= Math.exp(-dt * 5);
    if (on('drunk')) e.x += Math.sin(G.t * 1.5 + e.ph) * 24 * dt;

    // 随机抽几个邻居互相挤开，省得两两都算
    for (let j = 0; j < 4; j++) {
      const o = es[(Math.random() * N) | 0];
      if (o === e || o.dead) continue;
      const ax = e.x - o.x, ay = e.y - o.y, z = ax * ax + ay * ay, mr = (e.r + o.r) * .8;
      if (z < mr * mr && z > .01) { const s = Math.sqrt(z), u = (mr - s) * .2; e.x += ax / s * u; e.y += ay / s * u; }
    }

    const dodge = !forGran && (h.jump || h.dash || (h.safe > 0 && !e.raid)); // 踢馆的不管你有没有保护
    d = hypot(T.x - e.x, T.y - e.y);
    if (d < e.r * .75 + 13 && !dodge) {
      if (G.inv <= 0) {
        const why = blame(e, forGran);
        if (!e.boss) { e.dead = 1; G.out++; G.fx.push({ k: 'r', x: e.x, y: e.y, r: 34, l: .25, m: .25 }); }
        else { e.kx = -ux * 380; e.ky = -uy * 380; }
        loseFace(why);
        if (game.mode !== 'play') return false;
      } else { e.kx = -ux * 230; e.ky = -uy * 230; }
    }

    if (e.t > .3) { // 闭着眼时，隔一阵才听见一次动静
      e.pt += dt / (level('eyes') === 2 ? 2 : 1.05);
      if (e.pt > 1) {
        e.pt -= 1; e.px = e.x; e.py = e.y; e.pl = .75;
        if (on('eyes') && N < 30) tone(260 + 500 * clamp(1 - d / 260, 0, 1), .09, .05, 'triangle', 0, (e.x - H.w / 2) / (H.w / 2));
      }
      e.pl -= dt;
    }
  }
  if (served) { tone(620, .12, .1); applaud(served); }
  return true;
}

/** “你被一只大鹅拧了” */
function blame(e, forGran) {
  const d = WORDS[e.k];
  const who = e.boss ? (e.raid ? '踢馆的' : '') + BOSSES[e.k] : (d.u === '个' ? '一个' : '一只') + (level(e.k) === 0 ? d.a : d.t);
  return (forGran ? '奶奶' : '你') + '被' + who + { moon: '砸中了', bug: '叮了', goose: '拧了', wolf: '咬了' }[e.k];
}

/** 特效、飘字、飞出去的对手：质问时停住，慢动作时跟着慢 */
export function stepFx(dt) {
  const G = game.round;
  for (const f of G.fx) f.l -= dt;
  G.fx = G.fx.filter(f => f.l > 0);
  for (const t of G.texts) { t.l -= dt; t.y -= 22 * dt; }
  G.texts = G.texts.filter(t => t.l > 0);
  for (const f of G.flying) {
    f.l -= dt; f.e.x += f.vx * dt; f.e.y += f.vy * dt;
    if (!f.nice && !f.flat) f.vy += 700 * dt;
    f.a += f.va * dt;
  }
  G.flying = G.flying.filter(f => f.l > 0);
}

/* ---------- 收场 ---------- */
export function end(win) {
  const G = game.round;
  game.mode = win ? 'win' : 'lose';
  game.ending = {
    win, t: 0, left: G.total - G.out, by: G.by, v: pay(), best: G.best,
    rain: Array.from({ length: 26 }, () => [Math.random(), Math.random(), rand(.5, 1)]),
  };
  if (win) {
    game.st.win++; clap();
    if (raided()) game.st.raidWin++;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, .12, 'triangle', 0, 0, i * .09));
  } else { hiss(.5, .5, 700); tone(500, .6, .25, 'sawtooth', 50); }
  save('st', game.st);
  G.ptr.d = 0;
  if (win) game.ending.encores = pickEncores();
  emit('end');
}

/** “就这？”——抽三个能往上加的词 */
function pickEncores() {
  const pool = Object.keys(WORDS).filter(k => (WORDS[k].s === 'st' || WORDS[k].s === 'ex') && level(k) < 0), got = [];
  const more = level('three') >= 0 ? 'twelve' : level('twelve') >= 0 ? 'hundred' : '';
  if (more && WORDS[more].m > wordMult(inSlot('nu')[0])) pool.push(more); // 嘴硬过的数量可能已经更值钱，换掉反而亏
  while (got.length < 3 && pool.length) got.push(...pool.splice((Math.random() * pool.length) | 0, 1));
  return got;
}

/** 把加码的词接到这句话上，再演一遍 */
export function encore(id) {
  if (WORDS[id].s === 'nu') game.words = game.words.filter(w => WORDS[w.id].s !== 'nu');
  game.words.push({ id, l: 1 });
  game.st.up++;
  begin();
}
/** 原话再讲一遍 */
export function retry() {
  game.st.re++;
  game.words.forEach(w => { w.l = 1; w.tier = 0; });
  begin();
}
