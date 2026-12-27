// 大字用的是裁剪过的字体，缺的字会变成系统字体，很难看。这里检查所有大字都在里面
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BOSSES, COMBOS, HECKLERS, RAIDERS, WORDS } from '../js/data/words.js';
import { FACTS } from '../js/data/facts.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const have = new Set(read('font-chars.txt'));
const missing = s => [...s].filter(c => c > ' ' && !have.has(c)).join('');

test('词库里的大字都有字形', () => {
  for (const [id, w] of Object.entries(WORDS)) for (const k of ['t', 'do', 'a', 'b', 'q']) if (w[k]) assert.equal(missing(w[k]), '', `${id}.${k}：“${w[k]}”`);
});
test('质疑和圆谎的话都有字形', () => {
  const lines = [...HECKLERS, ...RAIDERS, ...Object.values(WORDS).flatMap(w => w.up.map(a => a && a[1])), ...Object.values(FACTS).flatMap(f => [f.t, f.q, ...(f.up ?? [])])];
  for (const s of lines) if (s) assert.equal(missing(s), '', s);
});
test('台上喊的话都有字形', () => {
  for (const s of [...Object.values(COMBOS), ...Object.values(BOSSES)]) assert.equal(missing(s), '', s);
  for (const dir of ['../js/play/', '../js/render/']) for (const f of readdirSync(new URL(dir, import.meta.url))) {
    const code = read(dir + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const [s] of code.matchAll(/'[^'\n]*'|`[^`]*`/g)) if (/[^\x00-\x7f]/.test(s)) assert.equal(missing(s), '', `${f}：${s}`);
  }
});
