// 见闻：听过什么故事、学会了哪些打法。没听过的编不出来
import { STORIES } from '../data/stories.js';
import { WORDS } from '../data/words.js';
import { SCALES } from '../data/facts.js';
import { game } from './state.js';
import { save } from './store.js';

export const heard = id => game.stories.includes(id);
/** 故事最多能编到哪个尺度：没听过飞船的故事，就编不出外星人 */
export const topScale = () => (heard('moon') ? SCALES.length - 1 : 2);

/** 请一碗酒，听一段故事。钱不够或者听过了就返回 false */
export function buyStory(id) {
  const s = STORIES[id];
  if (!s || heard(id) || game.coins < s.cost) return false;
  game.coins -= s.cost; game.stories.push(id);
  save('coin', game.coins); save('stories', game.stories);
  return true;
}

/** 这个词能不能用了，条件写在 words.js 的 lock 里。老玩家本来就都会 */
export const unlocked = id => {
  const { lock } = WORDS[id];
  return !lock || !!game.st.old || game.st[lock[0]] >= lock[1];
};
/** 有的状态只配得上几种打法，比如只用一只手 */
export const fits = (id, me) => !me || !WORDS[id].only || WORDS[id].only.includes(me);

/** 记进图鉴：kind 是 events 或 tricks */
export function jot(kind, id) {
  if (game.book[kind].includes(id)) return;
  game.book[kind].push(id); save('book', game.book);
}
