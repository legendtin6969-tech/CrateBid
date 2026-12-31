# 货柜猎人 · CrateBid

离线单机 3D 货柜估价与竞拍模拟原型。以虚构货运积分 CP 估价、竞拍和结算，研究线索、价目册，挑战 AI 买家。包含试玩、生涯、图鉴、存档和程序化音效；无服务器、账号、充值或兑现。

本项目于 2026 年 12 月 31 日停止开发。本仓库为 R5 的**纯源码归档**，采用已有程序化人物渲染，而非原版生成角色与头像；后者及其生产管线、历史媒体和构建产物不随仓库分发。这不是原版 R5 的逐字节复刻，也不是 TapTap 上架包。

## 构建与运行

Node.js 18+，请安装 npm 依赖。

```sh
npm ci
npm test
npm run build
npm run dev
```

`npm run build` 生成离线的 `dist/index.html`；可直接浏览器打开。开发服务器默认仅绑定本机 `127.0.0.1:4317`。本地静态 H5 打包也可运行 `npm run build:taptap:r5`，未获平台正式验收。

浏览器测试：`npx playwright install chromium`（若本机没有可用浏览器），然后 `npm run test:browser`。其余保留的历史辅助 QA/平衡工具可能依赖旧版测试条件，不承诺覆盖所有版本。

归档验证：2026-12-31 从锁文件全新安装依赖；120/120 个保留单元测试通过，独立 HTML 构建、H5 静态打包通过；R5 浏览器验证覆盖桌面拍卖流程与三个移动视口。原角色资产专用的 22 项测试不属于本纯源码归档。

## 许可与排除

原创源码及其程序化道具、人物、UI 文案与程序化音效采用 MIT（见 LICENSE）。Three.js（MIT）、esbuild（MIT）及 Playwright（Apache-2.0）为独立第三方依赖，适用各自许可；构建保留 Three.js 许可声明。

原项目曾使用腾讯混元 Hunyuan3D-2.1 制作 11 个角色。其许可对生成输出有地域限制（[许可 §5(c)](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE)）。因此本仓库不含其模型、派生头像、概念图或相关素材，不向此类内容授予 MIT。原有资产验收测试、生成管线、历史媒体与依赖这些媒体的旧脚本也不发布。已有程序化人物渲染用于独立运行。

## English

CrateBid is an archived offline, single-player 3D container appraisal and auction prototype. Inspect clues, consult price guides, make bids against NPCs using fictional freight points, and track results. This source-only R5 archive uses existing procedural characters rather than the original generated character assets; no real-money payments or network service is included. Build locally with `npm ci && npm run build`. Original code is MIT-licensed; dependencies retain their own licenses.
