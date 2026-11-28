export interface ReferenceRegion {
  id: number;
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  representative: { x: number; y: number };
  isBackground: boolean;
}

export interface ReferenceRegionMap {
  labels: Int32Array;
  regions: ReferenceRegion[];
}

/**
 * Independent reference implementation used only for regression expectations.
 * It deliberately does not call the production connected-component engine.
 */
export function referenceLabelOpenRegions(obstacle: Uint8Array, width: number, height: number): ReferenceRegionMap {
  if (obstacle.length !== width * height) throw new Error('参考区域输入尺寸不一致。');
  const labels = new Int32Array(obstacle.length);
  const regions: ReferenceRegion[] = [];
  const queue: number[] = [];
  let nextId = 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (obstacle[start] || labels[start]) continue;
      queue.length = 0;
      queue.push(start);
      labels[start] = nextId;
      let head = 0;
      let area = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let representative = { x, y };
      while (head < queue.length) {
        const index = queue[head++];
        const currentX = index % width;
        const currentY = Math.floor(index / width);
        area += 1;
        representative = { x: currentX, y: currentY };
        minX = Math.min(minX, currentX);
        maxX = Math.max(maxX, currentX);
        minY = Math.min(minY, currentY);
        maxY = Math.max(maxY, currentY);
        const neighbors = [
          [currentX - 1, currentY],
          [currentX + 1, currentY],
          [currentX, currentY - 1],
          [currentX, currentY + 1]
        ];
        for (const [nextX, nextY] of neighbors) {
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
          const nextIndex = nextY * width + nextX;
          if (!obstacle[nextIndex] && !labels[nextIndex]) {
            labels[nextIndex] = nextId;
            queue.push(nextIndex);
          }
        }
      }
      regions.push({
        id: nextId,
        area,
        minX,
        minY,
        maxX,
        maxY,
        representative,
        isBackground: minX === 0 || minY === 0 || maxX === width - 1 || maxY === height - 1
      });
      nextId += 1;
    }
  }
  return { labels, regions };
}
