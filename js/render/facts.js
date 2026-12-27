// 圆谎编出来的东西长什么样。起什么作用见 play/facts.js
import { TAU, clamp } from '../core/util.js';
import { game } from '../core/state.js';
import { told } from '../core/sentence.js';
import { FX, laserAngle, shipX } from '../play/facts.js';
import { K, RD, W, X, Y, dot, oval, ring, shape } from './canvas.js';

const GREEN = '#7ed957', STEEL = '#aab4bf';

/* ---------- 布景 ---------- */
/** 天和地的颜色 */
export const palette = () => ({
  sky: told('storm') ? '#7d93a3' : told('snow') ? '#d3e4ee' : '#bfe6f5',
  cloud: told('storm') ? '#5f7382' : '#e4f5fb',
  ground: told('snow') ? '#f3f8fb' : '#edbb78', line: told('snow') ? '#d2e0ea' : '#dda660', edge: told('snow') ? '#b7cad8' : '#c98f49',
});

/** 月亮上：黑天、星星、挂在天上的地球、坑坑洼洼的地 */
export function drawMoonland(t, hz) {
  const { w, h } = game.stage;
  X.fillStyle = '#17142b'; X.fillRect(-w, -h, w * 3, h * 3);
  X.fillStyle = W;
  for (let i = 0; i < 46; i++) { X.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 1.4 + i)); dot((i * 97.3) % w, (i * 53.7) % hz, i % 5 ? 1.2 : 2.2); }
  X.globalAlpha = 1;
  X.lineWidth = 4; oval(w * .8, h * .19, 30, 30, '#4aa3df', K);
  X.save(); X.beginPath(); X.arc(w * .8, h * .19, 28, 0, TAU); X.clip();
  oval(w * .8 - 10, h * .19 - 8, 14, 9, GREEN); oval(w * .8 + 12, h * .19 + 10, 13, 8, GREEN); X.restore();
  X.fillStyle = '#b9b7c4'; X.fillRect(-w, hz, w * 3, h * 3);
  for (let i = 0; i < 13; i++) { const y = hz + 16 + (i * 41.3) % (h - hz - 20); oval((i * 83.1) % w, y, 12 + y / h * 16, 4 + y / h * 5, '#9a98a8'); }
}

function saucer(x, y, s, t) {
  X.save(); X.translate(x, y); X.scale(s, s); X.rotate(Math.sin(t * 1.5 + x) * .06); X.lineWidth = 4;
  oval(0, -9, 18, 15, '#bff0ff', K); oval(0, 0, 42, 12, STEEL, K);
  for (let i = -2; i <= 2; i++) oval(i * 15, 2, 3.2, 3.2, Math.sin(t * 6 + i * 1.3) > 0 ? Y : RD);
  X.restore();
}

/** 天边的东西：山神的脸、飞船、舰队 */
export function drawBackdrop(t, hz) {
  const { w, h } = game.stage, G = game.round;
  if (told('quake')) {
    const x = told('space') ? w * .8 : w * .57, y = told('space') ? h * .19 : hz - 22, mad = G?.quake > 0;
    X.lineWidth = 3;
    for (const s of [-1, 1]) {
      oval(x + s * 13, y, 7, mad ? 8 : 6, W, K); X.fillStyle = K; dot(x + s * 13 + Math.sin(t * .8) * 2.5, y + 1, 2.8);
      X.strokeStyle = K; X.lineWidth = 5; X.beginPath(); X.moveTo(x + s * 24, y - 15); X.lineTo(x + s * 6, y - (mad ? 8 : 12)); X.stroke(); X.lineWidth = 3;
    }
    oval(x, y + 14, mad ? 9 : 7, mad ? 7 : 2, K);
  }
  if (told('fleet')) for (let i = 0; i < 5; i++) saucer(((i * .23 + t * .02) % 1.1 - .05) * w, h * (.1 + .05 * (i % 2)) + Math.sin(t * 2 + i) * 4, .5, t + i);
  if (told('ship')) {
    const x = G && game.mode === 'play' ? shipX() : w * .5, y = h * .16;
    X.globalAlpha = .38; X.fillStyle = '#fff3a0';
    X.beginPath(); X.moveTo(x - 14, y); X.lineTo(x + 14, y); X.lineTo(x + FX.ship.half, h); X.lineTo(x - FX.ship.half, h); X.fill(); X.globalAlpha = 1;
    saucer(x, y, 1, t);
  }
}

/** 画在所有人前面的：雨、雪、要劈的地方、电、光 */
export function drawFront(G, t) {
  const { w, h } = game.stage;
  if (told('snow')) { X.fillStyle = W; for (let i = 0; i < 44; i++) dot(((i * 71.7 + Math.sin(t + i) * 22) % w + w) % w, (i * 47.1 + t * (38 + i % 5 * 9)) % h, 1.6 + i % 3); }
  if (told('storm')) {
    X.strokeStyle = 'rgba(255,255,255,.5)'; X.lineWidth = 2; X.beginPath();
    for (let i = 0; i < 40; i++) { const x = (i * 61.3) % (w + 60), y = (i * 83.9 + t * 620) % (h + 40) - 20; X.moveTo(x, y); X.lineTo(x - 5, y + 17); }
    X.stroke();
  }
  if (G.strike) {
    const q = 1 - G.strike.l / FX.storm.warn, { x, y } = G.strike;
    X.lineWidth = 4; X.strokeStyle = RD; X.setLineDash([9, 7]); ring(x, y, FX.storm.reach); X.setLineDash([]);
    X.globalAlpha = .25; oval(x, y, FX.storm.reach * q, FX.storm.reach * q, RD); X.globalAlpha = 1;
  }
  for (const f of G.fx) {
    if (f.k === 'z') zigzag(f.x, f.y, f.X, f.Y, 5, f.l / f.m);
    if (f.k === 'p') drawPalm(f);
    if (f.k === 'l') { zigzag(f.x + 26, -20, f.x, f.y, 11, f.l / f.m); oval(f.x, f.y, 44 * f.l / f.m, 16 * f.l / f.m, Y); }
  }
  for (let i = 0; i < told('laser'); i++) {
    const a = laserAngle(i), { x, y } = G.hero, x2 = x + Math.cos(a) * FX.laser.reach, y2 = y + Math.sin(a) * FX.laser.reach;
    X.lineCap = 'round';
    for (const [color, width] of [['rgba(126,217,87,.45)', 15], [W, 5]]) { X.strokeStyle = color; X.lineWidth = width; X.beginPath(); X.moveTo(x, y); X.lineTo(x2, y2); X.stroke(); }
  }
}

/** 降龙十八掌：一个巴掌往前推，后头拖着一条龙 */
function drawPalm(f) {
  const q = 1 - f.l / f.m, far = f.r * (1 - (1 - q) * (1 - q));
  X.save(); X.translate(f.x, f.y - 6); X.rotate(f.a); X.globalAlpha = clamp((1 - q) * 2.5, 0, 1); X.lineCap = X.lineJoin = 'round';
  X.beginPath(); for (let i = 0; i <= 10; i++) X.lineTo(far * i / 10, Math.sin(i * 1.3 - q * 9) * 12 * i / 10);
  X.strokeStyle = K; X.lineWidth = 24; X.stroke(); X.strokeStyle = '#4fb36b'; X.lineWidth = 17; X.stroke();
  X.strokeStyle = Y; X.lineWidth = 3; X.setLineDash([3, 11]); X.stroke(); X.setLineDash([]);
  X.translate(far, 0); X.lineWidth = 4; X.strokeStyle = K;
  for (const y of [-15, -5, 5, 15]) oval(17 - Math.abs(y) * .3, y, 15, 5.5, Y, K);
  oval(0, 0, 17, 21, Y, K); X.restore();
}

function zigzag(x, y, x2, y2, width, alpha) {
  X.globalAlpha = clamp(alpha * 1.6, 0, 1); X.lineJoin = X.lineCap = 'round';
  X.beginPath(); X.moveTo(x, y);
  for (let i = 1; i < 6; i++) X.lineTo(x + (x2 - x) * i / 6 + (Math.random() - .5) * 26, y + (y2 - y) * i / 6 + (Math.random() - .5) * 14);
  X.lineTo(x2, y2);
  X.strokeStyle = K; X.lineWidth = width + 5; X.stroke(); X.strokeStyle = Y; X.lineWidth = width; X.stroke();
  X.globalAlpha = 1;
}

/* ---------- 对手身上 ---------- */
const TOP = { wolf: [18, -14, 1], tiger: [23, -13, 1.05], goose: [13, -30, .85], moon: [0, -16, 1.15], bug: [7, -2, .7] }; // 头在哪、画多大
/** 成精的妖气，画在身子后面 */
export function drawAura(e) {
  if (!told('demon') || e.boss) return;
  X.save(); X.globalAlpha *= .5;
  for (let i = 0; i < 3; i++) oval(Math.sin(e.t * 3 + i * 2) * 9, -6 - i * 9, 25 - i * 5, 19 - i * 3, '#8a4fc7');
  X.restore();
}
/** 铁甲、包抄的小旗、露出来的外星人脑袋，画在身子前面 */
export function drawOutfit(e) {
  const [x, y, s] = TOP[e.k];
  if (e.arm && e.hp === e.m) { // 挨过打，甲就掉了
    X.lineWidth = 3.5; shape('M-19 -9 Q-4 -15 12 -10 L13 7 Q-3 13 -18 8Z', STEEL, K);
    X.fillStyle = K; for (const q of [-13, -2, 8]) dot(q, -4, 1.7);
  }
  if (told('pack') && !e.boss) { X.strokeStyle = K; X.lineWidth = 3; X.beginPath(); X.moveTo(-14, -4); X.lineTo(-14, -40); X.stroke(); shape('M-14 -40 L6 -34 L-14 -27Z', RD, K); }
  if (!told('alien')) return;
  X.save(); X.translate(x, y); X.scale(s, s); X.strokeStyle = K; X.lineWidth = 3;
  X.beginPath(); X.moveTo(-5, -12); X.lineTo(-10, -25); X.moveTo(5, -12); X.lineTo(10, -25); X.stroke();
  oval(-10, -26, 3.5, 3.5, Y, K); oval(10, -26, 3.5, 3.5, Y, K);
  shape('M-15 -6 Q-14 -17 0 -17 Q14 -17 15 -6 Q12 9 0 11 Q-12 9 -15 -6Z', GREEN, K);
  for (const q of [-1, 1]) { X.save(); X.translate(q * 6.5, -4); X.rotate(q * -.5); oval(0, 0, 3.6, 6, K); X.restore(); }
  X.restore();
}

/* ---------- 主角身上 ---------- */
export function drawGear(G, t) {
  X.save(); X.translate(G.hero.x, G.hero.y - G.hero.z);
  if (G.iron > 0) { X.lineWidth = 3.5; shape('M-13 -5 L13 -5 L14 17 L-14 17Z', STEEL, K); X.fillStyle = K; for (const [x, y] of [[-9, 0], [9, 0], [-9, 12], [9, 12]]) dot(x, y, 1.8); }
  if (told('laser')) { X.lineWidth = 3; oval(0, 5, 7, 7, GREEN, K); }
  if (told('manual')) { X.lineWidth = 3; shape('M-25 8 L-11 5 L-9 20 L-23 23Z', '#3f7fb5', K); X.fillStyle = W; X.fillRect(-20, 10, 6, 6); } // 怀里别着秘籍
  if (G.lives > 0) { X.lineWidth = 7; X.strokeStyle = K; X.beginPath(); X.ellipse(0, -54, 13, 4, 0, 0, TAU); X.stroke(); X.strokeStyle = Y; X.lineWidth = 3; X.stroke(); } // 头上一个圈
  if (told('bolt')) { // 身上冒电
    X.strokeStyle = Y; X.lineWidth = 3; X.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = Math.floor(t * 9) * 1.7 + i * TAU / 4, c = Math.cos(a), s = Math.sin(a);
      X.moveTo(c * 25, s * 30 - 6); X.lineTo(c * 32 + s * 5, s * 37 - c * 5 - 6); X.lineTo(c * 38, s * 43 - 6);
    }
    X.stroke();
  }
  X.restore();
}
