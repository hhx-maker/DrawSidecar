import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { createBaseMask } from '../../src/engine/baseMask';
import { labelOpenRegions } from '../../src/engine/connectedComponents';
import { detectGapCandidates } from '../../src/engine/gapDetection';
import { rgbaToObstacleMask } from '../../src/engine/preprocessing';
import { skeletonize } from '../../src/engine/skeletonization';
import { applyVirtualClosure } from '../../src/engine/virtualClosure';
import { createRegionFill, encodeColorLayer } from '../../src/engine/smartFill';
import { backgroundMaskFromRegions, writeDebugArtifacts } from '../reference/debugArtifacts';
import { referenceRgbaToObstacleMask } from '../reference/referencePreprocessing';
import { referenceLabelOpenRegions } from '../reference/referenceComponents';

interface GroundTruthFixture {
  width: number;
  height: number;
  expectedInternalRegions: number | null;
  manualReview: string[];
}

interface GroundTruth {
  fixtures: Record<string, GroundTruthFixture>;
}

const fixtureDirectory = resolve('tests/fixtures/phase2');
const artifactDirectory = resolve('artifacts/phase2-regression');
const groundTruth = JSON.parse(readFileSync(resolve(fixtureDirectory, 'ground_truth.json'), 'utf8')) as GroundTruth;

const fixtureNames = Object.keys(groundTruth.fixtures).sort();

function countPixels(values: Uint8Array, expected = 1): number {
  let count = 0;
  for (const value of values) if (value === expected) count += 1;
  return count;
}

function countEndpoints(skeleton: Uint8Array, width: number, height: number): number {
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!skeleton[index]) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        const nextX = x + dx;
        const nextY = y + dy;
        if (nextX >= 0 && nextX < width && nextY >= 0 && nextY < height && skeleton[nextY * width + nextX]) neighbors += 1;
      }
      if (neighbors === 1) count += 1;
    }
  }
  return count;
}

function endpointPoints(skeleton: Uint8Array, width: number, height: number): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!skeleton[index]) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        const nextX = x + dx;
        const nextY = y + dy;
        if (nextX >= 0 && nextX < width && nextY >= 0 && nextY < height && skeleton[nextY * width + nextX]) neighbors += 1;
      }
      if (neighbors === 1) points.push({ x, y });
    }
  }
  return points;
}

function junctionPoints(skeleton: Uint8Array, width: number, height: number): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    if (!skeleton[y * width + x]) continue;
    let neighbors = 0;
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const nextX = x + dx;
      const nextY = y + dy;
      if (nextX >= 0 && nextX < width && nextY >= 0 && nextY < height && skeleton[nextY * width + nextX]) neighbors += 1;
    }
    if (neighbors >= 3) points.push({ x, y });
  }
  return points;
}

function decodePng(path: string): { rgba: Uint8ClampedArray; width: number; height: number } {
  const decoded = PNG.sync.read(readFileSync(path));
  return { rgba: new Uint8ClampedArray(decoded.data), width: decoded.width, height: decoded.height };
}

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

describe('Phase 2.1 supplied PNG regression pipeline', () => {
  it('runs the complete pipeline on every supplied PNG and records baseline evidence', () => {
    mkdirSync(artifactDirectory, { recursive: true });
    const report: Record<string, unknown> = {};
    let alphaFixtureObstacle: Uint8Array | null = null;

    for (const name of fixtureNames) {
      const started = performance.now();
      const expected = groundTruth.fixtures[name];
      const decoded = decodePng(resolve(fixtureDirectory, name));
      expect(decoded.width).toBe(expected.width);
      expect(decoded.height).toBe(expected.height);
      expect(decoded.rgba.length).toBe(expected.width * expected.height * 4);

      const mode = name === '06_white_background.png' ? 'white-background' : 'transparent';
      const obstacle = rgbaToObstacleMask(decoded.rgba, decoded.width, decoded.height, { mode });
      const referenceStarted = performance.now();
      const referenceObstacle = referenceRgbaToObstacleMask(decoded.rgba, decoded.width, decoded.height, mode);
      const reference = referenceLabelOpenRegions(referenceObstacle, decoded.width, decoded.height);
      const internalRegions = reference.regions.filter((region) => !region.isBackground);
      const referenceElapsedMs = performance.now() - referenceStarted;
      expect(obstacle).toEqual(referenceObstacle);
      if (name === '05_alpha_lineart.png') alphaFixtureObstacle = new Uint8Array(obstacle);
      if (name === '06_white_background.png') expect(obstacle).toEqual(alphaFixtureObstacle);
      const skeleton = skeletonize(obstacle, decoded.width, decoded.height);
      const candidates = detectGapCandidates(skeleton, obstacle, decoded.width, decoded.height, 96);
      const regions = labelOpenRegions(obstacle, decoded.width, decoded.height);
      const baseMaskResult = createBaseMask(obstacle, decoded.width, decoded.height);
      const firstInternal = regions.regions.find((region) => !region.isBackground);
      const fillResult = firstInternal
        ? createRegionFill(regions, firstInternal.id)
        : { mask: new Uint8Array(decoded.width * decoded.height), warnings: ['没有可填充内部区域。'] };
      const fillLayer = encodeColorLayer(fillResult.mask, decoded.width, decoded.height, [255, 0, 0, 160]);
      const virtualClosure = candidates[0]
        ? applyVirtualClosure(obstacle, decoded.width, decoded.height, candidates[0])
        : new Uint8Array(obstacle);
      const virtualRegions = candidates[0] ? labelOpenRegions(virtualClosure, decoded.width, decoded.height) : regions;
      const virtualInternalRegionCount = virtualRegions.regions.filter((region) => !region.isBackground).length;
      const backgroundMask = backgroundMaskFromRegions(regions);
      const endpoints = endpointPoints(skeleton, decoded.width, decoded.height);
      const junctions = junctionPoints(skeleton, decoded.width, decoded.height);
      const elapsedMs = performance.now() - started - referenceElapsedMs;
      const stats = {
        fixture: name,
        sourceSha256: sha256File(resolve(fixtureDirectory, name)),
        width: decoded.width,
        height: decoded.height,
        mode,
        obstaclePixels: countPixels(obstacle),
        foregroundRatio: countPixels(obstacle) / obstacle.length,
        skeletonPixels: countPixels(skeleton),
        endpointCount: countEndpoints(skeleton, decoded.width, decoded.height),
        endpointCoordinates: endpoints,
        junctionCount: junctions.length,
        candidateCount: candidates.length,
        candidateCoordinates: candidates.map((candidate) => ({ start: candidate.start, end: candidate.end, score: candidate.score, reasons: candidate.reasons, status: candidate.status })),
        regionCount: regions.regions.length,
        referenceRegionCount: reference.regions.length,
        internalRegionCount: internalRegions.length,
        referenceSeeds: internalRegions.map((region) => region.representative),
        regionCountError: expected.expectedInternalRegions === null ? null : internalRegions.length - expected.expectedInternalRegions,
        regionAreas: regions.regions.map((region) => ({ id: region.id, area: region.area, isBackground: region.isBackground })),
        backgroundArea: countPixels(backgroundMask, 255),
        selectedFillArea: countPixels(fillResult.mask, 255),
        baseMaskArea: countPixels(baseMaskResult.mask, 255),
        warnings: [...baseMaskResult.warnings, ...fillResult.warnings],
        elapsedMs,
        referenceElapsedMs,
        virtualClosureInternalRegionCount: virtualInternalRegionCount,
        closureSuccess: candidates.length > 0 && virtualInternalRegionCount > internalRegions.length,
        gapMetrics: { precision: null, recall: null, f1: null, note: '候选坐标和误报需要人工审阅。' },
        featureStatus: {
          decode: 'PASS',
          preprocess: 'PASS',
          skeleton: expected.manualReview.length > 0 ? 'MANUAL_PENDING' : 'PASS',
          gapDetection: candidates.length > 0 ? 'MANUAL_PENDING' : 'FAIL',
          virtualClosure: candidates.length > 0 ? 'MANUAL_PENDING' : 'NOT_APPLICABLE',
          regions: expected.expectedInternalRegions === null ? 'MANUAL_PENDING' : internalRegions.length === expected.expectedInternalRegions ? 'PASS' : 'FAIL',
          selectionAndFill: firstInternal ? 'MANUAL_PENDING' : 'FAIL',
          baseMask: baseMaskResult.warnings.length > 0 ? 'MANUAL_PENDING' : 'PASS'
        },
        status: expected.manualReview.length > 0 ? 'MANUAL_PENDING' : 'PASS'
      };
      writeDebugArtifacts(
        resolve(artifactDirectory, name.replace(/\.png$/i, '')),
        decoded.rgba,
        obstacle,
        virtualClosure,
        skeleton,
        candidates,
        endpoints,
        junctions,
        regions,
        backgroundMask,
        fillResult.mask,
        fillLayer,
        baseMaskResult.mask,
        decoded.width,
        decoded.height,
        stats
      );
      report[name] = stats;
    }

    writeFileSync(resolve(artifactDirectory, 'baseline.json'), JSON.stringify(report, null, 2));
    expect(Object.keys(report)).toEqual(fixtureNames);
    expect((report['01_gap_ladder.png'] as { candidateCount: number }).candidateCount).toBeGreaterThan(0);
    expect((report['03_internal_gaps_open_strokes.png'] as { candidateCount: number }).candidateCount).toBeGreaterThan(0);
    expect((report['02_closed_regions.png'] as { internalRegionCount: number }).internalRegionCount).toBe(6);
    expect((report['07_4k_stress.png'] as { internalRegionCount: number }).internalRegionCount).toBe(162);
    expect((report['08_offset_alignment.png'] as { internalRegionCount: number }).internalRegionCount).toBe(2);
  }, 60_000);
});
