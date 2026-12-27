// 演的时候：面子、剩余、提示、质问
import { $, fmt, pick } from '../core/util.js';
import { HECKLERS, RAID, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { foeKind, method } from '../core/sentence.js';
import { listen } from '../core/bus.js';
import { maxFace } from '../play/round.js';
import { reply } from '../play/heckle.js';
import { renderSentence } from './sentence-bar.js';
import { guard } from './panel.js';

function showHud() {
  const G = game.round;
  $('face').textContent = '面子 ' + '●'.repeat(Math.max(0, G.face)) + '○'.repeat(Math.max(0, maxFace() - G.face));
  $('left').textContent = '还剩 ' + Math.max(0, G.total - G.out);
}
function showHint(s) { $('hint').textContent = s; $('hint').hidden = false; }

listen('hud', showHud);
listen('hint', showHint);
listen('sentence', renderSentence);
listen('begin', () => {
  $('hud').hidden = false; $('pan').hidden = true; $('rec').hidden = true;
  showHint(WORDS[method()].do);
  renderSentence(); showHud();
});
listen('answered', () => { $('pan').hidden = true; });
listen('ask', ({ id, tier }) => {
  const d = WORDS[id], cut = (d.am ?? 1) / d.m, unit = WORDS[foeKind()].u, T = TIERS[tier];
  const cost = [d.bt, T.x, T.face && maxFace() > 1 ? `先补${T.face}点面子` : ''].filter(Boolean).join('。');
  $('hint').hidden = true; $('pan').hidden = false;
  $('pan').innerHTML = `<div id="bar"><div></div></div><p class="tier${tier > 1 ? ' hot' : ''}">${'★'.repeat(tier + 1)} ${T.t}${tier === RAID ? '！能过，但得拼一把' : ''}</p>`
    + `<h2>${pick(HECKLERS)}：“${d.q}”</h2><div class="g" style="grid-template-columns:repeat(2,minmax(0,1fr))">`
    + `<button id="a0"><b>改口</b><i>赏钱 ×${fmt(+cut.toFixed(2)) || '0.2'}</i><small>“${d.a}${d.s === 'nu' ? unit : ''}”。会变简单</small></button>`
    + `<button id="a1" class="on"><b>嘴硬</b><i>赏钱 ×${fmt(d.n * T.m)}</i><small>“${d.b}${d.s === 'nu' && id !== 'three' ? unit : ''}”。${cost}</small></button></div>`;
  guard();
  $('a0').onclick = () => reply(0); $('a1').onclick = () => reply(2);
});

/** 每一帧更新的界面：质问倒计时、提示到点收起 */
export function tickHud() {
  const G = game.round;
  if (G?.ask) { const b = $('bar')?.firstChild; if (b) b.style.width = Math.max(0, G.ask.l / G.ask.m * 100) + '%'; }
  else if (game.mode === 'play' && G.hint <= 0 && !$('hint').hidden) $('hint').hidden = true;
}
