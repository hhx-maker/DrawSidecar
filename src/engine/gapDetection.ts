export interface Point { x: number; y: number; }

export interface GapCandidate {
  id: string;
  start: Point;
  end: Point;
  path: Point[];
  score: number;
  reasons: string[];
  status: 'pending' | 'accepted' | 'rejected';
}

function skeletonNeighbors(skeleton: Uint8Array, width: number, height: number, point: Point): number {
  let count = 0;
  for (let y = point.y - 1; y <= point.y + 1; y += 1) for (let x = point.x - 1; x <= point.x + 1; x += 1) {
    if (x === point.x && y === point.y) continue;
    if (x >= 0 && x < width && y >= 0 && y < height && skeleton[y * width + x]) count += 1;
  }
  return count;
}

function linePath(start: Point, end: Point): Point[] {
  const points: Point[] = [];
  const steps = Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y));
  for (let step = 0; step <= steps; step += 1) {
    const ratio = steps === 0 ? 0 : step / steps;
    const point = { x: Math.round(start.x + (end.x - start.x) * ratio), y: Math.round(start.y + (end.y - start.y) * ratio) };
    if (!points.some((existing) => existing.x === point.x && existing.y === point.y)) points.push(point);
  }
  return points;
}

function candidateId(start: Point, end: Point): string {
  const first = `${start.x},${start.y}`;
  const second = `${end.x},${end.y}`;
  return first < second ? `${first}-${second}` : `${second}-${first}`;
}

function pathCrossesUnrelatedObstacle(
  path: Point[],
  start: Point,
  end: Point,
  skeleton: Uint8Array,
  obstacle: Uint8Array,
  width: number,
  endpointClearance: number
): boolean {
  return path.slice(1, -1).some((point) => {
    if (skeleton[point.y * width + point.x]) return false;
    if (obstacle[point.y * width + point.x] !== 1) return false;
    const startDistance = Math.hypot(point.x - start.x, point.y - start.y);
    const endDistance = Math.hypot(point.x - end.x, point.y - end.y);
    return startDistance > endpointClearance && endDistance > endpointClearance;
  });
}

function endpointNeighbor(skeleton: Uint8Array, width: number, height: number, point: Point): Point | null {
  for (let y = point.y - 1; y <= point.y + 1; y += 1) for (let x = point.x - 1; x <= point.x + 1; x += 1) {
    if (x === point.x && y === point.y) continue;
    if (x >= 0 && x < width && y >= 0 && y < height && skeleton[y * width + x]) return { x, y };
  }
  return null;
}

function directionCompatibility(start: Point, end: Point, startNeighbor: Point, endNeighbor: Point): number {
  const bridgeLength = Math.hypot(end.x - start.x, end.y - start.y);
  if (bridgeLength === 0) return 0;
  const bridgeX = (end.x - start.x) / bridgeLength;
  const bridgeY = (end.y - start.y) / bridgeLength;
  const startLength = Math.hypot(start.x - startNeighbor.x, start.y - startNeighbor.y);
  const endLength = Math.hypot(end.x - endNeighbor.x, end.y - endNeighbor.y);
  if (startLength === 0 || endLength === 0) return 0;
  const startTowardBridge = ((start.x - startNeighbor.x) * bridgeX + (start.y - startNeighbor.y) * bridgeY) / startLength;
  const endTowardBridge = ((end.x - endNeighbor.x) * -bridgeX + (end.y - endNeighbor.y) * -bridgeY) / endLength;
  return (startTowardBridge + endTowardBridge) / 2;
}

function endpointDirectionCompatibility(start: Point, end: Point, startNeighbor: Point): number {
  const bridgeLength = Math.hypot(end.x - start.x, end.y - start.y);
  const tangentLength = Math.hypot(start.x - startNeighbor.x, start.y - startNeighbor.y);
  if (bridgeLength === 0 || tangentLength === 0) return 0;
  return ((start.x - startNeighbor.x) * (end.x - start.x) + (start.y - startNeighbor.y) * (end.y - start.y)) / (tangentLength * bridgeLength);
}

function pathRunsThroughSkeleton(path: Point[], skeleton: Uint8Array, width: number): boolean {
  return path.slice(1, -1).some((point) => skeleton[point.y * width + point.x] === 1);
}

function countOpenComponents(obstacle: Uint8Array, width: number, height: number): number {
  const visited = new Uint8Array(obstacle.length);
  const queue = new Int32Array(obstacle.length);
  let components = 0;
  for (let index = 0; index < obstacle.length; index += 1) {
    if (obstacle[index] || visited[index]) continue;
    components += 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = index;
    visited[index] = 1;
    while (head < tail) {
      const current = queue[head++];
      const x = current % width;
      const y = Math.floor(current / width);
      const neighbors = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
      for (const [nextX, nextY] of neighbors) {
        if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) continue;
        const next = nextY * width + nextX;
        if (!obstacle[next] && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
    }
  }
  return components;
}

function createsNewOpenComponent(path: Point[], obstacle: Uint8Array, width: number, height: number, before: number): boolean {
  const closed = new Uint8Array(obstacle);
  for (const point of path) closed[point.y * width + point.x] = 1;
  return countOpenComponents(closed, width, height) > before;
}

export function detectGapCandidates(skeleton: Uint8Array, obstacle: Uint8Array, width: number, height: number, maxDistance = 24): GapCandidate[] {
  if (skeleton.length !== width * height || obstacle.length !== width * height) throw new Error('缺口检测输入尺寸不一致。');
  const endpoints: Point[] = [];
  const degrees = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const index = y * width + x;
    if (!skeleton[index]) continue;
    const point = { x, y };
    const degree = skeletonNeighbors(skeleton, width, height, point);
    degrees[index] = degree;
    if (degree === 1) endpoints.push(point);
  }
  const cellSize = Math.max(1, Math.floor(maxDistance));
  const grid = new Map<string, Point[]>();
  const bucket = (point: Point) => `${Math.floor(point.x / cellSize)},${Math.floor(point.y / cellSize)}`;
  for (const endpoint of endpoints) {
    const key = bucket(endpoint);
    const list = grid.get(key) ?? [];
    list.push(endpoint);
    grid.set(key, list);
  }
  const candidates: GapCandidate[] = [];
  const endpointClearance = Math.max(1, Math.min(4, Math.ceil(maxDistance * 0.05)));
  const openComponentsBefore = endpoints.length > 0 ? countOpenComponents(obstacle, width, height) : 0;
  for (const start of endpoints) {
    const cellX = Math.floor(start.x / cellSize);
    const cellY = Math.floor(start.y / cellSize);
    for (let gy = cellY - 1; gy <= cellY + 1; gy += 1) for (let gx = cellX - 1; gx <= cellX + 1; gx += 1) {
      for (const end of grid.get(`${gx},${gy}`) ?? []) {
        if (start.x === end.x && start.y === end.y) continue;
        const distance = Math.hypot(start.x - end.x, start.y - end.y);
        if (distance === 0 || distance > maxDistance) continue;
        const startNeighbor = endpointNeighbor(skeleton, width, height, start);
        const endNeighbor = endpointNeighbor(skeleton, width, height, end);
        if (!startNeighbor || !endNeighbor) continue;
        const directionScore = directionCompatibility(start, end, startNeighbor, endNeighbor);
        if (directionScore < 0.4) continue;
        const path = linePath(start, end);
        const crossesObstacle = pathCrossesUnrelatedObstacle(path, start, end, skeleton, obstacle, width, endpointClearance);
        if (crossesObstacle) continue;
        if (openComponentsBefore > 0 && !createsNewOpenComponent(path, obstacle, width, height, openComponentsBefore)) continue;
        const score = Math.max(0, 1 - distance / maxDistance) * 0.6 + directionScore * 0.4;
        const id = candidateId(start, end);
        if (candidates.some((candidate) => candidate.id === id)) continue;
        candidates.push({ id, start, end, path, score, reasons: [`端点距离 ${distance.toFixed(1)} px`, `端点方向一致性 ${directionScore.toFixed(2)}`, '连接路径未穿过无关障碍'], status: 'pending' });
      }
    }
  }

  const segmentGrid = new Map<string, Point[]>();
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const point = { x, y };
    if (!skeleton[y * width + x] || degrees[y * width + x] < 2) continue;
    const key = bucket(point);
    const list = segmentGrid.get(key) ?? [];
    list.push(point);
    segmentGrid.set(key, list);
  }
  for (const start of endpoints) {
    const startNeighbor = endpointNeighbor(skeleton, width, height, start);
    if (!startNeighbor) continue;
    const cellX = Math.floor(start.x / cellSize);
    const cellY = Math.floor(start.y / cellSize);
    const nearestByCell = new Map<string, { point: Point; distance: number }>();
    for (let gy = cellY - 1; gy <= cellY + 1; gy += 1) for (let gx = cellX - 1; gx <= cellX + 1; gx += 1) {
      const key = `${gx},${gy}`;
      for (const end of segmentGrid.get(key) ?? []) {
        const distance = Math.hypot(start.x - end.x, start.y - end.y);
        if (distance <= endpointClearance + 1 || distance > maxDistance) continue;
        const current = nearestByCell.get(key);
        if (!current || distance < current.distance) nearestByCell.set(key, { point: end, distance });
      }
    }
    for (const { point: end, distance } of nearestByCell.values()) {
      const directionScore = endpointDirectionCompatibility(start, end, startNeighbor);
      if (directionScore < 0.45) continue;
      const path = linePath(start, end);
      if (pathRunsThroughSkeleton(path, skeleton, width)) continue;
      if (pathCrossesUnrelatedObstacle(path, start, end, skeleton, obstacle, width, endpointClearance)) continue;
      if (openComponentsBefore > 0 && !createsNewOpenComponent(path, obstacle, width, height, openComponentsBefore)) continue;
      const id = candidateId(start, end);
      if (candidates.some((candidate) => candidate.id === id)) continue;
      const score = Math.max(0, 1 - distance / maxDistance) * 0.6 + directionScore * 0.4;
      candidates.push({ id, start, end, path, score, reasons: [`端点到线段距离 ${distance.toFixed(1)} px`, `端点方向一致性 ${directionScore.toFixed(2)}`, '连接路径未穿过已有骨架'], status: 'pending' });
    }
  }
  return candidates.sort((left, right) => right.score - left.score);
}
