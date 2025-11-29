import { GameProvider, useGame } from './GameContext';
import HexGrid from './components/hex/HexGrid';
import GameHeader from './components/ui/GameHeader';
import UnitPanel from './components/ui/UnitPanel';
import ActionBar from './components/ui/ActionBar';
import VictoryModal from './components/ui/VictoryModal';
import RecruitmentPanel from './components/ui/RecruitmentPanel';
import './styles/index.css';
import './styles/hexagon.css';

function GameContent() {
  const { state, handleHexClick } = useGame();

  return (
    <div className="game-container">
      <GameHeader />

      <main className="game-main">
        <div className="game-map">
          <HexGrid
            hexes={state.hexes}
            units={state.units}
            selectedUnitId={state.selectedUnitId}
            highlightedHexes={state.highlightedHexes}
            attackableHexes={state.attackableHexes}
            onHexClick={handleHexClick}
          />
        </div>

        <aside className="game-sidebar">
          <UnitPanel />

          <div className="panel faction-overview">
            <h3>Factions</h3>
            {Array.from(state.factions.values()).map((faction) => {
              const unitCount = Array.from(state.units.values()).filter(
                (u) => u.owner === faction.id
              ).length;
              const isDefeated = unitCount === 0;

              return (
                <div
                  key={faction.id}
                  className={`faction-row ${isDefeated ? 'defeated' : ''} ${
                    faction.id === state.currentFaction ? 'active' : ''
                  }`}
                >
                  <span className="faction-emoji">
                    {faction.id === 'remnants'
                      ? '🏴'
                      : faction.id === 'freewayKings'
                      ? '🔴'
                      : faction.id === 'coronadoHoldouts'
                      ? '🔵'
                      : '🟣'}
                  </span>
                  <span className="faction-name">
                    {faction.id === 'remnants'
                      ? 'Remnants'
                      : faction.id === 'freewayKings'
                      ? 'Freeway Kings'
                      : faction.id === 'coronadoHoldouts'
                      ? 'Holdouts'
                      : 'Fungal Cult'}
                  </span>
                  <span className="faction-units">
                    {isDefeated ? '💀' : `${unitCount} units`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="panel help-panel">
            <h3>How to Play</h3>
            <ul>
              <li>Click your units to select</li>
              <li>Green = valid moves</li>
              <li>Red = attack targets</li>
              <li>End Turn when done</li>
            </ul>
          </div>
        </aside>
      </main>

      <ActionBar />
      <VictoryModal />
      <RecruitmentPanel />
    </div>
  );
}

function App() {
  return (
    <GameProvider>
      <GameContent />
    </GameProvider>
  );
}

export default App;
