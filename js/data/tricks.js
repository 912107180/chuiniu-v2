/* ===== 绝活：前头随口说的几句，忽然接上了。想加新绝活，改这里 =====
 t 名字  need 故事里得说过哪几样（方括号里的有一样就行），补上最后一样的时候触发
 line 往故事里加的一句  act 台上怎么演：slip 滑成一堆 zap 挨个挨雷 fling 全掀飞 bind 全捆住 bow 服了几个
 hint 图鉴里没见过时的提示 */
export const TRICKS = {
  drunkSit: { t: '醉八坐', need: ['drunk', 'butt', 'quake'], act: 'slip', line: '我醉着往下一坐，地一晃，它们滑成了一堆', hint: '喝醉了坐下去，地还在晃' },
  ironZap: { t: '铁板开光', need: ['iron', 'storm'], act: 'zap', line: '雷正好劈在我这身铁上，谁碰谁挨电', hint: '一身铁，碰上打雷天' },
  comet: { t: '扫把星', need: ['broom', ['storm', 'space']], act: 'fling', line: '我一扫帚上天，连云带星星全扫下来了', hint: '扫帚往天上扫' },
  seal: { t: '腰带封印', need: ['belt', 'demon'], act: 'bind', line: '我这根腰带，专治成了精的', hint: '裤腰带碰上成了精的' },
  gooseTalk: { t: '对鹅弹琴', need: ['talk', 'goose', 'demon'], act: 'bow', line: '大鹅成了精，总算听懂了，排着队给我点头', hint: '跟听得懂人话的大鹅讲道理' },
  tigerSkin: { t: '外星虎皮', need: ['tiger', 'armor', 'alien'], act: 'fling', line: '虎皮底下是铁甲，铁甲底下是外星人', hint: '老虎身上一层一层扒开' },
  granLock: { t: '奶奶锁门', need: ['gran', ['alien', 'fleet']], act: 'bind', line: '我奶奶掏出钥匙，把它们全锁在了门外', hint: '外星人碰上我奶奶' },
  sunrise: { t: '雷光巨人', need: ['bolt', 'giant'], act: 'zap', line: '雷公借我的那道电，正好把巨人点亮', hint: '巨人得有电才亮' },
  dragons: { t: '群龙出海', need: ['palm', 'pack'], act: 'fling', line: '它们来得越多，掌风卷得越大，卷成了一群龙', hint: '来一大群，正好试试降龙十八掌' },
  echo: { t: '一吼一雷', need: ['roar', 'storm'], act: 'zap', line: '我吼一声，天上就应一声', hint: '打雷天里吼一嗓子' },
  lastPage: { t: '秘籍最后一页', need: ['manual', ['ship', 'laser']], act: 'zap', line: '秘籍最后一页，画的就是怎么开飞船', hint: '悬崖底下的秘籍和天上的飞船' },
  allMe: { t: '真假难辨', need: ['clone', 'fist'], act: 'slip', line: '三个我一起躲，它们扑来扑去，全撞在一起', hint: '分身也会躲' },
};
