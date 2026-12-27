// 五种打法画在台上的样子
import { hypot } from '../core/util.js';
import { level, on } from '../core/sentence.js';
import { TUNE, roarBest, roarReach } from '../play/methods.js';
import { K, W, X, Y, oval, ring, shape, text } from './canvas.js';
import { drawFoe } from './actors.js';

/** 扫帚划过的一道 */
function streak(points, width, alpha, ink) {
  if (points.length < 2) return;
  X.globalAlpha = alpha; X.lineCap = X.lineJoin = 'round';
  X.beginPath(); points.forEach((q, i) => (i ? X.lineTo(...q) : X.moveTo(...q)));
  X.strokeStyle = W; X.lineWidth = width; X.stroke();
  X.strokeStyle = ink; X.lineWidth = 2.5; X.setLineDash([14, 9]); X.stroke(); X.setLineDash([]);
  X.globalAlpha = 1;
}

/** ink 是线条颜色：平时用墨色，闭着眼时台上全黑，用白色 */
export const drawMethod = {
  broom(G, t, ink) {
    if (G.trail.length) streak(G.trail, TUNE.broom.width(), .4, ink);
    for (const f of G.fx) if (f.k === 's') streak(f.p, f.w, .4 * f.l / f.m, ink);
    drawBroom(G, ink);
  },
  roar(G, t, ink) {
    if (G.charge <= 0) return;
    const h = G.hero, best = roarBest();
    X.strokeStyle = best ? Y : ink; X.lineWidth = best ? 10 : 5;
    X.setLineDash(best ? [] : [12, 9]); ring(h.x, h.y, roarReach()); X.setLineDash([]);
    if (best) text('就现在！', h.x, h.y - 70, 34);
    else if (G.charge > TUNE.roar.full()) text('再憋…', h.x, h.y - 66, 24);
  },
  butt(G, t, ink) {
    const h = G.hero, r = TUNE.butt.reach();
    if (h.next) { X.strokeStyle = ink; X.lineWidth = 4; X.setLineDash([8, 7]); ring(...h.next, r); X.setLineDash([]); }
    else if (h.jump) { X.strokeStyle = ink; X.lineWidth = 4; ring(h.jump.x1, h.jump.y1, r); }
  },
  talk(G, t, ink, talking) {
    for (const c of G.helpers) {
      X.strokeStyle = Y; X.lineWidth = 4; ring(c.e.x, c.e.y, c.e.r + 11);
      drawFoe({ ...c.e, tk: 0, fl: 0 });
      if (c.to) text('听他的', c.e.x, c.e.y - c.e.r - 14, 14);
    }
    if (!talking) return;
    const r = TUNE.talk.reach();
    X.strokeStyle = ink; X.lineWidth = 4; X.setLineDash([6, 8]); X.lineDashOffset = -t * 40; ring(G.ptr.x, G.ptr.y, r); X.setLineDash([]);
    text('你听我说', G.ptr.x, G.ptr.y - (level('talk') === 0 ? 98 : 62), 20);
    for (const e of G.foes) if (e.deaf) text('不听不听', e.x, e.y - 34, 16);
  },
  belt(G, t, ink) {
    const h = G.hero, p = G.trail;
    if (p.length) {
      const [x, y] = p[0], end = p.at(-1), left = G.ink / TUNE.belt.reach();
      rope(p, 1); line(h.x + 22, h.y + 4, ...end, K, 9); line(h.x + 22, h.y + 4, ...end, BROWN, 5);
      X.strokeStyle = ink; X.lineWidth = 4; X.setLineDash([7, 6]); X.lineDashOffset = -t * 40; ring(x, y, TUNE.belt.close); X.setLineDash([]);
      if (left < .55) text('合上！', x, y - 40, 20);
    } else { X.save(); X.translate(h.x, h.y); beltLoop(t); X.restore(); }
    for (const f of G.fx) if (f.k === 'b') { const q = f.l / f.m; rope(f.p.map(([x, y]) => [f.x + (x - f.x) * q, f.y + (y - f.y) * q]), Math.min(1, q * 2), true); }
  },
};

const BROWN = '#a5642f';
/** 画出去的腰带，round 首尾相连 */
function rope(points, alpha, round) {
  if (points.length < 2) return;
  X.globalAlpha = alpha; X.lineCap = X.lineJoin = 'round';
  X.beginPath(); points.forEach((q, i) => (i ? X.lineTo(...q) : X.moveTo(...q))); if (round) X.closePath();
  X.strokeStyle = K; X.lineWidth = 11; X.stroke(); X.strokeStyle = BROWN; X.lineWidth = 6; X.stroke();
  X.globalAlpha = 1;
}
/** 没画圈时，腰带在手里甩着，原点在主角身上 */
export function beltLoop(t) {
  const pts = Array.from({ length: 13 }, (_, i) => [24 + Math.sin(i / 12 * Math.PI * 2) * 17, -34 - Math.cos(i / 12 * Math.PI * 2) * 7 + Math.sin(t * 9 + i) * 2]);
  X.lineCap = 'round'; line(22, 6, 24, -26, K, 9); line(22, 6, 24, -26, BROWN, 5); rope(pts, 1, true);
  X.lineWidth = 3; oval(24, -26, 5, 5, Y, K);
}
/** 扫帚要不要握在左边 */
export const broomLeft = G => G.ptr.d && G.aim && G.ptr.x < G.hero.x - 6;

function line(x0, y0, x1, y1, color, width) {
  X.strokeStyle = color; X.lineWidth = width; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke();
}

/** 扫帚一直握在手里：柄从手连到扫帚头，头跟着手指；没在扫就举着 */
function drawBroom(G, ink) {
  const h = G.hero, l = level('broom'), using = G.ptr.d && !(on('one') && G.cd > 0);
  const hx = h.x + (broomLeft(G) ? -25 : 25), hy = h.y - 6;
  let dx = using ? G.ptr.x - hx : 14, dy = using ? G.ptr.y - hy : -40, d = hypot(dx, dy);
  if (d < 34) { // 手指离得太近，也留出一截
    const u = using && G.aim ? G.aim : d > 1 ? [dx / d, dy / d] : [0, -1];
    dx = u[0] * 34; dy = u[1] * 34; d = hypot(dx, dy) || 1;
  }
  const ux = dx / d, uy = dy / d, x = hx + dx, y = hy + dy, bx = hx - ux * 16, by = hy - uy * 16;
  X.save(); X.lineCap = X.lineJoin = 'round';
  if (l === 0) { // 大树
    line(bx, by, x, y, K, 18); line(bx, by, x, y, '#8a5a34', 10);
    X.lineWidth = 4; oval(x, y, 30, 26, '#2f7d59', K);
  } else if (l === 2) { // 筷子
    line(bx, by, x, y, ink, 8); line(bx, by, x, y, '#d9a05b', 3.5);
  } else {
    line(bx, by, x - ux * 12, y - uy * 12, ink, 7);
    X.save(); X.translate(x - ux * 12, y - uy * 12); X.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    broomHead();
    X.restore();
  }
  X.lineWidth = 3.5; oval(hx, hy, 6, 5.5, '#ffe2c2', K);
  X.restore();
}
/** 扫帚头，朝上，原点在扎口的地方 */
export function broomHead() {
  X.lineWidth = 4; shape('M-8 4 L-18 -28 L18 -28 L8 4Z', Y, K);
  X.strokeStyle = K; X.lineWidth = 2.5; X.beginPath();
  for (const q of [-8, 0, 8]) { X.moveTo(q, -26); X.lineTo(q * .5, 0); }
  X.stroke();
}

