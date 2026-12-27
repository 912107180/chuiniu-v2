// 起哄：有人质问，改口还是嘴硬
import { pick } from '../core/util.js';
import { WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { count } from '../core/sentence.js';
import { save } from '../core/store.js';
import { clap, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { makeFoe } from './foes.js';
import { shout } from './combat.js';

const ANSWER_TIME = 7; // 几秒不答就算改口

export function heckle() {
  const G = game.round;
  const open = game.words.filter(w => w.l === 1 && !G.asked.has(w.id));
  if (!open.length) { G.asked.add('x' + G.asked.size); return; }
  const w = pick(open);
  G.asked.add(w.id);
  G.ask = { id: w.id, l: ANSWER_TIME, m: ANSWER_TIME };
  G.ptr.d = 0; G.charge = 0; G.trail = []; G.ink = 0; G.queued = null;
  tone(520, .12, .14, 'square'); tone(390, .2, .14, 'square', 0, 0, .12);
  emit('ask', G.ask);
}

/** l = 0 改口，2 嘴硬 */
export function reply(l) {
  const G = game.round;
  if (!G?.ask) return;
  const { id } = G.ask;
  G.ask = null;
  emit('answered');
  change(id, l);
  G.slow = .7;
}

/** 改掉一个词，台上的对手马上跟着变 */
export function change(id, l) {
  const G = game.round, st = game.st, w = game.words.find(w => w.id === id);
  if (!w || w.l === l || w.l === 0) return;
  const before = count(), { s } = WORDS[id];
  w.l = l;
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
  if (l === 2 && (id === 'wolf' || id === 'moon') && !G.boss) { G.boss = 1; G.queue.splice(0, 0, 1); G.total++; }
  const remake = e => Object.assign(makeFoe(0, e.x, e.y), { g: e.g });
  if (l === 2 && (id === 'three' || id === 'bug')) G.foes = G.foes.map(remake);
  if (l === 0 && s === 'fo') G.foes = G.foes.map(e => (e.boss ? e : remake(e)));
  G.ate = [7, 7];
  for (const c of G.helpers) c.to = null; // 对手可能换过一批了
  emit('sentence'); emit('hud');
}

function changeCount(G, id, diff) {
  if (diff > 0) {
    for (let i = 0; i < diff; i++) G.queue.push(0);
    G.total += diff;
    return;
  }
  const keep = Math.max(0, count() - (G.total - G.queue.length)), cut = Math.max(0, G.queue.length - keep);
  G.queue.splice(0, cut); G.total -= cut;
  if (id === 'three') return;
  for (const e of G.foes.slice(count() - Math.min(G.out, count()))) { e.dead = 1; G.total--; }
  G.foes = G.foes.filter(e => !e.dead);
}
