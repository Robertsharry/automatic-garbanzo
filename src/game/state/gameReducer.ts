import { GameState, GameAction, CombatResult, RecruitmentOrder, RuinResult } from '../../types/game';
import { HexId } from '../../types/hex';
import { Unit, UNIT_DEFINITIONS, VETERAN_KILL_THRESHOLD, VETERAN_HP_BONUS } from '../../types/units';
import { FactionId } from '../../types/factions';
import { coordToId, getNeighbors } from '../../utils/hexMath';
import { getReachableHexes, getAttackableHexes, getUnitAtHex } from '../systems/movement';
import { resolveCombat, getMaxHealth } from '../systems/combat';
import { calculateIncome } from '../systems/economy';
import { createInitialState } from './initialState';
import { TERRITORY_VICTORY_PERCENT } from '../../constants/gameConfig';

// Ruin salvage reward range
const RUIN_SALVAGE_MIN = 5;
const RUIN_SALVAGE_MAX = 15;

// Generate unique IDs for units
let unitIdCounter = 1000;
function generateUnitId(): string {
  return `unit-${++unitIdCounter}`;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SELECT_UNIT': {
      const unit = state.units.get(action.unitId);
      if (!unit) return state;

      // Can only select own units during player turn
      if (state.currentPhase !== 'playerTurn') return state;
      if (unit.owner !== state.currentFaction) return state;

      // Calculate reachable and attackable hexes
      const highlightedHexes = unit.hasMoved
        ? new Set<HexId>()
        : getReachableHexes(unit, state.hexes, state.units);

      const attackableHexes = unit.hasAttacked
        ? new Set<HexId>()
        : getAttackableHexes(unit, state.hexes, state.units);

      return {
        ...state,
        selectedUnitId: action.unitId,
        highlightedHexes,
        attackableHexes,
      };
    }

    case 'DESELECT_UNIT': {
      return {
        ...state,
        selectedUnitId: null,
        highlightedHexes: new Set(),
        attackableHexes: new Set(),
      };
    }

    case 'MOVE_UNIT': {
      const unit = state.units.get(action.unitId);
      if (!unit) return state;
      if (unit.hasMoved) return state;

      const targetHexId = coordToId(action.to);

      // Verify the move is valid
      if (!state.highlightedHexes.has(targetHexId)) return state;

      const unitDef = UNIT_DEFINITIONS[unit.type];
      const hasDash = unitDef.skills.includes('dash');

      // Update unit position
      const newUnits = new Map(state.units);
      newUnits.set(action.unitId, {
        ...unit,
        position: action.to,
        hasMoved: true,
        // Dash skill: can still attack after moving
        hasAttacked: hasDash ? unit.hasAttacked : unit.hasAttacked,
      });

      // Update hex references
      const newHexes = new Map(state.hexes);

      // Clear old hex
      const oldHexId = coordToId(unit.position);
      const oldHex = newHexes.get(oldHexId);
      if (oldHex) {
        newHexes.set(oldHexId, { ...oldHex, unitId: null });
      }

      // Set new hex and capture territory
      const newHex = newHexes.get(targetHexId);
      let ruinResult: RuinResult | null = null;
      const newFactions = new Map(state.factions);

      if (newHex) {
        // Capture territory for the unit's owner
        const updatedHex = {
          ...newHex,
          unitId: action.unitId,
          owner: unit.owner,
        };

        // Check for unexplored ruin
        if (newHex.hasRuin && !newHex.ruinExplored) {
          updatedHex.ruinExplored = true;

          // Random reward
          const roll = Math.random();
          if (roll < 0.6) {
            // Salvage reward (60%)
            const amount = Math.floor(Math.random() * (RUIN_SALVAGE_MAX - RUIN_SALVAGE_MIN + 1)) + RUIN_SALVAGE_MIN;
            ruinResult = { hexId: targetHexId, reward: 'salvage', amount };

            // Add salvage to faction
            const faction = newFactions.get(unit.owner);
            if (faction) {
              newFactions.set(unit.owner, { ...faction, salvage: faction.salvage + amount });
            }
          } else if (roll < 0.85) {
            // Heal reward (25%)
            ruinResult = { hexId: targetHexId, reward: 'heal' };
            const maxHp = getMaxHealth(unit);
            const healedUnit = newUnits.get(action.unitId)!;
            newUnits.set(action.unitId, {
              ...healedUnit,
              currentHealth: maxHp,
            });
          } else {
            // Instant veteran (15%)
            ruinResult = { hexId: targetHexId, reward: 'veteran' };
            const upgradedUnit = newUnits.get(action.unitId)!;
            if (!upgradedUnit.isVeteran) {
              newUnits.set(action.unitId, {
                ...upgradedUnit,
                isVeteran: true,
                currentHealth: upgradedUnit.currentHealth + VETERAN_HP_BONUS,
              });
            }
          }
        }

        newHexes.set(targetHexId, updatedHex);
      }

      // Recalculate attackable hexes from new position
      const movedUnit = newUnits.get(action.unitId)!;
      const attackableHexes = movedUnit.hasAttacked
        ? new Set<HexId>()
        : getAttackableHexes(movedUnit, newHexes, newUnits);

      return {
        ...state,
        units: newUnits,
        hexes: newHexes,
        factions: newFactions,
        highlightedHexes: new Set(), // Clear movement highlights
        attackableHexes,
        lastRuinResult: ruinResult,
      };
    }

    case 'ATTACK_UNIT': {
      const attacker = state.units.get(action.attackerId);
      const defender = state.units.get(action.defenderId);
      if (!attacker || !defender) return state;
      if (attacker.hasAttacked) return state;

      const attackerHexId = coordToId(attacker.position);
      const defenderHexId = coordToId(defender.position);
      const attackerHex = state.hexes.get(attackerHexId);
      const defenderHex = state.hexes.get(defenderHexId);

      if (!attackerHex || !defenderHex) return state;

      // Resolve combat with retaliation
      const combat = resolveCombat(attacker, defender, attackerHex, defenderHex);

      const newUnits = new Map(state.units);
      const newHexes = new Map(state.hexes);

      const attackerDef = UNIT_DEFINITIONS[attacker.type];
      const hasEscape = attackerDef.skills.includes('escape');

      // Track if attacker gets promoted
      let attackerPromoted = false;

      // Update attacker
      let updatedAttacker = {
        ...attacker,
        hasAttacked: true,
        // Escape skill: can still move after attacking
        hasMoved: hasEscape ? attacker.hasMoved : true,
      };

      // Apply retaliation damage to attacker
      if (combat.defenderDamage > 0) {
        updatedAttacker.currentHealth = attacker.currentHealth - combat.defenderDamage;
      }

      // Check if attacker got a kill - update kills and check for veteran
      if (combat.attackerKilledDefender && !attacker.isVeteran) {
        const newKills = attacker.kills + 1;
        updatedAttacker.kills = newKills;

        if (newKills >= VETERAN_KILL_THRESHOLD) {
          updatedAttacker.isVeteran = true;
          updatedAttacker.currentHealth = updatedAttacker.currentHealth + VETERAN_HP_BONUS;
          attackerPromoted = true;
        }
      }

      // Handle attacker destruction from retaliation
      if (combat.attackerDestroyed) {
        newUnits.delete(action.attackerId);
        newHexes.set(attackerHexId, { ...attackerHex, unitId: null });
      } else {
        newUnits.set(action.attackerId, updatedAttacker);
      }

      // Handle defender
      if (combat.defenderDestroyed) {
        newUnits.delete(action.defenderId);
        newHexes.set(defenderHexId, { ...defenderHex, unitId: null });
      } else {
        newUnits.set(action.defenderId, {
          ...defender,
          currentHealth: defender.currentHealth - combat.attackerDamage,
        });
      }

      // Combat result for UI feedback
      const combatResult: CombatResult = {
        attackerId: action.attackerId,
        defenderId: action.defenderId,
        attackerDamage: combat.attackerDamage,
        defenderDamage: combat.defenderDamage,
        defenderDestroyed: combat.defenderDestroyed,
        attackerDestroyed: combat.attackerDestroyed,
        attackerPosition: attacker.position,
        defenderPosition: defender.position,
        attackerGotKill: combat.attackerKilledDefender,
        attackerPromoted,
      };

      // Recalculate movement if attacker has escape and survived
      let highlightedHexes = new Set<HexId>();
      if (hasEscape && !combat.attackerDestroyed && !updatedAttacker.hasMoved) {
        highlightedHexes = getReachableHexes(updatedAttacker, newHexes, newUnits);
      }

      return {
        ...state,
        units: newUnits,
        hexes: newHexes,
        selectedUnitId: combat.attackerDestroyed ? null : (hasEscape ? action.attackerId : null),
        highlightedHexes,
        attackableHexes: new Set(),
        lastCombatResult: combatResult,
      };
    }

    case 'END_TURN': {
      // Reset all player units for next turn
      const newUnits = new Map(state.units);

      for (const [id, unit] of newUnits) {
        if (unit.owner === state.currentFaction) {
          newUnits.set(id, {
            ...unit,
            hasMoved: false,
            hasAttacked: false,
          });
        }
      }

      // Move to next faction
      const currentIndex = state.turnOrder.indexOf(state.currentFaction);
      const nextIndex = (currentIndex + 1) % state.turnOrder.length;
      const nextFaction = state.turnOrder[nextIndex];

      // If we've cycled back to the player, increment turn
      const newTurn = nextFaction === 'remnants' ? state.currentTurn + 1 : state.currentTurn;
      const newPhase = nextFaction === 'remnants' ? 'playerTurn' : 'enemyTurn';

      return {
        ...state,
        units: newUnits,
        currentFaction: nextFaction,
        currentTurn: newTurn,
        currentPhase: newPhase,
        selectedUnitId: null,
        highlightedHexes: new Set(),
        attackableHexes: new Set(),
      };
    }

    case 'NEXT_FACTION': {
      // Reset current faction's units
      const newUnits = new Map(state.units);

      for (const [id, unit] of newUnits) {
        if (unit.owner === state.currentFaction) {
          newUnits.set(id, {
            ...unit,
            hasMoved: false,
            hasAttacked: false,
          });
        }
      }

      // Move to next faction
      const currentIndex = state.turnOrder.indexOf(state.currentFaction);
      const nextIndex = (currentIndex + 1) % state.turnOrder.length;
      const nextFaction = state.turnOrder[nextIndex];

      // If we've cycled back to the player, increment turn
      const newTurn = nextFaction === 'remnants' ? state.currentTurn + 1 : state.currentTurn;
      const newPhase = nextFaction === 'remnants' ? 'playerTurn' : 'enemyTurn';

      return {
        ...state,
        units: newUnits,
        currentFaction: nextFaction,
        currentTurn: newTurn,
        currentPhase: newPhase,
      };
    }

    case 'AI_MOVE': {
      const unit = state.units.get(action.unitId);
      if (!unit) return state;

      const targetHexId = coordToId(action.to);

      // Update unit position
      const newUnits = new Map(state.units);
      newUnits.set(action.unitId, {
        ...unit,
        position: action.to,
        hasMoved: true,
      });

      // Update hex references
      const newHexes = new Map(state.hexes);
      const newFactions = new Map(state.factions);

      const oldHexId = coordToId(unit.position);
      const oldHex = newHexes.get(oldHexId);
      if (oldHex) {
        newHexes.set(oldHexId, { ...oldHex, unitId: null });
      }

      const newHex = newHexes.get(targetHexId);
      if (newHex) {
        // AI also captures territory and explores ruins
        const updatedHex = {
          ...newHex,
          unitId: action.unitId,
          owner: unit.owner,
        };

        // AI explores ruins too
        if (newHex.hasRuin && !newHex.ruinExplored) {
          updatedHex.ruinExplored = true;
          // AI gets salvage reward (simplified - always salvage)
          const amount = Math.floor(Math.random() * (RUIN_SALVAGE_MAX - RUIN_SALVAGE_MIN + 1)) + RUIN_SALVAGE_MIN;
          const faction = newFactions.get(unit.owner);
          if (faction) {
            newFactions.set(unit.owner, { ...faction, salvage: faction.salvage + amount });
          }
        }

        newHexes.set(targetHexId, updatedHex);
      }

      return {
        ...state,
        units: newUnits,
        hexes: newHexes,
        factions: newFactions,
      };
    }

    case 'AI_ATTACK': {
      const attacker = state.units.get(action.attackerId);
      const defender = state.units.get(action.defenderId);
      if (!attacker || !defender) return state;

      const attackerHexId = coordToId(attacker.position);
      const defenderHexId = coordToId(defender.position);
      const attackerHex = state.hexes.get(attackerHexId);
      const defenderHex = state.hexes.get(defenderHexId);

      if (!attackerHex || !defenderHex) return state;

      // AI also uses new combat system with retaliation
      const combat = resolveCombat(attacker, defender, attackerHex, defenderHex);

      const newUnits = new Map(state.units);
      const newHexes = new Map(state.hexes);

      // Update attacker
      let updatedAttacker = {
        ...attacker,
        hasAttacked: true,
        hasMoved: true,
      };

      // Apply retaliation damage
      if (combat.defenderDamage > 0) {
        updatedAttacker.currentHealth = attacker.currentHealth - combat.defenderDamage;
      }

      // AI veteran tracking
      if (combat.attackerKilledDefender && !attacker.isVeteran) {
        const newKills = attacker.kills + 1;
        updatedAttacker.kills = newKills;
        if (newKills >= VETERAN_KILL_THRESHOLD) {
          updatedAttacker.isVeteran = true;
          updatedAttacker.currentHealth = updatedAttacker.currentHealth + VETERAN_HP_BONUS;
        }
      }

      // Handle attacker destruction from retaliation
      if (combat.attackerDestroyed) {
        newUnits.delete(action.attackerId);
        newHexes.set(attackerHexId, { ...attackerHex, unitId: null });
      } else {
        newUnits.set(action.attackerId, updatedAttacker);
      }

      // Handle defender
      if (combat.defenderDestroyed) {
        newUnits.delete(action.defenderId);
        newHexes.set(defenderHexId, { ...defenderHex, unitId: null });
      } else {
        newUnits.set(action.defenderId, {
          ...defender,
          currentHealth: defender.currentHealth - combat.attackerDamage,
        });
      }

      const combatResult: CombatResult = {
        attackerId: action.attackerId,
        defenderId: action.defenderId,
        attackerDamage: combat.attackerDamage,
        defenderDamage: combat.defenderDamage,
        defenderDestroyed: combat.defenderDestroyed,
        attackerDestroyed: combat.attackerDestroyed,
        attackerPosition: attacker.position,
        defenderPosition: defender.position,
        attackerGotKill: combat.attackerKilledDefender,
        attackerPromoted: false,
      };

      return {
        ...state,
        units: newUnits,
        hexes: newHexes,
        lastCombatResult: combatResult,
      };
    }

    case 'CLEAR_COMBAT_RESULT': {
      return {
        ...state,
        lastCombatResult: null,
      };
    }

    case 'CHECK_VICTORY': {
      // Check if any faction has been eliminated
      const factionUnits: Record<string, number> = {
        remnants: 0,
        freewayKings: 0,
        coronadoHoldouts: 0,
        fungalCult: 0,
      };

      for (const unit of state.units.values()) {
        factionUnits[unit.owner]++;
      }

      // Update defeated status
      const newFactions = new Map(state.factions);
      let playerDefeated = false;
      let enemiesRemaining = 0;

      for (const [factionId, faction] of newFactions) {
        const isDefeated = factionUnits[factionId] === 0;
        newFactions.set(factionId, { ...faction, isDefeated });

        if (factionId === 'remnants' && isDefeated) {
          playerDefeated = true;
        } else if (factionId !== 'remnants' && !isDefeated) {
          enemiesRemaining++;
        }
      }

      // Check game over conditions
      if (playerDefeated) {
        return {
          ...state,
          factions: newFactions,
          isGameOver: true,
          winner: null, // Player lost
        };
      }

      if (enemiesRemaining === 0) {
        return {
          ...state,
          factions: newFactions,
          isGameOver: true,
          winner: 'remnants',
        };
      }

      // Check territory control victory (75% of map)
      const totalHexes = state.hexes.size;
      const factionTerritories: Record<string, number> = {
        remnants: 0,
        freewayKings: 0,
        coronadoHoldouts: 0,
        fungalCult: 0,
      };

      for (const hex of state.hexes.values()) {
        if (hex.owner) {
          factionTerritories[hex.owner]++;
        }
      }

      const victoryThreshold = Math.floor(totalHexes * (TERRITORY_VICTORY_PERCENT / 100));

      // Check if player controls 75% of territory
      if (factionTerritories.remnants >= victoryThreshold) {
        return {
          ...state,
          factions: newFactions,
          isGameOver: true,
          winner: 'remnants',
        };
      }

      // Check if any enemy faction controls 75% (player loses)
      for (const factionId of ['freewayKings', 'coronadoHoldouts', 'fungalCult'] as const) {
        if (factionTerritories[factionId] >= victoryThreshold) {
          return {
            ...state,
            factions: newFactions,
            isGameOver: true,
            winner: null, // Player lost
          };
        }
      }

      return {
        ...state,
        factions: newFactions,
      };
    }

    case 'RESET_GAME': {
      return createInitialState();
    }

    // Economy & Recruitment actions
    case 'COLLECT_INCOME': {
      const faction = state.factions.get(action.factionId);
      if (!faction) return state;

      const income = calculateIncome(state, action.factionId);

      const newFactions = new Map(state.factions);
      newFactions.set(action.factionId, {
        ...faction,
        salvage: faction.salvage + income,
      });

      return {
        ...state,
        factions: newFactions,
      };
    }

    case 'QUEUE_RECRUITMENT': {
      const faction = state.factions.get(action.factionId);
      if (!faction) return state;

      const unitDef = UNIT_DEFINITIONS[action.unitType];
      if (faction.salvage < unitDef.cost) return state; // Can't afford

      // Check if stronghold is valid and owned
      const hex = state.hexes.get(action.strongholdHexId);
      if (!hex || !hex.isStronghold || hex.owner !== action.factionId) return state;

      // Deduct cost
      const newFactions = new Map(state.factions);
      newFactions.set(action.factionId, {
        ...faction,
        salvage: faction.salvage - unitDef.cost,
      });

      // Add to recruitment queue
      const newQueues = new Map(state.recruitmentQueues);
      const queue = [...(newQueues.get(action.factionId) || [])];
      queue.push({
        unitType: action.unitType,
        strongholdHexId: action.strongholdHexId,
        turnsRemaining: 1, // Units ready next turn
      });
      newQueues.set(action.factionId, queue);

      return {
        ...state,
        factions: newFactions,
        recruitmentQueues: newQueues,
      };
    }

    case 'PROCESS_RECRUITMENT': {
      const queue = state.recruitmentQueues.get(action.factionId) || [];
      if (queue.length === 0) return state;

      const newQueues = new Map(state.recruitmentQueues);
      const newQueue: RecruitmentOrder[] = [];
      const newUnits = new Map(state.units);
      const newHexes = new Map(state.hexes);

      for (const order of queue) {
        if (order.turnsRemaining > 1) {
          // Still waiting
          newQueue.push({
            ...order,
            turnsRemaining: order.turnsRemaining - 1,
          });
        } else {
          // Ready to spawn - find a valid spawn location
          const spawnCoord = findSpawnLocation(state, order.strongholdHexId, action.factionId);

          if (spawnCoord) {
            const unitId = generateUnitId();
            const unitDef = UNIT_DEFINITIONS[order.unitType];

            // Create the unit
            newUnits.set(unitId, {
              id: unitId,
              type: order.unitType,
              owner: action.factionId,
              position: spawnCoord,
              currentHealth: unitDef.maxHealth,
              hasMoved: true, // Can't move on spawn turn
              hasAttacked: true, // Can't attack on spawn turn
              kills: 0,
              isVeteran: false,
              persistUsed: false,
            });

            // Update hex
            const hexId = coordToId(spawnCoord);
            const hex = newHexes.get(hexId);
            if (hex) {
              newHexes.set(hexId, { ...hex, unitId });
            }
          } else {
            // No valid spawn location - delay spawn
            newQueue.push({
              ...order,
              turnsRemaining: 1,
            });
          }
        }
      }

      newQueues.set(action.factionId, newQueue);

      return {
        ...state,
        units: newUnits,
        hexes: newHexes,
        recruitmentQueues: newQueues,
      };
    }

    case 'OPEN_RECRUITMENT_PANEL': {
      return {
        ...state,
        showRecruitmentPanel: true,
        selectedStrongholdHexId: action.strongholdHexId,
        selectedUnitId: null,
        highlightedHexes: new Set(),
        attackableHexes: new Set(),
      };
    }

    case 'CLOSE_RECRUITMENT_PANEL': {
      return {
        ...state,
        showRecruitmentPanel: false,
        selectedStrongholdHexId: null,
      };
    }

    case 'CAPTURE_TERRITORIES': {
      // Units capture adjacent unowned/enemy territories
      const newHexes = new Map(state.hexes);
      const newFactions = new Map(state.factions);

      // Reset territory counts
      for (const [factionId, faction] of newFactions) {
        newFactions.set(factionId, { ...faction, territories: 0 });
      }

      // For each unit, capture the hex they're on
      for (const unit of state.units.values()) {
        const hexId = coordToId(unit.position);
        const hex = newHexes.get(hexId);
        if (hex && hex.owner !== unit.owner) {
          newHexes.set(hexId, { ...hex, owner: unit.owner });
        }
      }

      // Count territories
      for (const hex of newHexes.values()) {
        if (hex.owner) {
          const faction = newFactions.get(hex.owner);
          if (faction) {
            newFactions.set(hex.owner, {
              ...faction,
              territories: faction.territories + 1,
            });
          }
        }
      }

      return {
        ...state,
        hexes: newHexes,
        factions: newFactions,
      };
    }

    case 'EXPLORE_RUIN': {
      // Manual ruin exploration (if needed)
      const hex = state.hexes.get(action.hexId);
      if (!hex || !hex.hasRuin || hex.ruinExplored) return state;

      const unit = state.units.get(action.unitId);
      if (!unit) return state;

      // Mark as explored
      const newHexes = new Map(state.hexes);
      newHexes.set(action.hexId, { ...hex, ruinExplored: true });

      return {
        ...state,
        hexes: newHexes,
      };
    }

    case 'CLEAR_RUIN_RESULT': {
      return {
        ...state,
        lastRuinResult: null,
      };
    }

    default:
      return state;
  }
}

// Helper function to find a spawn location near a stronghold
function findSpawnLocation(
  state: GameState,
  strongholdHexId: HexId,
  factionId: FactionId
): { q: number; r: number } | null {
  // Try the stronghold itself first
  const strongholdHex = state.hexes.get(strongholdHexId);
  if (strongholdHex && !strongholdHex.unitId) {
    return strongholdHex.coord;
  }

  // Try neighboring hexes
  if (strongholdHex) {
    const neighbors = getNeighbors(strongholdHex.coord);
    for (const neighbor of neighbors) {
      const neighborId = coordToId(neighbor);
      const neighborHex = state.hexes.get(neighborId);
      if (neighborHex && !neighborHex.unitId && neighborHex.owner === factionId) {
        return neighbor;
      }
    }

    // Try any neighboring hex even if not owned
    for (const neighbor of neighbors) {
      const neighborId = coordToId(neighbor);
      const neighborHex = state.hexes.get(neighborId);
      if (neighborHex && !neighborHex.unitId) {
        return neighbor;
      }
    }
  }

  return null;
}
