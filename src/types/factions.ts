export type FactionId = 'remnants' | 'freewayKings' | 'coronadoHoldouts' | 'fungalCult';

export type AIPersonality = 'aggressive' | 'defensive' | 'expansionist';

export interface FactionDefinition {
  id: FactionId;
  name: string;
  emoji: string;
  color: string;
  aiPersonality: AIPersonality | null; // null = player controlled
  description: string;
}

export const FACTION_DEFINITIONS: Record<FactionId, FactionDefinition> = {
  remnants: {
    id: 'remnants',
    name: 'The Remnants',
    emoji: '🏴',
    color: '#3498db', // Blue
    aiPersonality: null, // Player faction
    description: 'Survivors from the Balboa Park shelters, fighting for a new beginning.'
  },
  freewayKings: {
    id: 'freewayKings',
    name: 'Freeway Kings',
    emoji: '🔴',
    color: '#e74c3c', // Red
    aiPersonality: 'aggressive',
    description: 'Raiders who control the highways. Fast and aggressive.'
  },
  coronadoHoldouts: {
    id: 'coronadoHoldouts',
    name: 'Coronado Holdouts',
    emoji: '🔵',
    color: '#2980b9', // Dark blue
    aiPersonality: 'defensive',
    description: 'Ex-military fortified on the island. Order at any cost.'
  },
  fungalCult: {
    id: 'fungalCult',
    name: 'Fungal Cult',
    emoji: '🟣',
    color: '#9b59b6', // Purple
    aiPersonality: 'expansionist',
    description: 'They worship the strange growths spreading through Mission Trails.'
  }
};

// Runtime faction state
export interface Faction {
  id: FactionId;
  salvage: number;
  territories: number;
  isDefeated: boolean;
}
