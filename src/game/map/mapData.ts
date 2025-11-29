import { HexTile, HexId, AxialCoord } from '../../types/hex';
import { TerrainType } from '../../types/terrain';
import { FactionId } from '../../types/factions';
import { coordToId } from '../../utils/hexMath';
import { MAP_WIDTH, MAP_HEIGHT } from '../../constants/gameConfig';

// Stronghold definitions with their starting owners
interface StrongholdDef {
  coord: AxialCoord;
  name: string;
  owner: FactionId | null;
}

export const STRONGHOLDS: StrongholdDef[] = [
  // Player stronghold
  { coord: { q: 2, r: 6 }, name: 'Balboa Park', owner: 'remnants' },

  // Enemy strongholds
  { coord: { q: 12, r: 2 }, name: 'Mission Valley', owner: 'freewayKings' },
  { coord: { q: 4, r: 10 }, name: 'Coronado Base', owner: 'coronadoHoldouts' },
  { coord: { q: 10, r: 8 }, name: 'Mission Trails', owner: 'fungalCult' },

  // Neutral strongholds (contestable)
  { coord: { q: 7, r: 1 }, name: 'UCSD', owner: null },
  { coord: { q: 5, r: 5 }, name: 'Petco Park', owner: null },
  { coord: { q: 11, r: 5 }, name: 'Mt. Soledad', owner: null },
];

// Ruins scattered across the map - explorable for rewards
export const RUIN_LOCATIONS: AxialCoord[] = [
  { q: 0, r: 3 },   // La Jolla caves
  { q: 3, r: 1 },   // Old mall
  { q: 6, r: 3 },   // Collapsed overpass
  { q: 9, r: 0 },   // Research lab
  { q: 13, r: 4 },  // Old bunker
  { q: 8, r: 6 },   // Abandoned gas station
  { q: 1, r: 9 },   // Shipwreck
  { q: 6, r: 8 },   // Old bridge
  { q: 12, r: 10 }, // Desert cache
  { q: 9, r: 11 },  // Border outpost
];

// San Diego themed terrain layout (15 wide x 12 tall)
// Designed for fun gameplay, not geographic accuracy
// West = coast, center = ruins/highway, east = hills/wasteland/canyon
const TERRAIN_MAP: TerrainType[][] = [
  // Row 0 (North) - UCSD area
  ['coast', 'coast', 'ruins', 'ruins', 'highway', 'wasteland', 'ruins', 'ruins', 'wasteland', 'hills', 'wasteland', 'wasteland', 'hills', 'wasteland', 'wasteland'],
  // Row 1 - La Jolla / University area
  ['coast', 'ruins', 'ruins', 'highway', 'ruins', 'ruins', 'highway', 'wasteland', 'wasteland', 'hills', 'hills', 'wasteland', 'hills', 'wasteland', 'hills'],
  // Row 2 - Mission Valley corridor
  ['coast', 'ruins', 'highway', 'highway', 'highway', 'highway', 'highway', 'highway', 'wasteland', 'wasteland', 'hills', 'wasteland', 'ruins', 'wasteland', 'wasteland'],
  // Row 3 - Old Town / Mission Hills
  ['coast', 'ruins', 'ruins', 'highway', 'ruins', 'wasteland', 'highway', 'wasteland', 'canyon', 'canyon', 'wasteland', 'hills', 'wasteland', 'wasteland', 'hills'],
  // Row 4 - Downtown approaches
  ['coast', 'coast', 'ruins', 'highway', 'ruins', 'ruins', 'highway', 'wasteland', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'hills', 'wasteland', 'wasteland'],
  // Row 5 - Downtown / Petco / Mt Soledad
  ['coast', 'coast', 'ruins', 'ruins', 'ruins', 'ruins', 'highway', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'hills', 'wasteland', 'wasteland', 'hills'],
  // Row 6 - Balboa Park / Gaslamp
  ['coast', 'coast', 'ruins', 'ruins', 'ruins', 'highway', 'wasteland', 'wasteland', 'canyon', 'canyon', 'wasteland', 'wasteland', 'hills', 'wasteland', 'wasteland'],
  // Row 7 - South Bay approaches
  ['coast', 'coast', 'ruins', 'highway', 'wasteland', 'highway', 'wasteland', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'hills', 'wasteland', 'wasteland', 'hills'],
  // Row 8 - Mission Trails area
  ['coast', 'coast', 'wasteland', 'highway', 'wasteland', 'wasteland', 'highway', 'wasteland', 'wasteland', 'canyon', 'canyon', 'wasteland', 'wasteland', 'hills', 'wasteland'],
  // Row 9 - Coronado bridge area
  ['coast', 'coast', 'coast', 'highway', 'wasteland', 'wasteland', 'highway', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'hills'],
  // Row 10 - Coronado
  ['coast', 'coast', 'coast', 'coast', 'coast', 'highway', 'wasteland', 'wasteland', 'wasteland', 'canyon', 'wasteland', 'wasteland', 'wasteland', 'wasteland', 'wasteland'],
  // Row 11 (South) - Imperial Beach / Border
  ['coast', 'coast', 'coast', 'coast', 'coast', 'coast', 'wasteland', 'wasteland', 'wasteland', 'wasteland', 'wasteland', 'wasteland', 'wasteland', 'hills', 'hills'],
];

// Starting units for each faction
export interface StartingUnit {
  type: 'swordsman' | 'archer' | 'scout';
  relativePosition: AxialCoord; // Relative to stronghold
}

export const STARTING_UNITS: Record<FactionId, StartingUnit[]> = {
  remnants: [
    { type: 'swordsman', relativePosition: { q: 0, r: 0 } },
    { type: 'swordsman', relativePosition: { q: 1, r: 0 } },
    { type: 'archer', relativePosition: { q: 0, r: 1 } },
    { type: 'scout', relativePosition: { q: 1, r: -1 } },
  ],
  freewayKings: [
    { type: 'scout', relativePosition: { q: 0, r: 0 } },
    { type: 'scout', relativePosition: { q: -1, r: 0 } },
    { type: 'scout', relativePosition: { q: 0, r: 1 } },
    { type: 'archer', relativePosition: { q: 1, r: 0 } },
    { type: 'archer', relativePosition: { q: -1, r: 1 } },
  ],
  coronadoHoldouts: [
    { type: 'swordsman', relativePosition: { q: 0, r: 0 } },
    { type: 'swordsman', relativePosition: { q: 1, r: 0 } },
    { type: 'swordsman', relativePosition: { q: 0, r: -1 } },
    { type: 'archer', relativePosition: { q: -1, r: 0 } },
  ],
  fungalCult: [
    { type: 'swordsman', relativePosition: { q: 0, r: 0 } },
    { type: 'swordsman', relativePosition: { q: 1, r: 0 } },
    { type: 'swordsman', relativePosition: { q: -1, r: 0 } },
    { type: 'swordsman', relativePosition: { q: 0, r: 1 } },
  ],
};

// Generate the hex map
export function generateMap(): Map<HexId, HexTile> {
  const hexes = new Map<HexId, HexTile>();

  // Create all hex tiles based on terrain map
  for (let r = 0; r < MAP_HEIGHT; r++) {
    for (let q = 0; q < MAP_WIDTH; q++) {
      const coord: AxialCoord = { q, r };
      const id = coordToId(coord);

      // Get terrain from map (default to wasteland if out of bounds)
      const terrain = TERRAIN_MAP[r]?.[q] ?? 'wasteland';

      // Check if this is a stronghold
      const stronghold = STRONGHOLDS.find(
        s => s.coord.q === q && s.coord.r === r
      );

      // Check if this is a ruin location
      const hasRuin = RUIN_LOCATIONS.some(
        loc => loc.q === q && loc.r === r
      );

      hexes.set(id, {
        coord,
        terrain,
        owner: stronghold?.owner ?? null,
        isStronghold: !!stronghold,
        strongholdName: stronghold?.name,
        unitId: null,
        hasRuin: hasRuin && !stronghold, // Don't put ruins on strongholds
        ruinExplored: false,
      });
    }
  }

  // Set initial territory around strongholds (1 hex radius)
  for (const stronghold of STRONGHOLDS) {
    if (stronghold.owner) {
      setTerritoryAround(hexes, stronghold.coord, stronghold.owner, 1);
    }
  }

  return hexes;
}

// Helper to set territory ownership around a point
function setTerritoryAround(
  hexes: Map<HexId, HexTile>,
  center: AxialCoord,
  owner: FactionId,
  radius: number
): void {
  for (let dq = -radius; dq <= radius; dq++) {
    for (let dr = Math.max(-radius, -dq - radius); dr <= Math.min(radius, -dq + radius); dr++) {
      const coord = { q: center.q + dq, r: center.r + dr };
      const id = coordToId(coord);
      const hex = hexes.get(id);
      if (hex && !hex.owner) {
        hexes.set(id, { ...hex, owner });
      }
    }
  }
}

// Get the stronghold for a faction
export function getFactionStronghold(factionId: FactionId): StrongholdDef | undefined {
  return STRONGHOLDS.find(s => s.owner === factionId);
}

// Count territories owned by each faction
export function countTerritories(hexes: Map<HexId, HexTile>): Record<FactionId | 'neutral', number> {
  const counts: Record<string, number> = {
    remnants: 0,
    freewayKings: 0,
    coronadoHoldouts: 0,
    fungalCult: 0,
    neutral: 0,
  };

  for (const hex of hexes.values()) {
    if (hex.owner) {
      counts[hex.owner]++;
    } else {
      counts.neutral++;
    }
  }

  return counts as Record<FactionId | 'neutral', number>;
}
