import { AxialCoord } from './hex';
import { FactionId } from './factions';

export type UnitType = 'swordsman' | 'archer' | 'scout';

export interface UnitDefinition {
  type: UnitType;
  name: string;
  emoji: string;
  maxHealth: number;
  attack: number;
  range: number;      // 1 = melee, 2+ = ranged
  movement: number;   // Hex movement range
  cost: number;       // Salvage cost to recruit
  isRanged: boolean;
}

// Balanced for 2-3 hit kills
export const UNIT_DEFINITIONS: Record<UnitType, UnitDefinition> = {
  swordsman: {
    type: 'swordsman',
    name: 'Swordsman',
    emoji: '⚔️',
    maxHealth: 10,
    attack: 4,
    range: 1,
    movement: 2,
    cost: 10,
    isRanged: false
  },
  archer: {
    type: 'archer',
    name: 'Archer',
    emoji: '🏹',
    maxHealth: 7,
    attack: 3,
    range: 3,
    movement: 2,
    cost: 12,
    isRanged: true
  },
  scout: {
    type: 'scout',
    name: 'Scout',
    emoji: '👁️',
    maxHealth: 5,
    attack: 2,
    range: 1,
    movement: 4,
    cost: 6,
    isRanged: false
  }
};

// A unit instance on the map
export interface Unit {
  id: string;
  type: UnitType;
  owner: FactionId;
  position: AxialCoord;
  currentHealth: number;
  hasMoved: boolean;
  hasAttacked: boolean;
}
