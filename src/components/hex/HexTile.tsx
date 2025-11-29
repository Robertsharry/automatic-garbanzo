import React from 'react';
import { HexTile as HexTileType, PixelCoord } from '../../types/hex';
import { Unit, UNIT_DEFINITIONS } from '../../types/units';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';

interface HexTileProps {
  hex: HexTileType;
  unit: Unit | null;
  pixel: PixelCoord;
  isSelected: boolean;
  isMoveable: boolean;
  isAttackable: boolean;
  onClick: () => void;
}

const HexTile: React.FC<HexTileProps> = ({
  hex,
  unit,
  pixel,
  isSelected,
  isMoveable,
  isAttackable,
  onClick,
}) => {
  const terrain = TERRAIN_DEFINITIONS[hex.terrain];

  // Build class names
  const classNames = [
    'hex-tile',
    terrain.cssClass,
    isSelected && 'selected',
    isMoveable && 'moveable',
    isAttackable && 'attackable',
    hex.isStronghold && 'hex-stronghold',
  ]
    .filter(Boolean)
    .join(' ');

  // Calculate health bar percentage and color
  const getHealthInfo = (unit: Unit) => {
    const def = UNIT_DEFINITIONS[unit.type];
    const percent = (unit.currentHealth / def.maxHealth) * 100;
    let colorClass = 'full';
    if (percent <= 30) colorClass = 'low';
    else if (percent <= 60) colorClass = 'mid';
    return { percent, colorClass };
  };

  return (
    <div
      className={classNames}
      data-owner={hex.owner || undefined}
      style={{
        left: pixel.x,
        top: pixel.y,
        transform: 'translate(-50%, -50%)',
      }}
      onClick={onClick}
    >
      {/* Terrain emoji (subtle background) */}
      {!unit && !hex.isStronghold && (
        <span className="terrain-icon">{terrain.emoji}</span>
      )}

      {/* Unit display */}
      {unit && (
        <div className="unit-sprite" data-faction={unit.owner}>
          <span className="unit-emoji">
            {UNIT_DEFINITIONS[unit.type].emoji}
          </span>
          <div className="health-bar">
            <div
              className={`health-fill ${getHealthInfo(unit).colorClass}`}
              style={{ width: `${getHealthInfo(unit).percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Stronghold name tooltip */}
      {hex.isStronghold && hex.strongholdName && (
        <span className="stronghold-name">{hex.strongholdName}</span>
      )}
    </div>
  );
};

export default React.memo(HexTile);
