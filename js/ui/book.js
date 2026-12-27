// 吹牛录：名号、圆上的、吹破的、见过的插曲和绝活、试玩统计
import { $, fmt } from '../core/util.js';
import { NEIGHBOR, RANKS } from '../data/words.js';
import { SCALES } from '../data/facts.js';
import { EVENTS } from '../data/events.js';
import { TRICKS } from '../data/tricks.js';
import { game } from '../core/state.js';
import { copy, invite } from './copy.js';

const entry = (r, from, i) => `<li><b>${fmt(r.v)} 文</b><button data-from="${from}" data-c="${i}">复制</button><p>“${r.s}”</p>${r.by ? `<p class="tip">${r.by}。${NEIGHBOR}：“${r.t}”</p>` : ''}</li>`;
const list = (rs, from, none) => (rs.length ? rs.map((r, i) => entry(r, from, i)).join('') : `<li><p>${none}</p></li>`);
const seen = (all, got, unknown) => Object.entries(all).map(([id, x]) => `<li class="${got.includes(id) ? '' : 'dim'}">${got.includes(id) ? x.t : unknown(x)}</li>`).join('');

$('book').onclick = () => {
  if (game.mode === 'play') return;
  const { recs, flops, st, book } = game, best = recs[0]?.v || 0;
  const rank = [...RANKS].reverse().find(r => best >= r[0]), next = RANKS.find(r => best < r[0]);
  $('rank').textContent = `江湖名号：${rank[1]}。` + (next ? `单次赏钱到 ${fmt(next[0])} 文，升为“${next[1]}”。` : '没有更高的名号了。') + `最远编到过${SCALES[st.top]}。`;
  $('list').innerHTML = `<h3>圆上的</h3><ul>${list(recs, 'recs', '还没有圆上过的牛。见好就收，那句话就会留在这里。')}</ul>`
    + `<h3>吹破的</h3><ul>${list(flops, 'flops', '还没丢过人。')}</ul>`
    + `<h3>绝活 ${book.tricks.length}/${Object.keys(TRICKS).length}</h3><ul class="chips">${seen(TRICKS, book.tricks, x => `？ ${x.hint}`)}</ul>`
    + `<h3>那天出过的事 ${book.events.length}/${Object.keys(EVENTS).length}</h3><ul class="chips">${seen(EVENTS, book.events, () => '？')}</ul>`;
  $('stat').textContent = `试玩记录（只存在这台设备）：开讲 ${st.n} 次，见好就收 ${st.win} 次；被质疑时改口 ${st.soft} 次，圆回来 ${st.hard} 次；接着讲 ${st.up} 次；不服再讲 ${st.re} 次；踢馆接下 ${st.raid} 次，放倒 ${st.raidWin} 次。`;
  $('tav').hidden = true; $('rec').hidden = false; $('rec').scrollTop = 0;
};
$('list').onclick = e => {
  const b = e.target.closest('[data-c]');
  if (b) copy(invite(game[b.dataset.from][b.dataset.c]), b);
};
$('back').onclick = () => { $('rec').hidden = true; };
