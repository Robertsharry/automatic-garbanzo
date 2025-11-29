import { HexTile, HexId } from './hex';
import { Unit, UnitType } from './units';
import { Faction, FactionId } from './factions';

export type GamePhase =
  | 'setup'
  | 'playerTurn'
  | 'enemyTurn'
  | 'gameOver';

// Recruitment queue entry
export interface RecruitmentOrder {
  unitType: UnitType;
  strongholdHexId: HexId;
  turnsRemaining: number;
}

export interface GameState {
  // Map data
  hexes: Map<HexId, HexTile>;
  mapWidth: number;
  mapHeight: number;

  // Entities
  units: Map<string, Unit>;
  factions: Map<FactionId, Faction>;

  // Turn management
  currentTurn: number;
  currentPhase: GamePhase;
  currentFaction: FactionId;
  turnOrder: FactionId[];

  // Selection state (UI)
  selectedUnitId: string | null;
  highlightedHexes: Set<HexId>;  // Valid move destinations
  attackableHexes: Set<HexId>;   // Valid attack targets

  // Game end state
  isGameOver: boolean;
  winner: FactionId | null;

  // Combat log for feedback
  lastCombatResult: CombatResult | null;

  // Ruin exploration feedback
  lastRuinResult: RuinResult | null;

  // Recruitment
  recruitmentQueues: Map<FactionId, RecruitmentOrder[]>;

  // UI state
  showRecruitmentPanel: boolean;
  selectedStrongholdHexId: HexId | null;
}

export interface CombatResult {
  attackerId: string;
  defenderId: string;
  attackerDamage: number;       // Damage dealt to defender
  defenderDamage: number;       // Retaliation damage to attacker
  defenderDestroyed: boolean;
  attackerDestroyed: boolean;
  attackerPosition: { q: number; r: number };
  defenderPosition: { q: number; r: number };
  // Veteran tracking
  attackerGotKill: boolean;
  attackerPromoted: boolean;
}

// Ruin exploration result
export interface RuinResult {
  hexId: HexId;
  reward: 'salvage' | 'heal' | 'veteran';
  amount?: number;  // For salvage rewards
}

// Action types for the reducer
export type GameAction =
  | { type: 'SELECT_UNIT'; unitId: string }
  | { type: 'DESELECT_UNIT' }
  | { type: 'MOVE_UNIT'; unitId: string; to: { q: number; r: number } }
  | { type: 'ATTACK_UNIT'; attackerId: string; defenderId: string }
  | { type: 'END_TURN' }
  | { type: 'NEXT_FACTION' }
  | { type: 'AI_MOVE'; unitId: string; to: { q: number; r: number } }
  | { type: 'AI_ATTACK'; attackerId: string; defenderId: string }
  | { type: 'CHECK_VICTORY' }
  | { type: 'RESET_GAME' }
  | { type: 'CLEAR_COMBAT_RESULT' }
  // Economy & Recruitment
  | { type: 'COLLECT_INCOME'; factionId: FactionId }
  | { type: 'QUEUE_RECRUITMENT'; factionId: FactionId; unitType: UnitType; strongholdHexId: HexId }
  | { type: 'PROCESS_RECRUITMENT'; factionId: FactionId }
  | { type: 'OPEN_RECRUITMENT_PANEL'; strongholdHexId: HexId }
  | { type: 'CLOSE_RECRUITMENT_PANEL' }
  // Territory
  | { type: 'CAPTURE_TERRITORIES' }
  // Ruins
  | { type: 'EXPLORE_RUIN'; unitId: string; hexId: HexId }
  | { type: 'CLEAR_RUIN_RESULT' };
