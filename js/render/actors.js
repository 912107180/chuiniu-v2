// 台上的角色：对手（皮影）、主角、奶奶、牛
import { TAU, clamp } from '../core/util.js';
import { game } from '../core/state.js';
import { level } from '../core/sentence.js';
import { B, K, RD, W, X, Y, dot, oval, ring, shape } from './canvas.js';
import { drawAura, drawOutfit } from './facts.js';

/* ---------- 对手 ---------- */
const DRAW = {
  wolf(e, bob, white) {
    const dog = level('wolf') === 0;
    X.strokeStyle = K; X.lineWidth = 3; X.beginPath(); X.moveTo(0, 8); X.lineTo(0, 40); X.stroke(); X.lineWidth = 5;
    shape('M-20 -4 Q-30 -16 -26 -20 Q-20 -14 -14 -8 Q-2 -13 8 -10 L10 -21 L16 -14 L20 -20 L22 -11 L34 -3 L31 3 L20 4 Q16 9 14 10 L15 20 L9 20 L7 11 L-7 11 L-8 20 L-15 20 L-15 9 Q-20 4 -20 -4Z', white ? W : dog ? '#8a5a34' : K, W);
    X.fillStyle = white ? K : W; dot(20, -7, 2.6);
    if (!dog) shape('M24 1 L26 6 L28 1 L30 5 L32 0Z', W);
    if (e.boss) shape('M8 -24 L6 -38 L13 -31 L18 -41 L22 -31 L29 -36 L25 -21Z', Y, K);
  },
  goose(e, bob, white) {
    const cooked = level('goose') === 0;
    X.strokeStyle = K; X.lineWidth = 3; X.beginPath(); X.moveTo(-2, 10); X.lineTo(-2, 38); X.stroke(); X.lineWidth = 5;
    shape('M-22 0 Q-24 -10 -14 -9 Q-2 -12 6 -4 Q7 -18 5 -24 Q5 -34 14 -33 Q21 -32 20 -25 Q17 -23 14 -22 Q16 -8 14 2 Q10 14 -4 14 Q-20 13 -22 0Z', white ? K : cooked ? '#c98a3c' : W, K);
    shape('M19 -30 L33 -26 L19 -23Z', Y, K);
    X.fillStyle = K; dot(14, -28, 2);
    if (e.an) { X.strokeStyle = K; X.lineWidth = 2.5; X.beginPath(); X.moveTo(9, -33); X.lineTo(17, -30); X.stroke(); }
    X.save(); X.rotate(level('goose') === 2 ? bob * .6 : 0); shape('M-16 -2 Q-6 -8 4 0 Q-4 9 -14 6Z', cooked ? '#a86d28' : B, K); X.restore();
  },
  moon(e, bob, white) {
    X.strokeStyle = K; X.lineWidth = 2.5; X.beginPath(); X.moveTo(0, -20); X.lineTo(0, -60); X.stroke(); X.lineWidth = 5;
    if (e.boss) { // 太阳
      X.fillStyle = K;
      for (let i = 0; i < 12; i++) {
        X.save(); X.rotate(i / 12 * TAU + e.t); X.beginPath(); X.moveTo(-6, -20); X.lineTo(0, -33); X.lineTo(6, -20); X.fill(); X.restore();
      }
      oval(0, 0, 21, 21, Y, K);
    } else if (level('moon') === 0) { // 月饼
      oval(0, 0, 21, 20, '#d79a4a', K); X.lineWidth = 2; oval(0, 0, 13, 12, 0, K);
    } else {
      oval(0, 0, 20, 20, white ? K : W, K); oval(-7, -8, 4, 3, '#cfd6dc'); oval(8, 8, 5, 4, '#cfd6dc');
    }
    X.fillStyle = K; for (const s of [-6, 6]) dot(s, -1, 2.4);
    X.lineWidth = 2.5; X.strokeStyle = K; ring(0, 8, 5, Math.PI, TAU);
  },
  bug(e, bob, white) {
    X.lineWidth = 2.5;
    const flap = Math.sin(e.t * 50) * 4;
    oval(-5, -9 + flap * .4, 8, 4, W, K); oval(3, -9 - flap * .4, 8, 4, W, K); X.lineWidth = 4;
    shape('M-13 3 Q-6 -5 6 -3 L10 -1 L10 3 L4 4 Q-6 7 -13 3Z', white ? W : K, W);
    X.strokeStyle = K; X.lineWidth = 2; X.beginPath(); X.moveTo(10, 2); X.lineTo(19, 6);
    for (const s of [-5, 0, 5]) { X.moveTo(s, 3); X.lineTo(s - 3, 11); }
    X.stroke();
  },
  tiger(e, bob, white) {
    const cat = level('tiger') === 0, fur = white ? W : cat ? '#e9b25c' : '#f08a24';
    X.strokeStyle = K; X.lineWidth = 3; X.beginPath(); X.moveTo(0, 8); X.lineTo(0, 40); X.stroke(); X.lineWidth = 4;
    if (cat) X.scale(.78, .78);
    X.save(); X.translate(-20, -4); X.rotate(bob * .15); X.lineWidth = 9; X.beginPath(); X.moveTo(0, 0); X.quadraticCurveTo(-16, -4, -12, -22); X.stroke();
    X.strokeStyle = fur; X.lineWidth = 4; X.stroke(); X.restore(); X.lineWidth = 4;
    shape('M-22 -4 Q-20 -12 -12 -12 Q-2 -15 9 -13 Q7 -24 14 -22 L18 -18 L26 -18 L30 -22 Q37 -23 35 -13 Q38 -2 33 4 Q28 9 21 7 Q17 10 15 11 L16 21 L8 21 L6 12 L-6 12 L-7 21 L-15 21 L-16 10 Q-22 6 -22 -4Z', fur, K);
    oval(28, 1, 7, 5, W); X.fillStyle = K; dot(28, -2, 2.2);
    for (const x of [18, 29]) dot(x, -8, 2.4);
    X.strokeStyle = K; X.lineWidth = 3; X.beginPath();
    for (const x of [-14, -6, 2]) { X.moveTo(x, -12); X.lineTo(x + 2, -2); }
    if (!cat) { X.lineWidth = 2; for (const y of [-19, -16, -13]) { X.moveTo(20.5, y); X.lineTo(27, y); } X.moveTo(23.7, -19); X.lineTo(23.7, -13); } // 头上一个王字
    X.stroke();
    if (e.boss) shape('M10 -24 L8 -38 L15 -31 L20 -41 L24 -31 L31 -36 L28 -22Z', Y, K);
  },
};

export function drawFoe(e, ghost) {
  X.save(); X.translate(e.x, e.y - (e.lift || 0));
  const face = e.x > game.stage.w / 2 ? -1 : 1, bob = Math.sin(e.t * 9 + e.ph);
  X.scale(e.z * face, e.z); X.rotate(e.slip > 0 ? 1.4 : e.st === 1 ? -.22 : e.st === 2 ? .18 : bob * .07);
  X.lineJoin = X.lineCap = 'round'; X.lineWidth = 5;
  if (ghost) X.globalAlpha *= .55;
  drawAura(e);
  DRAW[e.k](e, bob, e.fl > 0);
  drawOutfit(e);
  if (e.boss || e.m > 2) { // 血条
    X.fillStyle = K; X.fillRect(-20, -46, 40, 8); X.fillStyle = Y; X.fillRect(-18, -44, 36 * clamp(e.hp / e.m, 0, 1), 4);
  }
  X.restore();
  if (e.tk > 0) { // 被说服的进度圈
    X.lineWidth = 5; X.strokeStyle = K; ring(e.x, e.y, e.r + 9, -1.57, -1.57 + TAU);
    X.strokeStyle = Y; X.lineWidth = 4; ring(e.x, e.y, e.r + 9, -1.57, -1.57 + TAU * Math.min(1, e.tk));
  }
}

/* ---------- 主角 ----------
 s 大小  a 透明度  sit 坐扁  up 举手  arm 伸手  shut 闭眼  m 嘴张多大  dr 醉了  strong 胳膊粗  suit 光之巨人 */
export function drawHero(x, y, z, o = {}) {
  X.save(); X.translate(x, y - z); X.lineJoin = X.lineCap = 'round';
  const s = o.s || 1;
  X.scale(s, s);
  if (o.a) X.globalAlpha = o.a;
  if (o.sit) X.scale(1.15, .9);
  X.lineWidth = 4;
  shape('M-17 22 Q-19 -2 -9 -8 L9 -8 Q19 -2 17 22Z', o.suit ? '#d5dbe3' : W, K); shape('M-17 9 L17 7 L17 13 L-17 15Z', RD);
  if (o.suit) { shape('M-9 -7 L0 8 L9 -7 L5 -7 L0 1 L-5 -7Z', RD); X.lineWidth = 2.5; oval(0, 3, 4, 4, '#5fd4ff', K); X.lineWidth = 4; }
  X.fillStyle = K; X.fillRect(-12, 22, 8, 6); X.fillRect(4, 22, 8, 6);
  X.strokeStyle = K; X.lineWidth = o.strong ? 11 : 5; X.beginPath();
  if (o.up) { X.moveTo(-13, -2); X.lineTo(-26, -20); X.moveTo(13, -2); X.lineTo(26, -20); }
  else if (o.one) { X.moveTo(13, 0); X.lineTo(27, -18); }
  else { X.moveTo(-13, 0); X.lineTo(-22, 10); X.moveTo(13, 0); X.lineTo(o.arm ? 25 : 22, o.arm ? -6 : 10); }
  X.stroke();
  X.lineWidth = 4; oval(0, -22, 16, 15, '#ffe2c2', K); shape('M-16 -25 Q-12 -40 0 -39 Q12 -40 16 -25 Q0 -33 -16 -25Z', K); oval(0, -42, 6, 5, K);
  X.fillStyle = K; X.strokeStyle = K;
  if (o.shut) { X.lineWidth = 3; X.beginPath(); X.moveTo(-9, -21); X.lineTo(-3, -21); X.moveTo(3, -21); X.lineTo(9, -21); X.stroke(); }
  else { X.beginPath(); X.arc(-6, -22, 2.4, 0, TAU); X.arc(6, -22, 2.4, 0, TAU); X.fill(); }
  const m = o.m ?? .3;
  oval(0, -13 + m * 2, 3 + m * 5, 1.5 + m * 7, K);
  if (m > .4) oval(0, -10 + m * 5, 2 + m * 2, 1 + m * 2, RD);
  if (o.dr) { X.globalAlpha *= .8; oval(-10, -15, 4, 2.5, '#ff8fa3'); oval(10, -15, 4, 2.5, '#ff8fa3'); }
  X.restore();
}

/** 一碗面，原点在碗口下面一点 */
export function drawBowlBody() {
  shape('M-19 -4 Q-17 17 0 17 Q17 17 19 -4Z', W, K); oval(0, -4, 19, 6, Y, K);
  X.strokeStyle = K; X.beginPath(); X.moveTo(4, -5); X.lineTo(18, -24); X.moveTo(8, -4); X.lineTo(23, -21); X.stroke();
}

export function drawGranny(x, y) {
  X.save(); X.translate(x, y); X.lineWidth = 4; X.lineJoin = 'round';
  shape('M-14 20 Q-16 -2 -7 -6 L7 -6 Q16 -2 14 20Z', '#5b6f9e', K); oval(0, -16, 12, 11, '#ffe2c2', K);
  shape('M-12 -17 Q-10 -29 0 -29 Q10 -29 12 -17 Q0 -23 -12 -17Z', '#e8e8ee', K); oval(0, -31, 5, 4, '#e8e8ee', K);
  X.lineWidth = 2; oval(-4, -15, 3.4, 3.4, W, K); oval(4, -15, 3.4, 3.4, W, K);
  X.strokeStyle = K; X.lineWidth = 3.5; X.beginPath(); X.moveTo(15, 0); X.lineTo(18, 22); X.stroke();
  X.restore();
}

/** 牛吹得多大，牛就多大。flat 为吹破后瘪掉 */
export function drawCow(x, y, s, t, flat) {
  X.save(); X.translate(x, y); X.scale(s, s * (flat ? .3 : 1)); X.rotate(Math.sin(t * 1.2) * .05);
  X.lineJoin = X.lineCap = 'round'; X.lineWidth = 5;
  for (const l of [-38, -16, 18, 40]) {
    X.save(); X.translate(l, 34); X.rotate(l * .008); X.beginPath(); X.roundRect(-9, -4, 18, 30, 8);
    X.fillStyle = W; X.fill(); X.strokeStyle = K; X.stroke(); X.fillStyle = K; X.fillRect(-8, 16, 16, 9); X.restore();
  }
  X.strokeStyle = K; X.beginPath(); X.moveTo(-60, -8); X.quadraticCurveTo(-82, -10 + Math.sin(t * 3) * 8, -80, 14); X.stroke(); oval(-80, 17, 5, 7, K);
  oval(0, 0, 64, 45, W, K);
  X.save(); X.beginPath(); X.ellipse(0, 0, 62, 43, 0, 0, TAU); X.clip();
  oval(-34, -22, 24, 18, K); oval(16, -34, 20, 14, K); oval(-6, 22, 20, 13, K); oval(50, 14, 14, 16, K);
  X.restore();
  oval(-22, -30, 14, 5, 'rgba(255,255,255,.75)');
  X.lineWidth = 5; shape('M58 -44 Q50 -60 58 -66 Q60 -54 70 -50Z', Y, K); shape('M92 -44 Q102 -58 94 -66 Q92 -54 82 -50Z', Y, K);
  oval(52, -34, 11, 6, W, K); oval(100, -34, 11, 6, W, K); oval(76, -26, 25, 24, W, K); oval(78, -12, 18, 12, '#ffb3c0', K);
  X.fillStyle = K; for (const n of [72, 84]) dot(n, -12, 2.6);
  for (const n of [67, 87]) { oval(n, -31, 6, 7, W, K); X.fillStyle = K; dot(n + 1, -29, 2.6); }
  X.restore();
}
