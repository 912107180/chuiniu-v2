// 起哄：台下抓住一句话质疑，往三个方向圆，或者改口。说漏了嘴会被当面对质
import { clamp, pick } from '../core/util.js';
import { BOSSES, HECKLERS, NEIGHBOR, RAID, RAIDERS, TIERS, WORDS } from '../data/words.js';
import { CLASHES, DIRS, FACTS, SCALES, kindAt } from '../data/facts.js';
import { STORIES } from '../data/stories.js';
import { game } from '../core/state.js';
import { heard, topScale } from '../core/knowledge.js';
import { line } from '../core/lines.js';
import { count, foeKind, has, raided, scale, told, wordText } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { PLAIN, callKing, extra, makeFoe, sendRaider } from './foes.js';
import { shout } from './combat.js';
import { handsOff } from './methods.js';
import { tryTrick } from './tricks.js';
import { end, maxFace } from './round.js';

const SAFE_AFTER = 1.2; // 答完几秒内碰不着，免得手忙脚乱时被撞
const QUIET = 2.5;      // 答完几秒内不再来人打岔
const FOLLOW = .7;      // 多大机会追着刚补的那句问，其余时候回头问开头的词
const CAUGHT = 3;       // 说漏嘴几秒后被当面对质
const FACE_OFF = 10;    // 对质时几秒内要答上来

/** 能拿来当面对质的话：自己成句的才行，“三”“狼”这种单个的词不算 */
const said = () => [...game.words.filter(w => w.l && !['nu', 'fo'].includes(WORDS[w.id].s)), ...game.facts.filter(f => !f.of)];
const quote = x => (x.k ? x.t : wordText(x));
/** 说过的某样东西，当时的原话 */
const said1 = id => quote(game.facts.filter(f => f.k === id).at(-1) ?? game.words.find(w => w.id === id));

/** 抽一档质疑难度 */
export function rollTier() {
  const no = raided() || said().length < 2;
  if (game.tier >= 0) return game.tier === RAID && no ? RAID - 1 : game.tier;
  const weights = TIERS.map((t, i) => (i === RAID && (no || game.st.n <= 1) ? 0 : t.w));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return Math.max(0, weights.findIndex(w => (r -= w) < 0));
}

/** 抓哪句话：刚补的那句，或者开头还没问过的词。编到见识的头了就没得往下问 */
function pickTarget() {
  const words = game.words.filter(w => w.l === 1 && !w.asked);
  const fact = game.facts.filter(f => !f.asked && FACTS[f.k].up && FACTS[f.k].s < topScale()).at(-1);
  return fact && (!words.length || Math.random() < FOLLOW) ? fact : pick(words);
}

/* ---------- 有哪些说法 ---------- */
/** 说这个，和前面哪句对不上。对得上就是 undefined */
export function clashWith(k) {
  for (const [a, b, ask] of CLASHES) {
    const other = a === k ? b : b === k ? a : '';
    if (other && has(other)) return { with: said1(other), ask };
  }
}
/** 标出这句说不说得了：no 是说不了的原因，clash 是和前面对不上的地方 */
export function judge(a) {
  const f = FACTS[a.k];
  if (f.story && !heard(f.story)) a.no = `没听过“${STORIES[f.story].t}”，编不出来`;
  else if (f.s > topScale()) a.no = `没听过“${STORIES.moon.t}”，编不出来`;
  else a.clash = clashWith(a.k);
  return a;
}
/** 前后哪两句都对得上的三种说法，踢馆和对质时用 */
const bridges = () => DIRS.map((_, d) => line('t.' + kindAt(clamp(scale() + 1, 2, topScale()), d)));
/** 听来的故事也能拿来圆，一个只用一次。不能一步跨太远 */
function fromStory(x) {
  const k = pick(Object.keys(FACTS).filter(k => FACTS[k].story && heard(FACTS[k].story) && !told(k) && FACTS[k].s <= scale() + 1));
  if (!k) return [];
  const a = judge(line('t.' + k)), aboutFoe = x.k ? x.d === 1 : WORDS[x.id].s === 'fo';
  return [{ ...a, story: FACTS[k].story, t: (aboutFoe ? '管它呢，' : '') + a.t }];
}

/* ---------- 开口问 ---------- */
const heckler = x => pick(HECKLERS.filter(h => h.ask.includes(x.k ? x.d : WORDS[x.id].s)));

export function heckle() {
  const G = game.round;
  G.asks++;
  const tier = rollTier(), { secs, shut } = TIERS[tier];
  if (tier === RAID) {
    const x = said().at(-1), other = pick(said().slice(0, -1));
    x.asked = true;
    return ask({ x, tier, who: pick(RAIDERS), answers: bridges(),
      q: `那天我也在！你说“${quote(other)}”，又说“${quote(x)}”，哪句是真的？领头的${BOSSES[foeKind()]}你怎么没提？` }, secs);
  }
  const x = pickTarget();
  if (!x) return;
  x.asked = true;
  const answers = DIRS.map((_, d) => judge(line(`${x.k ? 'f.' + x.k : 'w.' + x.id}.${d}`))), who = heckler(x);
  for (const d of shut) answers[d === 'last' ? game.facts.at(-1)?.d ?? 0 : d].no = '台下不爱听这个';
  ask({ x, tier, who: who.t, answers: [...answers, ...fromStory(x)], q: who.say + (x.k ? `“${x.t}”？${FACTS[x.k].q}` : WORDS[x.id].q) }, secs);
}

/** 说漏嘴了，有人当面对质。对不上的那句要是已经改口了，就算了 */
export function confront() {
  const G = game.round, { f } = G.slip, c = game.facts.includes(f) && clashWith(f.k);
  G.slip = null;
  if (c) ask({ x: f, tier: 1, clash: true, who: NEIGHBOR, answers: bridges(), q: `你前头说“${c.with}”，后头又说“${f.t}”。${c.ask}` }, FACE_OFF);
}

function ask(A, secs) {
  const G = game.round;
  G.ask = Object.assign(A, { l: secs, m: secs }); // l 还剩几秒
  handsOff(G);
  if (A.tier === RAID) tone(90, .7, .3, 'sawtooth', 45);
  tone(520, .12, .14, 'square'); tone(390, .2, .14, 'square', 0, 0, .12);
  emit('ask', A);
}

/* ---------- 回答 ---------- */
/** i 是选第几句，-1 改口 */
export function reply(i) {
  const G = game.round, A = G?.ask, a = A?.answers[i];
  if (!A || (i >= 0 && (!a || a.no))) return;
  G.ask = null;
  emit('answered');
  G.slow = .7;
  if (i < 0) return takeBack(A.x);
  game.st.hard++;
  if (A.tier === RAID) game.st.raid++;
  tell(a, A.tier, A.tier === RAID ? A.who : undefined);
}
/** 到点了还没答上来：平时算改口，当面对质就是露馅 */
export function timeUp() {
  if (!game.round.ask.clash) return reply(-1);
  const { x } = game.round.ask;
  game.round.ask = null;
  end(false, `${NEIGHBOR}追着“${x.t}”问，你半天没接上话`);
}

/** 说出一句新的：写进故事，台上马上跟着变。圆谎和插曲都走这里 */
export function tell({ src, k, t, d, of, clash }, tier = 0, who) {
  const G = game.round, st = game.st, before = scale(), f = { src, k, t, d, of, tier };
  if (who) f.who = who;
  game.facts.push(f);
  st.top = Math.max(st.top, scale()); save('st', st);
  if (clash && ++G.slips > 1) { end(false, `前头说“${clash.with}”，后头又说“${t}”，这回没人信了`); return f; }
  if (clash) G.slip = { f, l: CAUGHT };
  shout(scale() > before ? `编到${SCALES[scale()]}了！` : '圆回来了！', G.hero.x, G.hero.y - 70, 1); G.cheer = .8; clap();
  G.hint = 2.4; emit('hint', t);

  if (of) change(of, 2);
  if (k === 'iron') G.iron++;
  if (k === 'reborn') G.lives++;
  if (k === 'armor') G.foes = G.foes.map(remake);
  const n = extra(f);
  if (n) { more(G, n); G.spawnIn = Math.min(G.spawnIn, .3); }
  callKing();
  if (who) { sendRaider(); saveFace(G); }
  tryTrick(f);
  settle(G);
  return f;
}
/** 一句话当没说过 */
export function retract(f) {
  const G = game.round;
  game.facts = game.facts.filter(v => v !== f);
  if (f.k === 'iron') G.iron = Math.max(0, G.iron - 1);
  if (f.k === 'reborn') G.lives = Math.max(0, G.lives - 1);
  settle(G);
}

/** 改口：开头的词换个小的说法，后来补的就当没说过 */
function takeBack(x) {
  if (!x.k || x.of) return change(x.of ?? x.id, 0);
  backDown(game.round);
  retract(x);
}
function backDown(G) {
  game.st.soft++; save('st', game.st);
  shout('改口了', G.hero.x, G.hero.y - 70, 1); tone(400, .25, .12, 'sine', 220);
}

const remake = e => (e.boss ? e : Object.assign(makeFoe(PLAIN, e.x, e.y), { g: e.g }));
/** 再叫几个普通的来候场 */
export function more(G, n) {
  for (let i = 0; i < n; i++) G.queue.push(PLAIN);
  G.total += n;
}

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
  G.hero.safe = SAFE_AFTER; G.quiet = QUIET;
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
  if (diff > 0) return more(G, diff);
  // 只减普通的，大块头不会因为改口就没了
  const keep = Math.max(0, count() - (G.total - G.queue.length)), plain = G.queue.filter(b => b === PLAIN).length;
  const cut = Math.min(Math.max(0, G.queue.length - keep), plain);
  for (let i = 0; i < cut; i++) G.queue.splice(G.queue.lastIndexOf(PLAIN), 1);
  G.total -= cut;
  if (id === 'three') return;
  for (const e of G.foes.slice(count() - Math.min(G.out, count()))) if (!e.boss) { e.dead = 1; G.total--; }
  G.foes = G.foes.filter(e => !e.dead);
}
