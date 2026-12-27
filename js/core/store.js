// 本地存档。键名沿用旧版的 cn- 前缀，老玩家的记录不会丢。
export const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('cn-' + key)) ?? fallback; } catch { return fallback; }
};
export const save = (key, value) => {
  try { localStorage.setItem('cn-' + key, JSON.stringify(value)); } catch { /* 隐私模式下存不了，照常玩 */ }
};
