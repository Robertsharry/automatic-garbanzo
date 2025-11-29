import { GameState, RecruitmentOrder } from '../../types/game';
import { Unit } from '../../types/units';
import { Faction, FactionId, FACTION_DEFINITIONS } from '../../types/factions';
import { HexId } from '../../types/hex';
import { generateMap, STARTING_UNITS, getFactionStronghold } from '../map/mapData';
import { coordToId } from '../../utils/hexMath';
import { STARTING_SALVAGE, TURN_ORDER } from '../../constants/gameConfig';
import { UNIT_DEFINITIONS } from '../../types/units';

// Generate unique IDs for units
let unitIdCounter = 0;
function generateUnitId(): string {
  return `unit-${++unitIdCounter}`;
}

export function createInitialState(): GameState {
  const hexes = generateMap();
  const units = new Map<string, Unit>();
  const factions = new Map<FactionId, Faction>();

  // Initialize factions
  const factionIds: FactionId[] = ['remnants', 'freewayKings', 'coronadoHoldouts', 'fungalCult'];

  for (const factionId of factionIds) {
    // Create faction state
    factions.set(factionId, {
      id: factionId,
      salvage: STARTING_SALVAGE[factionId] || 20,
      territories: 0, // Will be calculated
      isDefeated: false,
    });

    // Get stronghold position
    const stronghold = getFactionStronghold(factionId);
    if (!stronghold) continue;

    // Create starting units
    const startingUnits = STARTING_UNITS[factionId] || [];

    for (const unitDef of startingUnits) {
      const position = {
        q: stronghold.coord.q + unitDef.relativePosition.q,
        r: stronghold.coord.r + unitDef.relativePosition.r,
      };

      // Make sure the position is valid
      const hexId = coordToId(position);
      const hex = hexes.get(hexId);
      if (!hex) continue;

      // Create unit
      const unitId = generateUnitId();
      const unitDefinition = UNIT_DEFINITIONS[unitDef.type];

      units.set(unitId, {
        id: unitId,
        type: unitDef.type,
        owner: factionId,
        position,
        currentHealth: unitDefinition.maxHealth,
        hasMoved: false,
        hasAttacked: false,
        kills: 0,
        isVeteran: false,
        persistUsed: false,
      });

      // Update hex to reference unit
      hexes.set(hexId, { ...hex, unitId });
    }
  }

  // Calculate initial territories
  for (const hex of hexes.values()) {
    if (hex.owner) {
      const faction = factions.get(hex.owner);
      if (faction) {
        factions.set(hex.owner, {
          ...faction,
          territories: faction.territories + 1,
        });
      }
    }
  }

  // Initialize empty recruitment queues
  const recruitmentQueues = new Map<FactionId, RecruitmentOrder[]>();
  for (const factionId of factionIds) {
    recruitmentQueues.set(factionId, []);
  }

  return {
    hexes,
    mapWidth: 15,
    mapHeight: 12,
    units,
    factions,
    currentTurn: 1,
    currentPhase: 'playerTurn',
    currentFaction: 'remnants',
    turnOrder: [...TURN_ORDER],
    selectedUnitId: null,
    highlightedHexes: new Set<HexId>(),
    attackableHexes: new Set<HexId>(),
    isGameOver: false,
    winner: null,
    lastCombatResult: null,
    lastRuinResult: null,
    recruitmentQueues,
    showRecruitmentPanel: false,
    selectedStrongholdHexId: null,
  };
}
