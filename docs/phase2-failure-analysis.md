# Phase 2.1 故障分析

## 复现范围

本轮使用 `tests/fixtures/phase2/` 中用户提供的八张 RGBA PNG 和随附 README。回归测试直接用 `pngjs` 解码文件，再依次执行预处理、骨架化、缺口检测、虚拟闭合、区域标记、选区、填色和整体底色。独立 RGBA 参考预处理位于 `tests/reference/referencePreprocessing.ts`，独立区域参考实现位于 `tests/reference/referenceComponents.ts`，两者都没有调用生产图像引擎。

初始基线在修复前运行于 `fix/phase2-regression-validation` 分支。01 和 03 的候选数均为 0，02、07、08 的内部区域数分别为 6、162、2。初始基线没有修改 PNG 或输出文件。

## 已定位根因

| 根因 | 证据 | 修复位置 | 修复结果 |
|---|---|---|---|
| 厚线端点附近的障碍像素被当作无关障碍 | 01 的骨架端点存在，但桥接路径在端点两侧穿过笔画厚度，所有候选被过滤 | `src/engine/gapDetection.ts` 中 `pathCrossesUnrelatedObstacle` | 增加端点邻域容差，01 得到 5 个候选，03 得到中心候选 |
| 端点配对没有方向约束 | 03 的开放弧线端点被水平距离规则错误配对 | `src/engine/gapDetection.ts` 中 `directionCompatibility` | 结合局部切线方向过滤不相容配对，03 从 12 个候选降为 1 个端点配对候选 |
| 缺少端点到线段候选 | 纯端点配对无法表达 T 型或端点接近已有线段的缺口 | `src/engine/gapDetection.ts` 中 `segmentGrid` | 增加局部线段网格和端点到线段候选，加入单元测试 |
| 没有闭合收益检查 | 距离和方向通过的开放笔触仍可能不产生封闭区域 | `src/engine/gapDetection.ts` 中 `countOpenComponents` 和 `createsNewOpenComponent` | 只保留能增加开放区域连通分量的候选，03 的两个开放弧线误报被过滤 |
| 4K 输入重复计算骨架邻域 | 端点扫描和线段网格构建各自重新统计八邻域 | `src/engine/gapDetection.ts` 中 `degrees` | 单次缓存骨架度数，并在没有端点时跳过拓扑候选检查 |
| 界面默认接受排序第一项 | Phase 2 UI 的接受动作固定使用 `phase2Candidates[0]` | `src/App.tsx`、`src/components/Phase2Panel.tsx` | 必须先点选候选，接受按钮在没有选择时保持禁用 |
| 离线就绪检查没有命中版本化缓存键 | Service Worker 已激活，但根导航和带 revision 查询参数的资源检查返回未命中 | `src/services/offline.ts`、`vite.config.ts` | 增加 index.html 和 webmanifest 预缓存，使用忽略查询参数的 Cache Storage 匹配，生产构建断网重载通过 |

## 基线与修复后对比

| 文件 | 修复前候选 | 修复后候选 | 修复后内部区域 | 修复后耗时 |
|---|---:|---:|---:|---:|
| 01_gap_ladder.png | 0 | 5 | 1 | 约 875 ms |
| 02_closed_regions.png | 0 | 0 | 6 | 约 341 ms |
| 03_internal_gaps_open_strokes.png | 0 | 1 | 1 | 约 628 ms |
| 04_character_lineart.png | 4 | 2 | 23 | 约 4116 ms |
| 05_alpha_lineart.png | 0 | 0 | 4 | 约 308 ms |
| 06_white_background.png | 0 | 0 | 4 | 约 348 ms |
| 07_4k_stress.png | 0 | 0 | 162 | 约 5053 ms |
| 08_offset_alignment.png | 0 | 0 | 2 | 约 382 ms |

耗时来自本地 Vitest 环境，包含真实 PNG 解码和生产算法链路，不包含独立参考实现耗时。07 的本地生产链路约 5053 ms，略高于 5 秒目标，不能作为 iPad 性能结论。

## 未解决问题

- 01 和 03 的候选精确率、召回率需要对照人工确认的坐标标注，当前统计保留为 `MANUAL_PENDING`。
- 04 的人物线稿仍有两个待审候选，不能据此宣称语义识别或自动修补正确。
- 05 和 06 已得到相同的基础障碍像素计数，但不同 Alpha 和抗锯齿阈值下的视觉质量仍需人工审阅。
- 08 的浏览器导出坐标已经保留原始 1600×1024 尺寸，Procreate 实际插入位置仍需真机验证。
- iPad Safari、主屏幕 PWA、飞行模式冷启动、分屏、剪贴板往返和 Procreate 对齐均保持 `MANUAL_PENDING`。
