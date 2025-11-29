export type TerrainType =
  | 'ruins'
  | 'highway'
  | 'hills'
  | 'wasteland'
  | 'coast'
  | 'canyon';

export interface TerrainDefinition {
  type: TerrainType;
  name: string;
  emoji: string;
  swordModifier: number;    // Bonus/penalty for melee attacks
  archeryModifier: number;  // Bonus/penalty for ranged attacks
  defenseBonus: number;     // Damage reduction when defending here
  salvagePerTurn: number;   // Income when owned
  movementCost: number;     // 1 = normal, 2 = difficult terrain
  cssClass: string;
}

export const TERRAIN_DEFINITIONS: Record<TerrainType, TerrainDefinition> = {
  ruins: {
    type: 'ruins',
    name: 'Ruins',
    emoji: '🏚️',
    swordModifier: 2,
    archeryModifier: -1,
    defenseBonus: 1,
    salvagePerTurn: 3,
    movementCost: 1,
    cssClass: 'terrain-ruins'
  },
  highway: {
    type: 'highway',
    name: 'Highway',
    emoji: '🛣️',
    swordModifier: -1,
    archeryModifier: 2,
    defenseBonus: 0,
    salvagePerTurn: 1,
    movementCost: 1, // Fast travel
    cssClass: 'terrain-highway'
  },
  hills: {
    type: 'hills',
    name: 'Hills',
    emoji: '⛰️',
    swordModifier: 0,
    archeryModifier: 3,
    defenseBonus: 2,
    salvagePerTurn: 1,
    movementCost: 2,
    cssClass: 'terrain-hills'
  },
  wasteland: {
    type: 'wasteland',
    name: 'Wasteland',
    emoji: '🏜️',
    swordModifier: 0,
    archeryModifier: 0,
    defenseBonus: 0,
    salvagePerTurn: 2,
    movementCost: 1,
    cssClass: 'terrain-wasteland'
  },
  coast: {
    type: 'coast',
    name: 'Coast',
    emoji: '🏖️',
    swordModifier: 0,
    archeryModifier: 0,
    defenseBonus: 1,
    salvagePerTurn: 2,
    movementCost: 1,
    cssClass: 'terrain-coast'
  },
  canyon: {
    type: 'canyon',
    name: 'Canyon',
    emoji: '🏞️',
    swordModifier: 0,
    archeryModifier: -1,
    defenseBonus: 2,
    salvagePerTurn: 2,
    movementCost: 2,
    cssClass: 'terrain-canyon'
  }
};
