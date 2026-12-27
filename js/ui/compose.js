// 拼句子
import { $, fmt, pick } from '../core/util.js';
import { SLOTS, TIERS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { inSlot, level, mult, unit } from '../core/sentence.js';
import { fits, unlocked } from '../core/knowledge.js';
import { decode } from '../core/link.js';
import { hiss, startAudio, tone } from '../core/audio.js';
import { begin } from '../play/round.js';
import { renderSentence } from './sentence-bar.js';

export const showCoins = () => { $('coin').textContent = fmt(game.coins) + ' 文'; };

/** 清空，重新开始拼 */
export function fresh() {
  Object.assign(game, { words: [], facts: [], slot: 0, mode: 'talk', round: null, ending: null, shared: false, base: 1 });
  showCoins(); compose();
}

/** 网址里带着朋友的故事就接过来，返回接没接到 */
export function takeOver() {
  const got = decode(location.hash);
  if (!got || game.mode === 'play') return false;
  history.replaceState(null, '', location.pathname + location.search);
  Object.assign(game, { words: got.words, facts: [], mode: 'talk', round: null, ending: null, shared: true, base: 1 });
  const plain = mult();
  game.facts = got.facts; game.base = mult() / plain;
  $('rec').hidden = $('tav').hidden = true;
  showCoins(); compose();
  return true;
}

const wordsFor = s => Object.keys(WORDS).filter(k => WORDS[k].s === s);
/** 现在能选的：会用的打法、配得上打法的状态 */
const usable = s => wordsFor(s).filter(k => unlocked(k) && fits(k, inSlot('me')[0]?.id));
const starter = { st: 'drunk', me: 'broom', nu: 'three', fo: 'tiger' };
const tierLabel = () => '试玩开关 · 质疑难度：' + (game.tier < 0 ? '随机' : TIERS[game.tier].t);
const card = (k, s) => {
  const d = WORDS[k], no = !unlocked(k) ? d.lock[2] : !fits(k, inSlot('me')[0]?.id) ? '配不上你选的打法' : '';
  return `<button data-k="${k}" class="${level(k) >= 0 ? 'on' : ''}" ${no ? 'disabled' : ''}><b>${d.t}${s === 'nu' ? unit() : ''}</b><i>×${d.m}</i><small>${no || d.tip}</small></button>`;
};
/** 不选状态 */
const plain = () => `<button data-k="" class="${inSlot('st').length ? '' : 'on'}"><b>跟平常一样</b><i>×1</i><small>没什么麻烦，也没什么好问的</small></button>`;

export function compose() {
  if (!game.words.length && !game.st.n) game.words = Object.values(starter).map(id => ({ id, l: 1 }));
  const full = renderSentence(), [s, question] = SLOTS[game.slot], p = $('pan');
  p.hidden = false;
  if (game.shared) {
    p.innerHTML = '<h2>朋友讲到这儿了</h2><p>台下还等着听后来。接着往下编，赏钱只算你编的那部分。</p><div class="row"><button id="mine">自己吹一个</button><button class="go" id="go">接着编</button></div>';
    $('mine').onclick = fresh; $('go').onclick = begin;
    return;
  }
  p.innerHTML = `<p>${game.words.length || game.st.n ? question : '拼一句大话。说出口的，等会儿要亲手演出来。' + question}</p>`
    + `<div class="g">${s === 'st' ? plain() : ''}${wordsFor(s).map(k => card(k, s)).join('')}</div>`
    + `<div class="row"><button id="rnd">随便吹</button><button class="go" id="go" ${full ? '' : 'disabled'}>开讲</button></div>`
    + `<div class="row"><button id="tier">${tierLabel()}</button></div>`;
  p.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => choose(b.dataset.k, s); });
  holdHeight(p.querySelector('.g'));
  $('rnd').onclick = () => {
    startAudio();
    game.words = [];
    for (const s of ['me', 'st', 'nu', 'fo']) game.words.push({ id: pick(usable(s)), l: 1 }); // 先定打法，再挑配得上的状态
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
  if (id) game.words.push({ id, l: 1 });
  if (s === 'me') game.words = game.words.filter(w => fits(w.id, id));
  game.puff = 1; hiss(.25, .16, 600); tone(200 + mult() * 14, .25, .08, 'sine', 320 + mult() * 20);
  const next = SLOTS.findIndex(([s]) => s !== 'st' && !inSlot(s).length); // 状态可以不选
  if (next >= 0) game.slot = next;
  compose();
}
