// 起哄：有人质问，改口还是嘴硬
import { pick } from '../core/util.js';
import { RAID, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { count, raided } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { KING, PLAIN, extra, makeFoe, sendRaider } from './foes.js';
import { shout } from './combat.js';
import { maxFace } from './round.js';

const SAFE_AFTER = 1.2; // 答完几秒内碰不着，免得手忙脚乱时被撞

/** 抽一档质疑难度 */
export function rollTier() {
  const no = raided();
  if (game.tier >= 0) return game.tier === RAID && no ? RAID - 1 : game.tier;
  const weights = TIERS.map((t, i) => (i === RAID && (no || game.st.n <= 1) ? 0 : t.w));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return Math.max(0, weights.findIndex(w => (r -= w) < 0));
}

export function heckle() {
  const G = game.round;
  const open = game.words.filter(w => w.l === 1 && !G.asked.has(w.id));
  if (!open.length) { G.asked.add('x' + G.asked.size); return; }
  const w = pick(open);
  G.asked.add(w.id);
  const tier = rollTier(), { secs } = TIERS[tier]; // 几秒不答就算改口
  G.ask = { id: w.id, tier, l: secs, m: secs };
  G.ptr.d = 0; G.charge = 0; G.trail = []; G.ink = 0; G.queued = null;
  if (tier === RAID) tone(90, .7, .3, 'sawtooth', 45);
  tone(520, .12, .14, 'square'); tone(390, .2, .14, 'square', 0, 0, .12);
  emit('ask', G.ask);
}

/** l = 0 改口，2 嘴硬 */
export function reply(l) {
  const G = game.round;
  if (!G?.ask) return;
  const { id, tier } = G.ask;
  G.ask = null;
  emit('answered');
  change(id, l, tier);
  G.slow = .7;
}

/** 改掉一个词，台上的对手马上跟着变。tier 是嘴硬时顶住的那一档质疑 */
export function change(id, l, tier = 0) {
  const G = game.round, st = game.st, w = game.words.find(w => w.id === id);
  if (!w || w.l === l || w.l === 0) return;
  const before = count(), { s } = WORDS[id];
  w.l = l; w.tier = l === 2 ? tier : 0;
  if (l === 0) {
    st.soft++;
    if (id === 'frail') G.face = 3;
    shout('改口了', G.hero.x, G.hero.y - 70, 1); tone(400, .25, .12, 'sine', 220);
  } else {
    st.hard++;
    shout('嘴硬！', G.hero.x, G.hero.y - 70, 1); G.cheer = .8; clap();
  }
  save('st', st);

  if (s === 'nu') changeCount(G, id, count() - before);
  if (l === 2 && (id === 'wolf' || id === 'moon') && !G.boss) { G.boss = 1; G.queue.splice(0, 0, KING); G.total++; }
  const remake = e => (e.boss ? e : Object.assign(makeFoe(PLAIN, e.x, e.y), { g: e.g }));
  if (l === 2 && (id === 'three' || id === 'bug')) G.foes = G.foes.map(remake);
  if (l === 0 && s === 'fo') G.foes = G.foes.map(remake);
  if (l === 2) stand(G, w);
  G.ate = [7, 7];
  G.hero.safe = SAFE_AFTER;
  for (const c of G.helpers) c.to = null; // 对手可能换过一批了
  emit('sentence'); emit('hud');
}

/** 顶住了这一档质疑：多来几个，踢馆的带上大块头，再补点面子 */
function stand(G, w) {
  const n = extra(w), T = TIERS[w.tier];
  for (let i = 0; i < n; i++) G.queue.push(PLAIN);
  G.total += n;
  if (w.tier === RAID) { game.st.raid++; save('st', game.st); sendRaider(); }
  if (!T.face || G.face >= maxFace()) return;
  G.face = Math.min(maxFace(), G.face + T.face);
  shout('有人递了碗茶，面子' + (G.face === maxFace() ? '回满' : '+' + T.face), G.hero.x, G.hero.y - 98, 1);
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
