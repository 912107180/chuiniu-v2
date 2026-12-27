// 吹牛录：名号、圆上过的牛、试玩统计
import { $, fmt } from '../core/util.js';
import { RANKS } from '../data/words.js';
import { game } from '../core/state.js';

function copy(text, button) {
  const ok = () => { button.textContent = '已复制'; };
  const fallback = () => { // 非 HTTPS 页面没有剪贴板接口，用老办法
    const a = document.createElement('textarea');
    a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
    let done = 0;
    try { done = document.execCommand('copy'); } catch { /* 下面会提示手动复制 */ }
    a.remove();
    if (done) ok(); else button.textContent = '请长按文字复制';
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
}

$('book').onclick = () => {
  if (game.mode === 'play') return;
  const { recs, st } = game, best = recs[0]?.v || 0;
  const rank = [...RANKS].reverse().find(r => best >= r[0]), next = RANKS.find(r => best < r[0]);
  $('rank').textContent = `江湖名号：${rank[1]}。` + (next ? `单次赏钱到 ${fmt(next[0])} 文，升为“${next[1]}”。` : '没有更高的名号了。');
  $('list').innerHTML = recs.length
    ? recs.map((r, i) => `<li><b>${fmt(r.v)} 文</b><button data-c="${i}">复制</button><p>“${r.s}”</p></li>`).join('')
    : '<li><p>还没有圆上过的牛。收钱走人之后，那句话会留在这里。</p></li>';
  $('stat').textContent = `试玩记录（只存在这台设备）：开讲 ${st.n} 次，圆上 ${st.win} 次；被质疑时改口 ${st.soft} 次，圆回来 ${st.hard} 次；主动加码 ${st.up} 次；不服再讲 ${st.re} 次；踢馆接下 ${st.raid} 次，圆上 ${st.raidWin} 次。`;
  $('rec').hidden = false; $('rec').scrollTop = 0;
};
$('list').onclick = e => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  const r = game.recs[b.dataset.c];
  copy(`我在酒馆吹了个牛：“${r.s}”赚了 ${fmt(r.v)} 文。来试试：${location.href}`, b);
};
$('back').onclick = () => { $('rec').hidden = true; };
