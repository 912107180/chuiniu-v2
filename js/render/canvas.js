// 画布和最基本的画笔
import { $, TAU } from '../core/util.js';
import { emit } from '../core/bus.js';
import { game } from '../core/state.js';

export const canvas = $('c');
export const X = canvas.getContext('2d');

/** 墨、纸、黄、红、天蓝 */
export const K = '#14121a', W = '#fffefb', Y = '#ffd92e', RD = '#a8123a', B = '#bfe6f5';
export const FONT = '"ZCOOL KuaiLe","Noto Sans SC",sans-serif';

CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, q) {
  this.moveTo(x + q, y); this.arcTo(x + w, y, x + w, y + h, q); this.arcTo(x + w, y + h, x, y + h, q);
  this.arcTo(x, y + h, x, y, q); this.arcTo(x, y, x + w, y, q); this.closePath();
};

/** 戏台大小跟着窗口变，逻辑面积固定，所以手机和电脑难度差不多 */
new ResizeObserver(() => {
  const w = $('box').clientWidth, h = $('box').clientHeight, d = Math.min(2, devicePixelRatio || 1);
  const cw = Math.round(w * d), ch = Math.round(h * d);
  if (!w || !h || (canvas.width === cw && canvas.height === ch)) return;
  canvas.width = cw; canvas.height = ch;
  const s = Math.sqrt(w * h / 176000), old = game.stage, G = game.round;
  game.stage = { w: w / s, h: h / s, s, d };
  if (G && game.mode === 'play') {
    const fx = game.stage.w / old.w, fy = game.stage.h / old.h;
    for (const e of [...G.foes, G.hero]) { e.x *= fx; e.y *= fy; }
    G.hero.jump = null; G.hero.go = null; G.hero.z = 0;
  }
  emit('resize'); // 改尺寸会清空画布，马上补画，不然会闪一帧
}).observe($('box'));

/** 椭圆 */
export function oval(x, y, a, b, fill, stroke) {
  X.beginPath(); X.ellipse(x, y, a, b, 0, 0, TAU);
  if (fill) { X.fillStyle = fill; X.fill(); }
  if (stroke) { X.strokeStyle = stroke; X.stroke(); }
}
/** SVG 路径，先描边后填色 */
const paths = new Map();
export function shape(path, fill, stroke) {
  let p = paths.get(path);
  if (!p) paths.set(path, p = new Path2D(path));
  if (stroke) { X.strokeStyle = stroke; X.stroke(p); }
  X.fillStyle = fill; X.fill(p);
}
/** 圆弧描边 */
export function ring(x, y, r, from = 0, to = TAU) { X.beginPath(); X.arc(x, y, r, from, to); X.stroke(); }
export function dot(x, y, r) { X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); }

export function text(s, x, y, size) {
  X.font = `400 ${size}px ${FONT}`; X.textAlign = 'center'; X.lineJoin = 'round'; X.lineWidth = 6;
  X.strokeStyle = K; X.strokeText(s, x, y); X.fillStyle = W; X.fillText(s, x, y);
}
