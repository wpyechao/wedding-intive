# Design System · SUPER WEDDING

<!-- impeccable:design-schema 1 -->

## World

FC 红白机卡带《SUPER WEDDING》的实体化界面：外层是深黑房间里的卡带封面，打开是 NES 标题画面，通关后展开一张像素卷轴请柬。拒绝奶油婚庆模板、胶囊按钮、柔和阴影和 Emoji 贴纸。

## Tokens

| 名称 | 值 | 用途 |
|---|---|---|
| `--sky` | `#5c94fc` | 游戏区天空、画布外底色 |
| `--brick` / `--brick-hi` / `--brick-ink` | `#c84c0c` / `#e2703a` / `#9a3506` | 主按钮、砖地、纸面强调文字 |
| `--gold` / `--gold-hi` | `#f8b800` / `#ffd23e` | 标题硬阴影、HUD 数值、快捷语按下态 |
| `--green` / `--green-hi` | `#00a800` / `#80d010` | 底部山丘、地图图标 |
| `--paper` / `--paper-2` / `--white` | `#fff6dd` / `#f3e2bd` / `#ffffff` | 请柬纸底、折叠区、面板内底 |
| `--ink` | `#111111` | 状态栏、粗描边、硬阴影 |
| `--muted` / `--line` | `#5a4636` / `#d8c39f` | 次级文字、行分隔 |
| `--pink` / `--pink-deep` | `#ff8fab` / `#c93a6b` | 仅新娘与爱心 |
| 字体 | Fusion Pixel 12px + 系统中文回退 | 全页统一像素字，字号 12/13/14/15/16/17/18/21/26/30–40px |
| 几何 | 4px 步进，`border-radius: 0` | 面板 3–4px 黑描边，硬偏移阴影 3–6px |

## Layout

- 手机优先：`.page` 最大宽度 480px 居中，移动端全宽；≥560px 时加 4px 黑框和 10px 硬阴影。
- 游戏区：`min-height: 100dvh`，顶部黑底像素字标（蘑菇 + `SUPER WEDDING` + 日期）＋44px 方形喇叭键；整条 NES 状态栏（金币/蘑菇/得分/倒计时）；4px 黑框 420×640 画布；底部黑条提示与砖地/绿丘。
- 请柬区：黑色 `COURSE CLEAR!` 通关栏 → 像素新人 + 标题 + 名字 + 欢迎语 → 4:3 硬边相框 → “关卡情报”四行信息板 → 主次两行导航按钮 → “观众席应援台” → 折叠管理入口 → 页脚。

## Components

- **按钮**：`.big-btn` 最小高度 48px，直角、3px 黑边、0 4px 黑硬阴影；主按钮砖红底 + 顶部亮边；按下下沉 3px。
- **输入**：16px 字号防 iOS 放大，3px 黑边、内凹 2px 硬阴影、白底；聚焦 3px 金色外框。
- **面板条**：`.panel-bar` 黑底，中文标题白字 16px，右侧金色英文小标 `STAGE INFO` / `CHEER!` / `STAGE CLEAR`。
- **相框**：白卡纸 + 4px 黑边 + 6px 硬阴影；内层 3px 黑边 4:3，SVG 占位图用 `image-rendering: pixelated`，真实照片用 `object-fit: cover`。
- **排行榜**：编号方块（黑底金字）、名字一行、分数明细一行；空状态为虚线框纯文字，不用奖杯 Emoji。
- **快捷祝福**：3 列等宽纸色方键，最小高度 44px，按下变金底。
- **飞行弹幕**：像素字 15px、四向黑描边、白/金/粉/浅蓝，`pointer-events: none`，保留 JS 生成逻辑。
- **管理入口**：`<details>` 纸色低调折叠框；展开后口令输入 + 开启管理按钮。

## Motion

- 唯一装饰动效：名字中间像素爱心 2 步跳动（`steps(2)`，1.2s）。
- 页面滚动平滑；`prefers-reduced-motion: reduce` 时关闭平滑滚动与爱心跳动。
- 游戏内动画、BGM 与弹幕飞行逻辑属于原有功能，不在视觉层改动。

## States

- 未通关：封面显示“点击开始 / 查看请柬”；点击开始隐藏遮罩进入游戏。
- 已通关：`localStorage.weddingCleared=1` 时直接滚到请柬，封面按钮变“再来一次”，显示通关提示。
- 掉坑：`#fallOverlay` 遮罩，按钮“点我继续”。
- 未放真实照片：显示像素占位图与“相片冲洗中”说明；真实照片加载成功后说明隐藏。
- 消息反馈：`role="status"` 行内纯文字，不使用 Emoji。

## Content

- 封面标题：“超级婚礼大冒险”；只有一句欢迎语：“欢迎来喝喜酒！”（`config.js` 可覆盖）。
- 请柬标题：“我们结婚啦！”；信息板字段：婚期 / 开席 / 地点 / 地址。
- 游戏内旁白保持任务口吻、短句；不新增重复说明。

## Assets

- `public/fonts/fusion-pixel-12px.woff2`：Fusion Pixel 12px 完整简体，OFL 1.1，附上游许可。
- `public/index.html` 顶部内联像素 SVG symbols：蘑菇、金币、星星、时钟、爱心、日历、定位、地图、复制、信封、手柄、喇叭、锁、幽灵、新郎、新娘。
- `public/assets/couple-photo.svg`：800×600 纯像素新人占位图（内嵌新郎/新娘/爱心 symbol 与砖块 pattern）。
- `public/favicon.svg`：像素蘑菇。

## Provenance

- 视觉方向由用户简报直接锁定（FC 红白机卡带 / 超级玛丽式主角 / 纯 FC 8-bit / 移动端优先 / 全页像素字体 / 保留游戏功能）；无外部栅格图，全部界面与插画由 HTML/CSS/SVG 代码绘制。
- 字体为开源 OFL 字体，未做字形修改；其余图形为本项目原创像素几何绘制。
