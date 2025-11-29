import React from 'react';
import { HexTile as HexTileType, PixelCoord } from '../../types/hex';
import { Unit, UNIT_DEFINITIONS, VETERAN_HP_BONUS } from '../../types/units';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { FACTION_DEFINITIONS } from '../../types/factions';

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
    hex.hasRuin && !hex.ruinExplored && 'has-ruin',
  ]
    .filter(Boolean)
    .join(' ');

  // Calculate health bar percentage and color
  const getHealthInfo = (unit: Unit) => {
    const def = UNIT_DEFINITIONS[unit.type];
    const maxHp = def.maxHealth + (unit.isVeteran ? VETERAN_HP_BONUS : 0);
    const percent = (unit.currentHealth / maxHp) * 100;
    let colorClass = 'full';
    if (percent <= 30) colorClass = 'low';
    else if (percent <= 60) colorClass = 'mid';
    return { percent, colorClass, maxHp };
  };

  // Get faction color for unit border
  const getFactionColor = (unit: Unit) => {
    return FACTION_DEFINITIONS[unit.owner]?.color || '#888';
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
      {!unit && !hex.isStronghold && !hex.hasRuin && (
        <span className="terrain-icon">{terrain.emoji}</span>
      )}

      {/* Unexplored ruin indicator */}
      {hex.hasRuin && !hex.ruinExplored && !unit && (
        <span className="ruin-icon">🏚️</span>
      )}

      {/* Unit display */}
      {unit && (
        <div
          className={`unit-sprite ${unit.isVeteran ? 'veteran' : ''}`}
          data-faction={unit.owner}
          style={{ borderColor: getFactionColor(unit) }}
        >
          {/* Veteran star badge */}
          {unit.isVeteran && <span className="veteran-badge">⭐</span>}

          {/* Kill count indicator */}
          {unit.kills > 0 && !unit.isVeteran && (
            <span className="kill-count">{unit.kills}</span>
          )}

          <span className="unit-emoji">
            {UNIT_DEFINITIONS[unit.type].emoji}
          </span>

          <div className="health-bar">
            <div
              className={`health-fill ${getHealthInfo(unit).colorClass}`}
              style={{ width: `${getHealthInfo(unit).percent}%` }}
            />
          </div>

          {/* HP text */}
          <span className="hp-text">
            {unit.currentHealth}/{getHealthInfo(unit).maxHp}
          </span>
        </div>
      )}

      {/* Stronghold indicator */}
      {hex.isStronghold && !unit && (
        <span className="stronghold-icon">🏰</span>
      )}

      {/* Stronghold name tooltip */}
      {hex.isStronghold && hex.strongholdName && (
        <span className="stronghold-name">{hex.strongholdName}</span>
      )}
    </div>
  );
};

export default React.memo(HexTile);
