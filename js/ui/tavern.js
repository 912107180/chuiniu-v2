// 酒馆：请人喝碗酒，听一段故事，听过才编得出来
import { $, fmt } from '../core/util.js';
import { STORIES } from '../data/stories.js';
import { game } from '../core/state.js';
import { buyStory, heard } from '../core/knowledge.js';
import { clap, startAudio } from '../core/audio.js';
import { fresh, showCoins } from './compose.js';

function render() {
  $('tavCoins').textContent = `手里有 ${fmt(game.coins)} 文。没听过的事编不出来，听过一遍，下回就能说是自己干的。`;
  $('stories').innerHTML = Object.entries(STORIES).map(([id, s]) => {
    const done = heard(id), short = s.cost - game.coins;
    return `<li><b>${s.t}</b>${done ? '<span>听过了</span>' : `<button data-story="${id}" ${short > 0 ? 'disabled' : ''}>${short > 0 ? `还差 ${fmt(short)} 文` : `请酒 ${s.cost} 文`}</button>`}`
      + `<p>${done ? `${s.who}${s.cost ? '讲过' : '老讲这段'}：${s.text}` : `${s.who}端着空碗，像是有话要讲。`}</p><p class="tip">${s.tip}</p></li>`;
  }).join('');
}

$('stories').onclick = e => {
  const id = e.target.closest('[data-story]')?.dataset.story;
  startAudio();
  if (id && buyStory(id)) { clap(); showCoins(); render(); }
};
/** 打开酒馆。刚讲完一局的话，先把台子收了 */
export function openTavern() {
  if (game.mode === 'play') return;
  if (game.mode !== 'talk') fresh();
  $('rec').hidden = true; $('tav').hidden = false; $('tav').scrollTop = 0; render();
}
$('tavern').onclick = openTavern;
$('tavBack').onclick = () => { $('tav').hidden = true; };
