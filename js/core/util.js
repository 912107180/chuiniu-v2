// 通用小工具
export const $ = id => document.getElementById(id);
export const TAU = Math.PI * 2;
export const hypot = Math.hypot;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const pick = a => a[(Math.random() * a.length) | 0];
export const fmt = n => (n >= 1e8 ? +(n / 1e8).toFixed(1) + '亿' : n >= 1e5 ? +(n / 1e4).toFixed(1) + '万' : n >= 100 ? Math.round(n).toLocaleString() : String(+n.toFixed(1)));
/** 用户在系统里要求减少动画时为 true */
export const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches ?? false;
