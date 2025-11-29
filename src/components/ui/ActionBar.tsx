import React from 'react';
import { useGame } from '../../GameContext';

const ActionBar: React.FC = () => {
  const { state, endTurn, resetGame } = useGame();

  const isPlayerTurn = state.currentPhase === 'playerTurn';
  const playerUnits = Array.from(state.units.values()).filter(
    (u) => u.owner === 'remnants'
  );
  const unitsReady = playerUnits.filter((u) => !u.hasMoved || !u.hasAttacked).length;

  return (
    <footer className="game-footer">
      <div className="footer-left">
        <span className="units-status">
          Units: {playerUnits.length} | Ready: {unitsReady}
        </span>
      </div>

      <div className="footer-center">
        <button
          className="primary"
          onClick={endTurn}
          disabled={!isPlayerTurn || state.isGameOver}
        >
          End Turn
        </button>
      </div>

      <div className="footer-right">
        <button onClick={resetGame}>New Game</button>
      </div>
    </footer>
  );
};

export default ActionBar;
