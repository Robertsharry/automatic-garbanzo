import React, { useMemo } from 'react';
import { HexTile as HexTileType, HexId } from '../../types/hex';
import { Unit } from '../../types/units';
import { axialToPixel, coordToId, calculateGridBounds } from '../../utils/hexMath';
import HexTile from './HexTile';
import '../../styles/hexagon.css';

interface HexGridProps {
  hexes: Map<HexId, HexTileType>;
  units: Map<string, Unit>;
  selectedUnitId: string | null;
  highlightedHexes: Set<HexId>;
  attackableHexes: Set<HexId>;
  onHexClick: (hexId: HexId) => void;
}

const HexGrid: React.FC<HexGridProps> = ({
  hexes,
  units,
  selectedUnitId,
  highlightedHexes,
  attackableHexes,
  onHexClick,
}) => {
  // Create a map of hexId -> unit for fast lookup
  const unitsByHex = useMemo(() => {
    const map = new Map<HexId, Unit>();
    for (const unit of units.values()) {
      const hexId = coordToId(unit.position);
      map.set(hexId, unit);
    }
    return map;
  }, [units]);

  // Calculate grid bounds
  const gridBounds = useMemo(() => {
    return calculateGridBounds(hexes, 80);
  }, [hexes]);

  // Render all hex tiles
  const hexElements = useMemo(() => {
    const elements: React.ReactElement[] = [];

    for (const [id, hex] of hexes) {
      const pixel = axialToPixel(hex.coord);
      const unit = unitsByHex.get(id) || null;
      const isSelected = unit?.id === selectedUnitId;

      elements.push(
        <HexTile
          key={id}
          hex={hex}
          unit={unit}
          pixel={{ x: pixel.x + 60, y: pixel.y + 60 }} // Offset for padding
          isSelected={isSelected}
          isMoveable={highlightedHexes.has(id)}
          isAttackable={attackableHexes.has(id)}
          onClick={() => onHexClick(id)}
        />
      );
    }

    return elements;
  }, [hexes, unitsByHex, selectedUnitId, highlightedHexes, attackableHexes, onHexClick]);

  return (
    <div
      className="hex-grid-container"
      style={{
        width: gridBounds.width,
        height: gridBounds.height,
      }}
    >
      <div className="hex-grid">{hexElements}</div>
    </div>
  );
};

export default React.memo(HexGrid);
