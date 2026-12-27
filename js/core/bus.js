// 事件总线：玩法只管发消息，界面自己来听。这样 js/play 里不碰网页元素，可以脱离浏览器测试。
//   sentence        句子变了        hud           面子或剩余数变了
//   begin           开演            hint(文字)    弹一句提示
//   ask(质问)       有人质问        event(插曲)   那天又出了事
//   more([词])      问“后来呢？”    answered      上面三样答完了
//   end             收场            resize        戏台尺寸变了，要重画
const listeners = {};
export const listen = (name, fn) => (listeners[name] ??= []).push(fn);
export const emit = (name, ...args) => listeners[name]?.forEach(fn => fn(...args));
