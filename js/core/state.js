// 全局状态，只有这一份
import { load } from './store.js';

const list = (key, first = []) => { const v = load(key, first); return Array.isArray(v) ? v : first; };
const st = load('st', {}), book = load('book', {});
if (st.n && st.end === undefined) st.old = 1; // 加解锁之前就玩过的，打法都不收回

export const game = {
  mode: 'talk',      // talk 拼句子 | play 演 | win 圆上 | lose 吹破
  words: [],         // 开头那句话用到的词：{ id, l, asked }，l = 0 改口 | 1 原话 | 2 说得更大，asked 被问过了
  facts: [],         // 后来为了圆谎补的话：{ src 出处, k 台上的变化, t 台词, d 方向, tier 顶住的是哪一档, asked, of 把哪个词说大的, who 踢馆的是谁, won 领头的放倒了, show 演成了乘几倍, trick 接上了哪个绝活 }
  slot: 0,           // 正在选第几个空
  round: null,       // 正在演的这一局，见 play/round.js 的 begin()
  ending: null,      // 收场信息
  shared: false,     // 是不是接着朋友的故事讲
  base: 1,           // 朋友已经编出来的倍数，算赏钱时除掉
  stage: { w: 400, h: 440, s: 1 }, // 戏台的逻辑尺寸与缩放
  puff: 0,           // 选词时牛鼓一下
  tier: -1,          // 试玩开关：-1 质疑难度随机，0~3 固定某一档
  coins: load('coin', 0),
  stories: [...new Set(['tiger', ...list('stories')])], // 听过的故事，见 data/stories.js
  book: { events: [...book.events ?? []], tricks: [...book.tricks ?? []] }, // 图鉴：见过的插曲和绝活
  recs: list('rec'),   // 圆上的
  flops: list('flop'), // 吹破的
  // end 讲完几局，top 编到过哪个尺度。老存档没有后加的几项，用 0 补上
  st: { n: 0, win: 0, soft: 0, hard: 0, up: 0, re: 0, raid: 0, raidWin: 0, end: 0, top: 0, ...st },
};
