import test from 'node:test';
import assert from 'node:assert/strict';
import { game, put, run, stage } from './helper.mjs';
import { RAID, RAIDERS, WORDS } from '../js/data/words.js';
import { FACTS } from '../js/data/facts.js';
import { level, pay, raided, scale, story, told } from '../js/core/sentence.js';
import { change, heckle, reply, rollTier } from '../js/play/heckle.js';
import { begin, encore, end, retry } from '../js/play/round.js';
import { RAIDER, spawn } from '../js/play/foes.js';

const ME = 0, FOE = 1, ENV = 2, BACK = -1;
/** 让台下只能问某个词，用第 tier 档 */
function ask(id, tier = 0) {
  game.tier = tier;
  for (const w of game.words) w.asked = w.id !== id;
  heckle(); game.tier = -1;
  return game.round.ask;
}

test('每个词、每种变化都有三个方向的回答，而且都接得下去', () => {
  for (const [id, w] of Object.entries(WORDS)) {
    assert.equal(w.up.length, 3, id); assert.equal(w.up.filter(a => !a).length, 1, id);
    w.up.forEach((a, d) => { if (a) { assert.equal(FACTS[a[0]].d, d, `${id}：${a[1]}`); assert.equal(FACTS[a[0]].s, 1); } });
  }
  for (const [k, f] of Object.entries(FACTS)) if (f.s < 4) assert.ok(f.q && f.up.length === 3, k);
});

test('从任何一个词、往任何方向圆，都能四步编到宇宙，每步多一句话', () => {
  for (const id of Object.keys(WORDS)) for (const d of [ME, FOE, ENV]) {
    const { s } = WORDS[id], G = stage(s === 'ex' ? { ex: id } : { [s]: id });
    ask(id);
    for (let i = 1; i <= 4; i++) {
      if (i > 1) { game.words.forEach(w => { w.asked = true; }); game.tier = 0; heckle(); game.tier = -1; assert.ok(G.ask.q.includes(game.facts.at(-1).t), '追着刚补的那句问'); }
      reply(d);
      assert.equal(game.facts.length, i); assert.equal(scale(), i, id);
    }
    game.words.forEach(w => { w.asked = true; }); game.tier = 0; heckle(); game.tier = -1; assert.equal(G.ask, null, '到头了，没得问');
  }
});

test('四档：嘀咕随便圆，较真不许用刚用过的方向，起哄只认夸敌人', () => {
  const open = tier => ask('one', tier).answers.map(a => !a.no);
  stage(); assert.deepEqual(open(0), [true, true, true]);
  stage(); assert.deepEqual(open(1), [false, true, true]); // 还没圆过，先不许夸自己
  stage({}, { facts: ['snow'] }); assert.deepEqual(open(1), [true, true, false]);
  stage(); assert.deepEqual(open(2), [false, true, false]);
  reply(ME); assert.ok(game.round.ask, '不许用的方向点了没反应'); reply(FOE); assert.equal(told('armor'), 1);
});

test('赏钱：越难圆的给得越多，夸敌人比夸自己多', () => {
  const after = (tier, d) => { stage({ nu: 'twelve' }); ask('one', tier); reply(d); return pay(); };
  assert.deepEqual([0, 1, 2, RAID].map(t => after(t, FOE)), [58, 75, 115, 346]);
  assert.ok(after(0, ME) < after(0, ENV) && after(0, ENV) < after(0, FOE));
});

test('改口：开头的词变小，后补的话当没说过', () => {
  const G = stage({ st: 'drunk' }), full = pay();
  ask('drunk'); reply(BACK); assert.equal(level('drunk'), 0); assert.ok(pay() < full); assert.equal(game.facts.length, 0);

  stage({ st: 'drunk' }); ask('drunk'); reply(ME); assert.equal(told('fist'), 1); assert.equal(level('drunk'), 1);
  game.words.forEach(w => { w.asked = true; }); game.tier = 0; heckle(); game.tier = -1;
  reply(BACK); assert.equal(told('fist'), 0); assert.equal(level('drunk'), 1); assert.equal(pay(), full);

  stage({ st: 'drunk' }); ask('drunk'); reply(ENV); assert.equal(level('drunk'), 2); assert.equal(game.facts[0].of, 'drunk');
  change('drunk', 0); assert.equal(game.facts.length, 0, '把词改小，把它说大的那句也收回');
  assert.ok(G);
});

test('补的话写进故事，后面演的时候还在', () => {
  stage({ st: 'drunk' }); ask('drunk'); reply(ME);
  assert.ok(story().endsWith('我练的是醉拳。'));
  encore('flip'); assert.equal(told('fist'), 1);
  retry(); assert.equal(game.facts.length, 0); assert.ok(game.words.every(w => w.l === 1 && !w.asked));
});

test('踢馆：有名有姓，拿两句话对质，圆完领头的来检验，打倒前全场更快', () => {
  const G = stage({ nu: 'twelve' }, { facts: ['snow'] }); G.face = 1;
  const A = ask('one', RAID);
  assert.ok(RAIDERS.includes(A.who)); assert.equal(A.q.match(/“/g).length, 2); assert.ok(A.q.includes('“snow”'));
  reply(FOE);
  assert.equal(raided().who, A.who); assert.equal(scale(), 2); assert.equal(G.face, 3); assert.equal(G.queue[0], RAIDER);
  assert.ok(story().includes(A.who));
  game.facts = [];
  const pace = () => { const e = put(G, 40, 200, { stn: 0, k: 'moon' }), x = e.x; G.hero.safe = 9; run(.3); e.dead = 1; return e.x - x; };
  const calmPace = pace();
  put(G, 350, 100, { raid: true, boss: RAIDER, hp: 6, m: 6 });
  assert.ok(pace() > calmPace * 1.1);
});

test('踢馆：头一局不出，一个故事最多一次，没有两句话可对质也不出', () => {
  stage(); const seen = () => new Set(Array.from({ length: 3000 }, rollTier));
  game.st.n = 1; assert.ok(!seen().has(RAID));
  game.st.n = 9; assert.deepEqual([...seen()].sort(), [0, 1, 2, 3]);
  game.facts = [{ k: 'bolt', t: '', d: 0, tier: RAID, who: '某人' }]; assert.ok(!seen().has(RAID));
  game.tier = RAID; assert.equal(rollTier(), RAID - 1); game.tier = -1;
  game.facts = []; game.words[0].l = 0; assert.ok(!seen().has(RAID));
});

test('踢馆：加一句再演，领头的还来；原话重讲就不来了', () => {
  stage(); ask('one', RAID); reply(ME);
  encore('flip'); assert.ok(game.round.queue.includes(RAIDER));
  retry(); assert.ok(!game.round.queue.includes(RAIDER));
});

test('不管狼王、舰队、踢馆怎么凑，一局只有一个领头的', () => {
  stage({ fo: 'wolf' }); begin(); const G = game.round; G.asks = 9;
  ask('wolf'); reply(FOE); assert.equal(G.queue.filter(b => b).length, 1);
  const n = G.total; ask('one', RAID); reply(ENV);
  assert.deepEqual(G.queue.filter(b => b), [RAIDER]); assert.equal(G.total, n);
  ask('twelve'); game.facts.push({ k: 'alien', t: '', d: 1, tier: 0 }); game.tier = 0; heckle(); game.tier = -1;
  while (G.ask) reply(FOE);
  assert.equal(G.queue.filter(b => b).length, 1);
});

test('改口减人时，领头的不会消失', () => {
  stage({ nu: 'twelve' }); begin();
  const G = game.round; ask('one', RAID); reply(ME);
  ask('twelve'); reply(BACK);
  assert.ok(G.queue.includes(RAIDER));
});

test('踢馆的领头真的上得了台，四种对手都一样', () => {
  for (const fo of ['wolf', 'goose', 'moon', 'bug']) {
    const G = stage({ fo }); ask('one', RAID); reply(ENV); spawn();
    assert.ok(G.foes.some(e => e.raid), fo);
  }
});

test('答完质疑，一小会儿碰不着', () => {
  const G = stage({ fo: 'wolf' }), h = G.hero;
  ask('one'); reply(BACK); put(G, h.x, h.y); run(.8); assert.equal(G.face, 3);
  run(.8); assert.equal(G.face, 2);
});

test('加码的数量不会让赏钱变少', () => {
  const offered = tier => {
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      stage({ nu: 'twelve' }); ask('twelve', tier === RAID ? 0 : tier); reply(FOE); game.facts[0].tier = tier;
      end(true); game.ending.encores.forEach(k => seen.add(k));
    }
    return seen.has('hundred');
  };
  assert.deepEqual([0, 1, 2, RAID].map(offered), [true, true, false, false]);
  stage({ nu: 'twelve' }); ask('twelve'); reply(FOE); const before = pay();
  encore('hundred'); assert.equal(game.facts.length, 0); assert.ok(pay() > before);
});
