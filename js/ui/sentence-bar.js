// 最上面那句话
import { $, fmt } from '../core/util.js';
import { SLOTS, WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { added, inSlot, mult, saying, unit, wordText } from '../core/sentence.js';
import { change } from '../play/heckle.js';
import { paused } from '../play/round.js';
import { compose } from './compose.js';

/** 改口的词划掉原话 */
const label = w => (w.l === 0 ? `<s>${WORDS[w.id].t}</s> ${wordText(w)}` : wordText(w));
const nowrap = html => `<span>${html}</span>`;

function chip(slot, placeholder, i) {
  const words = inSlot(slot), cur = game.mode === 'talk' && !game.shared && game.slot === i ? 'cur' : '';
  if (!words.length) return `<button class="no ${cur}" data-i="${i}">${placeholder}</button>`;
  return words.map(w => `<button class="l${w.l} ${cur}" data-i="${i}" data-w="${w.id}" ${game.mode === 'play' && w.l ? `aria-label="${wordText(w)}，点一下改口"` : ''}>${label(w)}</button>`).join('，</span><span>');
}

/** 重画这句话，四个空都填满了返回 true */
export function renderSentence() {
  const st = game.mode === 'talk' && !game.shared || inSlot('st').length ? nowrap(chip('st', '跟平常一样', 0) + '，') : '';
  $('say').innerHTML = (game.words.length ? `<em>牛 ×${fmt(mult())}</em>` : '')
    + '我' + st + nowrap(chip('me', '靠什么', 1) + '，')
    + '打发了' + nowrap(chip('nu', '多少', 2) + unit()) + nowrap(chip('fo', '对手', 3) + '。')
    + inSlot('ex').map(w => `<span>而且<button class="l${w.l}" data-w="${w.id}">${label(w)}</button>。</span>`).join('')
    + (added().length ? `<div id="added">${added().map(saying).join('')}</div>` : '');
  const list = $('added');
  if (list) list.scrollTop = list.scrollHeight; // 只露最新的两行，前面的往上翻
  return SLOTS.every(([s]) => s === 'st' || inSlot(s).length);
}

$('say').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (game.mode === 'talk' && !game.shared && b.dataset.i) { game.slot = +b.dataset.i; compose(); }
  else if (game.mode === 'play' && !paused(game.round) && b.dataset.w) change(b.dataset.w, 0);
});
