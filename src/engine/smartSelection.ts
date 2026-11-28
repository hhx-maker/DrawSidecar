import type { RegionMap } from './connectedComponents';

export function selectRegions(regionMap: RegionMap, selectedIds: number[], invert = false, includeBackground = false): Uint8Array {
  const selected = new Set(selectedIds);
  const regionsById = new Map(regionMap.regions.map((region) => [region.id, region]));
  const output = new Uint8Array(regionMap.width * regionMap.height);
  for (let index = 0; index < regionMap.labels.length; index += 1) {
    const id = regionMap.labels[index];
    const region = regionsById.get(id);
    if (!region || (region.isBackground && !includeBackground)) continue;
    const active = invert ? !selected.has(id) : selected.has(id);
    if (active) output[index] = 255;
  }
  return output;
}
