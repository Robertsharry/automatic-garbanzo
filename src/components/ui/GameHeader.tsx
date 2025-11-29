import React, { useMemo } from 'react';
import { useGame } from '../../GameContext';
import { FACTION_DEFINITIONS } from '../../types/factions';
import { TERRITORY_VICTORY_PERCENT } from '../../constants/gameConfig';

const GameHeader: React.FC = () => {
  const { state } = useGame();
  const currentFactionDef = FACTION_DEFINITIONS[state.currentFaction];
  const playerFaction = state.factions.get('remnants');

  // Calculate territory control
  const territoryInfo = useMemo(() => {
    const total = state.hexes.size;
    let playerTerritory = 0;

    for (const hex of state.hexes.values()) {
      if (hex.owner === 'remnants') {
        playerTerritory++;
      }
    }

    const percent = Math.round((playerTerritory / total) * 100);
    return { playerTerritory, total, percent };
  }, [state.hexes]);

  return (
    <header className="game-header">
      <div className="header-left">
        <h1>Wasteland SD</h1>
      </div>

      <div className="header-center">
        <span className="turn-indicator">
          Turn {state.currentTurn}
        </span>
        <span className="phase-indicator" style={{ color: currentFactionDef.color }}>
          {currentFactionDef.emoji} {currentFactionDef.name}'s Turn
        </span>
      </div>

      <div className="header-right">
        <span className="territory-display" title={`Control ${TERRITORY_VICTORY_PERCENT}% to win`}>
          🗺️ {territoryInfo.percent}%
        </span>
        <span className="salvage-display">
          ⚙️ {playerFaction?.salvage ?? 0}
        </span>
      </div>
    </header>
  );
};

export default GameHeader;
