// 酒馆听故事、小插曲、绝活、解锁、分享链接
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, put, run, stage } from './helper.mjs';
import { WORDS } from '../js/data/words.js';
import { FACTS } from '../js/data/facts.js';
import { STORIES } from '../js/data/stories.js';
import { EVENTS } from '../js/data/events.js';
import { TRICKS } from '../js/data/tricks.js';
import { FOE_TRUTH, WAY_TRUTH } from '../js/data/truths.js';
import { buyStory, heard, unlocked } from '../js/core/knowledge.js';
import { factMult, mult, pay, story, told } from '../js/core/sentence.js';
import { decode, encode } from '../js/core/link.js';
import { line } from '../js/core/lines.js';
import { hit } from '../js/play/combat.js';
import { chooseEvent, nextEvent, openEvent } from '../js/play/events.js';
import { spawn } from '../js/play/foes.js';
import { reply, retract, tell } from '../js/play/heckle.js';
import { encore } from '../js/play/round.js';

test('请酒：钱够才听得到，听过就扣钱、不重复扣', () => {
  game.stories = ['tiger']; game.coins = STORIES.dragon.cost - 1;
  assert.ok(!buyStory('dragon') && !heard('dragon'));
  game.coins += 10; assert.ok(buyStory('dragon')); assert.equal(game.coins, 9); assert.ok(heard('dragon'));
  assert.ok(!buyStory('dragon')); assert.equal(game.coins, 9);
});
test('每段花钱的故事都真的多出一种讲法', () => {
  for (const id of Object.keys(STORIES)) if (STORIES[id].cost && id !== 'moon') assert.ok(Object.values(FACTS).some(f => f.story === id && f.t && f.up), id);
});

test('小插曲：词和变化都写对了，三种接法，什么故事都没听过也至少选得了两种', () => {
  for (const [id, e] of Object.entries(EVENTS)) {
    for (const k of e.when) assert.ok(WORDS[k] || FACTS[k], `${id} ${k}`);
    assert.equal(e.up.length, 3, id);
    stage({ st: 'drunk', nu: 'twelve', fo: 'moon' }, { stories: ['tiger'] }); openEvent(id);
    assert.ok(game.round.event.answers.filter(a => !a.no).length >= 2, id);
    for (const a of game.round.event.answers) assert.ok(FACTS[a.k] && a.t, id);
  }
});
test('小插曲：任何开头都至少有三个能冒出来，跟故事无关的不出，一局不重复', () => {
  for (const me of ['broom', 'roar', 'butt', 'talk', 'belt']) for (const fo of ['wolf', 'tiger', 'goose', 'moon', 'bug']) for (const nu of ['three', 'twelve', 'hundred']) {
    stage({ st: 'drunk', me, fo, nu }); const G = game.round, seen = [];
    for (let id; (id = nextEvent(G));) { assert.ok(!seen.includes(id)); seen.push(id); G.events.push(id); }
    assert.ok(seen.length >= 3, `${me} ${fo} ${nu}：${seen}`);
  }
  stage({ st: 'frail', me: 'talk', nu: 'three', fo: 'bug' }); assert.ok(!Array.from({ length: 200 }, () => nextEvent(game.round)).includes('moonfall'));
});
test('小插曲：到时间自己冒出来，台上停住，选完写进故事', () => {
  const G = stage({ st: 'drunk', fo: 'tiger' }); G.eventIn = .1; run(.3);
  assert.ok(G.event); const { t } = G; run(1); assert.equal(G.t, t, '停住了');
  const i = G.event.answers.findIndex(a => !a.no && !a.show), a = G.event.answers[i];
  chooseEvent(i); assert.equal(G.event, null); assert.equal(told(a.k), 1); assert.ok(story().includes(a.t)); assert.ok(G.eventIn > 10);
});
test('当场演：演成了更值钱；被碰到、到点没演成，这句就不算', () => {
  const open = (id, k) => { const G = stage({ st: 'drunk', nu: 'twelve' }); openEvent(id); chooseEvent(G.event.answers.findIndex(a => a.k === k)); assert.ok(G.show, id); return G; };
  let G = open('twin', 'fist'), before = pay(); put(G, 10, 200); G.hero.safe = 99; run(8.2);
  assert.equal(G.show, null); assert.ok(pay() > before * 1.4);
  G = open('twin', 'fist'); G.hero.safe = 0; put(G, G.hero.x, G.hero.y); run(.1); assert.equal(G.show, null); assert.equal(told('fist'), 0);
  G = open('well', 'pack'); G.show.got = 4; run(.05); assert.equal(G.show, null); assert.equal(game.facts[0].show, 1.5);
  G = open('well', 'pack'); run(14.2); assert.equal(told('pack'), 0);
});

test('绝活：都凑得出来，补上最后一样才触发，一个故事一次，收回那句就没了', () => {
  for (const [id, { need }] of Object.entries(TRICKS)) {
    const ks = need.map(n => [n].flat()[0]), last = ks.filter(k => FACTS[k]).at(-1);
    assert.ok(last, `${id} 不能光靠开头几个词`);
    const words = { me: 'butt' }; for (const k of ks) if (WORDS[k]) words[WORDS[k].s] = k; // 默认的扫帚会顺带凑出扫把星
    const G = stage({ st: 'drunk', ...words }, { facts: ks.filter(k => FACTS[k] && k !== last), stories: Object.keys(STORIES) });
    for (let i = 0; i < 8; i++) put(G, 40 + i * 40, 200);
    const f = tell({ src: '', k: last, t: '试一下', d: FACTS[last].d });
    assert.equal(f.trick, id); assert.ok(G.freeze > 0 && story().includes(TRICKS[id].line)); assert.ok(game.book.tricks.includes(id));
    assert.ok(factMult(f) > factMult({ ...f, trick: undefined }));
    assert.equal(tell({ src: '', k: last, t: '再来', d: FACTS[last].d }).trick, undefined);
    retract(f); assert.ok(!story().includes(TRICKS[id].line));
  }
});

test('打法解锁：开局会两种，条件都做得到；老玩家不收回', () => {
  const st = game.st, open = s => { game.st = { end: 0, hard: 0, top: 0, ...s }; return Object.keys(WORDS).filter(k => WORDS[k].s === 'me' && unlocked(k)).sort(); };
  assert.deepEqual(open({}), ['broom', 'roar']);
  assert.deepEqual(open({ end: 1 }), ['belt', 'broom', 'roar']);
  assert.equal(open({ end: 1, hard: 1, top: 2 }).length, 5); assert.equal(open({ old: 1 }).length, 5);
  game.st = st;
});

test('每种对手、打法都有糗事', () => {
  for (const [id, w] of Object.entries(WORDS)) if (w.s === 'fo' || w.s === 'me') assert.ok(FOE_TRUTH[id] ?? WAY_TRUTH[id], id);
});

test('分享链接：原样还原，接着最后一句问，朋友编好的不算你的赏钱', () => {
  stage({ st: 'drunk', fo: 'tiger' }); const G = game.round;
  for (const src of ['w.drunk.0', 'f.fist.1', 'e.well.0', 't.palm']) tell(line(src)); G.slips = 0;
  const s = story(), code = encode(); assert.match(code, /^[a-z0-9.,~]+$/);
  const got = decode('#' + code); game.words = got.words; game.facts = got.facts;
  assert.equal(story(), s); assert.deepEqual(got.facts.map(f => f.asked), [true, true, true, false]);
  game.base = mult(); assert.equal(pay(), 10); game.base = 1;
});
test('分享链接：乱写的不认', () => {
  for (const bad of ['', '#', '#x', '#drunk1', '#drunk1,broom1,three1,tiger9', '#broom1,roar1,three1,tiger1', '#broom1,broom1,three1,tiger1', '#constructor1,broom1,three1,tiger1', '#<b>1~']) assert.equal(decode(bad), null, bad);
  const { facts } = decode('#broom1,three1,tiger1~w.drunk.9,f.__proto__.0,e.well.7,t.tough,zzz,f.fist.0'); assert.equal(facts.length, 1);
});
test('怎么乱选都演得下去，不会卡死', () => {
  const real = game.st; game.st = { ...real, n: 5 };
  for (let i = 0; i < 40; i++) {
    const all = s => Object.keys(WORDS).filter(k => WORDS[k].s === s), one = a => a[Math.random() * a.length | 0];
    const G = stage({ st: one(all('st')), me: one(all('me')), nu: one(['three', 'twelve']), fo: one(all('fo')) }, { stories: Object.keys(STORIES) });
    G.asks = 0; G.eventIn = 2; G.queue = Array(8).fill(0); G.total = 8;
    for (let j = 0; j < 400 && game.mode === 'play'; j++) {
      const A = G.ask ?? G.event;
      if (A) { const ok = A.answers.map((a, n) => n).filter(n => !A.answers[n].no); assert.ok(ok.length, '全锁死了'); if (G.ask) reply(one(ok)); else chooseEvent(one(ok)); continue; }
      if (G.more) { if (Math.random() < .3 || !G.more.length) break; encore(one(G.more)); G.eventIn = 2; continue; }
      if (G.queue.length) spawn();
      G.face = Math.max(G.face, 2); G.freeze = 0; run(.2);
      for (const e of [...G.foes]) if (Math.random() < .4) hit(e, 1, 0, 9);
    }
  }
  game.st = real;
});
