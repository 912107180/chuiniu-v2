// 全局状态，只有这一份
import { load } from './store.js';

export const game = {
  mode: 'talk',      // talk 拼句子 | play 演 | win 圆上 | lose 吹破
  words: [],         // 开头那句话用到的词：{ id, l, asked }，l = 0 改口 | 1 原话 | 2 说得更大，asked 被问过了
  facts: [],         // 后来为了圆谎补的话：{ k 台上的变化, t 台词, d 方向, tier 顶住的是哪一档, asked, of 把哪个词说大的, who 踢馆的是谁 }
  slot: 0,           // 正在选第几个空
  round: null,       // 正在演的这一局，见 play/round.js 的 begin()
  ending: null,      // 收场信息
  stage: { w: 400, h: 440, s: 1 }, // 戏台的逻辑尺寸与缩放
  puff: 0,           // 选词时牛鼓一下
  tier: -1,          // 试玩开关：-1 质疑难度随机，0~3 固定某一档
  coins: load('coin', 0),
  recs: load('rec', []),
  st: { n: 0, win: 0, soft: 0, hard: 0, up: 0, re: 0, raid: 0, raidWin: 0, ...load('st', {}) }, // 老存档没有后加的几项，用 0 补上
};
