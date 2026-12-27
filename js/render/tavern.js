// 台下：拼句子、收场。拼句子时，选了什么就把什么画出来
import { TAU, calm, clamp } from '../core/util.js';
import { SLOTS } from '../data/words.js';
import { game } from '../core/state.js';
import { count, inSlot, level, mult } from '../core/sentence.js';
import { FONT, K, RD, W, X, Y, dot, oval, ring, shape, text } from './canvas.js';
import { drawBowlBody, drawCow, drawFoe, drawGranny, drawHero } from './actors.js';
import { beltLoop, broomHead } from './methods.js';
import { drawCurtain, drawScene } from './scene.js';

/* ---------- 慢慢变的量 ---------- */
let cow = .36, puff = 0;              // 牛现在多大、鼓气（比 game.puff 慢半拍）
const age = {}, seen = {};            // 每个空里的词选了多久，用来让新东西“蹦”出来
const cowTarget = () => {
  const n = game.words.length;
  return n ? Math.min(1.35, clamp(.42 + Math.log2(mult() + 1) * .13, .42, 1.35) + Math.min(n, 4) * .04) : .36;
};
export const cowSize = () => cow;

export function grow(dt) {
  for (const [s] of SLOTS) {
    const id = inSlot(s)[0]?.id;
    if (id !== seen[s]) { seen[s] = id; age[s] = 0; } else age[s] = (age[s] ?? 0) + dt;
  }
  cow += (cowTarget() - cow) * (1 - Math.exp(-dt * 3));
  game.puff *= Math.exp(-dt * 3);
  puff += (game.puff - puff) * (1 - Math.exp(-dt * 9));
}
/** 蹦出来：0 → 稍微过头 → 1 */
const bounce = a => { const x = clamp(a / .4, 0, 1) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };

/** 在 (x, y) 按大小 s 画一样东西 */
function at(x, y, s, paint, turn = 0) {
  if (s <= .01) return;
  X.save(); X.translate(x, y); X.rotate(turn); X.scale(s, s);
  X.lineWidth = 4; X.lineJoin = X.lineCap = 'round'; X.strokeStyle = K;
  paint(); X.restore();
}
const lines = (...paths) => { X.beginPath(); for (const p of paths) p.forEach((q, i) => (i ? X.lineTo(...q) : X.moveTo(...q))); X.stroke(); };
const label = (s, y, size) => { X.fillStyle = K; X.font = `400 ${size}px ${FONT}`; X.textAlign = 'center'; X.fillText(s, 0, y); };

/* ---------- 拼句子 ---------- */
/** 数量 + 对手：选了几个就来几个；还没选对手时先用问号影子占位 */
function drawCrowd(t, w, h, base) {
  const nu = inSlot('nu')[0], fo = inSlot('fo')[0];
  if (!nu && !fo) return;
  const n = nu ? count() : 1, a = Math.min(nu ? age.nu : 9, fo ? age.fo : 9);
  const [rows, size] = n === 1 ? [1, 1.15] : n <= 3 ? [1, 1] : n <= 12 ? [2, .68] : [5, .4], per = Math.ceil(n / rows);
  const left = w * .5, right = w - 34, top = h * (rows > 2 ? .68 : rows > 1 ? .7 : .78), bottom = h - 58;
  const floats = fo && (fo.id === 'moon' || fo.id === 'bug');
  for (let i = 0; i < n; i++) {
    const r = i / per | 0, c = i % per, k = bounce(a - i / n * .7);
    if (k <= .01) continue;
    const x = per === 1 ? w * .8 : left + (right - left) * (c + .5 + (rows > 1 ? (r % 2 ? .22 : -.22) : 0)) / per;
    const y = (rows === 1 ? top : top + (bottom - top) * r / (rows - 1)) + Math.sin(t * (floats ? 2.4 : 3) + i * 1.7) * (floats ? 6 : 2.5);
    if (fo) drawFoe({ k: fo.id, x, y, z: size * base * k * (fo.id === 'bug' ? 1.25 : 1), t, ph: i, st: 0, m: 1, hp: 1, r: 10 });
    else at(x, y, size * base * k, () => { oval(0, 0, 17, 20, K); if (n <= 12) { X.fillStyle = W; X.font = '800 24px sans-serif'; X.textAlign = 'center'; X.fillText('?', 0, 9); } });
  }
  const k = bounce((age.nu ?? 0) - .15);
  if (nu && n > 1 && k > .05) text('×' + n, w - (n >= 100 ? 74 : 58), top - (rows === 1 ? 56 : 36) * base, (n >= 100 ? 34 : n > 3 ? 32 : 26) * base * k);
}

/** 状态画在主角身边 */
const PROPS = {
  gran: (x, y, b, k) => at(x - 58 * b, y + 10 * b, 1.2 * b * k, () => drawGranny(0, 0)),
  drunk: (x, y, b, k) => at(x - 50 * b, y + 20 * b, 1.2 * b * k, () => { // 酒坛
    shape('M-8 -16 L8 -16 L7 -10 Q18 -4 16 8 Q15 18 0 18 Q-15 18 -16 8 Q-18 -4 -7 -10Z', '#8a5a34', K);
    shape('M-9 -21 L9 -21 L9 -15 L-9 -15Z', RD, K);
    X.fillStyle = W; X.fillRect(-8, -4, 16, 15); label('酒', 8, 13);
  }),
  noodle: (x, y, b, k, t) => at(x - 48 * b, y + 18 * b, 1.3 * b * k, () => {
    X.lineWidth = 3; drawBowlBody();
    X.strokeStyle = W; // 热气
    for (const q of [-10, 0]) lines(Array.from({ length: 7 }, (_, i) => [q + Math.sin(t * 4 + i * .9 + q) * 3, -14 - i * 4]));
  }),
  frail: (x, y, b, k, t) => at(x - 52 * b, y - (34 + Math.sin(t * 2) * 6) * b, 1.05 * b * k, () => { // 魂飘出来了
    X.lineWidth = 3.5; shape('M-13 2 Q-14 -17 0 -17 Q14 -17 13 2 Q13 14 26 20 Q6 22 -4 14 Q-12 12 -13 2Z', W, K);
    X.fillStyle = K; for (const q of [-5, 5]) dot(q, -4, 2.3);
    oval(0, 4, 2.5, 3.5, K);
  }),
};
/** 状态画在主角身上，跟着人一起晃 */
const WORN = {
  one: (x, y, b, k) => at(x, y + 4 * b, 1.35 * b * k, () => { // 吊着一只胳膊
    X.lineWidth = 5; lines([[-14, -4], [-20, 6], [-4, 9]]);
    X.lineWidth = 3; shape('M-20 2 L2 4 L0 14 L-18 13Z', W, K);
    X.strokeStyle = RD; lines([[-16, 3], [8, -8]]);
  }),
  eyes: (x, y, b, k) => at(x, y - 29 * b, 1.35 * b * k, () => { // 蒙眼布
    shape('M-17 -4 L17 -4 L17 4 L-17 4Z', K);
    X.lineWidth = 5; lines([[-16, 0], [-27, 6]], [[-16, 0], [-26, -6]]);
  }),
};

/** 状态 + 武器：画在主角身上和身边 */
function drawTeller(t, base, x, y) {
  const st = inSlot('st')[0]?.id, me = inSlot('me')[0]?.id, ks = bounce(age.st ?? 0), km = bounce(age.me ?? 0), b = base, foot = y + 38 * b;
  let up = 0, squash = 0;
  if (me === 'butt' && !calm) { const q = Math.abs(Math.sin(t * 3.4)); up = q * 30 * b * clamp(age.me * 3, 0, 1); squash = clamp(1 - q * 4, 0, 1); }
  if (me === 'roar') { // 声波
    X.strokeStyle = st === 'eyes' ? W : K; X.lineCap = 'round'; X.lineWidth = 6 * b;
    for (let i = 0; i < 3; i++) { const q = (t * .9 + i / 3) % 1; X.globalAlpha = (1 - q) * clamp(km, 0, 1); ring(x, y - 14 * b, (34 + q * 52) * b, -.6, .6); }
    X.globalAlpha = 1;
  }
  if (squash > 0) {
    X.globalAlpha = squash; X.lineWidth = 5 * b; oval(x, foot, (56 - squash * 16) * b, (13 - squash * 4) * b, null, W);
    text('咚', x + 70 * b, foot - 10 * b, 24 * b); X.globalAlpha = 1;
  }
  oval(x, foot, (26 - up * .25) * b, 7 * b, 'rgba(20,18,26,.3)');

  X.save(); X.translate(x, foot);
  if (st === 'drunk') X.rotate(Math.sin(t * 2) * .13 * clamp(ks, 0, 1));
  X.scale(1 + squash * .2, 1 - squash * .2); X.translate(-x, -foot);
  if (me === 'butt') at(x, y - up + 27 * b, 1.35 * b * km, () => { oval(-15, 0, 15, 13, '#ffc9a8', K); oval(15, 0, 15, 13, '#ffc9a8', K); });
  const mouth = me === 'roar' ? .75 + Math.sin(t * 20) * .15 : me === 'talk' ? .3 + Math.abs(Math.sin(t * 9)) * .5 : .45 + puff * .5;
  drawHero(x, y, up, { s: 1.35 * b, m: mouth, arm: 1, shut: st === 'eyes', dr: st === 'drunk', one: st === 'one', a: st === 'frail' ? .6 : 1 });
  WORN[st]?.(x, y - up, b, ks);
  if (me === 'broom') at(x + (st === 'one' ? 36 : 34) * b, y - up - (st === 'one' ? 24 : 8) * b, 1.05 * b * km, () => {
    X.lineWidth = 7; lines([[0, -22], [0, 32]]);
    X.save(); X.translate(0, -26); broomHead(); X.restore();
    X.lineWidth = 3.5; oval(0, 0, 6, 5.5, '#ffe2c2', K);
  }, .34 + Math.sin(t * 4) * .13);
  X.restore();

  PROPS[st]?.(x, y, b, ks, t);
  if (me === 'belt') at(x, y - 4 * b, 1.35 * b * km, () => beltLoop(t));
  if (me === 'talk') at(x + 14 * b, y - 92 * b, b * km, () => {
    shape('M-52 -20 Q-52 -28 -44 -28 L44 -28 Q52 -28 52 -20 L52 6 Q52 14 44 14 L4 14 L-10 28 L-10 14 L-44 14 Q-52 14 -52 6Z', W, K);
    label('你听我说', 1, 21);
  });
}

function drawTalk(t, w, h, base) {
  const s = cow * base, x = w * .24, floor = h * .72, cx = w * .62, cy = h * .4, dark = level('eyes') >= 0;
  if (dark) { X.fillStyle = `rgba(13,12,18,${.62 * clamp((age.st ?? 0) * 2.5, 0, 1)})`; X.fillRect(0, 0, w, h); }
  X.strokeStyle = dark ? W : K; X.lineWidth = 5; // 吹气的管子
  X.beginPath(); X.moveTo(x + 18 * base, floor - 14 * base); X.quadraticCurveTo(cx - 120 * s, floor + 4, cx - 58 * s, cy + 12 * s); X.stroke();
  drawCow(cx, cy, s, t);
  drawCrowd(t, w, h, base);
  drawTeller(t, base, x, floor);
}

/* ---------- 收场 ---------- */
function drawWin(t, w, h, s, base, E) {
  drawCow(w * .56, h * .42 - Math.sin(t * 2) * 6, s * 1.05, t);
  drawHero(w * .24, h * .72, Math.abs(Math.sin(t * 6)) * 10, { s: 1.35 * base, up: 1, m: .9 });
  for (const [a, b, v] of E.rain) { // 铜钱雨
    const y = ((b + t * .35 * v) % 1) * (h + 30) - 15;
    X.lineWidth = 2.5; oval(a * w, y, 7 * Math.abs(Math.cos(t * 5 * v + a * 9)) + 1.5, 7, Y, K);
  }
}

function drawBust(t, w, h, s, base, E) {
  drawCow(w * .6, h * .74, s * .95, 0, 1);
  drawHero(w * .26, h * .74, 0, { s: 1.35 * base, m: .1, sit: 1 });
  X.strokeStyle = K; X.lineWidth = 5;
  const k = Math.min(1, E.t * 3);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + .2;
    X.beginPath(); X.moveTo(w * .6 + Math.cos(a) * 40 * k, h * .6 + Math.sin(a) * 30 * k); X.lineTo(w * .6 + Math.cos(a) * 78 * k, h * .6 + Math.sin(a) * 56 * k); X.stroke();
  }
  text('砰！', w * .6, h * .42, 40 * base);
}

export function drawTavern(t) {
  const { w, h } = game.stage, E = game.ending, base = Math.min(1.15, h / 260);
  drawScene(t, 0);
  if (game.mode === 'talk') drawTalk(t, w, h, base);
  else if (E) {
    E.t += .016;
    (E.win ? drawWin : drawBust)(t, w, h, cow * base, base, E);
  }
  drawCurtain(t);
}
