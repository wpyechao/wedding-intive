# 项目交接

- 定位：FC 8-bit 风电子婚礼请柬（本地开发中，未上线）。竖屏窗口横向双人跑关，单指随时跳跃，25 秒倒计时，终点斜坡降旗后进城堡升旗放烟花，再进请柬页；含全宾客共享排行榜与弹幕祝福墙。
- 入口：`node server.js`（零依赖，Node>=18）→ http://localhost:8080；静态页在 `public/`，后端与持久化在根目录 `server.js` + `data.json`。
- 婚礼信息：2027-05-02 晚宴，桐乡市平家门乡下宴席；姓名、开席时间、详细地址、真实照片均为 `public/config.js` 占位，待填。
- 玩法已锁定：双人同步（马里奥风新郎 + 婚纱新娘），画风只保留纯 FC 8-bit；任意时刻点击都从当前位置立即起跳、绝不回拉镜头/人物，普通跳固定峰值170/水平250/滞空1.15秒；撞水管只阻挡不死亡，原地点击起跳越过；只有掉坑才回检查点重来并扣分（走路支撑判定 `groundExistsAt(state.x - 21)`，新郎整个人越过坑边才落坑；fallVx 初速180、减速度300，跳短落地初速 JUMP_DIST/JUMP_AIR，惯性不越过坑右缘 gapEnd-21）；金币分离为地面26枚+坑上弧线20枚，问号砖3块放在安全地面段单独顶（每块+1金币，总计49枚）；2个蘑菇在地面；终点斜坡(RAMP_X=3740,W=210,H=160)不跳会在坡顶越过右缘后掉回地面、走到旗杆旁降旗，坡顶起跳可抓旗杆顶（抓杆起点不超过旗杆顶 y=260），碰旗杆即触发降旗；随后新人滑下旗杆、跑进城堡（新郎先进、新娘跟进），城堡升旗+5发烟花+「欢迎来喝喜酒！」，终幕约4.1秒后结算；`WORLD_END = CASTLE_X + 65 + VW / 2 = 4465`，终幕 camX=4045 让城堡居中（屏幕 x=145..275，中心210）；剩余秒数在触旗瞬间冻结；通关状态只认当前浏览器 localStorage；游戏不自动跑。
- 音乐：WebAudio 双轨 8-bit BGM，可静音（stopBgm 会立即停掉 bgmVoices 中已发声的 BGM 振荡器）；`cover/finishing/done` 播 `WM_MELODY/WM_BASS`（门德尔松《婚礼进行曲》主题，150ms/16分步进，两段共124步循环），其余模式播原 `MELODY/BASS`（170ms 步进）；触旗先 `stopBgm` 放号角，1.1s 后 `setBgm` 切婚礼进行曲；页面加载即 `resumeAudio()`（initAudio+setBgm）尝试起奏，已通关（localStorage `weddingCleared=1`）刷新会直接滚到请柬并播放婚礼进行曲；`WeixinJSBridgeReady`、已有 `window.WeixinJSBridge`、`pageshow`、`visibilitychange` 都会重试起奏；AudioContext 被浏览器挂起时靠 `pointerdown/touchstart/keydown` capture 首次手势解锁；游戏进行中仍不自动跑。
- 已知决策：排行榜与弹幕做真实共享后端（非纯前端演示）；`DELETE /api/danmaku/:id` 用 `ADMIN_TOKEN` 环境变量，默认口令上线前必须改。
- 当前状态：本地纯 FC 版已完成斜坡+进城堡升旗烟花终幕、掉坑过边判定+前冲惯性、双轨婚礼 BGM、终幕城堡居中、已通关再次进入自动起奏。浏览器验证：通关后刷新直接落在请柬（inviteTop=0、按钮“再来一次”）并起婚礼进行曲；模拟微信 `WeixinJSBridgeReady` 放行后 wedding 轨启动（square 1046.5 + triangle 110）；真实 AudioContext 严格策略下刷新为 suspended，首次真实点击后变 running 且 track=wedding、timer=true。前一轮已验证：封面/请柬/通关播婚礼进行曲、游戏切原 BGM（square 523/659 + triangle 131）、触旗0.3s内号角、1.55s后切回婚礼、静音即时停声；不跳走向第一个坑 x=778（gapStart=750）整个人过边才 fall，惯性前冲至 x≈833.5，跳短落地 x=752→829 仍在坑内；完整通关约24.8s、0掉坑、剩余4秒、总分690、终幕 camX=4045 城堡中心 x=210；待用户在自己服务器上部署时再对齐域名/端口/HTTPS。
- 待办：填真实信息与照片、改管理员口令、微信内全流程验收后上线。
