// 戏台：天、山、地板、幕布、观众
import { TAU } from '../core/util.js';
import { game } from '../core/state.js';
import { told } from '../core/sentence.js';
import { K, RD, X, dot } from './canvas.js';
import { drawBackdrop, drawMoonland, palette } from './facts.js';

export function drawScene(t, dark) {
  const { w, h } = game.stage, hz = h * .32, P = palette();
  X.fillStyle = dark ? '#0d0c12' : P.sky; X.fillRect(-w, -h, w * 3, h * 3);
  if (dark) return;
  if (told('space')) { drawMoonland(t, hz); drawBackdrop(t, hz); return; }
  X.fillStyle = P.cloud;
  for (const [a, b, s] of [[.2, .12, 1], [.72, .2, .8], [.95, .07, 1.1]]) {
    const x = ((a * w + t * 4) % (w + 120)) - 60;
    X.beginPath(); X.ellipse(x, b * h, 34 * s, 11 * s, 0, 0, TAU); X.ellipse(x + 16 * s, b * h - 9 * s, 20 * s, 12 * s, 0, 0, TAU); X.fill();
  }
  X.fillStyle = '#8cc6dd'; X.beginPath(); X.moveTo(-w, hz + 30); X.lineTo(-20, hz + 10);
  X.quadraticCurveTo(w * .16, hz - 64, w * .36, hz); X.quadraticCurveTo(w * .6, hz - 86, w * .8, hz - 4); X.quadraticCurveTo(w * .94, hz - 40, w * 1.2, hz + 8);
  X.lineTo(w * 2, hz + 30); X.fill();
  X.fillStyle = P.ground; X.fillRect(-w, hz, w * 3, h * 3);
  X.fillStyle = P.line; for (let i = 0; i < 7; i++) { const y = hz + Math.pow(i / 7, 1.5) * (h - hz); X.fillRect(-w, y, w * 3, 2.5); }
  X.fillStyle = P.edge; X.fillRect(-w, hz, w * 3, 5);
  drawBackdrop(t, hz);
}

export function drawCurtain(t) {
  const { w, h } = game.stage, G = game.round;
  X.fillStyle = RD; X.strokeStyle = K; X.lineWidth = 3;
  for (const s of [0, 1]) {
    X.save();
    if (s) { X.translate(w, 0); X.scale(-1, 1); }
    X.beginPath(); X.moveTo(-4, 0); X.lineTo(22, 0); X.quadraticCurveTo(10, h * .4, 17, h); X.lineTo(-4, h); X.closePath(); X.fill(); X.stroke();
    X.strokeStyle = '#6d0a26'; X.beginPath(); X.moveTo(9, 18); X.quadraticCurveTo(4, h * .4, 8, h); X.stroke();
    X.strokeStyle = K; X.restore();
  }
  X.beginPath(); X.moveTo(-4, -4); X.lineTo(w + 4, -4); X.lineTo(w + 4, 10);
  const n = Math.round(w / 52);
  for (let i = n; i > 0; i--) X.quadraticCurveTo((i - .5) * w / n, 34, (i - 1) * w / n, 10);
  X.closePath(); X.fill(); X.stroke();

  const m = Math.round(w / 46), cheer = G && G.cheer > 0 ? 1 : 0; // 观众
  for (let i = 0; i <= m; i++) {
    const x = (i + .5 * (i % 2)) * w / m, u = cheer * Math.abs(Math.sin(t * 14 + i)) * 12, y = h + 4 - u;
    X.fillStyle = K; dot(x, y - 14, 14); X.beginPath(); X.ellipse(x, y + 10, 23, 16, 0, 0, TAU); X.fill();
    if (i % 3 === 0) dot(x, y - 30, 6);
    if (i % 4 === 2) { X.beginPath(); X.ellipse(x, y - 24, 19, 5, 0, 0, TAU); X.fill(); X.fillRect(x - 9, y - 36, 18, 12); }
    if (cheer && i % 2) {
      X.strokeStyle = K; X.lineWidth = 6; X.beginPath(); X.moveTo(x - 15, y); X.lineTo(x - 20, y - 32); X.moveTo(x + 15, y); X.lineTo(x + 20, y - 32); X.stroke();
    }
  }
}
