// 入口：接好界面，开始循环
import { $ } from './core/util.js';
import { WORDS } from './data/words.js';
import { game } from './core/state.js';
import { level, pay } from './core/sentence.js';
import { muted, startAudio, toggleMute } from './core/audio.js';
import { begin, down, move, step, stepFx, up } from './play/round.js';
import { change, heckle, reply } from './play/heckle.js';
import { draw } from './render/draw.js';
import { grow } from './render/tavern.js';
import { listen } from './core/bus.js';
import { compose, showCoins } from './ui/compose.js';
import { tickHud } from './ui/play-hud.js';
import './ui/result.js';
import './ui/book.js';
import './input.js';

const showMute = () => { $('snd').textContent = muted ? '静音' : '有声'; };
$('snd').onclick = () => { toggleMute(); showMute(); startAudio(); };

let last = 0, clock = 0;
function loop(now) {
  const dt = Math.min(.04, (now - last) / 1000 || 0);
  last = now; clock += dt; grow(dt);
  if (game.mode === 'play') {
    const G = game.round;
    if (G.ask) {                       // 被质问时台上停住
      G.ask.l -= dt; tickHud();
      if (G.ask.l <= 0) reply(-1);
    } else if (G.freeze > 0) {
      G.freeze -= dt;
    } else {
      let speed = 1;
      if (G.slow > 0) { G.slow -= dt; speed = .35; } // 刚答完，慢动作给人反应时间
      step(dt * speed); stepFx(dt); tickHud();
    }
  }
  draw(clock);
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { last = 0; });
listen('resize', () => draw(clock));

showMute(); showCoins(); compose();
requestAnimationFrame(loop);

/** 控制台调试入口 */
window.CN = { game, WORDS, begin, step, down, move, up, change, heckle, reply, level, pay };
