// 手指和鼠标，换算成戏台坐标再交给玩法
import { game } from './core/state.js';
import { $ } from './core/util.js';
import { down, move, paused, up } from './play/round.js';
import { canvas } from './render/canvas.js';
import { tilt, zoom } from './render/draw.js';

function toStage(ev) {
  const r = canvas.getBoundingClientRect(), H = game.stage, a = -tilt(), z = zoom();
  const x = (ev.clientX - r.left) / H.s - H.w / 2, y = (ev.clientY - r.top) / H.s - H.h / 2;
  return [(x * Math.cos(a) - y * Math.sin(a)) / z + H.w / 2, (x * Math.sin(a) + y * Math.cos(a)) / z + H.h / 2];
}

let finger = null;
canvas.addEventListener('pointerdown', e => {
  if (game.mode !== 'play' || (finger !== null && finger !== e.pointerId && e.pointerType === 'mouse')) return;
  finger = e.pointerId;
  try { canvas.setPointerCapture(finger); } catch { /* 有的浏览器不支持 */ }
  down(...toStage(e));
});
canvas.addEventListener('pointermove', e => {
  if (game.mode !== 'play' || e.pointerId !== finger) return;
  const all = e.getCoalescedEvents?.() || [];
  for (const c of all.length ? all : [e]) move(...toStage(c));
});
for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, e => {
  if (e.pointerId !== finger) return;
  finger = null;
  if (game.mode === 'play') up();
});
/* 停下来说话时，按数字键选第几句 */
addEventListener('keydown', e => {
  if (game.mode !== 'play' || !paused(game.round) || e.repeat || !(e.key >= '1' && e.key <= '9')) return;
  $('pan').querySelectorAll('button')[e.key - 1]?.click();
});
