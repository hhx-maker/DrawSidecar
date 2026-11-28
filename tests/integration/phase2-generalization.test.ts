import { describe, expect, it } from 'vitest';
import { labelOpenRegions } from '../../src/engine/connectedComponents';
import { detectGapCandidates } from '../../src/engine/gapDetection';
import { createRegionFill, encodeColorLayer } from '../../src/engine/smartFill';
import { applyVirtualClosure } from '../../src/engine/virtualClosure';

function translatedRectangle(width: number, height: number, left: number, top: number, right: number, bottom: number): Uint8Array {
  const obstacle = new Uint8Array(width * height);
  for (let x = left; x <= right; x += 1) {
    obstacle[top * width + x] = 1;
    obstacle[bottom * width + x] = 1;
  }
  for (let y = top; y <= bottom; y += 1) {
    obstacle[y * width + left] = 1;
    obstacle[y * width + right] = 1;
  }
  return obstacle;
}

function gappedRectangle(width: number, height: number, gapWidth: number): { obstacle: Uint8Array; skeleton: Uint8Array } {
  const left = 12;
  const right = 52;
  const top = 12;
  const bottom = 52;
  const gapStart = Math.floor((left + right - gapWidth) / 2);
  const gapEnd = gapStart + gapWidth - 1;
  const obstacle = translatedRectangle(width, height, left, top, right, bottom);
  const skeleton = new Uint8Array(width * height);
  for (let x = left; x <= right; x += 1) {
    if (x >= gapStart && x <= gapEnd) obstacle[top * width + x] = 0;
    else skeleton[top * width + x] = 1;
  }
  return { obstacle, skeleton };
}

describe('Phase 2.1 generated structural regression cases', () => {
  it('keeps translated and resized closed regions independent of canvas placement', () => {
    for (const [width, height, left, top, right, bottom] of [
      [64, 64, 6, 8, 30, 38],
      [96, 72, 31, 17, 84, 61],
      [128, 96, 11, 29, 112, 82]
    ]) {
      const obstacle = translatedRectangle(width, height, left, top, right, bottom);
      const regions = labelOpenRegions(obstacle, width, height);
      const interior = regions.regions.filter((region) => !region.isBackground);
      expect(interior).toHaveLength(1);
      const fill = createRegionFill(regions, interior[0].id);
      expect(fill.warnings).toEqual([]);
      const layer = encodeColorLayer(fill.mask, width, height, [20, 40, 60, 128]);
      expect(layer).toHaveLength(width * height * 4);
      expect(fill.mask[top * width + left]).toBe(0);
      expect(fill.mask[(top + 1) * width + left + 1]).toBe(255);
    }
  });

  it('detects and closes generated horizontal gaps across multiple widths', () => {
    for (const gapWidth of [2, 5, 9, 15]) {
      const { obstacle, skeleton } = gappedRectangle(64, 64, gapWidth);
      const candidates = detectGapCandidates(skeleton, obstacle, 64, 64, gapWidth + 12);
      expect(candidates.length).toBeGreaterThan(0);
      const closed = applyVirtualClosure(obstacle, 64, 64, candidates[0]);
      expect(closed).not.toBe(obstacle);
      expect(closed[(12 * 64) + 32]).toBe(1);
      expect(obstacle[(12 * 64) + 32]).toBe(gapWidth > 0 && 32 >= Math.floor((12 + 52 - gapWidth) / 2) && 32 < Math.floor((12 + 52 - gapWidth) / 2) + gapWidth ? 0 : 1);
    }
  });
});
