// 小插曲：讲到一半，那天又出了什么事。选一种接法，有的得当场演出来
import { pick } from '../core/util.js';
import { EVENTS } from '../data/events.js';
import { FACTS } from '../data/facts.js';
import { game } from '../core/state.js';
import { jot } from '../core/knowledge.js';
import { line } from '../core/lines.js';
import { has, scale } from '../core/sentence.js';
import { clap, tone } from '../core/audio.js';
import { emit } from '../core/bus.js';
import { shout } from './combat.js';
import { handsOff } from './methods.js';
import { judge, more, retract, tell } from './heckle.js';

/** 开讲几秒后来第一个、之后隔几秒再来一个 */
export const FIRST = 7, GAP = 14;
const LEAP = 2;      // 一步最多跨几个尺度，再远就接不上了
const SHOW_PAY = 1.5; // 演成了赏钱乘几倍

/** 跟故事对得上、这一局还没出过的，随机抽一个 */
export function nextEvent(G) {
  return pick(Object.keys(EVENTS).filter(id => !G.events.includes(id) && EVENTS[id].when.some(has)));
}

export function stepEvents(G, dt) {
  G.eventIn -= dt;
  if (G.eventIn > 0 || G.quiet > 0 || G.slip || G.show) return;
  const id = nextEvent(G);
  if (id) openEvent(id); else G.eventIn = 5;
}

export function openEvent(id) {
  const G = game.round;
  G.events.push(id); jot('events', id);
  const answers = EVENTS[id].up.map((_, i) => {
    const a = judge(line(`e.${id}.${i}`));
    if (!a.no && FACTS[a.k].s > scale() + LEAP) a.no = '扯得太远了，先把故事编大点';
    return a;
  });
  G.event = { id, t: EVENTS[id].t, answers };
  handsOff(G);
  tone(300, .2, .12, 'triangle', 500); tone(600, .3, .1, 'triangle', 400, 0, .16);
  emit('event', G.event);
}

export function chooseEvent(i) {
  const G = game.round, a = G?.event?.answers[i];
  if (!a || a.no) return;
  G.event = null; G.eventIn = GAP; G.slow = .7;
  emit('answered');
  const f = tell(a);
  if (a.show && game.mode === 'play') startShow(G, f, a.show);
}

/* ---------- 说了大话，当场演出来 ---------- */
function startShow(G, f, [need, secs]) {
  G.show = { f, need, l: secs, got: 0, hit: false };
  const lack = (need || 2) - G.queue.length - G.foes.length; // 人不够就再叫几个，不然没法演
  if (lack > 0) more(G, lack);
  G.spawnIn = Math.min(G.spawnIn, .3);
  G.hint = 2; emit('hint', '演给他们看！');
}

export function stepShow(G, dt) {
  const S = G.show;
  if (!S) return;
  if (!game.facts.includes(S.f)) { G.show = null; return; } // 已经改口了
  S.l -= dt;
  const empty = !G.queue.length && !G.foes.length;
  if (S.need ? S.got >= S.need : !S.hit && (S.l <= 0 || empty)) return finishShow(G, true);
  if (S.hit || S.l <= 0 || empty) finishShow(G, false);
}

function finishShow(G, ok) {
  const { f } = G.show;
  G.show = null;
  if (ok) {
    f.show = SHOW_PAY; G.cheer = 1.2; clap();
    shout('演出来了！', G.hero.x, G.hero.y - 98, 1); emit('sentence'); emit('hud');
  } else {
    shout('没演成，这句不算', G.hero.x, G.hero.y - 98, 1); tone(300, .4, .14, 'sawtooth', 120);
    retract(f);
  }
}
