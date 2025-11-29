import React from 'react';
import { useGame } from '../../GameContext';
import { UnitType, UNIT_DEFINITIONS } from '../../types/units';
import { HexId } from '../../types/hex';

const RecruitmentPanel: React.FC = () => {
  const { state, dispatch } = useGame();

  if (!state.showRecruitmentPanel || !state.selectedStrongholdHexId) {
    return null;
  }

  const hex = state.hexes.get(state.selectedStrongholdHexId);
  const playerFaction = state.factions.get('remnants');
  const salvage = playerFaction?.salvage ?? 0;

  // Get current queue for player
  const queue = state.recruitmentQueues.get('remnants') || [];
  const queuedAtThisStronghold = queue.filter(
    (o) => o.strongholdHexId === state.selectedStrongholdHexId
  );

  const handleRecruit = (unitType: UnitType) => {
    dispatch({
      type: 'QUEUE_RECRUITMENT',
      factionId: 'remnants',
      unitType,
      strongholdHexId: state.selectedStrongholdHexId!,
    });
  };

  const handleClose = () => {
    dispatch({ type: 'CLOSE_RECRUITMENT_PANEL' });
  };

  const unitTypes: UnitType[] = ['swordsman', 'archer', 'scout'];

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal recruitment-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>🏰 {hex?.strongholdName || 'Stronghold'}</h2>
          <button className="close-btn" onClick={handleClose}>
            ✕
          </button>
        </div>

        <div className="salvage-info">
          <span>⚙️ Available Salvage: <strong>{salvage}</strong></span>
        </div>

        <div className="unit-options">
          <h3>Recruit Unit</h3>
          <div className="unit-cards">
            {unitTypes.map((unitType) => {
              const def = UNIT_DEFINITIONS[unitType];
              const canAfford = salvage >= def.cost;

              return (
                <div
                  key={unitType}
                  className={`unit-card ${canAfford ? '' : 'disabled'}`}
                  onClick={() => canAfford && handleRecruit(unitType)}
                >
                  <div className="unit-card-icon">{def.emoji}</div>
                  <div className="unit-card-name">{def.name}</div>
                  <div className="unit-card-stats">
                    <span>HP: {def.maxHealth}</span>
                    <span>ATK: {def.attack}</span>
                    <span>RNG: {def.range}</span>
                    <span>MOV: {def.movement}</span>
                  </div>
                  <div className="unit-card-cost">
                    ⚙️ {def.cost}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {queuedAtThisStronghold.length > 0 && (
          <div className="queue-info">
            <h3>Training Queue</h3>
            <div className="queue-list">
              {queuedAtThisStronghold.map((order, idx) => (
                <div key={idx} className="queue-item">
                  <span>{UNIT_DEFINITIONS[order.unitType].emoji}</span>
                  <span>{UNIT_DEFINITIONS[order.unitType].name}</span>
                  <span className="turns-remaining">
                    {order.turnsRemaining === 1 ? 'Ready next turn' : `${order.turnsRemaining} turns`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="recruit-hint">
          Units appear at the start of your next turn
        </p>
      </div>
    </div>
  );
};

export default RecruitmentPanel;
