// 演的时候：面子、剩余、提示、质问
import { $, fmt } from '../core/util.js';
import { RAID, TIERS, WORDS } from '../data/words.js';
import { DIRS, FACTS } from '../data/facts.js';
import { game } from '../core/state.js';
import { factMult, method, unit, wordMult } from '../core/sentence.js';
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
/** 改口之后怎么说、赏钱还剩几成 */
function backDown(x) {
  const id = x.k ? x.of : x.id;
  if (!id) return ['这句当我没说', 1 / factMult(x)];
  const d = WORDS[id];
  return [`“${d.a}${d.s === 'nu' ? unit() : ''}”`, (d.am ?? 1) / wordMult(game.words.find(w => w.id === id))];
}
listen('ask', ({ x, tier, who, q, answers }) => {
  const T = TIERS[tier], [back, cut] = backDown(x);
  $('hint').hidden = true; $('pan').hidden = false;
  $('pan').innerHTML = `<div id="bar"><div></div></div><p class="tier${tier > 1 ? ' hot' : ''}">${'★'.repeat(tier + 1)} ${T.t}：${T.x}</p>`
    + `<h2 class="ask">${who}：${q}</h2><div class="g one">`
    + answers.map((a, d) => `<button data-d="${d}" ${a.no ? 'disabled' : ''}><b>${tier === RAID ? '都对！' : ''}${a.t}</b><i>赏钱 ×${fmt(DIRS[d].m * T.m)}</i>`
      + `<small><u>${DIRS[d].t}</u>${a.no ?? (a.of ? WORDS[a.of].bt : FACTS[a.k].tip)}</small></button>`).join('')
    + `</div><button id="undo">改口：${back}　赏钱 ×${+cut.toFixed(2)}</button>`;
  $('pan').scrollTop = 0;
  guard();
  $('pan').querySelectorAll('[data-d]').forEach(b => { b.onclick = () => reply(+b.dataset.d); });
  $('undo').onclick = () => reply(-1);
});

/** 每一帧更新的界面：质问倒计时、提示到点收起 */
export function tickHud() {
  const G = game.round;
  if (G?.ask) { const b = $('bar')?.firstChild; if (b) b.style.width = Math.max(0, G.ask.l / G.ask.m * 100) + '%'; }
  else if (game.mode === 'play' && G.hint <= 0 && !$('hint').hidden) $('hint').hidden = true;
}
