import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import type { GapCandidate } from '../../src/engine/gapDetection';
import type { RegionInfo, RegionMap } from '../../src/engine/connectedComponents';

function writePng(path: string, width: number, height: number, rgba: Uint8ClampedArray): void {
  const png = new PNG({ width, height });
  png.data = Buffer.from(rgba);
  writeFileSync(path, PNG.sync.write(png));
}

function grayLayer(values: Uint8Array, width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < values.length; index += 1) {
    const offset = index * 4;
    const intensity = values[index] === 0 ? 0 : 255;
    rgba[offset] = intensity;
    rgba[offset + 1] = intensity;
    rgba[offset + 2] = intensity;
    rgba[offset + 3] = 255;
  }
  return rgba;
}

function alphaLayer(rgbaInput: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const input = index * 4;
    const output = input;
    rgba[output] = rgbaInput[input + 3];
    rgba[output + 1] = rgbaInput[input + 3];
    rgba[output + 2] = rgbaInput[input + 3];
    rgba[output + 3] = 255;
  }
  return rgba;
}

function grayscaleLayer(rgbaInput: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const input = index * 4;
    const gray = Math.round(0.2126 * rgbaInput[input] + 0.7152 * rgbaInput[input + 1] + 0.0722 * rgbaInput[input + 2]);
    const output = input;
    rgba[output] = gray;
    rgba[output + 1] = gray;
    rgba[output + 2] = gray;
    rgba[output + 3] = 255;
  }
  return rgba;
}

function regionLayer(regionMap: RegionMap): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(regionMap.width * regionMap.height * 4);
  for (let index = 0; index < regionMap.labels.length; index += 1) {
    const id = regionMap.labels[index];
    if (!id) continue;
    const output = index * 4;
    const hue = (id * 47) % 255;
    rgba[output] = hue;
    rgba[output + 1] = (hue * 3) % 255;
    rgba[output + 2] = (hue * 7) % 255;
    rgba[output + 3] = 220;
  }
  return rgba;
}

function candidateLayer(
  width: number,
  height: number,
  candidates: GapCandidate[],
  endpoints: Array<{ x: number; y: number }>,
  junctions: Array<{ x: number; y: number }>
): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const set = (x: number, y: number, color: [number, number, number, number]) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const offset = (y * width + x) * 4;
    rgba[offset] = color[0];
    rgba[offset + 1] = color[1];
    rgba[offset + 2] = color[2];
    rgba[offset + 3] = color[3];
  };
  for (const candidate of candidates) {
    for (const point of candidate.path) set(point.x, point.y, [255, 120, 0, 255]);
    set(candidate.start.x, candidate.start.y, [255, 0, 0, 255]);
    set(candidate.end.x, candidate.end.y, [0, 0, 255, 255]);
  }
  for (const point of endpoints) set(point.x, point.y, [255, 0, 0, 255]);
  for (const point of junctions) set(point.x, point.y, [0, 255, 0, 255]);
  return rgba;
}

export function writeDebugArtifacts(
  directory: string,
  rgba: Uint8ClampedArray,
  obstacle: Uint8Array,
  virtualClosure: Uint8Array,
  skeleton: Uint8Array,
  candidates: GapCandidate[],
  endpoints: Array<{ x: number; y: number }>,
  junctions: Array<{ x: number; y: number }>,
  regionMap: RegionMap,
  backgroundMask: Uint8Array,
  selectedMask: Uint8Array,
  fillLayer: Uint8ClampedArray,
  baseMask: Uint8Array,
  width: number,
  height: number,
  stats: Record<string, unknown>
): void {
  mkdirSync(directory, { recursive: true });
  writePng(`${directory}/original.png`, width, height, rgba);
  writePng(`${directory}/alpha.png`, width, height, alphaLayer(rgba, width, height));
  writePng(`${directory}/grayscale.png`, width, height, grayscaleLayer(rgba, width, height));
  writePng(`${directory}/obstacle.png`, width, height, grayLayer(obstacle, width, height));
  writePng(`${directory}/virtual-closure.png`, width, height, grayLayer(virtualClosure, width, height));
  writePng(`${directory}/skeleton.png`, width, height, grayLayer(skeleton, width, height));
  writePng(`${directory}/gap-candidates.png`, width, height, candidateLayer(width, height, candidates, endpoints, junctions));
  writePng(`${directory}/region-map.png`, width, height, regionLayer(regionMap));
  writePng(`${directory}/background-mask.png`, width, height, grayLayer(backgroundMask, width, height));
  writePng(`${directory}/selected-mask.png`, width, height, grayLayer(selectedMask, width, height));
  writePng(`${directory}/fill-layer.png`, width, height, fillLayer);
  writePng(`${directory}/base-mask.png`, width, height, grayLayer(baseMask, width, height));
  writeFileSync(`${directory}/stats.json`, JSON.stringify({ ...stats, regions: regionMap.regions }, null, 2));
}

export function backgroundMaskFromRegions(regionMap: RegionMap): Uint8Array {
  const backgroundIds = new Set(regionMap.regions.filter((region: RegionInfo) => region.isBackground).map((region) => region.id));
  const mask = new Uint8Array(regionMap.labels.length);
  for (let index = 0; index < mask.length; index += 1) if (backgroundIds.has(regionMap.labels[index])) mask[index] = 255;
  return mask;
}
