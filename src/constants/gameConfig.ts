// Map dimensions
export const MAP_WIDTH = 15;
export const MAP_HEIGHT = 12;

// Hex rendering
export const HEX_SIZE = 40; // Radius in pixels

// Victory conditions
export const TERRITORY_VICTORY_PERCENT = 75;

// Starting resources
export const STARTING_SALVAGE: Record<string, number> = {
  remnants: 20,
  freewayKings: 25,
  coronadoHoldouts: 20,
  fungalCult: 15
};

// Stronghold bonus income
export const STRONGHOLD_SALVAGE_BONUS = 4;

// Combat balance
export const MIN_DAMAGE = 1;
export const DAMAGE_VARIANCE = 0.1; // +/- 10%

// AI timing (ms)
export const AI_TURN_DELAY = 500;
export const AI_ACTION_DELAY = 300;

// Turn order
export const TURN_ORDER = [
  'remnants',
  'freewayKings',
  'coronadoHoldouts',
  'fungalCult'
] as const;
