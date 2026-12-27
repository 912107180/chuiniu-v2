// 圆谎编出来的东西，在台上真的有用吗
import test from 'node:test';
import assert from 'node:assert/strict';
import { down, game, put, run, stage } from './helper.mjs';
import { begin } from '../js/play/round.js';
import { KING, spawn } from '../js/play/foes.js';
import { hit } from '../js/play/combat.js';
import { TUNE } from '../js/play/methods.js';
import { shipX } from '../js/play/facts.js';
import { FACTS } from '../js/data/facts.js';

const on = (k, words) => stage({ st: 'drunk', me: 'talk', fo: 'bug', ...words }, { facts: [k] });
const near = G => put(G, G.hero.x + 100, G.hero.y);

test('铁布衫：硬挨一下不丢脸，第二下照样丢', () => {
  const G = on('iron'), h = G.hero;
  put(G, h.x, h.y); run(.1); assert.equal(G.face, 3); assert.equal(G.iron, 0);
  G.inv = 0; put(G, h.x, h.y); run(.1); assert.equal(G.face, 2);
});
test('身法：对手到了跟前走得慢，还往旁边偏', () => {
  const walk = facts => { const G = stage({ fo: 'moon', st: 'one' }, { facts }), e = put(G, G.hero.x - 120, G.hero.y, { stn: 0, sd: 1 }), { x, y } = e; run(.4); return [e.x - x, Math.abs(e.y - y)]; };
  const [far, side] = walk([]), [far2, side2] = walk(['fist']);
  assert.ok(far2 < far * .8 && side2 > side + 10);
});
test('力气大：打发一个，旁边的震开', () => {
  const G = on('power'), a = put(G, 100, 200), b = put(G, 130, 200);
  hit(a, 1, 0, 9); assert.ok(b.kx > 100);
});
test('铁甲：多挨一下，挨过就掉甲', () => {
  const G = on('armor'), e = put(G, 100, 200);
  assert.equal(hit(e, 1, 0, 2), 0); assert.ok(e.arm && e.hp < e.m); assert.equal(hit(e, 1, 0, 2), 1);
});
test('包抄：多来几个，两边一起上', () => {
  game.words = ['one', 'broom', 'twelve', 'goose'].map(id => ({ id, l: 1 }));
  game.facts = [{ k: 'pack', t: '', d: 1, tier: 0 }]; begin();
  const G = game.round; assert.equal(G.total, 15);
  spawn(); assert.equal(G.foes.length, 2); assert.ok(Math.min(...G.foes.map(e => e.x)) < 0 && Math.max(...G.foes.map(e => e.x)) > game.stage.w);
});
test('打雷：先亮圈再劈，不往主角身边劈；自己走进圈里会挨劈', () => {
  const G = on('storm'), h = G.hero;
  const e = put(G, 60, 200); near(G).x = h.x + 60;
  run(.6); assert.ok(G.strike && Math.hypot(G.strike.x - h.x, G.strike.y - h.y) > 90); assert.ok(!e.dead);
  run(1); assert.ok(e.dead); assert.equal(G.face, 3);
  G.strike = { x: h.x, y: h.y, l: .05 }; run(.1); assert.equal(G.face, 2);
});
test('下雪：会摔跤，离得远的才滑过来', () => {
  const G = on('snow'), real = Math.random; Math.random = () => 0;
  try {
    const far = put(G, 10, 200, { stn: 0, t: 1 }), close = put(G, G.hero.x + 120, G.hero.y, { stn: 0, t: 1 });
    run(.02); assert.ok(far.slip > 0 && close.slip > 0); assert.ok(far.kx > 80 && Math.abs(close.kx) < 1);
  } finally { Math.random = real; }
});
test('带电、放光：隔一会儿收拾一个', () => {
  for (const k of ['bolt', 'laser']) { const G = on(k), e = near(G); run(5.2); assert.ok(e.dead, k); }
});
test('成精：越走越大', () => {
  const G = on('demon'), e = put(G, 60, 200), { r } = e; run(3); assert.ok(e.r > r * 1.3);
});
test('山神翻身：全站不稳', () => {
  const G = on('quake'), e = put(G, 60, 200, { stn: 0 }); run(.55); assert.ok(G.quake > 0 && e.stn > 0);
});
test('外星人飘着走，飞船的光照到就飘起来', () => {
  const wave = facts => { const G = stage({ fo: 'moon' }, { facts }), e = put(G, 40, G.hero.y, { stn: 0, ph: 0 }), { y } = e; run(.5); return Math.abs(e.y - y); };
  assert.ok(wave(['alien']) > wave([]) + 10);
  const G = on('ship'), e = put(G, shipX(), 200, { stn: 0 }); run(.2); assert.ok(e.lift > 5);
});
test('光之巨人、秘籍：五种招式都变大', () => {
  for (const m of ['broom', 'roar', 'butt', 'talk', 'belt']) {
    stage({ me: m }); const small = TUNE[m].reach();
    stage({ me: m }, { facts: ['giant'] }); assert.ok(TUNE[m].reach() > small * 1.3, m);
    stage({ me: m }, { facts: ['manual'] }); assert.ok(TUNE[m].reach() > small * 1.1, m);
  }
});
test('降龙十八掌：一条线上的全掀开，背后的不管', () => {
  const G = on('palm'), h = G.hero, line = [60, 100, 150].map(d => put(G, h.x + d, h.y)), back = put(G, h.x - 90, h.y);
  run(.55); assert.ok(line.every(e => e.dead) && !back.dead);
});
test('分身：绕着转，碰到就打', () => {
  const G = on('clone'), e = put(G, G.hero.x + 62, G.hero.y); run(3); assert.ok(e.dead);
});
test('死过一回：面子丢光还能站起来一次，第二次就真的吹破', () => {
  const G = on('reborn'), h = G.hero; G.face = 1;
  put(G, h.x, h.y); run(.1); assert.deepEqual([game.mode, G.face, G.lives], ['play', 1, 0]);
  G.inv = 0; put(G, h.x, h.y); run(.1); assert.equal(game.mode, 'lose');
});
test('舰队：又来一拨，带一个领头的；月亮上：走得慢', () => {
  game.words = ['one', 'broom', 'twelve', 'goose'].map(id => ({ id, l: 1 }));
  game.facts = [{ k: 'fleet', t: '', d: 1, tier: 0 }]; begin();
  assert.equal(game.round.total, 12 + 4 + 1); assert.equal(game.round.queue.filter(b => b === KING).length, 1);
  const walk = facts => { const G = stage({ fo: 'moon' }, { facts }), e = put(G, 40, G.hero.y, { stn: 0 }); run(.5); return e.x; };
  assert.ok(walk(['space']) < walk([]));
});
test('所有变化一起上，五种打法、五种对手都演得下去', () => {
  for (const me of ['broom', 'roar', 'butt', 'talk', 'belt']) for (const fo of ['wolf', 'tiger', 'goose', 'moon', 'bug']) {
    game.words = ['drunk', me, 'twelve', fo].map(id => ({ id, l: 1 }));
    game.facts = Object.keys(FACTS).map(k => ({ k, t: k, d: FACTS[k].d, tier: 0 }));
    begin(); const G = game.round; G.asks = 9; G.eventIn = 1e9; G.face = 1e9; G.spawnIn = 0;
    for (let i = 0; i < 40 && game.mode === 'play'; i++) { if (G.queue.length) spawn(); down(100 + i * 5, 250); run(.5); }
    for (const e of G.foes) assert.ok(Number.isFinite(e.x + e.y + e.r + e.z), `${me} ${fo}`);
  }
});
