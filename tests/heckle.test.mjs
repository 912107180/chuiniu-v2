import test from 'node:test';
import assert from 'node:assert/strict';
import { game, put, run, stage } from './helper.mjs';
import { RAID } from '../js/data/words.js';
import { pay } from '../js/core/sentence.js';
import { heckle, reply, rollTier } from '../js/play/heckle.js';
import { begin, encore, end, retry } from '../js/play/round.js';
import { RAIDER } from '../js/play/foes.js';

/** 让台下针对某个词，用第 tier 档质问，再回答 l */
function ask(G, id, tier, l) {
  game.tier = tier;
  G.asked = new Set(game.words.map(w => w.id).filter(w => w !== id));
  heckle(); assert.equal(G.ask.id, id); assert.equal(G.ask.tier, tier);
  reply(l); game.tier = -1;
}

test('质疑：越狠的，嘴硬后赏钱越多、来的人越多；改口都一样', () => {
  const after = (tier, l) => { const G = stage({ nu: 'twelve' }), n = G.total; ask(G, 'one', tier, l); return { pay: pay(), more: G.total - n }; };
  const hard = [0, 1, 2, 3].map(t => after(t, 2)), soft = [0, 1, 2, 3].map(t => after(t, 0));
  assert.deepEqual(hard.map(r => r.pay), [48, 62, 96, 288]);
  assert.deepEqual(hard.map(r => r.more), [0, 1, 2, 4]); // 踢馆的 3 个，再加大块头
  assert.ok(soft.every(r => r.pay === soft[0].pay && r.more === 0));
});

test('踢馆：先补面子，来个大块头，放倒前全场更快', () => {
  const G = stage({ nu: 'twelve' }); G.face = 1;
  ask(G, 'one', RAID, 2);
  assert.equal(G.face, 3); assert.equal(G.queue[0], RAIDER);
  const pace = () => { const e = put(G, 40, 200, { stn: 0, k: 'moon' }), y = e.x; G.hero.safe = 9; run(.3); e.dead = 1; return e.x - y; };
  const calmPace = pace();
  const boss = put(G, 350, 100, { raid: true, boss: RAIDER, hp: 6, m: 6 });
  assert.ok(pace() > calmPace * 1.1);
  boss.dead = 1;
});

test('踢馆：头一局不出，一局最多一次', () => {
  stage(); const seen = () => new Set(Array.from({ length: 3000 }, rollTier));
  game.st.n = 1; assert.ok(!seen().has(RAID));
  game.st.n = 9; assert.deepEqual([...seen()].sort(), [0, 1, 2, 3]);
  game.words[0].l = 2; game.words[0].tier = RAID; assert.ok(!seen().has(RAID));
  game.tier = RAID; assert.equal(rollTier(), RAID - 1); game.tier = -1;
});

test('踢馆：加一句再演，大块头还来；原话重讲就不来了', () => {
  stage(); game.words[0].l = 2; game.words[0].tier = RAID;
  encore('flip'); assert.ok(game.round.queue.includes(RAIDER));
  retry(); assert.ok(!game.round.queue.includes(RAIDER) && game.words.every(w => w.l === 1));
});

test('狼王已经在候场，踢馆就让它来，不会来两个大块头', () => {
  stage({ fo: 'wolf' }); begin();
  const R = game.round; game.words.find(w => w.id === 'wolf').l = 2; R.queue.unshift(1); R.total++; R.boss = 1;
  const n = R.total;
  ask(R, 'one', RAID, 2);
  assert.deepEqual(R.queue.filter(b => b), [RAIDER]); assert.equal(R.total, n + 1);
});

test('改口减人时，大块头不会消失', () => {
  stage({ nu: 'twelve' }); begin();
  const R = game.round; ask(R, 'one', RAID, 2);
  ask(R, 'twelve', 0, 0);
  assert.ok(R.queue.includes(RAIDER));
});

test('答完质问，一小会儿碰不着', () => {
  const G = stage({ fo: 'wolf' }), h = G.hero;
  ask(G, 'one', 0, 0); put(G, h.x, h.y); run(.8); assert.equal(G.face, 3);
  run(.8); assert.equal(G.face, 2);
});

test('加码的数量不会让赏钱变少', () => {
  const offered = tier => {
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      stage({ nu: 'twelve' }); const w = game.words.find(w => w.id === 'twelve'); w.l = 2; w.tier = tier;
      end(true); game.ending.encores.forEach(k => seen.add(k));
    }
    return seen.has('hundred');
  };
  assert.deepEqual([0, 1, 2, RAID].map(offered), [true, true, false, false]);
});