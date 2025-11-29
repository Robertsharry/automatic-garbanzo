import { HexTile, HexId, AxialCoord } from '../../types/hex';
import { Unit, UNIT_DEFINITIONS } from '../../types/units';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { coordToId, getNeighbors, hexDistance } from '../../utils/hexMath';

// Get all hexes a unit can move to
export function getReachableHexes(
  unit: Unit,
  hexes: Map<HexId, HexTile>,
  units: Map<string, Unit>
): Set<HexId> {
  const reachable = new Set<HexId>();
  const unitDef = UNIT_DEFINITIONS[unit.type];
  const movementRange = unitDef.movement;

  // BFS with movement cost tracking
  const visited = new Map<HexId, number>(); // HexId -> remaining movement
  const queue: Array<{ coord: AxialCoord; remaining: number }> = [
    { coord: unit.position, remaining: movementRange },
  ];

  visited.set(coordToId(unit.position), movementRange);

  while (queue.length > 0) {
    const { coord, remaining } = queue.shift()!;

    for (const neighbor of getNeighbors(coord)) {
      const neighborId = coordToId(neighbor);
      const hex = hexes.get(neighborId);

      if (!hex) continue; // Out of bounds

      const terrain = TERRAIN_DEFINITIONS[hex.terrain];
      const moveCost = terrain.movementCost;
      const newRemaining = remaining - moveCost;

      if (newRemaining < 0) continue; // Can't afford to move here

      // Check if already visited with more remaining movement
      const previousRemaining = visited.get(neighborId);
      if (previousRemaining !== undefined && previousRemaining >= newRemaining) {
        continue;
      }

      // Check if blocked by any unit
      const unitOnHex = Array.from(units.values()).find(
        (u) => coordToId(u.position) === neighborId
      );

      if (unitOnHex) {
        if (unitOnHex.owner !== unit.owner) continue; // Enemy blocks
        // Friendly unit - can pass through but not stop on
        visited.set(neighborId, newRemaining);
        queue.push({ coord: neighbor, remaining: newRemaining });
      } else {
        reachable.add(neighborId); // Can stop here
        visited.set(neighborId, newRemaining);
        queue.push({ coord: neighbor, remaining: newRemaining });
      }
    }
  }

  return reachable;
}

// Get all hexes a unit can attack
export function getAttackableHexes(
  unit: Unit,
  hexes: Map<HexId, HexTile>,
  units: Map<string, Unit>
): Set<HexId> {
  const attackable = new Set<HexId>();
  const unitDef = UNIT_DEFINITIONS[unit.type];
  const range = unitDef.range;

  for (const [otherId, otherUnit] of units) {
    // Can't attack own units
    if (otherUnit.owner === unit.owner) continue;

    // Check if in range
    const distance = hexDistance(unit.position, otherUnit.position);
    if (distance >= 1 && distance <= range) {
      attackable.add(coordToId(otherUnit.position));
    }
  }

  return attackable;
}

// Find the unit at a given hex
export function getUnitAtHex(
  hexId: HexId,
  units: Map<string, Unit>
): Unit | null {
  for (const unit of units.values()) {
    if (coordToId(unit.position) === hexId) {
      return unit;
    }
  }
  return null;
}
