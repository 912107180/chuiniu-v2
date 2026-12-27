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
| `js/data/words.js` | 词库、酒客、名号。加新词先改这里 |
| `js/play/methods.js` | 四种打法，数值都在开头的 `TUNE` 表 |
| `js/play/foes.js` | 对手怎么走 |
| `js/play/combat.js` | 打中、打飞、丢脸 |
| `js/play/round.js` | 一局戏的流程 |
| `js/play/heckle.js` | 质问、改口、嘴硬 |
| `js/render/` | 画面 |
| `js/ui/` | 面板、按钮、吹牛录 |
| `js/core/` | 状态、存档、声音、工具 |

`js/play` 不直接碰网页元素，只通过 `js/core/bus.js` 发消息，所以能脱离浏览器跑测试。

## 版本

每个功能一次提交，每批试玩打一个标签。

```
git log --oneline            看有哪些版本
git revert <提交号>          撤掉某一个功能，保留其他的
git switch -d <提交号或标签>  临时回到旧版试玩，git switch main 回来
```

## 测试

```
npm test
```

大字用的 `assets/zcool-kuaile-subset.woff2` 是裁剪过的，只有 500 多个字，清单在 `tests/font-chars.txt`。写了清单外的字，测试会报出来。
