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

test('一声吼：憋气不影响对手，照样逼近', () => {
  const walk = hold => {
    const G = stage({ st: 'one', me: 'roar', fo: 'goose' }), e = put(G, G.hero.x - 160, G.hero.y, { stn: 0 }), x = e.x;
    if (hold) down(10, 10);
    run(.9);
    return e.x - x;
  };
  assert.equal(walk(true), walk(false));
});

test('一声吼：圈里没倒的震飞，圈外的没事；没憋够不震', () => {
  const shoutAt = secs => {
    const G = stage({ st: 'drunk', me: 'roar', fo: 'goose' }), h = G.hero;
    const near = put(G, h.x - 60, h.y, { hp: 9, m: 9 }), far = put(G, h.x, h.y - 230, { hp: 9, m: 9 });
    down(10, 10); run(secs); up();
    return { near, far };
  };
  const loud = shoutAt(1), weak = shoutAt(.4);
  assert.ok(loud.near.kx < -500 && loud.near.hp === 7); assert.equal(loud.far.hp, 9);
  assert.ok(Math.abs(weak.near.kx) <= 211 && weak.near.hp === 8);
});

test('一声吼：破音不发愣，贴身的退一步，下一声变小，再下一声恢复', () => {
  const G = stage({ st: 'drunk', me: 'roar', fo: 'goose' }), h = G.hero, e = put(G, h.x - 60, h.y);
  down(10, 10); run(1.75);
  assert.ok(G.hoarse && G.stun <= 0 && e.hp === 2 && e.x < h.x - 60);
  run(.3); down(10, 10); run(1);
  const far = put(G, h.x - 180, h.y, { hp: 9 }); up();
  assert.equal(far.hp, 9, '哑着嗓子吼不到这么远'); assert.ok(!G.hoarse);
  run(.3); down(10, 10); run(1); up();
  assert.equal(far.hp, 7);
});

test('讲道理：按住讲到服，服了就走，不会再管别人', () => {
  const G = stage({ st: 'drunk', me: 'talk' }), a = put(G, 60, 300), b = put(G, 190, 380);
  down(60, 300); run(.6); up(); run(3);
  assert.ok(a.dead && !b.dead && b.tk === 0);
});

test('讲道理：冲到跟前就不听了，按着自己没用', () => {
  const G = stage({ st: 'one', me: 'talk' }), h = G.hero, e = put(G, h.x + 40, h.y);
  down(h.x, h.y); run(1.5);
  assert.ok(!e.dead && e.deaf);
});
