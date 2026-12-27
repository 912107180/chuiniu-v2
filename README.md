# 吹牛

拼一句大话，再亲手把它演出来。演砸了就吹破了。

设计方向和每个元素的设计在 [docs/](docs/README.md)，改玩法前先读 [设计总纲](docs/00-设计总纲.md)。

## 本地试玩

```
node tools/serve.mjs
```

打开 http://localhost:5178 。直接双击 `index.html` 打不开，因为浏览器不允许本地文件加载模块。

## 文件

| 位置 | 内容 |
|---|---|
| `js/data/words.js` | 词库、开头那些词的三种圆法、四档质疑、酒客、名号。加新词先改这里 |
| `js/data/facts.js` | 圆谎编出来的说法：台词、下一问、往哪编。加新说法改这里 |
| `js/data/events.js` | 小插曲。加新插曲改这里 |
| `js/data/stories.js` | 酒馆里的故事和酒钱 |
| `js/data/tricks.js` | 绝活 |
| `js/data/truths.js` | 吹破以后，隔壁老张说的真相 |
| `js/play/methods.js` | 五种打法，数值都在开头的 `TUNE` 表 |
| `js/play/foes.js` | 对手怎么走 |
| `js/play/combat.js` | 打中、打飞、丢脸 |
| `js/play/round.js` | 一局戏的流程 |
| `js/play/heckle.js` | 质问、三个方向圆谎、改口、说漏嘴对质 |
| `js/play/events.js`、`js/play/tricks.js` | 插曲、当场演、绝活怎么触发 |
| `js/play/facts.js` | 编出来的说法在台上怎么起作用，数值都在开头的 `FX` 表 |
| `js/render/` | 画面 |
| `js/render/facts.js` | 编出来的说法怎么画：飞船、月亮、铁甲、光之巨人 |
| `js/render/tavern.js` | 拼句和收场的画面，选了什么就画什么 |
| `js/ui/` | 面板、按钮、酒馆、吹牛录 |
| `js/core/` | 状态、存档、见闻、分享链接、声音、工具 |

`js/play` 不直接碰网页元素，只通过 `js/core/bus.js` 发消息，所以能脱离浏览器跑测试。

## 版本

每个功能一次提交。

```
git log --oneline            看有哪些版本
git revert <提交号>          撤掉某一个功能，保留其他的
git switch -d <提交号>       临时回到旧版试玩，git switch main 回来
```

好友的 V2 单文件原版已经并进来，仓库里不再保留。想看原版：

```
git show 97778f0:chuiniu_v2.html > chuiniu_v2.html
```

## 一起开发

- Gitee：https://gitee.com/Migynz/chuiniu
- GitHub：https://github.com/912107180/chuiniu-v2

两边内容一样，在国内用 Gitee 就行。先 `git pull`，改完跑 `npm test`，再提交推送。

让 Gitee 自动推到 GitHub，仓库主人在网页上设置一次：

1. GitHub 生成一个私人令牌，权限勾 `repo`。
2. 打开 Gitee 仓库的“管理 → 仓库镜像管理 → 添加镜像”，方向选 Push，仓库选 `912107180/chuiniu-v2`，填上令牌。

设置好以后，大家都只往 Gitee 推送，免得两边各改各的对不上。官方说明：https://help.gitee.com/repository/settings/sync-between-gitee-github

## 测试

```
npm test
```

大字用的 `assets/zcool-kuaile-subset.woff2` 是裁剪过的，只有一千来个字，清单在 `tests/font-chars.txt`。写了清单外的字，测试会报出来。
