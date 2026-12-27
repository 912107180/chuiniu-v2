// 复制文字，和把一条故事写成能发给朋友的话
import { fmt } from '../core/util.js';

export function copy(text, button) {
  const ok = () => { button.textContent = '已复制'; };
  const fallback = () => { // 非 HTTPS 页面没有剪贴板接口，用老办法
    const a = document.createElement('textarea');
    a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
    let done = 0;
    try { done = document.execCommand('copy'); } catch { /* 下面会提示手动复制 */ }
    a.remove();
    if (done) ok(); else button.textContent = '请长按文字复制';
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
}

/** r 是吹牛录里的一条。老记录没有 h，只给网址 */
export const invite = r => `我在台上吹了个牛：“${r.s}”`
  + (r.by ? `结果${r.by}。隔壁老张说：“${r.t}”你能圆回来吗？` : `赚了 ${fmt(r.v)} 文。你能编得更远吗？`)
  + `接着编：${location.origin}${location.pathname}${r.h ? '#' + r.h : ''}`;
