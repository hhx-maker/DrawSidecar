# DrawSidecar 进度

## Phase 0 — 可行性闭环

### PASS

- [x] 本地 React/Vite/TypeScript 应用脚手架。
- [x] 三栏宽屏工作台和窄屏底部工具栏。
- [x] PNG signature/IHDR、文件大小、像素数和单边限制检查。
- [x] ImageBitmap 解码与 HTMLImageElement/Object URL 回退边界。
- [x] 原始 Blob 保留，未修改文件直接导出。
- [x] SHA-256 服务与单元/集成测试。
- [x] Clipboard API、ClipboardItem、PNG MIME 和 Web Share 能力检测入口。
- [x] Workbox 预缓存配置和离线就绪状态检查实现。
- [x] 合成 PNG fixtures、Vitest 单元/集成测试。

### PASS

- [x] 生产构建 Chromium/WebKit E2E 验证，4 个测试通过。

### MANUAL_PENDING

- [ ] iPad Safari HTTPS、主屏幕 PWA、飞行模式冷启动。
- [ ] Procreate 分屏、透明 PNG 对齐、剪贴板往返和 Web Share。
- [ ] 2048²/4096² 真机内存与连续导入。
- [ ] GitHub Pages 实际发布后的子路径和版本更新。

### TODO

- [ ] Phase 2 缺口检测、骨架化、区域分析、智能选区和填色。Phase 1 未实现这些算法。

## Phase 1 — 项目基础设施

### PASS

- [x] IndexedDB 项目元数据和源 PNG 字节持久化。
- [x] 最近项目恢复、清空、源状态撤销与重做。
- [x] `jobId`/`revision`/`toolId` Worker RPC 和 `ping` 基础任务。
- [x] 工具注册表和重复 ID 校验。
- [x] contain-fit Canvas 坐标映射与边界钳制。
- [x] 非破坏性 Uint8Array Mask 叠加显示基础。
- [x] Chromium/WebKit 导入、刷新恢复和本地请求检查。

### MANUAL_PENDING

- [ ] iPad Safari IndexedDB 配额、数据清理后的提示和长期恢复。
- [ ] iPadOS 触控下撤销/重做按钮和 Mask 对齐。
- [ ] 真机 Worker 生命周期、内存压力和版本升级恢复。

## Phase 2 — 视觉辅助

### IN_PROGRESS

- [x] 透明/白底预处理和 Zhang–Suen 骨架化。
- [x] 端点缺口候选和用户确认后的虚拟闭合。
- [x] 四连通区域标记、背景判断和几何选区基础。
- [x] 独立 RGBA 智能填色层和整体底色 Mask 算法。
- [x] Worker 任务和 Phase 2 UI 面板接入。
- [x] 纯算法与集成测试。

### MANUAL_PENDING

- [ ] 真实复杂线稿上的候选误报、漏报和虚拟闭合审阅。
- [ ] iPad Safari 上的 Phase 2 触控操作、内存和导出体验。
- [ ] Procreate 中派生 Mask/填色层的像素对齐。

2026-11-28 Phase 2 本地证据：

- `npm run typecheck` — `PASS`。
- `npm run lint` — `PASS`。
- `npm run test` — `PASS`，20 个测试文件、26 个测试通过。
- `npm run build` — `PASS`，Phase 2 Worker 已进入构建产物。
- `npm run test:e2e` — `PASS`，Chromium/WebKit 共 10 个测试通过，包含 Phase 2 面板和 Worker 缺口分析。

## Phase 2.1 — Algorithm Validation & Robustness Improvement

### PASS

- [x] 在 `tests/fixtures/phase2/` 放置用户提供的八张 PNG、README 和 `ground_truth.json`。
- [x] 使用独立四连通参考实现核对 02、07、08 的内部区域数，结果为 6、162、2。
- [x] 建立真实 PNG 解码到预处理、骨架、缺口、虚拟闭合、区域、填色和底色的回归链路。
- [x] 01 梯度缺口在最大候选距离 96 px 下产生 5 个候选。
- [x] 03 中心缺口保留 1 个候选，方向不一致的开放弧线配对被过滤。
- [x] 增加端点到线段候选和闭合后开放区域连通分量检查。
- [x] 增加端点、交叉点、骨架、Region ID、Mask 和填色层调试产物。
- [x] 候选接受改为显式选择，未选择时接受按钮禁用。
- [x] 增加不同尺寸、平移矩形和不同缺口宽度的泛化测试。
- [x] 修复版本化 Workbox 缓存键和导航入口检查，生产构建断网重载测试通过。

### IN_PROGRESS

- [ ] 根据人工标注计算复杂线稿的候选 Precision、Recall、F1 和 Mask IoU。
- [ ] 完成生产构建离线重新加载后的 Phase 2 全链路浏览器验收。

### MANUAL_PENDING

- [ ] iPad Safari 和主屏幕 PWA 的 Phase 2 触控、内存及离线冷启动。
- [ ] Procreate 中透明 PNG、填色层、整体底色和虚拟闭合后的实际图层对齐。
- [ ] 04 人物线稿候选接受/拒绝和整体底色质量。
- [ ] 05/06 不同 Alpha 与抗锯齿阈值的视觉比较。
- [ ] 07 在真实设备上的 4K 内存峰值与取消行为。

2026-11-29 Phase 2.1 当前本地证据：

- `npm run test -- tests/integration/phase2-real-png.test.ts` — `PASS`，8 张真实 PNG、2 个确定性区域断言通过，生成调试产物。
- `npm run test -- tests/integration/phase2-generalization.test.ts` — `PASS`，平移、尺寸和缺口宽度泛化测试通过。
- `npm run test -- tests/unit/gapDetection.test.ts` — `PASS`，端点配对和端点到线段测试通过。
- `npm run test:e2e -- tests/e2e/phase0.spec.ts` — `PASS`，Chromium/WebKit 共 12 项通过，包含生产预缓存断网重载。
- `npm run test` — `PASS`，22 个测试文件、31 个测试通过。
- `npm run test:e2e` — `PASS`，Chromium/WebKit 共 14 项通过。
- `npm run typecheck` — `PASS`。
- `npm run lint` — `PASS`。
- `npm run build` — `PASS`，Workbox 预缓存 11 项资源。
- `git diff --check` — `PASS`，仅报告 Windows 工作区的 LF/CRLF 转换提示。
- 07 本地 Vitest 环境生产链路约 5053 ms，略高于 5 秒目标，不能代替 iPad 性能结果。
- 生成目录 `artifacts/phase2-regression/` 已加入 `.gitignore`，未作为源代码提交。

## 证据记录

2026-11-28 Phase 1 本地证据：

- `npm run typecheck` — `PASS`。
- `npm run lint` — `PASS`。
- `npm run test` — `PASS`，6 个测试文件、10 个测试通过。
- `npm run build` — `PASS`，Workbox 预缓存 9 项资源。
- `npm run test:e2e` — `PASS`，Chromium 2 项、WebKit 2 项通过。
- `VITE_BASE_PATH=/DrawSidecar/ npm run build` — `PASS`，manifest 的 `start_url`/`scope` 和构建资源前缀已检查。
- `git diff --check` — `PASS`，工作区干净。
- `npm run test` — `PASS`，11 个测试文件、16 个测试通过。
- `npm run test:e2e` — `PASS`，Chromium/WebKit 共 6 个测试通过，包括 IndexedDB 刷新恢复。
- `npm run build` — `PASS`，Workbox 预缓存 9 项资源。

`npm install` 报告了 npm audit 的 4 个 moderate severity advisories，未使用 `npm audit fix --force`，避免未经授权升级依赖树。当前仓库只在本地 `feat/phase0-offline-roundtrip` 分支工作，没有远程、推送、合并或发布操作。
