import { AxialCoord, CubeCoord, PixelCoord, HexId } from '../types/hex';
import { HEX_SIZE } from '../constants/gameConfig';

const SQRT3 = Math.sqrt(3);

// ----- Coordinate Conversions -----

export function axialToCube(hex: AxialCoord): CubeCoord {
  return {
    x: hex.q,
    y: -hex.q - hex.r,
    z: hex.r
  };
}

export function cubeToAxial(cube: CubeCoord): AxialCoord {
  return {
    q: cube.x,
    r: cube.z
  };
}

// Pointy-top hex to pixel
export function axialToPixel(hex: AxialCoord): PixelCoord {
  const x = HEX_SIZE * (SQRT3 * hex.q + (SQRT3 / 2) * hex.r);
  const y = HEX_SIZE * (3 / 2) * hex.r;
  return { x, y };
}

// Pixel to pointy-top hex (for click detection)
export function pixelToAxial(pixel: PixelCoord): AxialCoord {
  const q = ((SQRT3 / 3) * pixel.x - (1 / 3) * pixel.y) / HEX_SIZE;
  const r = ((2 / 3) * pixel.y) / HEX_SIZE;
  return hexRound({ q, r });
}

// Round floating-point axial coordinates to nearest hex
export function hexRound(hex: { q: number; r: number }): AxialCoord {
  const cube = axialToCube(hex as AxialCoord);

  let rx = Math.round(cube.x);
  let ry = Math.round(cube.y);
  let rz = Math.round(cube.z);

  const xDiff = Math.abs(rx - cube.x);
  const yDiff = Math.abs(ry - cube.y);
  const zDiff = Math.abs(rz - cube.z);

  // Enforce x + y + z = 0 constraint
  if (xDiff > yDiff && xDiff > zDiff) {
    rx = -ry - rz;
  } else if (yDiff > zDiff) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return cubeToAxial({ x: rx, y: ry, z: rz });
}

// ----- Distance & Neighbors -----

export function hexDistance(a: AxialCoord, b: AxialCoord): number {
  return (
    Math.abs(a.q - b.q) +
    Math.abs(a.q + a.r - b.q - b.r) +
    Math.abs(a.r - b.r)
  ) / 2;
}

// Direction vectors for pointy-top hexagons
const AXIAL_DIRECTIONS: AxialCoord[] = [
  { q: 1, r: 0 },   // East
  { q: 1, r: -1 },  // Northeast
  { q: 0, r: -1 },  // Northwest
  { q: -1, r: 0 },  // West
  { q: -1, r: 1 },  // Southwest
  { q: 0, r: 1 },   // Southeast
];

export function getNeighbors(hex: AxialCoord): AxialCoord[] {
  return AXIAL_DIRECTIONS.map(dir => ({
    q: hex.q + dir.q,
    r: hex.r + dir.r
  }));
}

export function getNeighbor(hex: AxialCoord, direction: number): AxialCoord {
  const dir = AXIAL_DIRECTIONS[direction % 6];
  return { q: hex.q + dir.q, r: hex.r + dir.r };
}

// ----- Utility Functions -----

export function coordToId(coord: AxialCoord): HexId {
  return `${coord.q},${coord.r}`;
}

export function idToCoord(id: HexId): AxialCoord {
  const [q, r] = id.split(',').map(Number);
  return { q, r };
}

export function coordsEqual(a: AxialCoord, b: AxialCoord): boolean {
  return a.q === b.q && a.r === b.r;
}

// ----- Range Functions -----

// Get all hexes within a certain range (for movement/attack highlighting)
export function getHexesInRange(center: AxialCoord, range: number): AxialCoord[] {
  const results: AxialCoord[] = [];
  for (let q = -range; q <= range; q++) {
    for (let r = Math.max(-range, -q - range); r <= Math.min(range, -q + range); r++) {
      results.push({ q: center.q + q, r: center.r + r });
    }
  }
  return results;
}

// Get hex dimensions for CSS
export function getHexDimensions() {
  const width = HEX_SIZE * SQRT3;
  const height = HEX_SIZE * 2;
  return { width, height };
}

// Calculate grid bounds for container sizing
export function calculateGridBounds(
  hexes: Map<HexId, unknown>,
  padding: number = 50
): { width: number; height: number } {
  let maxX = 0;
  let maxY = 0;

  for (const id of hexes.keys()) {
    const coord = idToCoord(id);
    const pixel = axialToPixel(coord);
    maxX = Math.max(maxX, pixel.x);
    maxY = Math.max(maxY, pixel.y);
  }

  const { width, height } = getHexDimensions();
  return {
    width: maxX + width + padding,
    height: maxY + height + padding
  };
}
