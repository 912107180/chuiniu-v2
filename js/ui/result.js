// 收场：就讲到这儿 / 吹破了
import { $, fmt } from '../core/util.js';
import { NEIGHBOR, WORDS } from '../data/words.js';
import { SCALES } from '../data/facts.js';
import { STORIES } from '../data/stories.js';
import { game } from '../core/state.js';
import { raided, scale } from '../core/sentence.js';
import { heard, topScale } from '../core/knowledge.js';
import { listen } from '../core/bus.js';
import { retry } from '../play/round.js';
import { copy, invite } from './copy.js';
import { renderSentence } from './sentence-bar.js';
import { fresh, showCoins } from './compose.js';
import { openTavern } from './tavern.js';
import { guard } from './panel.js';

listen('end', () => {
  renderSentence(); showCoins();
  const p = $('pan'), E = game.ending;
  p.hidden = false;
  p.innerHTML = (E.win ? won(E) : busted(E)) + news(E)
    + `<div class="row"><button id="send">发给朋友接着编</button><button id="listen">去酒馆听故事</button></div>`
    + `<div class="row">${E.win ? '' : '<button id="again">不服，原话再讲</button>'}<button class="go" id="new">再吹一个</button></div>`;
  $('new').onclick = fresh; $('listen').onclick = openTavern;
  $('send').onclick = e => copy(invite(E), e.currentTarget);
  if (!E.win) $('again').onclick = retry;
  p.scrollTop = 0; guard();
});

function won(E) {
  const praise = (scale() ? `从日常一路编到了${SCALES[scale()]}。` : '') + (raided()?.won ? `连${raided().who}都服了！` : '') + (E.best > 1 ? `最长 ${E.best} 连。` : '');
  return `<h2>就讲到这儿，赏钱 ${fmt(E.v)} 文</h2>${praise && `<p>${praise}</p>`}`;
}
const busted = E => `<h2>吹破了！</h2><p>${E.by}。</p><p class="truth"><b>${NEIGHBOR}：</b>拉倒吧！${E.truth}</p>${E.v ? `<p>前头讲得热闹，赏钱 ${fmt(E.v)} 文还是你的。</p>` : ''}`;

/** 新学会的打法、该去听哪段故事 */
function news(E) {
  const got = E.got.map(k => `“${WORDS[k].t}”`).join('、');
  return (got ? `<p class="hot">学会了新打法：${got}</p>` : '')
    + (scale() >= topScale() && !heard('moon') ? `<p class="hot">再往大了你就编不出来了。去酒馆听听“${STORIES.moon.t}”。</p>` : '');
}
