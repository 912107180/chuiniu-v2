// 拼句子
import { $, fmt, pick } from '../core/util.js';
import { SLOTS, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { inSlot, level, mult, unit } from '../core/sentence.js';
import { hiss, startAudio, tone } from '../core/audio.js';
import { begin } from '../play/round.js';
import { renderSentence } from './sentence-bar.js';

export const showCoins = () => { $('coin').textContent = `攒了 ${fmt(game.coins)} 文`; };

/** 清空，重新开始拼 */
export function fresh() {
  Object.assign(game, { words: [], facts: [], slot: 0, mode: 'talk', round: null, ending: null });
  showCoins(); compose();
}

const wordsFor = s => Object.keys(WORDS).filter(k => WORDS[k].s === s);
const tierLabel = () => '试玩开关 · 质疑难度：' + (game.tier < 0 ? '随机' : TIERS[game.tier].t);
const card = (k, s) => `<button data-k="${k}" class="${level(k) >= 0 ? 'on' : ''}"><b>${WORDS[k].t}${s === 'nu' ? unit() : ''}</b><i>×${WORDS[k].m}</i><small>${WORDS[k].tip}</small></button>`;

export function compose() {
  const full = renderSentence(), [s, question] = SLOTS[game.slot], p = $('pan');
  p.hidden = false;
  p.innerHTML = `<p>${game.words.length || game.st.n ? question : '拼一句大话。说出口的，等会儿要亲手演出来。' + question}</p>`
    + `<div class="g">${wordsFor(s).map(k => card(k, s)).join('')}</div>`
    + `<div class="row"><button id="rnd">随便吹</button><button class="go" id="go" ${full ? '' : 'disabled'}>开讲</button></div>`
    + `<div class="row"><button id="tier">${tierLabel()}</button></div>`;
  p.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => choose(b.dataset.k, s); });
  holdHeight(p.querySelector('.g'));
  $('rnd').onclick = () => {
    startAudio();
    game.words = SLOTS.map(([s]) => ({ id: pick(wordsFor(s)), l: 1 }));
    game.puff = 1; hiss(.3, .18, 600); compose();
  };
  $('go').onclick = begin;
  $('tier').onclick = () => { game.tier = game.tier === TIERS.length - 1 ? -1 : game.tier + 1; $('tier').textContent = tierLabel(); };
}

/** 选项区固定成最高的那一格，换空时戏台不跟着跳 */
let tallest = 0, width = 0;
function holdHeight(g) {
  if (width !== innerWidth) { width = innerWidth; tallest = 0; }
  tallest = Math.max(tallest, g.offsetHeight);
  g.style.minHeight = tallest + 'px'; g.style.alignContent = 'start';
}

function choose(id, s) {
  startAudio();
  game.words = game.words.filter(w => WORDS[w.id].s !== s);
  game.words.push({ id, l: 1 });
  game.puff = 1; hiss(.25, .16, 600); tone(200 + mult() * 14, .25, .08, 'sine', 320 + mult() * 20);
  const next = SLOTS.findIndex(([s]) => !inSlot(s).length);
  if (next >= 0) game.slot = next;
  compose();
}
