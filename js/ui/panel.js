// 下面那块面板
import { $ } from '../core/util.js';

/** 面板刚换内容时先不接受点击，免得误触 */
export function guard() {
  const p = $('pan');
  p.style.pointerEvents = 'none';
  setTimeout(() => { p.style.pointerEvents = ''; }, 420);
}
