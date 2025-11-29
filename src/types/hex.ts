// Axial coordinates (q, r) - the standard for hex grids
export interface AxialCoord {
  q: number;
  r: number;
}

// Cube coordinates for algorithms (x + y + z = 0)
export interface CubeCoord {
  x: number;
  y: number;
  z: number;
}

// Pixel position for rendering
export interface PixelCoord {
  x: number;
  y: number;
}

// Hex identifier string "q,r"
export type HexId = `${number},${number}`;

// Ruin reward types
export type RuinReward = 'salvage' | 'heal' | 'veteran' | 'reveal';

// A single hex tile on the map
export interface HexTile {
  coord: AxialCoord;
  terrain: TerrainType;
  owner: FactionId | null;
  isStronghold: boolean;
  strongholdName?: string;
  unitId: string | null;
  // Ruins - explorable for rewards
  hasRuin: boolean;
  ruinExplored: boolean;
}

// Import types we reference
import { TerrainType } from './terrain';
import { FactionId } from './factions';
