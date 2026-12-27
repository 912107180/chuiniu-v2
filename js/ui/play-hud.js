// 演的时候：面子、剩余、提示、质问
import { $, fmt } from '../core/util.js';
import { RAID, TIERS, WORDS } from '../data/words.js';
import { DIRS, FACTS } from '../data/facts.js';
import { STORIES } from '../data/stories.js';
import { game } from '../core/state.js';
import { earned, factMult, inSlot, method, unit, wordMult } from '../core/sentence.js';
import { listen } from '../core/bus.js';
import { encore, maxFace, wrapUp } from '../play/round.js';
import { reply } from '../play/heckle.js';
import { renderSentence } from './sentence-bar.js';
import { guard } from './panel.js';
import { chooseEvent } from '../play/events.js';

function showHud() {
  const G = game.round;
  $('face').textContent = '面子 ' + '●'.repeat(Math.max(0, G.face)) + '○'.repeat(Math.max(0, maxFace() - G.face));
  $('left').textContent = '还剩 ' + Math.max(0, G.total - G.out);
  $('finish').textContent = `收尾拿 ${fmt(earned())} 文`;
}
function showHint(s) { $('hint').textContent = s; $('hint').hidden = false; }
/** 台上演着的时候，顶上只留收尾和声音 */
function onStage(yes) {
  for (const id of ['coin', 'tavern', 'book']) $(id).hidden = yes;
  $('finish').hidden = !yes;
}

listen('hud', showHud);
listen('hint', showHint);
listen('sentence', renderSentence);
listen('begin', () => {
  $('hud').hidden = false; $('pan').hidden = true; $('rec').hidden = true; $('tav').hidden = true; onStage(true);
  showHint(WORDS[method()].do);
  renderSentence(); showHud();
});
listen('answered', () => { $('pan').hidden = true; });
listen('end', () => { $('hud').hidden = true; $('hint').hidden = true; onStage(false); });
$('finish').onclick = wrapUp;

/** 在面板里摆出一屏话，按钮按 data-n 的编号交给 choose */
function openPanel(html, choose) {
  const p = $('pan');
  $('hint').hidden = true; p.hidden = false; p.innerHTML = html; p.scrollTop = 0;
  guard();
  p.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => choose(b.dataset.n); });
}
/** 一种说法。对不上前面的话会先提醒 */
function option(a, i, tier = 0, before = '') {
  const warn = !a.no && a.clash ? `<small class="warn">和“${a.clash.with}”对不上${game.round.slips ? '，再漏一回就吹破' : '，会有人来对质'}</small>` : '';
  const show = a.show ? (a.show[0] ? `得当场演：${a.show[1]} 秒内打发 ${a.show[0]} 个，演成再 ×1.5。` : `得当场演：${a.show[1]} 秒内别被碰到，演成再 ×1.5。`) : '';
  return `<button data-n="${i}" ${a.no ? 'disabled' : ''}><b>${before}${a.t}</b><i>赏钱 ×${fmt(DIRS[a.d].m * TIERS[tier].m)}</i>`
    + `<small><u>${a.story ? '听来的：' + STORIES[a.story].t : DIRS[a.d].t}</u>${a.no ?? show + (a.of ? WORDS[a.of].bt : FACTS[a.k].tip)}</small>${warn}</button>`;
}

listen('event', ({ t, answers }) => {
  openPanel(`<p class="tier hot">那天又出事了，怎么接？</p><h2 class="ask">${t}</h2><div class="g one">${answers.map((a, i) => option(a, i)).join('')}</div>`, i => chooseEvent(+i));
});
listen('more', ids => {
  openPanel('<h2>后来呢？</h2><p>这一拨讲完了，台下还没听够。加一句接着讲，或者见好就收。</p>'
    + `<div class="g">${ids.map(k => {
      const d = WORDS[k], isCount = d.s === 'nu';
      return `<button data-n="${k}"><b>${isCount ? '其实是' + d.t + unit() : d.t}</b><i>×${fmt(isCount ? d.m / wordMult(inSlot('nu')[0]) : d.m)}</i><small>${d.tip}</small></button>`;
    }).join('')}</div><div class="row"><button class="go" id="stop">就讲到这儿，拿 ${fmt(earned())} 文</button></div>`, encore);
  $('stop').onclick = wrapUp;
});
/** 改口之后怎么说、赏钱还剩几成 */
function backDown(x) {
  const id = x.k ? x.of : x.id;
  if (!id) return ['这句当我没说', 1 / factMult(x)];
  const d = WORDS[id];
  return [`“${d.a}${d.s === 'nu' ? unit() : ''}”`, (d.am ?? 1) / wordMult(game.words.find(w => w.id === id))];
}
listen('ask', ({ x, tier, who, q, answers, clash }) => {
  const T = TIERS[tier], [back, cut] = backDown(x);
  openPanel(`<div id="bar"><div></div></div><p class="tier${clash || tier > 1 ? ' hot' : ''}">${clash ? '说漏嘴了：到点没圆上，当场吹破' : `${'★'.repeat(tier + 1)} ${T.t}：${T.x}`}</p>`
    + `<h2 class="ask">${who}：${q}</h2><div class="g one">${answers.map((a, i) => option(a, i, tier, clash || tier === RAID ? '都对！' : '')).join('')}`
    + `</div><button id="undo" data-n="-1">改口：${back}　赏钱 ×${+cut.toFixed(2)}</button>`, i => reply(+i));
});

/** 每一帧更新的界面：质问倒计时、提示到点收起 */
export function tickHud() {
  const G = game.round;
  if (G?.ask) { const b = $('bar')?.firstChild; if (b) b.style.width = Math.max(0, G.ask.l / G.ask.m * 100) + '%'; }
  else if (game.mode === 'play' && G.hint <= 0 && !$('hint').hidden) $('hint').hidden = true;
}
