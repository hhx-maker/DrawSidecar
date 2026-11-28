export type ReferenceLineMode = 'transparent' | 'white-background';

/**
 * Independent reference conversion used for fixture expectations.
 * It intentionally has no import from the production preprocessing module.
 */
export function referenceRgbaToObstacleMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  mode: ReferenceLineMode,
  alphaThreshold = 16,
  luminanceThreshold = 245
): Uint8Array {
  if (rgba.length !== width * height * 4) throw new Error('参考 RGBA 输入尺寸不一致。');
  const mask = new Uint8Array(width * height);
  for (let index = 0; index < mask.length; index += 1) {
    const offset = index * 4;
    if (rgba[offset + 3] < alphaThreshold) continue;
    if (mode === 'transparent') {
      mask[index] = 1;
      continue;
    }
    const luminance = 0.2126 * rgba[offset] + 0.7152 * rgba[offset + 1] + 0.0722 * rgba[offset + 2];
    if (luminance < luminanceThreshold) mask[index] = 1;
  }
  return mask;
}
