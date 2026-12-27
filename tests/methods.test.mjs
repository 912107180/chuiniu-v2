import test from 'node:test';
import assert from 'node:assert/strict';
import { down, game, put, run, stage, stepFx, up } from './helper.mjs';

test('屁股：坐空了会愣住，而且没有落地保护', () => {
  const G = stage({ st: 'drunk', me: 'butt' });
  down(100, 300); up(); run(.32);
  assert.ok(G.sore > 0 && G.stun > 0, '应该在疼');
  assert.ok(G.hero.safe <= 0, '坐空不该有保护');
  const x = G.hero.x;
  down(300, 300); up(); run(.2);
  assert.equal(G.hero.x, x, '疼的时候跳不起来');
  run(.7);
  assert.ok(G.hero.x > x, '疼完了照常跳');
});

test('屁股：坐中了手感照旧，马上能接着跳', () => {
  const G = stage({ st: 'drunk', me: 'butt' });
  const e = put(G, 100, 300);
  down(100, 300); up(); run(.32);
  assert.ok(e.dead); assert.ok(G.stun <= 0); assert.ok(G.hero.safe > 0);
  put(G, 300, 300); down(300, 300); up(); run(.1);
  assert.ok(G.hero.jump, '应该已经跳起来了');
});

test('屁股：一次坐 4 个，下一坐范围更大，只管一次；正中的压扁，边上的坐飞', () => {
  const G = stage({ st: 'drunk', me: 'butt' });
  for (let i = 0; i < 3; i++) put(G, 98 + i * 4, 300);
  put(G, 150, 300);
  down(100, 300); up(); run(.32);
  assert.ok(G.hero.big);
  assert.deepEqual(G.flying.map(f => !!f.flat), [true, true, true, false]);
  const far = put(G, 300 + 75, 300);
  down(300, 300); up(); run(.35);
  assert.ok(far.dead, '平时够不着的，这次坐到了'); assert.ok(!G.hero.big);
});

test('屁股：打中没打死也算坐中', () => {
  const G = stage({ st: 'drunk', me: 'butt', fo: 'goose' });
  const e = put(G, 100, 300, { hp: 5 });
  down(100, 300); up(); run(.32);
  assert.ok(!e.dead); assert.ok(G.stun <= 0);
});

test('连击：1.1 秒内接上就往上数，断了从头来，记住最长的', () => {
  const G = stage({ st: 'drunk', me: 'butt' });
  for (let i = 0; i < 3; i++) { put(G, 100 + i * 100, 300); down(100 + i * 100, 300); up(); run(.35); }
  assert.deepEqual([G.combo, G.best], [3, 3]);
  run(1.2); assert.equal(G.combo, 0);
  put(G, 100, 300); down(100, 300); up(); run(.35);
  assert.deepEqual([G.combo, G.best], [1, 3]);
});
test('一招打发 4 个以上，台上停一下；3 个不停', () => {
  for (const [n, stops] of [[3, false], [4, true]]) {
    const G = stage({ st: 'drunk', me: 'butt' });
    for (let i = 0; i < n; i++) put(G, 90 + i * 8, 300);
    down(100, 300); up(); run(.32);
    assert.equal(G.freeze > 0, stops, `一招 ${n} 个`);
  }
});

import { move } from './helper.mjs';
const swipe = (x0, y0, x1, y1) => { down(x0, y0); for (let i = 1; i <= 8; i++) move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); up(); };

test('扫帚：歇手时划的不会丢，歇完补上；隔太久就不算', () => {
  const G = stage({ st: 'one', me: 'broom' }), e = put(G, 120, 150);
  G.cd = .2; swipe(50, 150, 200, 150);
  assert.ok(!e.dead); run(.3); assert.ok(e.dead, '应该补上这一笔');
  run(1); const late = put(G, 120, 150);
  G.cd = .9; swipe(50, 150, 200, 150); run(1.2);
  assert.ok(!late.dead, '太久以前的不该突然冒出来');
});
test('扫帚：手不松开来回划，也能一笔接一笔', () => {
  const G = stage({ st: 'drunk', me: 'broom' }), foes = [];
  down(40, 200);
  for (let i = 0; i < 5; i++) {
    foes.push(put(G, 200, 200));
    for (let j = 1; j <= 18; j++) { move(i % 2 ? 360 - j * 18 : 40 + j * 18, 200); run(1 / 60); }
    run(.2);
  }
  assert.ok(foes.filter(e => e.dead).length >= 4);
});

test('一声吼：歇手时按住，歇完自动开始憋', () => {
  const G = stage({ st: 'one', me: 'roar' });
  G.cd = .3; down(10, 10); run(.2); assert.equal(G.charge, 0); run(.4); assert.ok(G.charge > .2);
});

test('扫帚：人跟着扫帚冲过去，一下能扫倒大鹅', () => {
  const G = stage({ st: 'drunk', me: 'broom', fo: 'goose' }), h = G.hero, e = put(G, 120, 250);
  swipe(60, 250, 220, 250); run(.3);
  assert.ok(Math.abs(h.x - (220 - 36)) < 5 && Math.abs(h.y - 250) < 5, `人在 ${h.x}, ${h.y}`);
  assert.ok(e.dead);
});
test('扫帚：扫飞的撞倒后面的，没扫到的也会倒', () => {
  const G = stage({ st: 'drunk', me: 'broom' });
  Object.assign(G.hero, { x: 40, y: 200 });
  put(G, 100, 200);
  const behind = Array.from({ length: 24 }, (_, i) => put(G, 170 + (i % 8) * 16, 170 + (i >> 3) * 20, { stn: 0 })); // 发愣的撞不倒
  swipe(70, 200, 110, 200);
  assert.ok(behind.every(e => !e.dead), '扫帚本身够不着');
  for (let i = 0; i < 40; i++) { run(1 / 60); stepFx(1 / 60); }
  assert.ok(behind.some(e => e.dead), '应该被撞倒几个');
});
test('扫帚：收笔时震开落脚处的对手，而且一小会儿碰不着', () => {
  const G = stage({ st: 'drunk', me: 'broom', fo: 'wolf' }), e = put(G, 190, 330);
  swipe(60, 250, 220, 250);
  assert.ok(!e.dead && e.ky > 0 && G.hero.safe > 0);
});

test('一声吼：憋气时把远处的吸过来，到跟前就慢下来', () => {
  const walk = (away, hold) => {
    const G = stage({ st: 'one', me: 'roar', fo: 'goose' }), h = G.hero, e = put(G, h.x - away, h.y, { stn: 0 }), x = e.x;
    if (hold) down(h.x, h.y);
    run(.8);
    return e.x - x;
  };
  assert.ok(walk(180, true) > walk(180, false), '远的吸过来更快');
  assert.ok(walk(75, true) < walk(75, false), '近的走不动');
});

test('一声吼：憋气时人朝手指走', () => {
  const G = stage({ st: 'drunk', me: 'roar' }), x = G.hero.x;
  down(x + 120, G.hero.y); run(.8);
  assert.ok(G.hero.x > x + 50);
});

test('一声吼：憋得越久越疼，“就现在”松手范围更大；没憋够不震飞', () => {
  const shoutAt = secs => {
    const G = stage({ st: 'drunk', me: 'roar', fo: 'goose' }), h = G.hero;
    const near = put(G, h.x - 60, h.y, { hp: 9, m: 9 }), far = put(G, h.x, h.y - 270, { hp: 9, m: 9 });
    down(h.x, h.y); run(secs); up();
    return { near, far };
  };
  const weak = shoutAt(.4), loud = shoutAt(.95), best = shoutAt(1.25);
  assert.deepEqual([weak, loud, best].map(r => r.near.hp), [8, 7, 6]);
  assert.deepEqual([loud, best].map(r => r.far.hp), [9, 6]);
  assert.ok(Math.abs(weak.near.kx) <= 211 && loud.near.kx < -500);
});

test('一声吼：憋过头漏气，圈小、愣一下，得松手重按', () => {
  const G = stage({ st: 'drunk', me: 'roar', fo: 'goose' }), h = G.hero;
  const near = put(G, h.x - 60, h.y, { hp: 9, m: 9 }), far = put(G, h.x, h.y - 230, { hp: 9, m: 9 });
  down(h.x, h.y); run(1.45);
  assert.deepEqual([near.hp, far.hp], [8, 9]); assert.ok(G.stun > 0 && G.charge === 0);
  run(1); assert.equal(G.charge, 0, '没重按就不该又憋上');
});

test('讲道理：讲服的会去劝别人，最多往下传两层，劝不动的客气地走', () => {
  const G = stage({ st: 'drunk', me: 'talk' }), foes = Array.from({ length: 12 }, (_, i) => put(G, 60 + (i % 4) * 40, 120 + (i >> 2) * 40));
  down(60, 120); run(.6); up();
  const direct = foes.filter(e => e.dead).length;
  assert.ok(direct >= 1 && G.helpers.length === direct);
  run(6);
  const all = foes.filter(e => e.dead).length;
  assert.ok(all > direct && all <= direct * 5, `直接讲服 ${direct} 个，一共 ${all} 个`); // 1 个能带走 2 个，那 2 个各带走 1 个
  assert.equal(G.helpers.length, 0);
});

test('讲道理：冲到跟前就不听了，按着自己没用', () => {
  const G = stage({ st: 'one', me: 'talk' }), h = G.hero, e = put(G, h.x + 40, h.y);
  down(h.x, h.y); run(1.5);
  assert.ok(!e.dead && e.deaf);
});

/** 以 (x, y) 为心画圈，part 画几成 */
const loop = (x, y, r = 50, part = 1) => { down(x + r, y); for (let i = 1; i <= 24 * part; i++) move(x + Math.cos(i / 24 * Math.PI * 2) * r, y + Math.sin(i / 24 * Math.PI * 2) * r); };
test('裤腰带：首尾合上，圈里的全甩出去，圈外的没事', () => {
  const G = stage({ st: 'drunk', me: 'belt', fo: 'goose' }), into = [put(G, 100, 200), put(G, 120, 210)], out = put(G, 100, 330);
  loop(100, 200);
  assert.ok(into.every(e => e.dead) && !out.dead); assert.equal(G.trail.length, 0); assert.ok(G.hero.safe > 0);
});
test('裤腰带：没画完就松手不算；画慢了会散；圈太大腰带不够长', () => {
  let G = stage({ st: 'drunk', me: 'belt' }), e = put(G, 100, 200);
  loop(100, 200, 50, .5); up(); assert.ok(!e.dead); assert.equal(G.trail.length, 0);
  loop(100, 200, 50, .5); run(3); assert.ok(!e.dead && G.trail.length === 0);
  G = stage({ st: 'drunk', me: 'belt' }); e = put(G, 200, 200);
  loop(200, 200, 110); assert.ok(!e.dead && G.stun > 0);
});
test('裤腰带：画到一半被碰到就断；改口成绳子就不断', () => {
  for (const l of [1, 0]) {
    const G = stage({ st: 'drunk', me: 'belt' }); game.words.find(w => w.id === 'belt').l = l;
    loop(100, 200, 50, .5); put(G, G.hero.x, G.hero.y); run(.05);
    assert.equal(G.trail.length > 0, l === 0);
  }
});
