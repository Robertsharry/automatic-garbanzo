import { GameState, GameAction } from '../../types/game';
import { Unit, UNIT_DEFINITIONS } from '../../types/units';
import { FactionId, AIPersonality, FACTION_DEFINITIONS } from '../../types/factions';
import { HexId, AxialCoord } from '../../types/hex';
import { coordToId, hexDistance } from '../../utils/hexMath';
import { getReachableHexes, getAttackableHexes } from '../systems/movement';

interface AIDecision {
  type: 'move' | 'attack' | 'endTurn';
  unitId?: string;
  targetPosition?: AxialCoord;
  targetUnitId?: string;
}

// Evaluate and return the next action for an AI-controlled faction
export function getNextAIAction(state: GameState): AIDecision {
  const factionId = state.currentFaction;
  const factionDef = FACTION_DEFINITIONS[factionId];
  const personality = factionDef.aiPersonality || 'aggressive';

  // Get all units for this faction that can still act
  const activeUnits = Array.from(state.units.values()).filter(
    (u) => u.owner === factionId && (!u.hasMoved || !u.hasAttacked)
  );

  if (activeUnits.length === 0) {
    return { type: 'endTurn' };
  }

  // Find the best action among all units
  let bestAction: AIDecision = { type: 'endTurn' };
  let bestScore = -Infinity;

  for (const unit of activeUnits) {
    // Check attack options first (prioritize attacking)
    if (!unit.hasAttacked) {
      const attackTargets = getAttackableHexes(unit, state.hexes, state.units);

      for (const targetHexId of attackTargets) {
        const targetUnit = getUnitAtHex(targetHexId, state.units);
        if (targetUnit) {
          const score = evaluateAttack(unit, targetUnit, personality);
          if (score > bestScore) {
            bestScore = score;
            bestAction = {
              type: 'attack',
              unitId: unit.id,
              targetUnitId: targetUnit.id,
            };
          }
        }
      }
    }

    // Check move options (only if no good attack found yet)
    if (!unit.hasMoved && bestScore < 50) {
      const reachable = getReachableHexes(unit, state.hexes, state.units);

      for (const hexId of reachable) {
        const coord = idToCoord(hexId);
        const score = evaluateMove(unit, coord, state, personality, factionId);

        if (score > bestScore) {
          bestScore = score;
          bestAction = {
            type: 'move',
            unitId: unit.id,
            targetPosition: coord,
          };
        }
      }
    }
  }

  return bestAction;
}

function evaluateAttack(attacker: Unit, target: Unit, personality: AIPersonality): number {
  let score = 50; // Base attack value

  const attackerDef = UNIT_DEFINITIONS[attacker.type];
  const targetDef = UNIT_DEFINITIONS[target.type];

  // Prioritize killing blows
  if (target.currentHealth <= attackerDef.attack + 2) {
    score += 100;
  }

  // Value based on target type
  score += targetDef.cost * 2;

  // Prioritize attacking damaged units
  const healthPercent = target.currentHealth / targetDef.maxHealth;
  score += (1 - healthPercent) * 30;

  // Personality modifiers
  if (personality === 'aggressive') {
    score *= 1.5;
  } else if (personality === 'defensive') {
    score *= 0.8;
  }

  return score;
}

function evaluateMove(
  unit: Unit,
  position: AxialCoord,
  state: GameState,
  personality: AIPersonality,
  factionId: FactionId
): number {
  let score = 10; // Base move value

  // Find nearest enemy
  let nearestEnemyDistance = Infinity;
  for (const otherUnit of state.units.values()) {
    if (otherUnit.owner !== factionId) {
      const distance = hexDistance(position, otherUnit.position);
      nearestEnemyDistance = Math.min(nearestEnemyDistance, distance);
    }
  }

  const unitDef = UNIT_DEFINITIONS[unit.type];

  if (personality === 'aggressive') {
    // Aggressive: get closer to enemies
    score += Math.max(0, 10 - nearestEnemyDistance) * 5;
    // Bonus for getting in attack range
    if (nearestEnemyDistance <= unitDef.range) {
      score += 30;
    }
  } else if (personality === 'defensive') {
    // Defensive: maintain distance
    if (nearestEnemyDistance < 2) {
      score -= 20; // Too close
    } else if (nearestEnemyDistance <= unitDef.range + 1) {
      score += 20; // Good defensive position
    }
  } else if (personality === 'expansionist') {
    // Expansionist: move toward unclaimed or enemy territory
    const hex = state.hexes.get(coordToId(position));
    if (hex && !hex.owner) {
      score += 25;
    } else if (hex && hex.owner !== factionId) {
      score += 15;
    }
    // Still want to approach enemies
    score += Math.max(0, 10 - nearestEnemyDistance) * 2;
  }

  // Terrain considerations
  const hex = state.hexes.get(coordToId(position));
  if (hex) {
    if (hex.terrain === 'hills' || hex.terrain === 'canyon' || hex.terrain === 'ruins') {
      score += 10; // Prefer defensive terrain
    }
  }

  return score;
}

function getUnitAtHex(hexId: HexId, units: Map<string, Unit>): Unit | null {
  for (const unit of units.values()) {
    if (coordToId(unit.position) === hexId) {
      return unit;
    }
  }
  return null;
}

function idToCoord(id: HexId): AxialCoord {
  const [q, r] = id.split(',').map(Number);
  return { q, r };
}
