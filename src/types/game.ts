/* ================================================================
   types/game.ts – Strict TypeScript Domain & Protocol Types
   ================================================================ */

export type Team = 'town' | 'mafia' | 'neutral';

export type RoleId =
  | 'villager'
  | 'detective'
  | 'doctor'
  | 'sheriff'
  | 'mayor'
  | 'bodyguard'
  | 'vigilante'
  | 'escort'
  | 'spy'
  | 'rambo'
  | 'lover'
  | 'saint'
  | 'mafioso'
  | 'godfather'
  | 'consort'
  | 'consigliere'
  | 'framer'
  | 'jester'
  | 'serialKiller'
  | 'executioner'
  | 'survivor'
  | 'arsonist';

export type NightActionType =
  | 'investigate'
  | 'heal'
  | 'guard'
  | 'vigilante_kill'
  | 'roleblock'
  | 'spy_watch'
  | 'rambo_kill'
  | 'mafia_kill'
  | 'consigliere_check'
  | 'frame'
  | 'sk_kill'
  | 'vest'
  | 'arsonist_action';

export type GamePhase =
  | 'setup'
  | 'lobby'
  | 'roleReveal'
  | 'night'
  | 'day'
  | 'vote'
  | 'elimination'
  | 'win';

export type ScreenId =
  | 'screen-loading'
  | 'screen-home'
  | 'screen-setup'
  | 'screen-local'
  | 'screen-join'
  | 'screen-lobby'
  | 'screen-role-cover'
  | 'screen-role-reveal'
  | 'screen-night'
  | 'screen-dawn'
  | 'screen-day'
  | 'screen-vote'
  | 'screen-elimination'
  | 'screen-win'
  | 'screen-rules';

export type WinType =
  | 'town'
  | 'mafia'
  | 'jester'
  | 'serialKiller'
  | 'executioner'
  | 'survivor'
  | 'arsonist';

export type EliminationCause =
  | 'voted_out'
  | 'mafia_kill'
  | 'sk_kill'
  | 'vigilante_kill'
  | 'vigilante_guilt'
  | 'sheriff_shot'
  | 'heartbreak'
  | 'arsonist_ignite'
  | 'rambo_kill'
  | 'saint_retribution';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  icon: string;
  team: Team;
  color: string;
  description: string;
  ability: string;
  nightAction: NightActionType | null;
  dayAction?: 'shoot';
  prompt?: string;
  maxPerGame: number;
  minPlayers: number;
  priority: number;
  canSelfTarget: boolean;
  note?: string;
  appearsInnocent?: boolean;
  voteWeight?: number;
  usesLeft?: number;
  immuneToRoleblock?: boolean;
  immuneToKill?: boolean;
  winCondition?: string;
  selfHealLimit?: number;
  vests?: number;
}

export type RoleConfig = Partial<Record<RoleId, number>>;

export interface LobbyPlayer {
  id: string;
  name: string;
  peerId: string | null;
  isHost: boolean;
}

export interface Player extends LobbyPlayer {
  role: RoleDefinition;
  alive: boolean;
  eliminated: boolean;
  lastWill: string;
  voteCount: number;
  selfHealUsed: boolean;
  vests: number;
  vigilanteGuilt: boolean;
  doused?: boolean;
  eliminationCause?: EliminationCause;
}

export interface GameSettings {
  dayTime: number;
  nightTime: number;
  sheriffBadge: boolean;
  lastWill: boolean;
  revealRoles: boolean;
  startPhase: 'day' | 'night';
  playerCount: number;
}

export interface NightAction {
  targetId: string;
  actionType: NightActionType;
  note?: string | null;
}

export interface NightActorEntry {
  playerId: string;
  peerId?: string | null;
  actionType: NightActionType;
  isTeamAction: boolean;
  roleIcon?: string;
  roleName?: string;
  rolePrompt?: string;
  roleCanSelfTarget?: boolean;
}

export interface InvestigationResult {
  targetId: string;
  targetName: string;
  result?: Team;
  exactRole?: string;
}

export interface NightResults {
  killed: string | null;
  saved: string | null;
  investigated: Record<string, InvestigationResult>;
  roleblocked: string[];
  guarded: string | null;
  guardianDied: string | null;
  vigilanteKill: string | null;
  skKill: string | null;
  ramboKill?: string | null;
  arsonistKills?: string[];
  deathNotes: Record<string, string>;
}

export interface LogEntry {
  msg: string;
  important: boolean;
  time: number;
}

export interface GameState {
  phase: GamePhase;
  round: number;
  dayCount: number;
  nightCount: number;
  players: Player[];
  settings: Partial<GameSettings>;
  nightActions: Record<string, NightAction>;
  pendingNightResults: NightResults | null;
  votes: Record<string, string>;
  nominatedPlayers: string[];
  mafiaTeamIds: string[];
  executionerTarget: string | null;
  log: LogEntry[];
  winner: WinType | null;
  winnerPlayers: Player[];
  roleRevealQueue: Player[];
  roleRevealIndex: number;
  nightActionQueue: NightActorEntry[];
  nightQueueIndex: number;
}

export interface SettingOption {
  value: string;
  label: string;
}

export interface SettingConfigItem {
  id: string;
  label: string;
  desc: string;
  type: 'select' | 'toggle';
  default: string | boolean;
  options?: SettingOption[];
}

export interface PublicPlayerInfo {
  id: string;
  name: string;
  alive: boolean;
  voteCount?: number;
}

export type NetworkMessage =
  | { type: 'player_join'; player: LobbyPlayer }
  | { type: 'player_left' }
  | { type: 'lobby_update'; players: LobbyPlayer[] }
  | { type: 'game_start'; players: LobbyPlayer[]; settings: GameSettings; roleConfig: RoleConfig }
  | {
      type: 'your_role';
      role: RoleDefinition;
      mafiaTeam: { id: string; name: string }[];
      lovers?: string[];
      executionerTarget?: string | null;
    }
  | {
      type: 'night_start';
      nightNum: number;
      actors: NightActorEntry[];
      alivePlayers: PublicPlayerInfo[];
    }
  | {
      type: 'night_action_submitted';
      actorId: string;
      targetId: string;
      actionType: NightActionType;
      note?: string | null;
    }
  | {
      type: 'day_start';
      dayCount: number;
      alivePlayers: PublicPlayerInfo[];
      newsResults?: NightResults | null;
    }
  | { type: 'nomination'; targetId: string }
  | { type: 'nomination_update'; nominations: string[] }
  | {
      type: 'vote_start';
      alivePlayers: PublicPlayerInfo[];
      nominations: string[];
    }
  | { type: 'vote_cast'; voterId: string; targetId: string | null }
  | {
      type: 'vote_update';
      votes: Record<string, string>;
      tallies: { id: string; name: string; voteCount: number }[];
    }
  | {
      type: 'elimination';
      playerId: string;
      playerName: string;
      role: RoleDefinition;
      cause: EliminationCause;
      lastWill?: string;
    }
  | { type: 'no_verdict' }
  | {
      type: 'win';
      winner: WinType;
      winnerPlayers: { id: string; name: string }[];
      allPlayers: { id: string; name: string; role: RoleDefinition; alive: boolean }[];
    };
