# Phase 2.1 Algorithm Validation & Robustness Improvement Implementation Plan

> **For agentic workers:** Execute this plan task-by-task with a test-first workflow. Each task is independently verifiable and uses the existing Phase 2 engine without entering Phase 3.

**Goal:** Reproduce Phase 2 behavior on the supplied eight PNG fixtures, identify evidence-backed algorithm failures, apply minimal robustness fixes, and publish a local validation record.

**Architecture:** Keep the existing DOM-free engine modules and Worker/UI boundaries. Add an independent PNG regression harness and debug artifact writer under tests so ground truth is not produced by the code under test. Change production algorithms only after a failing regression is observed, then rerun the same pipeline and compare metrics.

**Tech Stack:** TypeScript strict, Vitest, pngjs, Canvas-compatible typed arrays, existing React/Vite Worker stack, PowerShell and local-only artifacts.

---

### Task 1: Freeze repository state and record the plan

**Files:**
- Create: `docs/superpowers/plans/2026-11-29-phase2-1-validation.md`
- Modify: none

- [x] Verify the current branch is `fix/phase2-regression-validation`, inspect `git status`, and confirm no user changes are overwritten.
- [x] Read `AGENTS.md`, README, `docs/progress.md`, Phase 0/1/2 plans, and current engine/tests before editing.
- [x] Keep the supplied fixture pack in `tests/fixtures/phase2/` and keep generated artifacts ignored.
- [x] Keep the original user ZIP and source pack untracked while tracking the copied regression fixtures.

### Task 2: Add independent PNG decoding, reference labeling, and baseline reporting

**Files:**
- Create: `tests/integration/phase2-real-png.test.ts`
- Create: `tests/fixtures/phase2/ground_truth.json`
- Create: `tests/reference/referenceComponents.ts`
- Modify: `.gitignore`
- Modify: `package.json`, `package-lock.json` already include `pngjs` and `@types/pngjs`

- [x] Write a test that decodes every supplied PNG with `pngjs`, checks the expected dimensions and RGBA length, and runs the existing preprocess → skeleton → gaps → regions → base-mask pipeline.
- [x] Implement a separate iterative four-connected reference flood fill in `tests/reference/referenceComponents.ts`; do not call `labelOpenRegions` while deriving expected synthetic region counts.
- [x] Record fixture metadata, independent region counts, pixel ratios, skeleton counts, candidate counts, warnings, timings, and status into `artifacts/phase2-regression/baseline.json`.
- [x] Record expected geometry from the supplied README in `ground_truth.json`, including exact dimensions, 01 nominal gap widths, 02 six regions, 07 162 regions, 08 two regions, and manual-review fields for complex character data.
- [x] Add `artifacts/` to `.gitignore` and ensure source fixtures remain tracked separately from generated outputs.
- [x] Run the new test before production changes and preserve its output as the pre-fix baseline.

### Task 3: Add real-PNG debug visualizations and failure matrix

**Files:**
- Create: `tests/reference/debugArtifacts.ts`
- Create: `docs/phase2-failure-analysis.md`
- Create: `docs/phase2-validation.md`
- Create: `docs/phase2-regression-report.md`

- [x] Export original copy, alpha, grayscale, obstacle, skeleton, endpoint/candidate overlay, virtual-closure obstacle, deterministic region-map colors, background mask, selected mask, fill RGBA layer, and base mask for each fixture under `artifacts/phase2-regression/<stem>/`.
- [x] Emit one `stats.json` per fixture with dimensions, ratios, counts, bounding boxes, region areas, background area, fill area, and elapsed times.
- [x] Write the baseline failure analysis from actual output, assigning `PASS`, `FAIL`, `MANUAL_PENDING`, or `NOT_APPLICABLE` per fixture and feature. Do not infer success from function completion.
- [x] Document the independent reference method, thresholds, known limitations, and which metrics are exact versus manual.

### Task 4: Fix preprocessing and region labeling only where regression evidence requires it

**Files:**
- Modify: `src/engine/preprocessing.ts`
- Modify: `src/engine/connectedComponents.ts`
- Test: `tests/unit/preprocessing.test.ts`, `tests/unit/connectedComponents.test.ts`, `tests/integration/phase2-real-png.test.ts`

- [x] Add failing assertions for transparent hidden RGB, alpha 120/180/255, white-background equivalence, exact 02/07/08 region counts, and preserved dimensions.
- [x] Verify whether the current border-background rule misclassifies any fixture before changing it.
- [x] Keep preprocessing and border labeling unchanged because the supplied fixtures matched the independent reference., border handling, representative points, or memory use that addresses observed failures without changing the source RGBA buffer.
- [x] Rerun focused tests, then rerun the real-PNG baseline and compare region count, background leakage, and mask dimensions.

### Task 5: Fix gap detection and virtual closure with regression tests

**Files:**
- Modify: `src/engine/gapDetection.ts`
- Modify: `src/engine/virtualClosure.ts`
- Test: `tests/unit/gapDetection.test.ts`, `tests/unit/virtualClosure.test.ts`, `tests/integration/phase2-real-png.test.ts`

- [x] Add failing tests for endpoint-to-segment candidates, directional compatibility, path obstacle checks, candidate deduplication, and 01/03 gap behavior.
- [x] Keep intentionally open arcs from being automatically accepted and preserve candidate explanations and stable IDs.
- [x] Validate a virtual bridge pixel-by-pixel, reject out-of-bounds or unrelated-obstacle crossings, and verify the input obstacle mask remains unchanged.
- [x] Add a local topology check comparing external background connectivity before and after a candidate bridge.
- [x] Rerun focused tests and record candidate precision/recall/F1 and valid closure success where ground truth is available. Keep complex character results manual.

### Task 6: Fix selection, fill, base-mask, and coordinate behavior

**Files:**
- Modify: `src/engine/smartSelection.ts`
- Modify: `src/engine/smartFill.ts`
- Modify: `src/engine/baseMask.ts` only if evidence requires it
- Modify: `src/components/Phase2Panel.tsx`, `src/App.tsx` only if browser evidence shows a UI/RPC fault
- Test: relevant unit, integration, and E2E tests

- [x] Add failing tests for selected-region masks, scoped invert, background exclusion, transparent RGBA fill, exact dimensions, no source mutation, nested regions, and 08 offset preservation.
- [x] Replace repeated per-pixel region lookup with a single lookup structure if the 4K profile shows avoidable quadratic behavior.
- [x] Ensure a selected candidate is explicitly chosen before virtual closure, and ensure region recomputation uses the current closure revision.
- [x] Verify canvas contain-fit pointer mapping with a synthetic offset image and ensure exports preserve original width, height, and alpha.
- [x] Rerun integration and browser tests after each focused change.

### Task 7: Add generalization and performance coverage

**Files:**
- Create: `tests/integration/phase2-generalization.test.ts`
- Modify: `tests/integration/phase2-real-png.test.ts`
- Modify: `docs/phase2-validation.md`

- [x] Generate independent in-memory fixtures with varied stroke widths, gap positions/sizes, rotations, translations, canvas sizes, antialiasing, alpha, and nested regions.
- [x] Assert structural properties rather than fixture-specific coordinates for generated cases.
- [x] Run 07 at 4096×4096, record elapsed time and output dimensions, and preserve device-memory measurement as manual.
- [x] Report any failure as a limitation or unresolved issue instead of lowering assertions.

### Task 8: Final verification and Phase 2.1 documentation

**Files:**
- Modify: `docs/progress.md`, `docs/ipad_test.md`, `README.md` only for actual Phase 2.1 status and instructions
- Modify: `docs/phase2-failure-analysis.md`, `docs/phase2-validation.md`, `docs/phase2-regression-report.md`

- [x] Run `npm run typecheck`, `npm run lint`, `npm run test`, the real-PNG regression test, `npm run build`, `npm run test:e2e`, and `git diff --check`.
- [x] Inspect production build offline behavior and network request logs, separating pure algorithm, browser, desktop UI, iPad, and Procreate evidence.
- [x] Mark iPad Safari, Home Screen PWA, airplane-mode cold start, Procreate alignment, and clipboard roundtrip as `MANUAL_PENDING` unless actually executed.
- [x] Record the branch and unclean workspace state. Do not push, merge, release, or enter Phase 3.

