import React, { createContext, useContext, useReducer, useCallback, useEffect, useRef, ReactNode } from 'react';
import { GameState, GameAction } from './types/game';
import { HexId, AxialCoord } from './types/hex';
import { FactionId, FACTION_DEFINITIONS } from './types/factions';
import { gameReducer } from './game/state/gameReducer';
import { createInitialState } from './game/state/initialState';
import { idToCoord, coordToId } from './utils/hexMath';
import { getUnitAtHex } from './game/systems/movement';
import { getNextAIAction } from './game/ai/AIController';
import { AI_ACTION_DELAY } from './constants/gameConfig';

interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  // Convenience actions
  selectUnit: (unitId: string) => void;
  deselectUnit: () => void;
  handleHexClick: (hexId: HexId) => void;
  endTurn: () => void;
  resetGame: () => void;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);
  const aiTimeoutRef = useRef<number | null>(null);

  // Track when turn changes to trigger income/recruitment
  const lastTurnRef = useRef(state.currentTurn);
  const lastFactionRef = useRef(state.currentFaction);

  // Process start-of-turn effects (income, recruitment spawns)
  useEffect(() => {
    // Only trigger when faction or turn changes to player
    if (state.currentFaction === 'remnants' && state.currentPhase === 'playerTurn') {
      const isNewTurn = lastTurnRef.current !== state.currentTurn || lastFactionRef.current !== state.currentFaction;

      if (isNewTurn) {
        lastTurnRef.current = state.currentTurn;
        lastFactionRef.current = state.currentFaction;

        // Collect income for player
        dispatch({ type: 'COLLECT_INCOME', factionId: 'remnants' });

        // Process any queued recruitment
        dispatch({ type: 'PROCESS_RECRUITMENT', factionId: 'remnants' });

        // Capture territories based on unit positions
        dispatch({ type: 'CAPTURE_TERRITORIES' });
      }
    }
  }, [state.currentTurn, state.currentFaction, state.currentPhase]);

  // Handle AI turns
  useEffect(() => {
    // Clear any pending AI action
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }

    if (state.isGameOver) return;
    if (state.currentPhase !== 'enemyTurn') return;

    // Check if this faction is AI-controlled
    const factionDef = FACTION_DEFINITIONS[state.currentFaction];
    if (!factionDef.aiPersonality) {
      // Player faction shouldn't be in enemyTurn phase
      dispatch({ type: 'NEXT_FACTION' });
      return;
    }

    // Check if this faction has any units
    const factionUnits = Array.from(state.units.values()).filter(
      (u) => u.owner === state.currentFaction
    );

    if (factionUnits.length === 0) {
      // No units, skip to next faction
      aiTimeoutRef.current = window.setTimeout(() => {
        dispatch({ type: 'NEXT_FACTION' });
      }, AI_ACTION_DELAY);
      return;
    }

    // Get the next AI action
    const decision = getNextAIAction(state);

    aiTimeoutRef.current = window.setTimeout(() => {
      if (decision.type === 'attack' && decision.unitId && decision.targetUnitId) {
        dispatch({
          type: 'AI_ATTACK',
          attackerId: decision.unitId,
          defenderId: decision.targetUnitId,
        });
        // Check victory after attack
        setTimeout(() => dispatch({ type: 'CHECK_VICTORY' }), 100);
      } else if (decision.type === 'move' && decision.unitId && decision.targetPosition) {
        dispatch({
          type: 'AI_MOVE',
          unitId: decision.unitId,
          to: decision.targetPosition,
        });
      } else {
        // End turn
        dispatch({ type: 'NEXT_FACTION' });
      }
    }, AI_ACTION_DELAY);

    return () => {
      if (aiTimeoutRef.current) {
        clearTimeout(aiTimeoutRef.current);
      }
    };
  }, [state.currentPhase, state.currentFaction, state.units, state.isGameOver]);

  const selectUnit = useCallback((unitId: string) => {
    dispatch({ type: 'SELECT_UNIT', unitId });
  }, []);

  const deselectUnit = useCallback(() => {
    dispatch({ type: 'DESELECT_UNIT' });
  }, []);

  const handleHexClick = useCallback(
    (hexId: HexId) => {
      const hex = state.hexes.get(hexId);
      if (!hex) return;

      // If we have a selected unit
      if (state.selectedUnitId) {
        const selectedUnit = state.units.get(state.selectedUnitId);
        if (!selectedUnit) return;

        // Check if clicking on an attackable hex
        if (state.attackableHexes.has(hexId)) {
          const targetUnit = getUnitAtHex(hexId, state.units);
          if (targetUnit) {
            dispatch({
              type: 'ATTACK_UNIT',
              attackerId: state.selectedUnitId,
              defenderId: targetUnit.id,
            });
            // Check victory after attack
            setTimeout(() => dispatch({ type: 'CHECK_VICTORY' }), 100);
            return;
          }
        }

        // Check if clicking on a moveable hex
        if (state.highlightedHexes.has(hexId)) {
          const coord = idToCoord(hexId);
          dispatch({
            type: 'MOVE_UNIT',
            unitId: state.selectedUnitId,
            to: coord,
          });
          return;
        }

        // Clicking elsewhere deselects
        dispatch({ type: 'DESELECT_UNIT' });
        return;
      }

      // No unit selected - try to select one or open recruitment
      const unitOnHex = getUnitAtHex(hexId, state.units);
      if (unitOnHex && unitOnHex.owner === state.currentFaction) {
        dispatch({ type: 'SELECT_UNIT', unitId: unitOnHex.id });
      } else if (hex.isStronghold && hex.owner === 'remnants' && state.currentPhase === 'playerTurn') {
        // Open recruitment panel for player's stronghold
        dispatch({ type: 'OPEN_RECRUITMENT_PANEL', strongholdHexId: hexId });
      }
    },
    [state.hexes, state.units, state.selectedUnitId, state.highlightedHexes, state.attackableHexes, state.currentFaction, state.currentPhase]
  );

  const endTurn = useCallback(() => {
    dispatch({ type: 'END_TURN' });
  }, []);

  const resetGame = useCallback(() => {
    dispatch({ type: 'RESET_GAME' });
  }, []);

  return (
    <GameContext.Provider
      value={{
        state,
        dispatch,
        selectUnit,
        deselectUnit,
        handleHexClick,
        endTurn,
        resetGame,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
