import { Unit, UNIT_DEFINITIONS, VETERAN_HP_BONUS } from '../../types/units';
import { HexTile } from '../../types/hex';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { MIN_DAMAGE, DAMAGE_VARIANCE } from '../../constants/gameConfig';
import { hexDistance } from '../../utils/hexMath';

export interface DamageResult {
  damage: number;
  defenderDestroyed: boolean;
}

export interface CombatOutcome {
  attackerDamage: number;      // Damage dealt to defender
  defenderDamage: number;      // Retaliation damage to attacker
  defenderDestroyed: boolean;
  attackerDestroyed: boolean;
  attackerKilledDefender: boolean;  // For veteran tracking
}

// Calculate damage from attacker to defender
export function calculateDamage(
  attacker: Unit,
  defender: Unit,
  attackerHex: HexTile,
  defenderHex: HexTile,
  isRetaliation: boolean = false
): DamageResult {
  const attackerDef = UNIT_DEFINITIONS[attacker.type];
  const defenderDef = UNIT_DEFINITIONS[defender.type];
  const attackerTerrain = TERRAIN_DEFINITIONS[attackerHex.terrain];
  const defenderTerrain = TERRAIN_DEFINITIONS[defenderHex.terrain];

  // Base damage (use defense stat for retaliation)
  let damage = isRetaliation ? defenderDef.defense : attackerDef.attack;

  // Veteran bonus: +1 attack
  if (attacker.isVeteran && !isRetaliation) {
    damage += 1;
  }

  // Terrain modifier based on unit type (ranged vs melee)
  if (attackerDef.isRanged && !isRetaliation) {
    damage += attackerTerrain.archeryModifier;
  } else if (!isRetaliation) {
    damage += attackerTerrain.swordModifier;
  }

  // Defender terrain defense bonus
  damage -= defenderTerrain.defenseBonus;

  // Fortify skill: +50% defense in friendly territory
  if (defenderDef.skills.includes('fortify') && defenderHex.owner === defender.owner) {
    damage = Math.floor(damage * 0.66); // Reduce incoming damage by ~33%
  }

  // Apply variance (+/- 10%)
  const variance = 1 + (Math.random() * 2 - 1) * DAMAGE_VARIANCE;
  damage = Math.round(damage * variance);

  // Ensure minimum damage
  damage = Math.max(MIN_DAMAGE, damage);

  // Check if defender is destroyed
  const newHealth = defender.currentHealth - damage;
  const defenderDestroyed = newHealth <= 0;

  return {
    damage,
    defenderDestroyed,
  };
}

// Full combat resolution with retaliation
export function resolveCombat(
  attacker: Unit,
  defender: Unit,
  attackerHex: HexTile,
  defenderHex: HexTile
): CombatOutcome {
  // Calculate attacker's damage
  const attackResult = calculateDamage(attacker, defender, attackerHex, defenderHex, false);

  let defenderDamage = 0;
  let attackerDestroyed = false;

  // Check if defender can retaliate
  // Conditions: defender survives, defender is in range, defender is not ranged (melee only retaliates)
  const defenderDef = UNIT_DEFINITIONS[defender.type];
  const distance = hexDistance(attacker.position, defender.position);

  if (!attackResult.defenderDestroyed && distance <= defenderDef.range) {
    // Defender retaliates!
    const retaliationResult = calculateDamage(defender, attacker, defenderHex, attackerHex, true);
    defenderDamage = retaliationResult.damage;
    attackerDestroyed = retaliationResult.defenderDestroyed;
  }

  return {
    attackerDamage: attackResult.damage,
    defenderDamage,
    defenderDestroyed: attackResult.defenderDestroyed,
    attackerDestroyed,
    attackerKilledDefender: attackResult.defenderDestroyed,
  };
}

// Check if a unit can attack (hasn't attacked yet this turn)
export function canAttack(unit: Unit): boolean {
  return !unit.hasAttacked;
}

// Check if a unit can move (hasn't moved yet this turn)
export function canMove(unit: Unit): boolean {
  return !unit.hasMoved;
}

// Get max HP for a unit (including veteran bonus)
export function getMaxHealth(unit: Unit): number {
  const def = UNIT_DEFINITIONS[unit.type];
  return def.maxHealth + (unit.isVeteran ? VETERAN_HP_BONUS : 0);
}
