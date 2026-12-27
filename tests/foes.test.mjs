import test from 'node:test';
import assert from 'node:assert/strict';
import { put, run, stage } from './helper.mjs';
import { spawn } from '../js/play/foes.js';

test('主角靠边时，对手从另一边上台，不会在脸上冒出来', () => {
  for (const [at, ok] of [[40, x => x > 300], [360, x => x < 100]]) for (let i = 0; i < 30; i++) {
    const G = stage({ fo: 'wolf' }); G.hero.x = at; spawn();
    assert.ok(ok(G.foes[0].x), `主角在 ${at}，对手在 ${G.foes[0].x}`);
  }
});

test('老虎：蹲得比狼久、扑得比狼远，扑完趴着喘气', () => {
  const leap = fo => {
    const G = stage({ fo }), e = put(G, G.hero.x - 110, G.hero.y - 60, { stn: 0 });
    let crouch = 0, from = null;
    for (let i = 0; i < 150; i++) { G.hero.safe = 9; run(1 / 60); if (e.st === 1) crouch++; if (e.st === 2) from ??= e.x; if (from !== null && e.st === 0) break; }
    return { crouch, far: e.x - from, rest: e.stn };
  };
  const wolf = leap('wolf'), tiger = leap('tiger');
  assert.ok(tiger.crouch > wolf.crouch && tiger.far > wolf.far, JSON.stringify([wolf, tiger]));
  assert.ok(tiger.rest > .5 && wolf.rest <= 0);
});
