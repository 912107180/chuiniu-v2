// 每一帧怎么画
import { TAU, calm, clamp, rand } from '../core/util.js';
import { BOSSES, RAID } from '../data/words.js';
import { game } from '../core/state.js';
import { level, method, on, told } from '../core/sentence.js';
import { bowl, granny } from '../play/round.js';
import { itching, TUNE } from '../play/methods.js';
import { K, RD, W, X, Y, oval, ring, text } from './canvas.js';
import { drawBowlBody, drawCow, drawFoe, drawGranny, drawHero } from './actors.js';
import { drawCurtain, drawScene } from './scene.js';
import { broomLeft, drawMethod } from './methods.js';
import { clones } from '../play/facts.js';
import { drawFront, drawGear } from './facts.js';
import { cowSize, drawTavern } from './tavern.js';

/* ---------- 镜头：喝醉了会晃，倒立着会翻 ---------- */
export const tilt = () => (game.mode !== 'play' || !game.round ? 0
  : (on('flip') ? Math.PI + (level('flip') === 2 ? game.round.t * .35 : 0) : 0)
  + (on('drunk') ? Math.sin(game.round.t * 1.1) * (calm ? .05 : .15) : 0));
export const zoom = () => (level('flip') === 2 ? .82 : on('drunk') ? .95 : 1);

export function draw(t) {
  const H = game.stage;
  X.setTransform(H.d * H.s, 0, 0, H.d * H.s, 0, 0);
  if (game.mode === 'play') drawPlay(t); else drawTavern(t);
}

/* ---------- 台上：演 ---------- */
function drawPlay(t) {
  const { w, h } = game.stage, G = game.round, dark = on('eyes'), ink = dark ? W : K;
  const jolt = G.shake ? rand(-G.shake, G.shake) : 0;
  X.save(); X.translate(w / 2 + jolt, h / 2); X.rotate(tilt()); X.scale(zoom(), zoom()); X.translate(-w / 2, -h / 2);
  drawScene(t, dark);
  if (!dark) { X.globalAlpha = .4; drawCow(w * .5, h * .2, cowSize() * .75, t); X.globalAlpha = 1; }

  drawShadows(G, dark);
  if (on('noodle')) for (let i = 0; i < level('noodle'); i++) drawBowl(i, G, t, dark);
  const talking = method() === 'talk' && G.ptr.d;
  drawCast(G, t, dark, talking);
  if (!dark) for (const e of G.foes) if (e.raid) text(BOSSES[e.k], e.x, e.y - e.z * 46 - 10, 20); // 在血条上面
  drawMethod[method()](G, t, ink, talking);
  drawFront(G, t);
  for (const f of G.fx) if (f.k === 'r') { // 冲击圈
    const q = f.l / f.m;
    X.strokeStyle = W; X.lineWidth = 14 * q + 2; X.beginPath(); X.arc(f.x, f.y, f.r * (1 - q * q * .8), 0, TAU); X.stroke();
    X.strokeStyle = ink; X.lineWidth = 2.5; X.stroke();
  }
  if (G.sore > 0) text('屁股裂了', G.hero.x, G.hero.y + 60, 18);
  else if (itching()) text('挠背中', G.hero.x, G.hero.y - 62, 24);
  else if (method() === 'belt' && G.cd > 0) text('提裤子', G.hero.x, G.hero.y - 62, 18);
  else if (on('one') && G.cd > 0) text('歇手', G.hero.x, G.hero.y - 62, 18);
  X.restore();

  drawTexts(G, w, h);
  if (G.show) text(`${G.show.need ? `${Math.min(G.show.got, G.show.need)}/${G.show.need}` : '别被碰到'}　还有 ${Math.ceil(G.show.l)} 秒`, w / 2, h * .17, 22);
  if (G.combo >= 5) { // 刚涨的那一下字大一点
    X.globalAlpha = clamp(G.comboLeft * 2.5, 0, 1);
    text(G.combo + ' 连', w / 2, h * .24, 26 + Math.min(G.combo, 40) * .6 + clamp(G.comboLeft - .95, 0, .15) * 60);
    X.globalAlpha = 1;
  }
  drawCurtain(t);
  const stop = G.ask ? (G.ask.tier === RAID ? '踢馆！' : G.ask.clash ? '等等！' : '慢着！') : G.event ? '那天又出事了' : G.more ? '后来呢？' : '';
  if (stop) {
    X.fillStyle = 'rgba(20,18,26,.35)'; X.fillRect(0, 0, w, h);
    text(stop, w / 2, h * .5, G.ask?.tier === RAID ? 60 : 44);
  }
}

/** 会隐身的对手现在有多明显，0 看不见，1 全看见 */
const visible = e => (on('hide') ? clamp(Math.sin(e.t * 2.1 + e.ph) * 2.6 + (level('hide') === 2 ? -.35 : .35), 0, 1) : 1);

function drawShadows(G, dark) {
  if (!dark) for (const e of G.foes) {
    if (level('hide') === 2 && visible(e) <= .3) continue;
    if ((e.k !== 'moon' && e.k !== 'bug') || on('hide')) oval(e.x, e.y + 18 * e.z, 15 * e.z, 5 * e.z, 'rgba(20,18,26,.3)');
  }
  oval(G.hero.x, G.hero.y + 28, 18, 6, dark ? '#2a2733' : 'rgba(20,18,26,.35)');
}

function drawBowl(i, G, t, dark) {
  const b = bowl(i), q = G.ate[i] / 7;
  X.lineWidth = 7; X.strokeStyle = dark ? W : K; ring(b.x, b.y, 29);
  X.strokeStyle = q < .35 && Math.sin(t * 16) > 0 ? RD : Y; X.lineWidth = 5; ring(b.x, b.y, 29, -1.57, -1.57 + TAU * q);
  X.save(); X.translate(b.x, b.y); X.lineWidth = 3; drawBowlBody(); X.restore();
  if (q < .35) text('要坨了', b.x + (i ? -14 : 14), b.y - 38, 18);
}

function drawPerformer(G, t, dark, talking) {
  if (G.inv > 0 && Math.floor(G.inv * 12) % 2) return; // 刚丢过脸，闪一闪
  const p = G.hero, m = method();
  let mouth = .25;
  if (m === 'roar') mouth = G.charge > 0 ? .05 : G.fx.some(f => f.k === 'r') ? 1 : .25;
  if (talking) mouth = .3 + Math.abs(Math.sin(t * 16)) * .7;
  X.save();
  if (m === 'broom' && broomLeft(G)) { X.translate(p.x, 0); X.scale(-1, 1); X.translate(-p.x, 0); }
  if (p.squash > 0) { // 刚坐下，压扁一下
    const f = p.squash / TUNE.butt.squash;
    X.translate(p.x, p.y + 28); X.scale(1 + f * .4, 1 - f * .4); X.translate(-p.x, -p.y - 28);
  }
  if (G.sore > 0) { X.translate(Math.sin(t * 55) * 2.5, 6); mouth = .9; } // 疼得直哆嗦
  if (m === 'roar' && G.charge > 0) { // 憋气鼓起来
    const f = clamp(G.charge / TUNE.roar.full(), 0, 1);
    X.translate(p.x, p.y); X.scale(1 + f * .35, 1 + f * .15); X.translate(-p.x, -p.y);
  }
  const giant = told('giant') > 0, look = {
    shut: dark, m: mouth, a: level('frail') === 2 ? .55 : 1, dr: on('drunk'), up: (m === 'butt' && p.jump) || G.sore > 0, sit: G.sore > 0,
    arm: m === 'broom', strong: told('power') > 0, suit: giant,
  };
  if (giant) { X.translate(p.x, p.y + 28); X.scale(1.6, 1.6); X.translate(-p.x, -p.y - 28); }
  if (told('fist')) for (const s of [-1, 1]) drawHero(p.x + s * (9 + Math.sin(t * 5) * 7), p.y, p.z, { ...look, a: .22 }); // 快得有残影
  drawHero(p.x, p.y, p.z, look);
  drawGear(G, t);
  X.restore();
  for (const [x, y] of clones()) drawHero(x, y, 0, { ...look, s: .7, a: .85 });
}

/** 按远近顺序画对手和奶奶，主角最后画，被围住也看得见自己 */
function drawCast(G, t, dark, talking) {
  const gran = on('gran') ? granny() : null;
  let granDone = !gran;
  for (const e of [...G.foes].sort((a, b) => a.y - b.y)) {
    if (!granDone && e.y > gran.y) { drawGranny(gran.x, gran.y); granDone = 1; }
    if (dark) {
      if (!(e.pl > 0)) continue;
      const q = e.pl / .75;
      X.globalAlpha = q * visible(e); X.strokeStyle = W; X.lineWidth = 3; ring(e.px, e.py, e.r + (1 - q) * 34);
      drawFoe({ ...e, x: e.px, y: e.py });
    } else {
      X.globalAlpha = visible(e);
      if (X.globalAlpha > .02) {
        if (level('drunk') === 2) drawFoe({ ...e, x: e.x + e.sd * (38 + Math.sin(t * 2 + e.ph) * 14), tk: 0 }, 1);
        X.globalAlpha = visible(e); drawFoe(e);
      }
    }
    X.globalAlpha = 1;
  }
  if (!granDone) drawGranny(gran.x, gran.y);
  drawPerformer(G, t, dark, talking);

  for (const f of G.flying) {
    X.save(); X.translate(f.e.x, f.e.y + (f.flat ? 14 : 0)); X.rotate(f.a);
    if (f.flat) X.scale(1.45, .25);
    X.translate(-f.e.x, -f.e.y); X.globalAlpha = clamp(f.l * 3, 0, 1);
    drawFoe({ ...f.e, tk: 0, fl: 0 }); X.restore();
  }
}

/** 飘字不跟着镜头转，始终正着显示 */
function drawTexts(G, w, h) {
  for (const q of G.texts) {
    const a = tilt(), z = zoom(), dx = (q.x - w / 2) * z, dy = (q.y - h / 2) * z;
    X.globalAlpha = Math.min(1, q.l * 3);
    const size = q.b === 2 ? 46 : q.b ? 30 : 18, side = Math.min(w / 2, Math.max(50, q.s.length * size / 2 + 20)); // 长的往中间挪，不出边
    text(q.s, clamp(dx * Math.cos(a) - dy * Math.sin(a) + w / 2, side, w - side), Math.max(size + 24, dx * Math.sin(a) + dy * Math.cos(a) + h / 2), size);
  }
  X.globalAlpha = 1;
}
