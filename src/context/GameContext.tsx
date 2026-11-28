/* ================================================================
   context/GameContext.tsx – Central Game State & Flow Controller
   Orchestrates: Screen routing, Local Pass & Play, Online PeerJS
   multiplayer, Night Narrator Queue, Dawn, Day, Vote, Win.
   ================================================================ */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as GameEngine from '../engine/game';
import { Network } from '../engine/network';
import {
  balanceVillagers,
  buildPresetRoleCounts,
  DEFAULT_GAME_SETTINGS,
  ROLES,
} from '../engine/roles';
import { formatTimer, useCountdownTimer } from '../hooks/useCountdownTimer';
import type {
  EliminationCause,
  GameSettings,
  LobbyPlayer,
  LogEntry,
  NetworkMessage,
  NightActionType,
  NightActorEntry,
  NightResults,
  Player,
  PublicPlayerInfo,
  RoleConfig,
  RoleDefinition,
  RoleId,
  ScreenId,
  WinType,
} from '../types/game';
import { useUI } from './UIContext';

export interface MyRoleInfo {
  role: RoleDefinition;
  mafiaTeam: { id: string; name: string }[];
  lovers: string[];
  executionerTarget: string | null;
}

export interface EliminationViewData {
  playerId: string;
  playerName: string;
  role: RoleDefinition;
  cause: EliminationCause;
  lastWill?: string;
}

export interface WinViewData {
  winner: WinType;
  winnerPlayers: { id: string; name: string }[];
  allPlayers: { id: string; name: string; role: RoleDefinition; alive: boolean }[];
}

export type LocalCoverStep = 'A' | 'B' | 'done';
export type NarratorStep = 'pre' | 'action' | 'post' | 'done' | null;

export const WIN_DATA: Record<
  WinType,
  { badge: string; title: string; subtitle: string; color: string }
> = {
  town: {
    badge: '🏆',
    title: 'Town Wins!',
    subtitle: 'Justice has prevailed',
    color: '#10b981',
  },
  mafia: {
    badge: '🔪',
    title: 'Mafia Wins!',
    subtitle: 'The shadows have taken over',
    color: '#ef4444',
  },
  jester: {
    badge: '🃏',
    title: 'Jester Wins!',
    subtitle: 'Fooled the entire town!',
    color: '#f6c90e',
  },
  serialKiller: {
    badge: '🗡️',
    title: 'Serial Killer Wins!',
    subtitle: 'No one survived the night',
    color: '#a855f7',
  },
  arsonist: {
    badge: '🔥',
    title: 'Arsonist Wins!',
    subtitle: 'Everything burned to ashes',
    color: '#f97316',
  },
  executioner: {
    badge: '⚔️',
    title: 'Executioner Wins!',
    subtitle: 'Target successfully lynched',
    color: '#6366f1',
  },
  survivor: {
    badge: '🧲',
    title: 'Survivor Wins!',
    subtitle: 'Outlasted everyone else',
    color: '#84cc16',
  },
};

export function getNightAnnouncement(actionType: NightActionType, roleName: string): string {
  const map: Record<NightActionType, string> = {
    mafia_kill: 'Mafia, open your eyes',
    sk_kill: 'Serial Killer, open your eyes',
    doctor: 'Doctor, open your eyes',
    heal: 'Doctor, open your eyes',
    guard: 'Bodyguard, open your eyes',
    investigate: 'Detective, open your eyes',
    consigliere_check: 'Consigliere, open your eyes',
    roleblock: `${roleName}, open your eyes`,
    vigilante_kill: 'Vigilante, open your eyes',
    rambo_kill: 'Rambo, open your eyes',
    spy_watch: 'Spy, open your eyes',
    vest: 'Survivor, open your eyes',
    arsonist_action: 'Arsonist, open your eyes',
    frame: 'Framer, open your eyes',
  } as Record<string, string>;
  return map[actionType] || `${roleName}, open your eyes`;
}

interface GameContextValue {
  // Navigation & mode
  currentScreen: ScreenId;
  showScreen: (screen: ScreenId) => void;
  isOnlineMode: boolean;
  isLocalMode: boolean;
  isHost: boolean;

  // Online Setup & Lobby
  onlinePlayerCount: number;
  setOnlinePlayerCount: (count: number) => void;
  onlineRoleCounts: RoleConfig;
  setOnlineRoleCounts: React.Dispatch<React.SetStateAction<RoleConfig>>;
  onlineSettings: GameSettings;
  setOnlineSettings: React.Dispatch<React.SetStateAction<GameSettings>>;
  roomCode: string | null;
  lobbyPlayers: LobbyPlayer[];
  myPlayerData: LobbyPlayer | null;
  createOnlineRoom: (hostName: string) => void;
  joinOnlineRoom: (playerName: string, code: string) => void;
  leaveLobby: () => void;
  startOnlineGame: () => void;

  // Local Pass & Play
  localRoster: LobbyPlayer[];
  addLocalPlayer: (name: string) => void;
  removeLocalPlayer: (index: number) => void;
  organizerName: string;
  setOrganizerName: (name: string) => void;
  localCoverStep: LocalCoverStep;
  localRevealIndex: number;
  localRevealPlayers: Player[];
  startLocalGame: (
    orgName: string,
    roleCounts: RoleConfig,
    settings: GameSettings
  ) => void;
  readyForLocalReveal: () => void;
  confirmLocalCloseEyes: () => void;
  finishAllLocalReveals: () => void;

  // Role Reveal
  revealPlayers: Player[];
  revealIndex: number;
  myRoleInfo: MyRoleInfo | null;
  nextRoleReveal: () => void;

  // Active Game State
  gameRoleConfig: RoleConfig;
  gameSettings: GameSettings;
  dayCount: number;
  nightCount: number;
  alivePlayers: PublicPlayerInfo[];
  gameLog: LogEntry[];
  showRolesInPlay: () => void;

  // Night Phase
  nightActionQueue: NightActorEntry[];
  nightQueueIdx: number;
  narratorStep: NarratorStep;
  clientNightAction: NightActorEntry | null;
  nightTimerDisplay: string;
  nightTimerActive: boolean;
  onNarratorReady: () => void;
  onNarratorCloseEyesNext: () => void;
  submitNightAction: (targetId: string, note?: string | null) => void;
  skipNightAction: () => void;
  finishNightPhase: () => void;

  // Dawn Phase
  dawnResults: NightResults | null;
  continueFromDawn: () => void;

  // Day Phase
  dayTimerDisplay: string;
  nominations: string[];
  nominatePlayer: (targetId: string) => void;
  triggerVote: () => void;
  openSheriffShootModal: () => void;

  // Vote Phase
  localVotes: Record<string, number>;
  updateLocalVote: (playerId: string, delta: number) => void;
  castLocalVote: () => void;
  skipLocalVote: () => void;
  selectedVoteTarget: string | null;
  setSelectedVoteTarget: (id: string | null) => void;
  hasVotedOnline: boolean;
  castOnlineVote: () => void;
  abstainOnlineVote: () => void;
  forceEndOnlineVoting: () => void;

  // Elimination & Win
  eliminationData: EliminationViewData | null;
  continueAfterElimination: () => void;
  winData: WinViewData | null;
  playAgain: () => void;
  goHome: () => void;

  // Admin sync helper
  refreshFromEngine: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function generatePlayerId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10);
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast, showModal } = useUI();

  // Screen & Mode
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('screen-loading');
  const [isOnlineMode, setIsOnlineMode] = useState(false);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [isHost, setIsHost] = useState(false);

  // Online Setup & Lobby
  const [onlinePlayerCount, setOnlinePlayerCount] = useState(6);
  const [onlineRoleCounts, setOnlineRoleCounts] = useState<RoleConfig>(() =>
    buildPresetRoleCounts(6)
  );
  const [onlineSettings, setOnlineSettings] = useState<GameSettings>({
    ...DEFAULT_GAME_SETTINGS,
    playerCount: 6,
  });
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [myPlayerData, setMyPlayerData] = useState<LobbyPlayer | null>(null);

  // Local Setup & Cover Reveal
  const [localRoster, setLocalRoster] = useState<LobbyPlayer[]>(() => {
    try {
      const saved = localStorage.getItem('mafiaLocalRoster');
      return saved ? (JSON.parse(saved) as LobbyPlayer[]) : [];
    } catch {
      return [];
    }
  });
  const [organizerName, setOrganizerName] = useState('Organizer');
  const [localCoverStep, setLocalCoverStep] = useState<LocalCoverStep>('A');
  const [localRevealIndex, setLocalRevealIndex] = useState(0);
  const [localRevealPlayers, setLocalRevealPlayers] = useState<Player[]>([]);

  // Role Reveal
  const [revealPlayers, setRevealPlayers] = useState<Player[]>([]);
  const [revealIndex, setRevealIndex] = useState(0);
  const [myRoleInfo, setMyRoleInfo] = useState<MyRoleInfo | null>(null);

  // Active Game
  const [gameRoleConfig, setGameRoleConfig] = useState<RoleConfig>({});
  const [gameSettings, setGameSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [dayCount, setDayCount] = useState(0);
  const [nightCount, setNightCount] = useState(0);
  const [alivePlayers, setAlivePlayers] = useState<PublicPlayerInfo[]>([]);
  const [gameLog, setGameLog] = useState<LogEntry[]>([]);

  // Night Phase
  const [nightActionQueue, setNightActionQueue] = useState<NightActorEntry[]>([]);
  const [nightQueueIdx, setNightQueueIdx] = useState(0);
  const [narratorStep, setNarratorStep] = useState<NarratorStep>(null);
  const [clientNightAction, setClientNightAction] = useState<NightActorEntry | null>(null);

  // Dawn & Day
  const [dawnResults, setDawnResults] = useState<NightResults | null>(null);
  const [nominations, setNominations] = useState<string[]>([]);

  // Vote
  const [localVotes, setLocalVotes] = useState<Record<string, number>>({});
  const [selectedVoteTarget, setSelectedVoteTarget] = useState<string | null>(null);
  const [hasVotedOnline, setHasVotedOnline] = useState(false);

  // Elimination & Win
  const [eliminationData, setEliminationData] = useState<EliminationViewData | null>(null);
  const [winData, setWinData] = useState<WinViewData | null>(null);

  // Refs for callbacks inside Network & Timers
  const stateRef = useRef({
    isOnlineMode,
    isLocalMode,
    isHost,
    myPlayerData,
    lobbyPlayers,
    gameSettings,
    myRoleInfo,
    nightActionQueue,
    nightQueueIdx,
    narratorStep,
  });
  stateRef.current = {
    isOnlineMode,
    isLocalMode,
    isHost,
    myPlayerData,
    lobbyPlayers,
    gameSettings,
    myRoleInfo,
    nightActionQueue,
    nightQueueIdx,
    narratorStep,
  };

  const showScreen = useCallback((screen: ScreenId) => {
    setCurrentScreen(screen);
  }, []);

  // Wire engine log listener
  useEffect(() => {
    GameEngine.setLogListener(() => {
      setGameLog([...GameEngine.getLog()]);
    });
    return () => GameEngine.setLogListener(null);
  }, []);

  // Auto-advance loading screen
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentScreen((prev) => (prev === 'screen-loading' ? 'screen-home' : prev));
    }, 2200);
    return () => window.clearTimeout(timer);
  }, []);

  // Prevent accidental reload during active game
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      const phase = GameEngine.getPhase();
      if (
        currentScreen !== 'screen-loading' &&
        currentScreen !== 'screen-home' &&
        phase !== 'setup' &&
        phase !== 'win'
      ) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [currentScreen]);

  const syncAliveFromEngine = useCallback(() => {
    setAlivePlayers(
      GameEngine.getAlivePlayers().map((p) => ({
        id: p.id,
        name: p.name,
        alive: p.alive,
        voteCount: p.voteCount,
      }))
    );
    setDayCount(GameEngine.getDayCount());
    setNightCount(GameEngine.getNightCount());
    setGameLog([...GameEngine.getLog()]);
  }, []);

  // ── Timers ───────────────────────────────────────────────────
  const handleNightTimerExpire = useCallback(() => {
    if (stateRef.current.isOnlineMode && !stateRef.current.isHost) {
      // Client auto-skips
      setClientNightAction(null);
      return;
    }
    GameEngine.skipNightAction();
    const nextIdx = stateRef.current.nightQueueIdx + 1;
    setNightQueueIdx(nextIdx);
    if (stateRef.current.isLocalMode) {
      if (nextIdx >= stateRef.current.nightActionQueue.length) {
        setNarratorStep('done');
      } else {
        setNarratorStep('pre');
      }
    }
  }, []);

  const nightTimer = useCountdownTimer(handleNightTimerExpire);

  const handleDayTimerExpire = useCallback(() => {
    if (!stateRef.current.isOnlineMode || stateRef.current.isHost) {
      triggerVoteRef.current();
    }
  }, []);

  const dayTimer = useCountdownTimer(handleDayTimerExpire);

  // ── Win Helper ───────────────────────────────────────────────
  const triggerWin = useCallback(
    (winner: WinType, customData?: WinViewData) => {
      nightTimer.stop();
      dayTimer.stop();
      GameEngine.setPhase('win');

      if (customData) {
        setWinData(customData);
      } else {
        const winners = GameEngine.getWinnerPlayers().map((p) => ({
          id: p.id,
          name: p.name,
        }));
        const allPlayers = GameEngine.getPlayers().map((p) => ({
          id: p.id,
          name: p.name,
          role: p.role,
          alive: p.alive,
        }));
        const payload: WinViewData = {
          winner,
          winnerPlayers: winners,
          allPlayers,
        };
        setWinData(payload);

        if (stateRef.current.isOnlineMode && stateRef.current.isHost) {
          Network.broadcast({
            type: 'win',
            ...payload,
          });
        }
      }
      setCurrentScreen('screen-win');
    },
    [dayTimer, nightTimer]
  );

  // ── Phase Transitions ────────────────────────────────────────
  const startDayPhase = useCallback(() => {
    nightTimer.stop();
    GameEngine.startDay();
    syncAliveFromEngine();
    setNominations([]);
    setSelectedVoteTarget(null);
    setHasVotedOnline(false);

    if (stateRef.current.isOnlineMode && stateRef.current.isHost) {
      const alive = GameEngine.getAlivePlayers().map((p) => ({
        id: p.id,
        name: p.name,
        alive: p.alive,
        voteCount: p.voteCount,
      }));
      Network.broadcast({
        type: 'day_start',
        dayCount: GameEngine.getDayCount(),
        alivePlayers: alive,
      });
    }

    setCurrentScreen('screen-day');
    dayTimer.start(stateRef.current.gameSettings.dayTime ?? 120);
  }, [dayTimer, nightTimer, syncAliveFromEngine]);

  const startNightPhase = useCallback(() => {
    dayTimer.stop();
    const queue = GameEngine.startNight();
    setNightActionQueue([...queue]);
    setNightQueueIdx(0);
    setNightCount(GameEngine.getNightCount());
    syncAliveFromEngine();

    if (stateRef.current.isOnlineMode && stateRef.current.isHost) {
      const aliveList = GameEngine.getAlivePlayers().map((p) => ({
        id: p.id,
        name: p.name,
        alive: p.alive,
      }));
      const actorList: NightActorEntry[] = queue
        .filter((a) => {
          const p = GameEngine.getPlayer(a.playerId);
          return p?.alive;
        })
        .map((a) => {
          const p = GameEngine.getPlayer(a.playerId)!;
          return {
            ...a,
            peerId: p.peerId,
            roleIcon: p.role.icon,
            roleName: a.isTeamAction ? 'Mafia' : p.role.name,
            rolePrompt: p.role.prompt,
            roleCanSelfTarget: p.role.canSelfTarget,
          };
        });

      Network.broadcast({
        type: 'night_start',
        nightNum: GameEngine.getNightCount(),
        alivePlayers: aliveList,
        actors: actorList,
      });

      // Check if host themselves has an action
      const myPeerId = Network.getMyPeerId();
      const myId = stateRef.current.myPlayerData?.id;
      const myAction = actorList.find(
        (a) => a.playerId === myId || (myPeerId && a.peerId === myPeerId)
      );
      setClientNightAction(myAction ?? null);
      setNarratorStep(actorList.length === 0 ? 'done' : null);
      if (myAction) {
        nightTimer.start(stateRef.current.gameSettings.nightTime ?? 30);
      }
    } else if (stateRef.current.isLocalMode) {
      setClientNightAction(null);
      if (queue.length === 0) {
        setNarratorStep('done');
      } else {
        setNarratorStep('pre');
      }
    } else {
      // Offline single-device mode
      setClientNightAction(null);
      setNarratorStep(queue.length === 0 ? 'done' : 'action');
      if (queue.length > 0) {
        nightTimer.start(stateRef.current.gameSettings.nightTime ?? 30);
      }
    }

    setCurrentScreen('screen-night');
  }, [dayTimer, nightTimer, syncAliveFromEngine]);

  const finishNightPhase = useCallback(() => {
    nightTimer.stop();
    const results = GameEngine.resolveNightActions();
    setDawnResults(results);
    syncAliveFromEngine();
    setCurrentScreen('screen-dawn');
  }, [nightTimer, syncAliveFromEngine]);

  const continueFromDawn = useCallback(() => {
    const winner = GameEngine.checkWinCondition();
    if (winner) {
      triggerWin(winner);
    } else {
      startDayPhase();
    }
  }, [startDayPhase, triggerWin]);

  const showElimination = useCallback(
    (player: Player, cause: EliminationCause) => {
      dayTimer.stop();
      nightTimer.stop();
      GameEngine.eliminatePlayer(player.id, cause);
      syncAliveFromEngine();

      const data: EliminationViewData = {
        playerId: player.id,
        playerName: player.name,
        role: player.role,
        cause,
        lastWill: player.lastWill,
      };
      setEliminationData(data);

      if (stateRef.current.isOnlineMode && stateRef.current.isHost) {
        Network.broadcast({
          type: 'elimination',
          ...data,
        });
      }

      setCurrentScreen('screen-elimination');
    },
    [dayTimer, nightTimer, syncAliveFromEngine]
  );

  const showNoVerdict = useCallback(() => {
    showModal({
      header: '⚖️ No Verdict',
      body: (
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          The town could not reach a majority. No one was eliminated today.
        </p>
      ),
      buttons: [
        {
          text: '🌙 Proceed to Night',
          className: 'btn-primary',
          action: () => {
            if (!stateRef.current.isOnlineMode || stateRef.current.isHost) {
              startNightPhase();
            }
          },
        },
      ],
    });
  }, [showModal, startNightPhase]);

  const triggerVote = useCallback(() => {
    dayTimer.stop();
    GameEngine.setPhase('vote');
    const alive = GameEngine.getAlivePlayers();
    setAlivePlayers(
      alive.map((p) => ({ id: p.id, name: p.name, alive: p.alive, voteCount: p.voteCount }))
    );
    setSelectedVoteTarget(null);
    setHasVotedOnline(false);

    if (!stateRef.current.isOnlineMode) {
      const initial: Record<string, number> = {};
      alive.forEach((p) => {
        initial[p.id] = 0;
      });
      setLocalVotes(initial);
    } else if (stateRef.current.isHost) {
      Network.broadcast({
        type: 'vote_start',
        alivePlayers: alive.map((p) => ({
          id: p.id,
          name: p.name,
          alive: p.alive,
          voteCount: p.voteCount,
        })),
        nominations: GameEngine.getState().nominatedPlayers,
      });
    }

    setCurrentScreen('screen-vote');
  }, [dayTimer]);

  const triggerVoteRef = useRef(triggerVote);
  triggerVoteRef.current = triggerVote;

  // ── Network Message Handling ─────────────────────────────────
  const handleNetworkMessage = useCallback(
    (peerId: string, data: NetworkMessage) => {
      if (!data || !data.type) return;

      if (Network.getIsHost()) {
        switch (data.type) {
          case 'player_join': {
            const player: LobbyPlayer = { ...data.player, peerId };
            setLobbyPlayers((prev) => {
              const filtered = prev.filter((p) => p.peerId !== peerId);
              const next = [...filtered, player];
              Network.broadcast({ type: 'lobby_update', players: next });
              return next;
            });
            showToast(`${player.name} joined!`);
            break;
          }
          case 'player_left': {
            setLobbyPlayers((prev) => {
              const next = prev.filter((p) => p.peerId !== peerId);
              Network.broadcast({ type: 'lobby_update', players: next });
              return next;
            });
            break;
          }
          case 'night_action_submitted': {
            GameEngine.submitNightAction(
              data.actorId,
              data.targetId,
              data.actionType,
              data.note ?? null
            );
            // Check if all alive queued actors submitted
            const state = GameEngine.getState();
            const aliveActors = state.nightActionQueue.filter((a) => {
              const p = GameEngine.getPlayer(a.playerId);
              return p?.alive;
            });
            const allDone = aliveActors.every((a) => Boolean(state.nightActions[a.playerId]));
            if (allDone) {
              finishNightPhase();
            }
            break;
          }
          case 'nomination': {
            GameEngine.nominatePlayer(data.targetId);
            const noms = [...GameEngine.getState().nominatedPlayers];
            setNominations(noms);
            Network.broadcast({ type: 'nomination_update', nominations: noms });
            break;
          }
          case 'vote_cast': {
            if (data.targetId === null) {
              GameEngine.abstainVote(data.voterId);
            } else {
              GameEngine.castVote(data.voterId, data.targetId);
            }
            const state = GameEngine.getState();
            const tallies = GameEngine.getAlivePlayers().map((p) => ({
              id: p.id,
              name: p.name,
              voteCount: p.voteCount,
            }));
            setAlivePlayers(
              GameEngine.getAlivePlayers().map((p) => ({
                id: p.id,
                name: p.name,
                alive: p.alive,
                voteCount: p.voteCount,
              }))
            );
            Network.broadcast({
              type: 'vote_update',
              votes: { ...state.votes },
              tallies,
            });
            // Auto-resolve if all alive players have voted
            const aliveCount = GameEngine.getAlivePlayers().length;
            if (Object.keys(state.votes).length >= aliveCount) {
              const eliminated = GameEngine.resolveVote();
              if (eliminated) {
                showElimination(eliminated, 'voted_out');
              } else {
                Network.broadcast({ type: 'no_verdict' });
                showNoVerdict();
              }
            }
            break;
          }
        }
      } else {
        // Client message handler
        switch (data.type) {
          case 'lobby_update':
            setLobbyPlayers(data.players);
            break;

          case 'game_start': {
            setGameSettings(data.settings);
            setGameRoleConfig(data.roleConfig);
            setLobbyPlayers(data.players);
            setAlivePlayers(
              data.players.map((p) => ({ id: p.id, name: p.name, alive: true, voteCount: 0 }))
            );
            break;
          }

          case 'your_role': {
            setMyRoleInfo({
              role: data.role,
              mafiaTeam: data.mafiaTeam,
              lovers: data.lovers ?? [],
              executionerTarget: data.executionerTarget ?? null,
            });
            const me = stateRef.current.myPlayerData;
            setRevealPlayers([
              {
                id: me?.id ?? 'me',
                name: me?.name ?? 'You',
                peerId: Network.getMyPeerId(),
                isHost: false,
                role: data.role,
                alive: true,
                eliminated: false,
                lastWill: '',
                voteCount: 0,
                selfHealUsed: false,
                vests: data.role.vests ?? 0,
                vigilanteGuilt: false,
              },
            ]);
            setRevealIndex(0);
            setCurrentScreen('screen-role-reveal');
            break;
          }

          case 'night_start': {
            dayTimer.stop();
            setNightCount(data.nightNum);
            setAlivePlayers(data.alivePlayers);
            const myPeerId = Network.getMyPeerId();
            const myId = stateRef.current.myPlayerData?.id;
            const myAction = data.actors.find(
              (a) => a.playerId === myId || (myPeerId && a.peerId === myPeerId)
            );
            setClientNightAction(myAction ?? null);
            setNarratorStep(null);
            if (myAction) {
              nightTimer.start(stateRef.current.gameSettings.nightTime ?? 30);
            }
            setCurrentScreen('screen-night');
            break;
          }

          case 'day_start': {
            nightTimer.stop();
            setDayCount(data.dayCount);
            setAlivePlayers(data.alivePlayers);
            setNominations([]);
            setSelectedVoteTarget(null);
            setHasVotedOnline(false);
            setCurrentScreen('screen-day');
            dayTimer.start(stateRef.current.gameSettings.dayTime ?? 120);
            break;
          }

          case 'nomination_update':
            setNominations(data.nominations);
            break;

          case 'vote_start':
            dayTimer.stop();
            setAlivePlayers(data.alivePlayers);
            setNominations(data.nominations);
            setSelectedVoteTarget(null);
            setHasVotedOnline(false);
            setCurrentScreen('screen-vote');
            break;

          case 'vote_update':
            setAlivePlayers((prev) =>
              prev.map((p) => {
                const match = data.tallies.find((t) => t.id === p.id);
                return match ? { ...p, voteCount: match.voteCount } : p;
              })
            );
            break;

          case 'elimination':
            dayTimer.stop();
            nightTimer.stop();
            setEliminationData({
              playerId: data.playerId,
              playerName: data.playerName,
              role: data.role,
              cause: data.cause,
              lastWill: data.lastWill,
            });
            setCurrentScreen('screen-elimination');
            break;

          case 'no_verdict':
            showNoVerdict();
            break;

          case 'win':
            triggerWin(data.winner, {
              winner: data.winner,
              winnerPlayers: data.winnerPlayers,
              allPlayers: data.allPlayers,
            });
            break;
        }
      }
    },
    [dayTimer, finishNightPhase, nightTimer, showElimination, showNoVerdict, showToast, triggerWin]
  );

  useEffect(() => {
    Network.init(handleNetworkMessage);
  }, [handleNetworkMessage]);

  // ── Online Lobby Actions ─────────────────────────────────────
  const createOnlineRoom = useCallback(
    (hostName: string) => {
      const trimmed = hostName.trim();
      if (!trimmed) {
        showToast('Enter your name!', 'error');
        return;
      }

      const balanced = balanceVillagers(onlineRoleCounts, onlinePlayerCount);
      const settings: GameSettings = {
        ...onlineSettings,
        playerCount: onlinePlayerCount,
      };
      setGameRoleConfig(balanced);
      setGameSettings(settings);
      setIsOnlineMode(true);
      setIsLocalMode(false);
      setIsHost(true);

      const hostPlayer: LobbyPlayer = {
        id: generatePlayerId(),
        name: trimmed,
        peerId: 'host',
        isHost: true,
      };
      setMyPlayerData(hostPlayer);

      showToast('Creating room...');
      Network.createRoom((res) => {
        if (res.success && res.roomCode) {
          setRoomCode(res.roomCode);
          setLobbyPlayers([hostPlayer]);
          setCurrentScreen('screen-lobby');
          showToast(`Room ${res.roomCode} created!`, 'success');
        } else {
          showToast(res.error || 'Failed to create room', 'error');
        }
      });
    },
    [onlinePlayerCount, onlineRoleCounts, onlineSettings, showToast]
  );

  const joinOnlineRoom = useCallback(
    (playerName: string, code: string) => {
      const trimmed = playerName.trim();
      const cleanCode = code.trim().toUpperCase();
      if (!trimmed) {
        showToast('Enter your name!', 'error');
        return;
      }
      if (cleanCode.length !== 6) {
        showToast('Enter a 6-digit room code!', 'error');
        return;
      }

      const player: LobbyPlayer = {
        id: generatePlayerId(),
        name: trimmed,
        peerId: null,
        isHost: false,
      };
      setMyPlayerData(player);
      setIsOnlineMode(true);
      setIsLocalMode(false);
      setIsHost(false);
      showToast('Connecting to room...');

      Network.joinRoom(cleanCode, trimmed, (res) => {
        if (res.success) {
          setRoomCode(cleanCode);
          setCurrentScreen('screen-lobby');
          Network.sendToHost({ type: 'player_join', player });
        } else {
          showToast(res.error || 'Could not connect!', 'error');
        }
      });
    },
    [showToast]
  );

  const leaveLobby = useCallback(() => {
    Network.disconnect();
    setRoomCode(null);
    setLobbyPlayers([]);
    setIsOnlineMode(false);
    setIsHost(false);
    setCurrentScreen('screen-home');
  }, []);

  const startOnlineGame = useCallback(() => {
    if (lobbyPlayers.length < 5) {
      showToast('Need at least 5 players!', 'error');
      return;
    }

    const balanced = balanceVillagers(gameRoleConfig, lobbyPlayers.length);
    setGameRoleConfig(balanced);
    const updatedSettings: GameSettings = {
      ...gameSettings,
      playerCount: lobbyPlayers.length,
    };
    setGameSettings(updatedSettings);

    const state = GameEngine.initGame(lobbyPlayers, updatedSettings, balanced);
    syncAliveFromEngine();

    Network.broadcast({
      type: 'game_start',
      players: lobbyPlayers,
      settings: updatedSettings,
      roleConfig: balanced,
    });

    const mafiaTeam = state.players
      .filter((p) => p.role.team === 'mafia')
      .map((p) => ({ id: p.id, name: p.name }));
    const loverNames = state.players
      .filter((p) => p.role.id === 'lover')
      .map((p) => p.name);

    state.players.forEach((p) => {
      if (p.peerId && p.peerId !== 'host') {
        Network.send(p.peerId, {
          type: 'your_role',
          role: p.role,
          mafiaTeam: p.role.team === 'mafia' ? mafiaTeam : [],
          lovers:
            p.role.id === 'lover'
              ? loverNames.filter((n) => n !== p.name)
              : [],
          executionerTarget:
            p.role.id === 'executioner' ? state.executionerTarget : null,
        });
      }
    });

    const hostPlayer = state.players.find((p) => p.isHost) || state.players[0];
    setMyRoleInfo({
      role: hostPlayer.role,
      mafiaTeam: hostPlayer.role.team === 'mafia' ? mafiaTeam : [],
      lovers:
        hostPlayer.role.id === 'lover'
          ? loverNames.filter((n) => n !== hostPlayer.name)
          : [],
      executionerTarget:
        hostPlayer.role.id === 'executioner' ? state.executionerTarget : null,
    });
    setRevealPlayers([hostPlayer]);
    setRevealIndex(0);
    setCurrentScreen('screen-role-reveal');
  }, [gameRoleConfig, gameSettings, lobbyPlayers, showToast, syncAliveFromEngine]);

  // ── Local Pass & Play Actions ────────────────────────────────
  const addLocalPlayer = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) {
        showToast('Enter a name!', 'error');
        return;
      }
      if (localRoster.length >= 20) {
        showToast('Max players reached (20)!', 'error');
        return;
      }
      if (localRoster.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
        showToast('Name already used!', 'error');
        return;
      }
      const idx = localRoster.length;
      const next: LobbyPlayer[] = [
        ...localRoster,
        { id: `p${idx}`, name: trimmed, peerId: `p${idx}`, isHost: idx === 0 },
      ];
      setLocalRoster(next);
      localStorage.setItem('mafiaLocalRoster', JSON.stringify(next));
    },
    [localRoster, showToast]
  );

  const removeLocalPlayer = useCallback(
    (index: number) => {
      const next = localRoster
        .filter((_, i) => i !== index)
        .map((p, i) => ({
          ...p,
          id: `p${i}`,
          peerId: `p${i}`,
          isHost: i === 0,
        }));
      setLocalRoster(next);
      localStorage.setItem('mafiaLocalRoster', JSON.stringify(next));
    },
    [localRoster]
  );

  const startLocalGame = useCallback(
    (orgName: string, roleCounts: RoleConfig, settings: GameSettings) => {
      if (localRoster.length < 5) {
        showToast('Need at least 5 players!', 'error');
        return;
      }

      const nonVillagers = Object.entries(roleCounts)
        .filter(([id]) => id !== 'villager')
        .reduce((sum, [, qty]) => sum + (qty || 0), 0);

      if (nonVillagers > localRoster.length) {
        showToast(
          `Too many specific roles (${nonVillagers}) for ${localRoster.length} players!`,
          'error'
        );
        return;
      }

      const balanced = balanceVillagers(roleCounts, localRoster.length);
      const finalSettings: GameSettings = {
        ...settings,
        playerCount: localRoster.length,
      };

      setOrganizerName(orgName.trim() || 'Organizer');
      setGameRoleConfig(balanced);
      setGameSettings(finalSettings);
      setIsLocalMode(true);
      setIsOnlineMode(false);
      setIsHost(true);

      const state = GameEngine.initGame(localRoster, finalSettings, balanced);
      syncAliveFromEngine();

      setLocalRevealPlayers(state.players);
      setLocalRevealIndex(0);
      setLocalCoverStep('A');
      setCurrentScreen('screen-role-cover');
    },
    [localRoster, showToast, syncAliveFromEngine]
  );

  const readyForLocalReveal = useCallback(() => {
    const player = localRevealPlayers[localRevealIndex];
    if (!player) return;
    setRevealPlayers([player]);
    setRevealIndex(0);
    setCurrentScreen('screen-role-reveal');
  }, [localRevealIndex, localRevealPlayers]);

  const confirmLocalCloseEyes = useCallback(() => {
    const nextIdx = localRevealIndex + 1;
    setLocalRevealIndex(nextIdx);
    if (nextIdx >= localRevealPlayers.length) {
      setLocalCoverStep('done');
    } else {
      setLocalCoverStep('A');
    }
  }, [localRevealIndex, localRevealPlayers.length]);

  const finishAllLocalReveals = useCallback(() => {
    if (gameSettings.startPhase === 'day') {
      startDayPhase();
    } else {
      startNightPhase();
    }
  }, [gameSettings.startPhase, startDayPhase, startNightPhase]);

  const nextRoleReveal = useCallback(() => {
    if (isLocalMode) {
      setLocalCoverStep('B');
      setCurrentScreen('screen-role-cover');
      return;
    }

    const nextIdx = revealIndex + 1;
    if (nextIdx < revealPlayers.length) {
      setRevealIndex(nextIdx);
    } else if (!isOnlineMode || isHost) {
      if (gameSettings.startPhase === 'day') {
        startDayPhase();
      } else {
        startNightPhase();
      }
    }
  }, [
    gameSettings.startPhase,
    isHost,
    isLocalMode,
    isOnlineMode,
    revealIndex,
    revealPlayers.length,
    startDayPhase,
    startNightPhase,
  ]);

  // ── Night Actions ────────────────────────────────────────────
  const onNarratorReady = useCallback(() => {
    setNarratorStep('action');
    nightTimer.start(gameSettings.nightTime ?? 30);
  }, [gameSettings.nightTime, nightTimer]);

  const submitNightAction = useCallback(
    (targetId: string, note: string | null = null) => {
      nightTimer.stop();
      if (isOnlineMode) {
        const actor = clientNightAction;
        if (!actor) return;
        if (isHost) {
          GameEngine.submitNightAction(actor.playerId, targetId, actor.actionType, note);
          setClientNightAction(null);
          const state = GameEngine.getState();
          const aliveActors = state.nightActionQueue.filter((a) => {
            const p = GameEngine.getPlayer(a.playerId);
            return p?.alive;
          });
          if (aliveActors.every((a) => Boolean(state.nightActions[a.playerId]))) {
            finishNightPhase();
          }
        } else {
          Network.sendToHost({
            type: 'night_action_submitted',
            actorId: actor.playerId,
            targetId,
            actionType: actor.actionType,
            note,
          });
          setClientNightAction(null);
        }
        return;
      }

      const actor = nightActionQueue[nightQueueIdx];
      if (!actor) return;
      GameEngine.submitNightAction(actor.playerId, targetId, actor.actionType, note);

      if (isLocalMode) {
        setNarratorStep('post');
      } else {
        const nextIdx = nightQueueIdx + 1;
        setNightQueueIdx(nextIdx);
        if (nextIdx >= nightActionQueue.length) {
          finishNightPhase();
        } else {
          nightTimer.start(gameSettings.nightTime ?? 30);
        }
      }
    },
    [
      clientNightAction,
      finishNightPhase,
      gameSettings.nightTime,
      isHost,
      isLocalMode,
      isOnlineMode,
      nightActionQueue,
      nightQueueIdx,
      nightTimer,
    ]
  );

  const skipNightAction = useCallback(() => {
    nightTimer.stop();
    if (isOnlineMode) {
      const actor = clientNightAction;
      if (!actor) return;
      if (isHost) {
        GameEngine.skipNightAction();
        setClientNightAction(null);
      } else {
        Network.sendToHost({
          type: 'night_action_submitted',
          actorId: actor.playerId,
          targetId: '',
          actionType: actor.actionType,
          note: null,
        });
        setClientNightAction(null);
      }
      return;
    }

    GameEngine.skipNightAction();
    if (isLocalMode) {
      setNarratorStep('post');
    } else {
      const nextIdx = nightQueueIdx + 1;
      setNightQueueIdx(nextIdx);
      if (nextIdx >= nightActionQueue.length) {
        finishNightPhase();
      } else {
        nightTimer.start(gameSettings.nightTime ?? 30);
      }
    }
  }, [
    clientNightAction,
    finishNightPhase,
    gameSettings.nightTime,
    isHost,
    isLocalMode,
    isOnlineMode,
    nightActionQueue.length,
    nightQueueIdx,
    nightTimer,
  ]);

  const onNarratorCloseEyesNext = useCallback(() => {
    const nextIdx = nightQueueIdx + 1;
    setNightQueueIdx(nextIdx);
    if (nextIdx >= nightActionQueue.length) {
      setNarratorStep('done');
    } else {
      setNarratorStep('pre');
    }
  }, [nightActionQueue.length, nightQueueIdx]);

  // ── Day Actions ──────────────────────────────────────────────
  const nominatePlayer = useCallback(
    (targetId: string) => {
      if (isOnlineMode && !isHost) {
        Network.sendToHost({ type: 'nomination', targetId });
        return;
      }
      GameEngine.nominatePlayer(targetId);
      const noms = [...GameEngine.getState().nominatedPlayers];
      setNominations(noms);
      if (isOnlineMode && isHost) {
        Network.broadcast({ type: 'nomination_update', nominations: noms });
      }
    },
    [isHost, isOnlineMode]
  );

  const openSheriffShootModal = useCallback(() => {
    const alive = GameEngine.getAlivePlayers();
    const sheriff = alive.find((p) => p.role.id === 'sheriff');
    if (!sheriff) {
      showToast('No alive Sheriff in this game.', 'error');
      return;
    }
    const targets = alive.filter((p) => p.id !== sheriff.id);

    showModal({
      header: '<h3>⭐ Sheriff Shoot</h3>',
      body: (
        <div>
          <p style={{ marginBottom: '0.8rem', color: 'var(--text-secondary)' }}>
            Choose a suspect to shoot. If they are innocent and Sheriff&apos;s Badge is on,{' '}
            {sheriff.name} dies too!
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {targets.map((t) => (
              <button
                key={t.id}
                className="btn btn-secondary"
                onClick={() => {
                  GameEngine.sheriffShoot(sheriff.id, t.id);
                  syncAliveFromEngine();
                  const winner = GameEngine.checkWinCondition();
                  if (winner) {
                    triggerWin(winner);
                  } else {
                    showToast(`Sheriff shot ${t.name}!`);
                  }
                }}
              >
                🔫 Shoot {t.name}
              </button>
            ))}
          </div>
        </div>
      ),
      buttons: [{ text: 'Cancel', className: 'btn-ghost' }],
    });
  }, [showModal, showToast, syncAliveFromEngine, triggerWin]);

  // ── Vote Actions ─────────────────────────────────────────────
  const updateLocalVote = useCallback((playerId: string, delta: number) => {
    setLocalVotes((prev) => ({
      ...prev,
      [playerId]: Math.max(0, (prev[playerId] ?? 0) + delta),
    }));
  }, []);

  const castLocalVote = useCallback(() => {
    const alive = GameEngine.getAlivePlayers();
    alive.forEach((p) => {
      p.voteCount = localVotes[p.id] ?? 0;
    });
    const eliminated = GameEngine.resolveVote();
    if (eliminated) {
      showElimination(eliminated, 'voted_out');
    } else {
      showNoVerdict();
    }
  }, [localVotes, showElimination, showNoVerdict]);

  const skipLocalVote = useCallback(() => {
    showNoVerdict();
  }, [showNoVerdict]);

  const castOnlineVote = useCallback(() => {
    if (!selectedVoteTarget || !myPlayerData) return;
    setHasVotedOnline(true);
    if (isHost) {
      handleNetworkMessage('host', {
        type: 'vote_cast',
        voterId: myPlayerData.id,
        targetId: selectedVoteTarget,
      });
    } else {
      Network.sendToHost({
        type: 'vote_cast',
        voterId: myPlayerData.id,
        targetId: selectedVoteTarget,
      });
    }
  }, [handleNetworkMessage, isHost, myPlayerData, selectedVoteTarget]);

  const abstainOnlineVote = useCallback(() => {
    if (!myPlayerData) return;
    setHasVotedOnline(true);
    if (isHost) {
      handleNetworkMessage('host', {
        type: 'vote_cast',
        voterId: myPlayerData.id,
        targetId: null,
      });
    } else {
      Network.sendToHost({
        type: 'vote_cast',
        voterId: myPlayerData.id,
        targetId: null,
      });
    }
  }, [handleNetworkMessage, isHost, myPlayerData]);

  const forceEndOnlineVoting = useCallback(() => {
    if (!isOnlineMode || !isHost) return;
    const eliminated = GameEngine.resolveVote();
    if (eliminated) {
      showElimination(eliminated, 'voted_out');
    } else {
      Network.broadcast({ type: 'no_verdict' });
      showNoVerdict();
    }
  }, [isHost, isOnlineMode, showElimination, showNoVerdict]);

  // ── Elimination & Restart ────────────────────────────────────
  const continueAfterElimination = useCallback(() => {
    if (isOnlineMode && !isHost) return;
    const winner = GameEngine.checkWinCondition();
    if (winner) {
      triggerWin(winner);
    } else {
      startNightPhase();
    }
  }, [isHost, isOnlineMode, startNightPhase, triggerWin]);

  const playAgain = useCallback(() => {
    showModal({
      header: '<h3>🔄 Play Again?</h3>',
      body: (
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          Return to setup to start a fresh round with your group?
        </p>
      ),
      buttons: [
        { text: 'Cancel', className: 'btn-ghost' },
        {
          text: 'New Game',
          className: 'btn-primary',
          action: () => {
            dayTimer.stop();
            nightTimer.stop();
            GameEngine.setPhase('setup');
            if (isOnlineMode) {
              setCurrentScreen('screen-lobby');
            } else if (isLocalMode) {
              setCurrentScreen('screen-local');
            } else {
              setCurrentScreen('screen-home');
            }
          },
        },
      ],
    });
  }, [dayTimer, isLocalMode, isOnlineMode, nightTimer, showModal]);

  const goHome = useCallback(() => {
    dayTimer.stop();
    nightTimer.stop();
    Network.disconnect();
    GameEngine.setPhase('setup');
    setIsOnlineMode(false);
    setIsLocalMode(false);
    setIsHost(false);
    setRoomCode(null);
    setCurrentScreen('screen-home');
  }, [dayTimer, nightTimer]);

  const showRolesInPlay = useCallback(() => {
    const entries = Object.entries(gameRoleConfig)
      .filter(([, count]) => (count ?? 0) > 0)
      .sort(([a], [b]) => {
        const order = Object.keys(ROLES);
        return order.indexOf(a) - order.indexOf(b);
      });

    showModal({
      header: '<h3>📜 Roles in Play</h3>',
      body: (
        <div>
          <div style={{ maxHeight: '50vh', overflowY: 'auto', marginBottom: '1rem', textAlign: 'left' }}>
            {entries.map(([roleId, count]) => {
              const roleDef = ROLES[roleId as RoleId];
              if (!roleDef) return null;
              return (
                <div
                  key={roleId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.5rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{roleDef.icon}</span>
                    <span style={{ color: roleDef.color, fontWeight: 'bold' }}>
                      {roleDef.name}
                    </span>
                  </div>
                  <div style={{ fontWeight: 'bold' }}>x{count}</div>
                </div>
              );
            })}
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            This is the starting configuration. Some players may have been eliminated!
          </p>
        </div>
      ),
      buttons: [{ text: 'Close', className: 'btn-ghost' }],
    });
  }, [gameRoleConfig, showModal]);

  return (
    <GameContext.Provider
      value={{
        currentScreen,
        showScreen,
        isOnlineMode,
        isLocalMode,
        isHost,
        onlinePlayerCount,
        setOnlinePlayerCount,
        onlineRoleCounts,
        setOnlineRoleCounts,
        onlineSettings,
        setOnlineSettings,
        roomCode,
        lobbyPlayers,
        myPlayerData,
        createOnlineRoom,
        joinOnlineRoom,
        leaveLobby,
        startOnlineGame,
        localRoster,
        addLocalPlayer,
        removeLocalPlayer,
        organizerName,
        setOrganizerName,
        localCoverStep,
        localRevealIndex,
        localRevealPlayers,
        startLocalGame,
        readyForLocalReveal,
        confirmLocalCloseEyes,
        finishAllLocalReveals,
        revealPlayers,
        revealIndex,
        myRoleInfo,
        nextRoleReveal,
        gameRoleConfig,
        gameSettings,
        dayCount,
        nightCount,
        alivePlayers,
        gameLog,
        showRolesInPlay,
        nightActionQueue,
        nightQueueIdx,
        narratorStep,
        clientNightAction,
        nightTimerDisplay: formatTimer(nightTimer.secondsLeft),
        nightTimerActive: (gameSettings.nightTime ?? 30) > 0 && nightTimer.secondsLeft !== null,
        onNarratorReady,
        onNarratorCloseEyesNext,
        submitNightAction,
        skipNightAction,
        finishNightPhase,
        dawnResults,
        continueFromDawn,
        dayTimerDisplay: formatTimer(dayTimer.secondsLeft),
        nominations,
        nominatePlayer,
        triggerVote,
        openSheriffShootModal,
        localVotes,
        updateLocalVote,
        castLocalVote,
        skipLocalVote,
        selectedVoteTarget,
        setSelectedVoteTarget,
        hasVotedOnline,
        castOnlineVote,
        abstainOnlineVote,
        forceEndOnlineVoting,
        eliminationData,
        continueAfterElimination,
        winData,
        playAgain,
        goHome,
        refreshFromEngine: syncAliveFromEngine,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
