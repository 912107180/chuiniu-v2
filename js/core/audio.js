// 声音全部现场合成，没有音频文件
import { clamp, rand } from './util.js';
import { load, save } from './store.js';

let ac, noise, lastPop = 0, lastClap = -1;
export let muted = load('mute', false);
export function toggleMute() { muted = !muted; save('mute', muted); return muted; }

/** 浏览器要求有点击之后才能出声，所以在点击里调用 */
export function startAudio() {
  try { ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch { /* 没声音也能玩 */ }
}

function output(pan) {
  const gain = ac.createGain();
  if (pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    gain.connect(p).connect(ac.destination);
  } else gain.connect(ac.destination);
  return gain;
}

/** 一个音：频率、时长、音量、波形、滑到哪个频率、左右声道、延迟 */
export function tone(freq, dur, vol = .12, type = 'triangle', to, pan, delay = 0) {
  if (!ac || muted) return;
  const osc = ac.createOscillator(), gain = output(pan), now = ac.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(.0005, now + dur);
  osc.connect(gain); osc.start(now); osc.stop(now + dur);
}

/** 一阵噪声：时长、音量、中心频率、延迟 */
export function hiss(dur, vol, freq, delay = 0) {
  if (!ac || muted) return;
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = output(0), now = ac.currentTime + delay;
  src.buffer = noise; src.loop = true;
  filter.type = 'bandpass'; filter.frequency.value = freq;
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(.0005, now + dur);
  src.connect(filter).connect(gain); src.start(now); src.stop(now + dur);
}

/** 打发一个的声音，lift 是音调抬高多少 */
export function pop(lift = 0) {
  if (ac && ac.currentTime - lastPop < .035) return;
  lastPop = ac ? ac.currentTime : 0;
  tone(rand(400, 500) + lift, .13, .13, 'triangle', rand(900, 1050) + lift * 1.5);
}
export function clap() {
  if (ac) {
    if (ac.currentTime - lastClap < .3) return;
    lastClap = ac.currentTime;
  }
  for (let i = 0; i < 9; i++) hiss(.06, .16, rand(1100, 2400), i * .07 + rand(0, .03));
}
