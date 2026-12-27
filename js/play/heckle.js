// 起哄：台下抓住一句话质疑，往三个方向圆，或者改口
import { clamp, pick } from '../core/util.js';
import { BOSSES, HECKLERS, RAID, RAIDERS, TIERS, WORDS } from '../data/words.js';
import { DIRS, FACTS, SCALES, kindAt } from '../data/facts.js';
import { game } from '../core/state.js';
import { count, foeKind, raided, scale, unit, wordText } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { PLAIN, callKing, extra, makeFoe, sendRaider } from './foes.js';
import { shout } from './combat.js';
import { maxFace } from './round.js';

const SAFE_AFTER = 1.2; // 答完几秒内碰不着，免得手忙脚乱时被撞
const FOLLOW = .7;      // 多大机会追着刚补的那句问，其余时候回头问开头的词

/** 能拿来当面对质的话：自己成句的才行，“三”“狼”这种单个的词不算 */
const said = () => [...game.words.filter(w => w.l && !['nu', 'fo'].includes(WORDS[w.id].s)), ...game.facts.filter(f => !f.of)];
const quote = x => (x.k ? x.t : wordText(x));

/** 抽一档质疑难度 */
export function rollTier() {
  const no = raided() || said().length < 2;
  if (game.tier >= 0) return game.tier === RAID && no ? RAID - 1 : game.tier;
  const weights = TIERS.map((t, i) => (i === RAID && (no || game.st.n <= 1) ? 0 : t.w));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return Math.max(0, weights.findIndex(w => (r -= w) < 0));
}

/** 抓哪句话：刚补的那句，或者开头还没问过的词 */
function pickTarget() {
  const words = game.words.filter(w => w.l === 1 && !w.asked), fact = game.facts.filter(f => !f.asked && FACTS[f.k].up).at(-1);
  return fact && (!words.length || Math.random() < FOLLOW) ? fact : pick(words);
}

/** 三个方向各怎么圆：k 台上的变化，t 台词，of 把开头哪个词说大 */
function answersTo(x, raid) {
  if (raid) return DIRS.map((_, d) => { const k = kindAt(clamp(scale() + 1, 2, SCALES.length - 1), d); return { d, k, t: FACTS[k].t }; });
  if (x.k) return FACTS[x.k].up.map((t, d) => ({ d, k: kindAt(FACTS[x.k].s + 1, d), t }));
  const w = WORDS[x.id];
  return w.up.map((a, d) => (a ? { d, k: a[0], t: a[1] }
    : { d, k: d === 1 ? 'tough' : 'mess', t: w.b + (w.s === 'nu' && x.id !== 'three' ? unit() : ''), of: x.id }));
}

function question(x, raid) {
  if (raid) return `那天我也在！你说“${quote(pick(said().slice(0, -1)))}”，又说“${quote(x)}”，哪句是真的？领头的${BOSSES[foeKind()]}你怎么没提？`;
  return x.k ? `“${x.t}”？${FACTS[x.k].q}` : WORDS[x.id].q;
}

export function heckle() {
  const G = game.round;
  G.asks++;
  const tier = rollTier(), raid = tier === RAID, { secs, shut } = TIERS[tier];
  const x = raid ? said().at(-1) : pickTarget();
  if (!x) return;
  const answers = answersTo(x, raid);
  for (const d of shut) answers[d === 'last' ? game.facts.at(-1)?.d ?? 0 : d].no = '台下不爱听这个';
  x.asked = true;
  G.ask = { x, tier, who: pick(raid ? RAIDERS : HECKLERS), q: question(x, raid), answers, l: secs, m: secs }; // l 还剩几秒，到点算改口
  G.ptr.d = 0; G.charge = 0; G.trail = []; G.ink = 0; G.queued = null;
  if (raid) tone(90, .7, .3, 'sawtooth', 45);
  tone(520, .12, .14, 'square'); tone(390, .2, .14, 'square', 0, 0, .12);
  emit('ask', G.ask);
}

/** d 是往哪个方向圆（0 夸自己 1 夸敌人 2 补环境），-1 改口 */
export function reply(d) {
  const G = game.round, A = G?.ask;
  if (!A || A.answers[d]?.no) return;
  G.ask = null;
  emit('answered');
  if (d < 0) takeBack(A.x); else patch(A.answers[d], A);
  G.slow = .7;
}

/** 圆上了：补一句话，台上马上跟着变 */
function patch({ d, k, t, of }, { tier, who }) {
  const G = game.round, st = game.st, before = scale(), f = { k, t, d, tier, of };
  if (tier === RAID) f.who = who;
  game.facts.push(f);
  st.hard++; if (f.who) st.raid++;
  save('st', st);
  shout(scale() > before ? `编到${SCALES[scale()]}了！` : '圆回来了！', G.hero.x, G.hero.y - 70, 1); G.cheer = .8; clap();

  if (of) change(of, 2);
  if (k === 'iron') G.iron++;
  if (k === 'armor') G.foes = G.foes.map(remake);
  const n = extra(f);
  if (n) { for (let i = 0; i < n; i++) G.queue.push(PLAIN); G.total += n; G.spawnIn = Math.min(G.spawnIn, .3); }
  callKing();
  if (f.who) { sendRaider(); saveFace(G); }
  G.hint = 2.4; emit('hint', t);
  settle(G);
}

/** 改口：开头的词换个小的说法，后来补的就当没说过 */
function takeBack(x) {
  if (!x.k || x.of) return change(x.of ?? x.id, 0);
  game.facts = game.facts.filter(f => f !== x);
  backDown(game.round);
  settle(game.round);
}
function backDown(G) {
  game.st.soft++; save('st', game.st);
  shout('改口了', G.hero.x, G.hero.y - 70, 1); tone(400, .25, .12, 'sine', 220);
}

const remake = e => (e.boss ? e : Object.assign(makeFoe(PLAIN, e.x, e.y), { g: e.g }));

/** 改掉开头的一个词，台上的对手马上跟着变。l = 0 改口，2 说得更大 */
export function change(id, l) {
  const G = game.round, w = game.words.find(w => w.id === id);
  if (!w || w.l === l || w.l === 0) return;
  const before = count(), { s } = WORDS[id];
  w.l = l;
  if (l === 0) {
    game.facts = game.facts.filter(f => f.of !== id);
    if (id === 'frail') G.face = 3;
    backDown(G);
  }

  if (s === 'nu') changeCount(G, id, count() - before);
  if (l === 2 && (id === 'three' || id === 'bug')) G.foes = G.foes.map(remake);
  if (l === 0 && s === 'fo') G.foes = G.foes.map(remake);
  settle(G);
}

/** 话说完了，台上重新开始之前收拾一下 */
function settle(G) {
  G.ate = [7, 7];
  G.hero.safe = SAFE_AFTER;
  for (const c of G.helpers) c.to = null; // 对手可能换过一批了
  emit('sentence'); emit('hud');
}

/** 顶住踢馆的，先补点面子再打 */
function saveFace(G) {
  if (G.face >= maxFace()) return;
  const { face } = TIERS[RAID];
  G.face = Math.min(maxFace(), G.face + face);
  shout('有人递了碗茶，面子' + (G.face === maxFace() ? '回满' : '+' + face), G.hero.x, G.hero.y - 98, 1);
}

function changeCount(G, id, diff) {
  if (diff > 0) {
    for (let i = 0; i < diff; i++) G.queue.push(PLAIN);
    G.total += diff;
    return;
  }
  // 只减普通的，大块头不会因为改口就没了
  const keep = Math.max(0, count() - (G.total - G.queue.length)), plain = G.queue.filter(b => b === PLAIN).length;
  const cut = Math.min(Math.max(0, G.queue.length - keep), plain);
  for (let i = 0; i < cut; i++) G.queue.splice(G.queue.lastIndexOf(PLAIN), 1);
  G.total -= cut;
  if (id === 'three') return;
  for (const e of G.foes.slice(count() - Math.min(G.out, count()))) if (!e.boss) { e.dead = 1; G.total--; }
  G.foes = G.foes.filter(e => !e.dead);
}
