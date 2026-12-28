# 电子婚礼请柬 · SUPER WEDDING

把整页做成一盒 FC 红白机卡带《SUPER WEDDING》：封面即标题画面，游戏区保留纯 FC 8-bit 双人跑关，通关后展开通关结算与像素卷轴请柬。宾客随时点一下就能跳，吃金币蘑菇、顶问号砖，终点冲上斜坡降旗、进城堡升旗放烟花，再解锁请柬、排行榜与弹幕祝福墙。

## 本地运行

```bash
node server.js
# 浏览器打开 http://localhost:8080
```

零依赖，只需要 Node >= 18。排行榜与弹幕保存在项目根目录的 `data.json`（首次运行后自动生成），部署时请保留该文件持久化。

## 生产部署

- 线上地址：`https://wedding.impyc.cn`（阿里云 ECS `fund-ecs` / `47.117.183.134`，与 `fg/ha/vr/oil.impyc.cn` 同机共用 Nginx 443）
- 代码目录：`/opt/wedding-invite`（由 ECS 裸仓 `/opt/wedding-invite.git` 的 `post-receive` 钩子 checkout，并自动 `systemctl restart wedding-invite`）；本地仓库已加 remote `ecs` → `fund-ecs:/opt/wedding-invite.git`，发布只需在本地 push 完 GitHub 后再 `git push ecs main`（ECS 直连 GitHub HTTPS 时通时断，不依赖服务器侧 git pull）
- 进程：systemd `wedding-invite.service`，`/usr/local/bin/node /opt/wedding-invite/server.js`，`PORT=3003`、`HOST=127.0.0.1`、`DATA_FILE=/var/lib/wedding-invite/data.json`；`ADMIN_TOKEN` 放在 `/etc/wedding-invite.env`（root 600），不要写进 git
- 数据：`/var/lib/wedding-invite/data.json`（真实留言与排行榜），需要备份；内置 6 条弹幕在 `server.js` 里，不落盘
- Nginx：`/etc/nginx/conf.d/wedding-invite.conf` 反代 `127.0.0.1:3003`；证书 `/etc/nginx/certs/wedding-impyc.crt/.key`，由 `/root/.acme.sh`（`dns_ali`，ec-256）签发并自动续期，续期后 `systemctl reload nginx`；80 端口由 `sites-available/default` 统一 301 到 HTTPS

## 改婚礼信息

只改 `public/config.js`：

- `groomName` / `brideName`：新郎平叶超 / 新娘毛丽真
- `dateText` / `weekText` / `sessionText` / `startTimeText`：2027-05-02 晚宴，18:18 开席
- `venueText` / `addressText`：桐乡市平家门 · 麦田宴席（`venueText` 显示在情报板「地点」行并作为微信地图标题；`addressText` 不在页面显示，仅作为 `wx.openLocation` 的 `address` 参数）
- `locationLat` / `locationLng`：微信内「微信地图导航」（`wx.openLocation`）使用的经纬度，来自高德 `dlat=30.523328` / `dlon=120.587818`（GCJ-02，与微信 `openLocation` 一致，无需转换）
- `photoSrc`：单张填 `"assets/photo-1.webp"`；多张轮播填数组 `["assets/photo-1.webp", "assets/photo-2.webp"]`，相框按 4:3 居中裁剪；照片建议 WebP/JPEG，避免直接用大 PNG

## 页面设计与素材

- 移动端优先，页面居中最大宽度 `480px`；桌面只做黑底居中卡带框，不做两栏。
- 全页使用本地像素字体 **Fusion Pixel 12px**（完整简体字库，未做子集化，动态昵称和弹幕任意中文都能显示），文件在 `public/fonts/`，附 OFL 与各来源许可文本。
- 配色取自游戏画面：天蓝 `#5c94fc`、砖红 `#c84c0c/#e2703a`、金 `#f8b800/#ffd23e`、管绿 `#00a800/#80d010`、纸底 `#fff6dd`、黑 `#111111`，粉色只给新娘与爱心。
- 所有图标为内联像素 SVG symbol（`public/index.html` 顶部），无 Emoji、无外部 CDN；`public/favicon.svg` 是像素蘑菇。
- 请柬占位图 `public/assets/couple-photo.svg` 为纯像素新人场景（按婚纱照真人重画：新郎细框眼镜上缘+裸眼、黑短发、炭灰西装、墨绿领带；新娘黑发低盘、珍珠耳坠、头纱在画面左侧、白裙；人物按 16× 整数倍渲染 192×272 / 192×256，`shape-rendering="crispEdges"`）；真实照片加载失败/未放置时会回退到该占位图，并显示“相片冲洗中”。该 404 属于预期占位探测。
- 照片轮播：`game.js` 的 `initPhotoCarousel()` 先探测 `photoSrc` 中每张图，过滤坏图；1 张图静默显示，2 张及以上自动启用横滑轮播（触摸/鼠标拖动、左右箭头、圆点、`1 / N` 计数，5 秒自动切下一张，首尾循环；弹窗打开或页面隐藏时暂停自动轮播，`prefers-reduced-motion` 关闭自动轮播；竖向滑动页面不会误切图）；全部缺图时回退像素占位图并隐藏控件。
- 微信/社交分享卡片：`public/assets/share-cover.png` 为 600×600 PNG（约 3.8KB）像素新人封面（由整数倍 `couple-photo.svg` 中心裁切，像素格锐利无模糊，新郎新娘均为真人像素新版）；`public/index.html` 静态输出 `og:title/description/url/image`、`og:image:width/height/type/alt`、`itemprop`、`image_src`、`canonical` 与 `twitter:*`，`og:image` 指向 `https://wedding.impyc.cn/assets/share-cover.png`；`game.js` 会把 `config.js` 的 `shareTitle/shareDesc` 同步到页面标题、description 与社交 meta。微信抓取页面不执行 JS，且分享卡片有缓存，更新封面/文案后旧链接可能短暂保留旧卡，可换 `?v=2` 或等缓存刷新。
- 微信客户端限制：首次打开外链的确认页、微信内置浏览器底部前进/后退导航都属于微信原生 UI，页面代码无法永久移除；`WeixinJSBridge.call('hideToolbar')` 是已废弃的旧接口，普通公众号/测试号不能依赖。站内不额外制造 history 记录（授权跳转用 `location.replace`）可减少多余导航项。若要在微信内完全自定义分享标题/描述/缩略图，需要已认证公众号、JS 接口安全域名与后端签名接入微信 JS-SDK，当前仅使用页面 meta + 真实 PNG 分享封面。
- 微信 JS-SDK 分享（代码已接好，未配公众号时自动跳过）：`GET /api/wx-signature?url=<当前页URL>` 用服务器环境变量 `WX_APP_ID` / `WX_APP_SECRET` 换 `access_token` → `jsapi_ticket`（内存缓存，提前 300s 刷新）后做 SHA1 签名；只允许签名 `wedding.impyc.cn` 与本地地址，未配置返回 503。`public/index.html` 引入官方 `jweixin-1.6.0.js`，`public/game.js` 仅在微信内置浏览器里拉签名，`wx.config`（`debug:false`）后调用新接口 `updateAppMessageShareData`（聊天，带 title/desc/link/imgUrl）+ `updateTimelineShareData`（朋友圈，官方只有 title/link/imgUrl、无 desc 字段，故把 `shareDesc` 的 `——` 前段拼进朋友圈标题）；封面用同源绝对地址 `/assets/share-cover.png`；旧客户端兜底 `onMenuShare*`。公众号侧需配置：JS 接口安全域名填 `wedding.impyc.cn`（域名需 ICP 备案、备案后约 24h 才能绑）、服务器 IP `47.117.183.134` 加 IP 白名单、在公众号后台拿到 AppID/AppSecret 后写入 ECS `/etc/wedding-invite.env` 并重启 `wedding-invite` 服务。代码已于 2026-12 加入，届时无需改前端。当前生产已配置微信测试号扫码号（沙箱模式：安全域名免校验文件、IP 白名单无入口也无需），朋友圈自定义卡片已实测可用，debug 弹窗已关闭。
- 管理入口不在公开页显示；直接访问 `/admin`（或 `/admin/`）进入独立弹幕管理页，输入口令后才会显示弹幕列表与删除按钮；内置弹幕只显示“内置”标签、不可删除。
- 内置 6 条默认祝福弹幕（定义在 `server.js` 的 `BUILTIN_DANMAKU`），所有访客打开即可看到并参与飘屏；内置弹幕不写入 `data.json`，管理员也不能删除。改文案直接编辑该数组后重启即可。

页面外壳重设计不动游戏 canvas 内画面与玩法；`public/game.js` 只调整了展示文案、音乐按钮图标状态与婚期换行格式。`DESIGN.md` 记录了本次落地的视觉系统。

## 玩法规则

- 竖屏窗口内横向奔跑，镜头只跟随向前，不会回拉；任意时刻单指点击（或空格）立刻从当前位置起跳，所有普通跳统一为峰值 170、水平距离 250、滞空 1.15 秒
- 金币分两路：地面安全段放 26 枚，4 个坑上方弧线共 20 枚；另设 3 块问号砖在安全地面段，需要单独起跳顶到，每块 +1 金币（共 49 枚可拿）；地上另有 2 个蘑菇
- 全程 25 秒倒计时，一关；只有掉坑才重来（点击回到最近检查点）并扣分；走路时新郎整个人越过坑边才下落，并带向前惯性；水管只阻挡不死亡：撞上停下，原地点击直接从当前位置起跳越过，不计掉坑
- 终点前是一段斜坡：不跳会越过坡顶自然掉回地面，再走到旗杆旁降旗；在坡顶起跳可以直接抓上旗杆顶再滑下
- 降旗后新郎先进城堡、新娘跟进，随后城堡升旗并连放 5 发烟花，底部出现「欢迎来喝喜酒！」，终幕镜头把城堡居中，约 4 秒后弹出结算与请柬
- 剩余秒数在碰到旗杆瞬间冻结，终幕动画不扣分
- 积分：金币×10 + 蘑菇×50 + 剩余秒×10 + 降旗高度分（0–300）+ 零掉坑×100 − 每次掉坑×50；同分按剩余时间、到达先后排序
- 降旗高度分：触旗瞬间按脚底离地高度计分 = `round(高度 / 旗杆高 280 × 300 / 10) × 10`，越高降下来分越高——地面走到旗杆旁 0 分，坡顶起跳抓杆顶满分 300；触旗即冻结并加到 HUD 总分，终幕飘字「降旗 +N 分」，结算页有独立「降旗」格，排行榜明细显示「降旗N」
- 通关状态按当前浏览器记住：通关设备再打开直接看请柬，封面上主按钮变为「查看请柬」（整行），「再来一次」和「查看排行」并排为次按钮；未通关显示「点击开始 / 查看请柬」；点「查看请柬」只滚动到请柬区、封面弹窗保留不消失
- 开发入口：长按左上角 `SUPER WEDDING` 标题 1 秒，直接清空本地 `localStorage` 缓存（通关状态、记住的昵称等）并刷新回首次访问状态
- 只保留纯 FC 8-bit 风格，不做滤镜/漫画分镜切换；游戏不自动跑
- 背景音乐双轨：封面/请柬/通关后播放 8-bit 门德尔松《婚礼进行曲》（主旋律两段＋号角间奏＋抒情变奏，完整循环约 49 秒），进入游戏切回原冒险 BGM；右上角可静音。已通关设备再次打开页面直接落请柬并尝试自动起奏婚礼进行曲（微信内监听 `WeixinJSBridgeReady` 争取免手势直接响；普通浏览器受自动播放策略限制时，首次点击/触摸/按键立刻接上）

## 接口

- `GET /api/state`：排行榜 + 弹幕
- `GET /api/wx-signature?url=...`：微信 JS-SDK 签名（需 `WX_APP_ID/WX_APP_SECRET`，未配置 503；只签 `wedding.impyc.cn`/本地地址）
- `POST /api/score`：提交通关分数（`name, coins, mushrooms, falls, remaining, perfect, flagScore, score`；`flagScore` 限制 0–300，旧数据缺省按 0；昵称过滤链接/广告/手机号与常见脏话）
- `POST /api/danmaku`：发弹幕（昵称可空，文字≤30 字，服务端限流 5 秒一条，过滤链接/广告/手机号与常见脏话，被拦会提示「内容包含不文明用语，请修改后再发」）
- `POST /api/admin/verify`：校验管理口令（请求头 `x-admin-token`），通过返回 200，口令不对返回 403；`/admin` 页面使用该接口登录
- `DELETE /api/danmaku/:id`：带请求头 `x-admin-token` 删除真实弹幕（内置弹幕返回 400“内置弹幕不可删除”）；管理口令为环境变量 `ADMIN_TOKEN`，未设置时默认 `wedding2027`，上线前务必修改

## 上线前待办

- [x] 婚礼信息已填：平叶超 & 毛丽真、18:18 开席、桐乡市平家门 · 麦田宴席、高德 GCJ-02 坐标 `30.523328 / 120.587818`
- [x] 四张真实婚纱照已压缩为 WebP q85（保留原尺寸 870–890px 宽）放入 `public/assets/photo-1.webp`～`photo-4.webp`，合计约 146KB（原 PNG 约 2.85MB，省约 95%），`config.js` 的 `photoSrc` 已配成四图轮播；旧 PNG 原图与临时文件已删除，照片只以 WebP 为准
- [x] 设置强口令环境变量 `ADMIN_TOKEN`，不要用默认值（生产在 `/etc/wedding-invite.env`）
- [x] 部署到 ECS 并配置 `https://wedding.impyc.cn` 与 HTTPS 证书
- [ ] 定期备份 `/var/lib/wedding-invite/data.json`
- [ ] 手机微信内完整走一遍：开始→自由跳/顶砖/斜坡降旗进城堡→上榜→发弹幕→导航/分享

## 素材说明

角色与场景为代码绘制的像素图（保证逐帧对齐和跳跃判定一致），在原版 FC 横版跳跃、金币、蘑菇、水管、砖块与斜坡旗杆的玩法基础上加入新郎新娘与婚礼元素。像素字体 Fusion Pixel 12px 按 SIL Open Font License 1.1 使用，许可证见 `public/fonts/OFL.txt` 与 `public/fonts/LICENSES/`。
- 像素新人人物素材统一为真人版（2026-12-28）：`game.js` 的 `GROOM_BODY/GROOM_LEGS/BRIDE_BODY/BRIDE_LEGS` + `PAL`（新增 `H/C/D/T/F/Q/q/E/e/J`；新郎眼镜方案 E = 细框上缘 `..HSFFSFFS..` + 裸眼 `..HSKSSKSS..`，新娘头纱在画面左侧）；`index.html` 的 `#i-groom`/`#i-bride` 内联 symbol、`assets/couple-photo.svg` 的 `#p-groom`/`#p-bride`、`assets/share-cover.png` 全部同源同步，逐像素核对一致。`.px-icon` 增加 `shape-rendering: crispEdges`；`favicon.svg` 是蘑菇不含人物，未动。
- 新增像素小旗图标 `#i-flag`（结算页「降旗」格用）；`.score-box` 改为 2 列以容纳金币/蘑菇/降旗/掉坑 4 格 + 总分整行。
- 上榜与祝福昵称共用：`scoreName` 与 `danmakuName` 实时互同步，值存 `localStorage.weddingName`，下次打开自动回填两处；H5 无法用测试号/个人号自动读取真实微信昵称（需已认证服务号 OAuth 网页授权且会多一次授权跳转），宾客填一次自己的微信名即可在全页上榜与弹幕复用。
- 微信昵称一键填入：微信内「上榜 / 祝福」表单显示「一键取微信名」按钮，点击走 `snsapi_userinfo` 网页授权（测试号后台需把 `wedding.impyc.cn` 配到「网页授权获取用户基本信息 / 网页授权域名」，正式号需已认证服务号）；授权回调带 `code` 回本站后由 `GET /api/wx-oauth/userinfo?code=` 在服务端用 AppID/Secret 换 `sns/userinfo` 昵称，前端 `rememberName()` 自动同步两个输入框并写 `localStorage.weddingName`，同时用 `history.replaceState` 清掉 URL 上的 `code/state`；从通关结算区发起时返回后恢复上次成绩区，授权跳转用 `location.replace` 少留历史记录。首次授权需用户在微信授权页点「允许」，之后本机已记住昵称无需再点。
- 授权跳转过场与回跳定位：`index.html` 的 `<head>` 内联 `#oauthSplash` 像素卡带遮罩样式与首帧脚本，回跳 URL 的 `state` 匹配 `sessionStorage.wxOAuthState` 时在 body 解析前就挂 `html.oauth-pending`，首帧直接显示 FC 像素爱心遮罩，避免授权页回跳闪一下原页；`setOAuthSplash()` 负责 200ms 淡出，淡出时不挡点击且释放滚动锁。微信内页面加载即预取 `/api/wx-oauth/config`（`getWxOAuthConfig()` 缓存，失败下次点击可重试），点击昵称按钮立即保存当前 `scrollY`、相对结算区/请柬区顶部的偏移和结算区显隐到 `sessionStorage`，再 `location.replace` 去授权；回跳后 `finishToTarget()` 按需用 `weddingLastScore` 恢复成绩区，并按目标区当前布局瞬时滚回原精确位置（不再跳到区顶部），等待期间旧的请柬自动滚动也不会触发；`pageshow(persisted)` 兜底处理取消/返回。全流程除 200ms 淡出无人为延时，耗时主要来自微信授权页往返及服务端顺序调用微信 token/userinfo 两个接口。已有本地 `weddingName` 时两个昵称按钮弱化为白底「重新获取」(`.is-refresh`)，清空昵称或首次访问仍是「一键取微信名」。
- 排行榜弹窗：通关后自动落请柬、看不到结算区榜单时，可从封面「查看请柬」旁的「查看排行」或请柬页操作区打开 `#rankModal`；弹窗复用 `renderLeaderboard()` 同一份 `scores`（结算区 `#leaderboard` 与弹窗 `#rankModalList` 同步），支持长榜内部滚动、空榜、加载失败提示、点遮罩/Esc/× 关闭，开弹窗时刷新 `/api/state` 并在关闭后保持原滚动位置与焦点；请柬页 `.action-sub` 移除「复制地址」后为 2 列 3 按钮：`分享给朋友` + `再来一次` 并排，`查看排行` 占整行，320px 不挤爆。
- 地图导航：只保留微信内置地图入口，高德/百度与「复制地址」按钮均已移除。微信内 JS-SDK 就绪且 `config.js` 的 `locationLat/locationLng` 有效时显示全宽「微信地图导航」按钮（`#actionMain` / `#navWeChat`）；另外关卡情报的「地点」整行（`#venueNav`，`role=button`、`tabindex=0`，`dt` 里带「点我导航」金色小标签）也可直接点击或用 Enter/空格调起微信地图。两处共用 `openWeddingMap()` → `wx.openLocation`（传入 `venueText`、`addressText`、`scale:16`，GCJ-02 坐标）；`wx.config` 的 `jsApiList` 已加入 `openLocation`，`wx.ready` 同时保留分享设置。情报板已删除「地址」一行（`#addressText` 元素、样式、`setText("addressText")` 均已删，`config.addressText` 保留作地图地址参数）。SDK 尚在校验时点击提示稍后再点；`openLocation` 失败提示「微信地图没打开，请稍后再试」，用户主动取消不报错；非微信点「地点」提示「请分享到微信里打开，再点地点即可微信地图导航」，此时 `#actionMain`/`#navWeChat` 隐藏；坐标缺失提示位置还没配好。`locationLat/locationLng` 已按高德 GCJ-02 坐标 `30.523328 / 120.587818` 填入（与微信 `openLocation` 一致）。已用 Edge 无头 390×844/320×700 微信 UA + mock jweixin 验证 13 项全过（无地址行、地点行 role/指针/导航标签、点地点传对坐标/标题/地址、原按钮仍可用、键盘触发、失败提示/取消静默、320px 不溢出、非微信提示且不调 wx、无异常）。
