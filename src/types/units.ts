import { AxialCoord } from './hex';
import { FactionId } from './factions';

export type UnitType = 'swordsman' | 'archer' | 'scout';

// Unit special abilities
export type UnitSkill =
  | 'dash'      // Can attack after moving
  | 'escape'    // Can move after attacking
  | 'fortify'   // +50% defense in friendly territory
  | 'persist';  // Survive lethal damage with 1 HP (once per game)

export interface UnitDefinition {
  type: UnitType;
  name: string;
  emoji: string;
  maxHealth: number;
  attack: number;
  defense: number;    // Base defense for retaliation
  range: number;      // 1 = melee, 2+ = ranged
  movement: number;   // Hex movement range
  cost: number;       // Salvage cost to recruit
  isRanged: boolean;
  skills: UnitSkill[];
}

// Kills required for veteran promotion
export const VETERAN_KILL_THRESHOLD = 3;
export const VETERAN_HP_BONUS = 5;

// Balanced for 2-3 hit kills
export const UNIT_DEFINITIONS: Record<UnitType, UnitDefinition> = {
  swordsman: {
    type: 'swordsman',
    name: 'Swordsman',
    emoji: '⚔️',
    maxHealth: 10,
    attack: 4,
    defense: 3,
    range: 1,
    movement: 2,
    cost: 10,
    isRanged: false,
    skills: ['fortify']
  },
  archer: {
    type: 'archer',
    name: 'Archer',
    emoji: '🏹',
    maxHealth: 7,
    attack: 3,
    defense: 1,
    range: 3,
    movement: 2,
    cost: 12,
    isRanged: true,
    skills: ['escape']  // Can move after attacking
  },
  scout: {
    type: 'scout',
    name: 'Scout',
    emoji: '🥾',
    maxHealth: 5,
    attack: 2,
    defense: 1,
    range: 1,
    movement: 4,
    cost: 6,
    isRanged: false,
    skills: ['dash']  // Can attack after moving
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
  // Veteran system
  kills: number;
  isVeteran: boolean;
  // Persist skill tracking
  persistUsed: boolean;
}
