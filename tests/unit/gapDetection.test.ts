import { describe, expect, it } from 'vitest';
import { detectGapCandidates } from '../../src/engine/gapDetection';

describe('detectGapCandidates', () => {
  it('finds a short gap between two line endpoints', () => {
    const skeleton = new Uint8Array(49);
    const obstacle = new Uint8Array(49);
    for (let x = 1; x <= 2; x += 1) skeleton[1 * 7 + x] = 1;
    for (let x = 4; x <= 5; x += 1) skeleton[1 * 7 + x] = 1;
    for (let y = 1; y <= 5; y += 1) {
      obstacle[y * 7 + 1] = 1;
      obstacle[y * 7 + 5] = 1;
    }
    for (let x = 1; x <= 5; x += 1) obstacle[5 * 7 + x] = 1;
    obstacle[1 * 7 + 1] = 1;
    obstacle[1 * 7 + 2] = 1;
    obstacle[1 * 7 + 4] = 1;
    obstacle[1 * 7 + 5] = 1;
    const candidates = detectGapCandidates(skeleton, obstacle, 7, 7, 4);
    expect(candidates.some((candidate) => candidate.start.y === 1 && candidate.end.y === 1)).toBe(true);
  });

  it('finds an endpoint-to-segment gap without pairing unrelated open strokes', () => {
    const skeleton = new Uint8Array(49);
    const obstacle = new Uint8Array(49);
    for (let x = 1; x <= 3; x += 1) skeleton[1 * 7 + x] = 1;
    for (let y = 1; y <= 5; y += 1) {
      skeleton[y * 7 + 1] = 1;
      skeleton[y * 7 + 5] = 1;
      obstacle[y * 7 + 1] = 1;
      obstacle[y * 7 + 5] = 1;
    }
    for (let x = 1; x <= 5; x += 1) {
      skeleton[5 * 7 + x] = 1;
      obstacle[5 * 7 + x] = 1;
    }
    for (let x = 1; x <= 3; x += 1) obstacle[1 * 7 + x] = 1;
    const candidates = detectGapCandidates(skeleton, obstacle, 7, 7, 4);
    expect(candidates.some((candidate) => candidate.reasons.some((reason) => reason.startsWith('端点到线段')))).toBe(true);
  });
});
