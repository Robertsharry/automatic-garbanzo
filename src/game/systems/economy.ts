import { GameState } from '../../types/game';
import { FactionId } from '../../types/factions';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { STRONGHOLD_SALVAGE_BONUS } from '../../constants/gameConfig';

// Calculate salvage income for a faction based on owned territories
export function calculateIncome(state: GameState, factionId: FactionId): number {
  let income = 0;

  for (const hex of state.hexes.values()) {
    if (hex.owner === factionId) {
      const terrain = TERRAIN_DEFINITIONS[hex.terrain];
      income += terrain.salvagePerTurn;

      // Bonus for strongholds
      if (hex.isStronghold) {
        income += STRONGHOLD_SALVAGE_BONUS;
      }
    }
  }

  return income;
}

// Get all strongholds owned by a faction
export function getFactionStrongholds(state: GameState, factionId: FactionId) {
  const strongholds: Array<{ hexId: string; name: string; coord: { q: number; r: number } }> = [];

  for (const [hexId, hex] of state.hexes) {
    if (hex.isStronghold && hex.owner === factionId) {
      strongholds.push({
        hexId,
        name: hex.strongholdName || 'Stronghold',
        coord: hex.coord,
      });
    }
  }

  return strongholds;
}

// Check if a stronghold can recruit (no unit blocking it)
export function canRecruitAt(state: GameState, hexId: string): boolean {
  const hex = state.hexes.get(hexId as `${number},${number}`);
  if (!hex || !hex.isStronghold) return false;

  // Check if there's already a unit on this hex
  return hex.unitId === null;
}
