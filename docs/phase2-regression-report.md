# Phase 2.1 回归报告

## 逐图验收矩阵

| Fixture | 解码 | 预处理 | 骨架/候选 | 区域 | 填色/底色 | 综合状态 |
|---|---|---|---|---|---|---|
| 01_gap_ladder.png | PASS | PASS | MANUAL_PENDING，5 个候选 | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING |
| 02_closed_regions.png | PASS | PASS | PASS，无需闭合 | PASS，6 个内部区域 | PASS | PASS |
| 03_internal_gaps_open_strokes.png | PASS | PASS | MANUAL_PENDING，1 个中心候选 | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING |
| 04_character_lineart.png | PASS | MANUAL_PENDING | MANUAL_PENDING，2 个候选 | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING |
| 05_alpha_lineart.png | PASS | PASS，透明模式 | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING |
| 06_white_background.png | PASS | PASS，白底模式 | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING | MANUAL_PENDING |
| 07_4k_stress.png | PASS | PASS | PASS，未发现端点缺口 | PASS，162 个内部区域 | MANUAL_PENDING，需设备内存证据 | MANUAL_PENDING |
| 08_offset_alignment.png | PASS | PASS | PASS，无需闭合 | PASS，2 个内部区域 | MANUAL_PENDING，需 Procreate 验证 | MANUAL_PENDING |

## 实际运行命令

聚焦回归、泛化和缺口单元测试已经运行并通过。

```text
npm run test -- tests/integration/phase2-real-png.test.ts
npm run test -- tests/integration/phase2-generalization.test.ts
npm run test -- tests/unit/gapDetection.test.ts
```

最终本地验证结果是 `npm run test` 通过 22 个测试文件、31 个测试，`npm run test:e2e` 通过 Chromium/WebKit 共 14 项，`npm run typecheck`、`npm run lint`、`npm run build` 和 `git diff --check` 均通过。iPad 和 Procreate 项目不会从桌面测试结果推断为通过。

## 产物和隐私

测试 PNG 位于 `tests/fixtures/phase2/`，生成的中间 PNG 和统计位于被忽略的 `artifacts/phase2-regression/`。生产代码没有新增网络请求、上传、遥测、远程模型或后端服务。
