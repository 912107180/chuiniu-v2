// 全局状态，只有这一份
import { load } from './store.js';

export const game = {
  mode: 'talk',      // talk 拼句子 | play 演 | win 圆上 | lose 吹破
  words: [],         // 这句话用到的词：{ id, l }，l = 0 改口 | 1 原话 | 2 嘴硬
  slot: 0,           // 正在选第几个空
  round: null,       // 正在演的这一局，见 play/round.js 的 begin()
  ending: null,      // 收场信息
  stage: { w: 400, h: 440, s: 1 }, // 戏台的逻辑尺寸与缩放
  puff: 0,           // 选词时牛鼓一下
  coins: load('coin', 0),
  recs: load('rec', []),
  st: load('st', { n: 0, win: 0, soft: 0, hard: 0, up: 0, re: 0 }),
};
