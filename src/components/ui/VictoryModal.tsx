import React from 'react';
import { useGame } from '../../GameContext';
import { FACTION_DEFINITIONS } from '../../types/factions';

const VictoryModal: React.FC = () => {
  const { state, resetGame } = useGame();

  if (!state.isGameOver) return null;

  const isVictory = state.winner === 'remnants';
  const winnerDef = state.winner ? FACTION_DEFINITIONS[state.winner] : null;

  return (
    <div className="modal-overlay">
      <div className="modal victory-modal">
        <h2>{isVictory ? '🎉 Victory!' : '💀 Defeat'}</h2>

        {isVictory ? (
          <div className="victory-content">
            <p>
              San Diego is yours. The wasteland remembers those who fought for it.
            </p>
            <p className="turn-count">
              Completed in {state.currentTurn} turns
            </p>
          </div>
        ) : (
          <div className="defeat-content">
            <p>The Remnants have fallen. The wasteland claims another faction.</p>
            {winnerDef && (
              <p className="winner-info" style={{ color: winnerDef.color }}>
                {winnerDef.emoji} {winnerDef.name} reign supreme.
              </p>
            )}
          </div>
        )}

        <button className="primary" onClick={resetGame}>
          Play Again
        </button>
      </div>
    </div>
  );
};

export default VictoryModal;
