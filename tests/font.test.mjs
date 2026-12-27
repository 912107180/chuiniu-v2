// 大字用的是裁剪过的字体，缺的字会变成系统字体，很难看。这里检查所有大字都在里面
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BOSSES, COMBOS, HECKLERS, NEIGHBOR, RAIDERS, WORDS } from '../js/data/words.js';
import { CLASHES, FACTS } from '../js/data/facts.js';
import { STORIES } from '../js/data/stories.js';
import { EVENTS } from '../js/data/events.js';
import { TRICKS } from '../js/data/tricks.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const have = new Set(read('font-chars.txt'));
const SIGNS = '●○★→'; // 这几个符号本来就用系统字体
const missing = s => [...s].filter(c => c > ' ' && !have.has(c) && !SIGNS.includes(c)).join('');

test('词库里的大字都有字形', () => {
  for (const [id, w] of Object.entries(WORDS)) for (const k of ['t', 'do', 'a', 'b', 'q']) if (w[k]) assert.equal(missing(w[k]), '', `${id}.${k}：“${w[k]}”`);
});
test('质疑和圆谎的话都有字形', () => {
  const lines = [...HECKLERS.flatMap(h => [h.t, h.say]), NEIGHBOR, ...RAIDERS, ...CLASHES.map(c => c[2]), ...Object.values(WORDS).flatMap(w => w.up.map(a => a && a[1])), ...Object.values(FACTS).flatMap(f => [f.t, f.q, ...(f.up ?? [])])];
  for (const s of lines) if (s) assert.equal(missing(s), '', s);
});
test('故事、插曲、绝活的大字都有字形', () => {
  const lines = [...Object.values(STORIES).map(s => s.t), ...Object.values(EVENTS).flatMap(e => [e.t, ...e.up.map(a => a[1])]), ...Object.values(TRICKS).map(k => k.t)];
  for (const s of lines) assert.equal(missing(s), '', s);
});
test('台上喊的话都有字形', () => {
  for (const s of [...Object.values(COMBOS), ...Object.values(BOSSES)]) assert.equal(missing(s), '', s);
  for (const dir of ['../js/core/', '../js/play/', '../js/render/', '../js/ui/']) for (const f of readdirSync(new URL(dir, import.meta.url))) {
    const code = read(dir + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const [s] of code.matchAll(/'[^'\n]*'|`[^`]*`/g)) if (/[^\x00-\x7f]/.test(s)) assert.equal(missing(s), '', `${f}：${s}`);
  }
});
