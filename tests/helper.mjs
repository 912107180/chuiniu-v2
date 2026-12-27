// 不开浏览器，直接演一局
import { WORDS } from '../js/data/words.js';
import { FACTS } from '../js/data/facts.js';
import { game } from '../js/core/state.js';
import { begin, down, move, step, stepFx, up } from '../js/play/round.js';
import { makeFoe } from '../js/play/foes.js';

export { game, down, move, stepFx, up };
const START = { st: 'one', me: 'broom', nu: 'three', fo: 'bug' };

/** 开一局，清空台上的人，由测试自己摆。hold 留几个候场的，免得一打完就散场；facts 已经补过的话，写变化的名字；
 stories 听过哪些故事。不会自己冒出小插曲 */
export function stage(words = {}, { hold = 1, facts = [], stories = ['tiger', 'moon'] } = {}) {
  game.stories = [...stories]; game.base = 1;
  game.words = Object.values({ ...START, ...words }).map(id => ({ id, l: 1 }));
  for (const w of game.words) if (!WORDS[w.id]) throw new Error('没有这个词：' + w.id);
  game.facts = facts.map(k => ({ k, t: k, d: FACTS[k].d, tier: 0 }));
  begin();
  const G = game.round;
  G.queue = Array(hold).fill(0); G.total = hold; G.spawnIn = 1e9; G.asks = 9; G.boss = 0; G.eventIn = 1e9;
  return G;
}
/** 在 (x, y) 摆一个原地不动的对手 */
export function put(G, x, y, props = {}) {
  const e = Object.assign(makeFoe(0, x, y), { stn: 1e9 }, props);
  G.foes.push(e); G.total++;
  return e;
}
export function run(seconds, dt = 1 / 60) {
  for (let t = 0; t < seconds && game.mode === 'play'; t += dt) { game.round.spawnIn = 1e9; step(dt); }
}
