// 收场：圆上了 / 吹破了
import { $, fmt } from '../core/util.js';
import { WORDS } from '../data/words.js';
import { game } from '../core/state.js';
import { SCALES } from '../data/facts.js';
import { inSlot, raided, scale, story, unit, wordMult } from '../core/sentence.js';
import { save } from '../core/store.js';
import { tone } from '../core/audio.js';
import { listen } from '../core/bus.js';
import { encore, retry } from '../play/round.js';
import { renderSentence } from './sentence-bar.js';
import { fresh } from './compose.js';
import { guard } from './panel.js';

listen('end', () => {
  $('hud').hidden = true; $('hint').hidden = true;
  renderSentence();
  const p = $('pan');
  p.hidden = false;
  if (game.ending.win) showWin(p, game.ending); else showBust(p, game.ending);
  p.scrollTop = 0; guard();
});

const encoreCard = k => {
  const d = WORDS[k], isCount = d.s === 'nu';
  return `<button data-k="${k}"><b>${isCount ? '其实是' + d.t + unit() : d.t}</b><i>×${fmt(isCount ? d.m / wordMult(inSlot('nu')[0]) : d.m)}</i><small>${d.tip}</small></button>`;
};

function showWin(p, E) {
  const praise = (scale() ? `从日常一路编到了${SCALES[scale()]}。` : '') + (raided() ? `连${raided().who}都服了！` : '') + (E.best > 1 ? `最长 ${E.best} 连。` : '');
  p.innerHTML = `<h2>圆上了！赏钱 ${fmt(E.v)} 文</h2>${praise && `<p>${praise}</p>`}`
    + (E.encores.length
      ? `<p>听众还不过瘾：“就这？”加一句再演一遍，赏钱翻倍；吹破了，一文都没有。</p><div class="g">${E.encores.map(encoreCard).join('')}</div>`
      : '<p>词都用光了，你把能吹的全吹了。</p>')
    + `<div class="row"><button class="go" id="cash">收钱走人，拿 ${fmt(E.v)} 文</button></div>`;
  p.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => encore(b.dataset.k); });
  $('cash').onclick = () => {
    game.coins += E.v; save('coin', game.coins);
    game.recs = [{ s: story(), v: E.v, d: new Date().toLocaleDateString('zh-CN') }, ...game.recs].sort((a, b) => b.v - a.v).slice(0, 30);
    save('rec', game.recs);
    [880, 1175, 1568].forEach((f, i) => tone(f, .2, .12, 'square', 0, 0, i * .07));
    fresh();
  };
}

function showBust(p, E) {
  const caught = raided() ? `${raided().who}一拍桌子：“我就说吧！”` : '';
  p.innerHTML = `<h2>吹破了！</h2><p>${E.by}，面子丢光。${caught}${E.left <= 5 ? `就差最后 ${E.left} 个。` : `还剩 ${E.left} 个没打发。`}到手的 ${fmt(E.v)} 文飞了。</p>`
    + '<div class="row"><button id="new">换个吹法</button><button class="go" id="again">不服，原话再讲</button></div>';
  $('new').onclick = fresh; $('again').onclick = retry;
}
