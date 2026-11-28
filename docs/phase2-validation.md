# Phase 2.1 验证记录

## 回归链路

每张 PNG 都执行了以下链路。

```text
PNG 解码
  -> RGBA 预处理
  -> 二值障碍图
  -> Zhang-Suen 骨架
  -> 端点与线段缺口候选
  -> 首个候选的调试性虚拟闭合
  -> 四连通区域
  -> 独立区域填色层
  -> 整体底色 Mask
```

测试入口是 `tests/integration/phase2-real-png.test.ts`。它使用 `tests/reference/referencePreprocessing.ts` 和 `tests/reference/referenceComponents.ts` 独立计算参考障碍图和四连通区域，再与生产结果逐项核对。测试会生成 `artifacts/phase2-regression/` 下的 PNG 中间结果和 JSON 统计。生成目录已加入 `.gitignore`。

## 量化结果

| 指标 | 结果 |
|---|---|
| 02 内部区域数 | 6，参考实现误差 0 |
| 07 内部区域数 | 162，参考实现误差 0 |
| 08 内部区域数 | 2，参考实现误差 0 |
| 01 候选数 | 5，覆盖名义 4、12、24、48、80 px 梯度 |
| 03 候选数 | 1 个中心候选，开放弧线配对被过滤 |
| 05 与 06 障碍像素 | 都是 24927 |
| 07 输出尺寸 | 4096×4096，生产链路约 5053 ms |
| 原图修改 | 回归链路没有修改输入 RGBA |

候选精确率、召回率、F1、Mask IoU 和 Procreate 对齐不能仅凭当前 README 得出的几何描述自动计算，报告中的这些字段保留 `null` 并标记人工审核。

## 调试产物

每个 fixture 目录包含原图、Alpha、灰度、障碍图、虚拟闭合图、骨架图、端点与交叉点候选图、Region ID 彩色图、背景 Mask、选中区域 Mask、填色 RGBA 层、整体底色 Mask 和 `stats.json`。这些文件是本地审查产物，不应提交到 Git。

## 泛化测试

`tests/integration/phase2-generalization.test.ts` 覆盖了不同画布尺寸、平移矩形、不同缺口宽度和独立 RGBA 填色尺寸。它不依赖八张外部图片的固定坐标。

## 状态定义

- `PASS` 表示有确定的自动断言并通过。
- `FAIL` 表示自动断言未通过。
- `MANUAL_PENDING` 表示算法已运行，但需要人工标注、视觉审查或真实设备证据。
- `NOT_APPLICABLE` 表示该输入没有对应的候选或工具路径。

## 生产离线证据

生产构建包含 11 个 Workbox 预缓存条目，覆盖 `index.html`、manifest、主脚本、Worker、样式和图标。Chromium 与 WebKit 都完成了 Service Worker 激活、页面重载、断网重载和入口页面检查。离线就绪检查同时验证当前页面由 Service Worker 控制，并按忽略 revision 查询参数的方式命中必要缓存。
