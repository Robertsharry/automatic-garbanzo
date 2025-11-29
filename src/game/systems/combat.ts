import { Unit, UNIT_DEFINITIONS } from '../../types/units';
import { HexTile } from '../../types/hex';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { MIN_DAMAGE, DAMAGE_VARIANCE } from '../../constants/gameConfig';

export interface DamageResult {
  damage: number;
  defenderDestroyed: boolean;
}

// Calculate damage from attacker to defender
export function calculateDamage(
  attacker: Unit,
  defender: Unit,
  attackerHex: HexTile,
  defenderHex: HexTile
): DamageResult {
  const attackerDef = UNIT_DEFINITIONS[attacker.type];
  const attackerTerrain = TERRAIN_DEFINITIONS[attackerHex.terrain];
  const defenderTerrain = TERRAIN_DEFINITIONS[defenderHex.terrain];

  // Base damage
  let damage = attackerDef.attack;

  // Terrain modifier based on unit type (ranged vs melee)
  if (attackerDef.isRanged) {
    damage += attackerTerrain.archeryModifier;
  } else {
    damage += attackerTerrain.swordModifier;
  }

  // Defender terrain defense bonus
  damage -= defenderTerrain.defenseBonus;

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

// Check if a unit can attack (hasn't attacked yet this turn)
export function canAttack(unit: Unit): boolean {
  return !unit.hasAttacked;
}

// Check if a unit can move (hasn't moved yet this turn)
export function canMove(unit: Unit): boolean {
  return !unit.hasMoved;
}
