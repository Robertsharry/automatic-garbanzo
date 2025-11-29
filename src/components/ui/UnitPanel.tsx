import React from 'react';
import { useGame } from '../../GameContext';
import { UNIT_DEFINITIONS } from '../../types/units';
import { FACTION_DEFINITIONS } from '../../types/factions';
import { TERRAIN_DEFINITIONS } from '../../types/terrain';
import { coordToId } from '../../utils/hexMath';

const UnitPanel: React.FC = () => {
  const { state, deselectUnit } = useGame();

  if (!state.selectedUnitId) {
    return (
      <div className="panel unit-panel">
        <h3>No Unit Selected</h3>
        <p className="hint">Click a unit to select it</p>
      </div>
    );
  }

  const unit = state.units.get(state.selectedUnitId);
  if (!unit) return null;

  const unitDef = UNIT_DEFINITIONS[unit.type];
  const factionDef = FACTION_DEFINITIONS[unit.owner];
  const hexId = coordToId(unit.position);
  const hex = state.hexes.get(hexId);
  const terrainDef = hex ? TERRAIN_DEFINITIONS[hex.terrain] : null;

  const healthPercent = (unit.currentHealth / unitDef.maxHealth) * 100;

  return (
    <div className="panel unit-panel">
      <div className="unit-header">
        <span className="unit-icon" style={{ color: factionDef.color }}>
          {unitDef.emoji}
        </span>
        <div className="unit-title">
          <h3>{unitDef.name}</h3>
          <span className="faction-name" style={{ color: factionDef.color }}>
            {factionDef.emoji} {factionDef.name}
          </span>
        </div>
      </div>

      <div className="unit-stats">
        <div className="stat-row">
          <span className="stat-label">Health</span>
          <div className="health-bar-large">
            <div
              className="health-fill"
              style={{
                width: `${healthPercent}%`,
                backgroundColor:
                  healthPercent > 60
                    ? 'var(--health-full)'
                    : healthPercent > 30
                    ? 'var(--health-mid)'
                    : 'var(--health-low)',
              }}
            />
          </div>
          <span className="stat-value">
            {unit.currentHealth}/{unitDef.maxHealth}
          </span>
        </div>

        <div className="stat-row">
          <span className="stat-label">Attack</span>
          <span className="stat-value">{unitDef.attack}</span>
        </div>

        <div className="stat-row">
          <span className="stat-label">Range</span>
          <span className="stat-value">
            {unitDef.range === 1 ? 'Melee' : `${unitDef.range} hexes`}
          </span>
        </div>

        <div className="stat-row">
          <span className="stat-label">Movement</span>
          <span className="stat-value">{unitDef.movement}</span>
        </div>

        {terrainDef && (
          <div className="stat-row terrain-info">
            <span className="stat-label">Terrain</span>
            <span className="stat-value">
              {terrainDef.emoji} {terrainDef.name}
            </span>
          </div>
        )}
      </div>

      <div className="unit-status">
        {unit.hasMoved && <span className="status-badge moved">Moved</span>}
        {unit.hasAttacked && <span className="status-badge attacked">Attacked</span>}
        {!unit.hasMoved && !unit.hasAttacked && (
          <span className="status-badge ready">Ready</span>
        )}
      </div>

      <button onClick={deselectUnit} className="deselect-btn">
        Deselect
      </button>
    </div>
  );
};

export default UnitPanel;
