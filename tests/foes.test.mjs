import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './helper.mjs';
import { spawn } from '../js/play/foes.js';

test('主角靠边时，对手从另一边上台，不会在脸上冒出来', () => {
  for (const [at, ok] of [[40, x => x > 300], [360, x => x < 100]]) for (let i = 0; i < 30; i++) {
    const G = stage({ fo: 'wolf' }); G.hero.x = at; spawn();
    assert.ok(ok(G.foes[0].x), `主角在 ${at}，对手在 ${G.foes[0].x}`);
  }
});
