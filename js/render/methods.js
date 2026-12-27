// 四种打法画在台上的样子
import { TAU } from '../core/util.js';
import { level } from '../core/sentence.js';
import { TUNE, roarReach } from '../play/methods.js';
import { K, RD, W, X, Y, oval, ring, shape, text } from './canvas.js';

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
    const width = TUNE.broom.width(), l = level('broom');
    if (G.trail.length) streak(G.trail, width, .75, ink);
    for (const f of G.fx) if (f.k === 's') streak(f.p, f.w, .75 * f.l / f.m, ink);
    if (!G.ptr.d || !G.trail.length) return;
    X.save(); X.translate(G.ptr.x, G.ptr.y); X.lineWidth = 4; X.strokeStyle = K;
    if (l === 0) { shape('M-7 0 L-5 40 L5 40 L7 0Z', '#8a5a34', K); oval(0, -14, 30, 26, '#2f7d59', K); }
    else if (l === 2) { X.lineWidth = 6; X.beginPath(); X.moveTo(0, -10); X.lineTo(16, 40); X.stroke(); }
    else { X.lineWidth = 7; X.beginPath(); X.moveTo(4, 4); X.lineTo(26, 48); X.stroke(); X.lineWidth = 4; shape('M-20 -14 L14 -22 L12 6 L-2 10Z', Y, K); }
    X.restore();
  },
  roar(G, t, ink) {
    const h = G.hero;
    if (G.hoarse) text('嗓子哑了', h.x, h.y + 60, 18);
    if (G.charge <= 0) return;
    const over = (G.charge - TUNE.roar.full()) / TUNE.roar.crack; // 憋过头了多少，快破音时圈闪红
    X.strokeStyle = over > 0 && Math.sin(t * (18 + over * 30)) > 0 ? RD : ink;
    X.lineWidth = over > 0 ? 7 : 5; X.setLineDash([12, 9]); ring(h.x, h.y, roarReach()); X.setLineDash([]);
    if (G.charge > TUNE.roar.full()) text('快吼！', h.x, h.y - 66, 26);
  },
  butt(G, t, ink) {
    const h = G.hero, r = TUNE.butt.reach();
    if (h.next) { X.strokeStyle = ink; X.lineWidth = 4; X.setLineDash([8, 7]); ring(...h.next, r); X.setLineDash([]); }
    else if (h.jump) { X.strokeStyle = ink; X.lineWidth = 4; ring(h.jump.x1, h.jump.y1, r); }
  },
  talk(G, t, ink, talking) {
    if (!talking) return;
    const r = TUNE.talk.reach();
    X.strokeStyle = ink; X.lineWidth = 4; X.setLineDash([6, 8]); X.lineDashOffset = -t * 40; ring(G.ptr.x, G.ptr.y, r); X.setLineDash([]);
    text('你听我说', G.ptr.x, G.ptr.y - (level('talk') === 0 ? 98 : 62), 20);
    for (const e of G.foes) if (e.deaf) text('不听不听', e.x, e.y - 34, 16);
  },
};
