/* ================================================================
   engine/game.ts – Pure Game Engine (zero DOM dependencies)
   Manages: state, phase transitions, night actions, voting, win detection
   ================================================================ */

import type {
  EliminationCause,
  GamePhase,
  GameSettings,
  GameState,
  LobbyPlayer,
  LogEntry,
  NightActionType,
  NightActorEntry,
  NightResults,
  Player,
  RoleConfig,
  RoleId,
  WinType,
} from '../types/game';
import { buildRoleDeck, ROLES, shuffleDeck } from './roles';

export type LogListener = (msg: string, important: boolean) => void;

const MAFIA_ROLES: RoleId[] = ['mafioso', 'godfather', 'consort', 'consigliere', 'framer'];

const CAUSE_MESSAGES: Record<EliminationCause, (name: string) => string> = {
  voted_out: (name) => `⚖️ ${name} was voted out by the town.`,
  mafia_kill: (name) => `🔪 ${name} was killed by the Mafia.`,
  sk_kill: (name) => `🗡️ ${name} was killed by the Serial Killer.`,
  vigilante_kill: (name) => `🏹 ${name} was shot by the Vigilante.`,
  vigilante_guilt: (name) => `😔 ${name} (Vigilante) died of guilt.`,
  sheriff_shot: (name) => `⭐ ${name} was shot by the Sheriff.`,
  heartbreak: (name) => `💔 ${name} died of a broken heart.`,
  arsonist_ignite: (name) => `🔥 ${name} was incinerated by the Arsonist.`,
  rambo_kill: (name) => `💥 ${name} was blown away by Rambo.`,
  saint_retribution: (name) => `⚡ ${name} was struck down by divine retribution.`,
};

function createInitialState(): GameState {
  return {
    phase: 'lobby',
    round: 0,
    dayCount: 0,
    nightCount: 0,
    players: [],
    settings: {},
    nightActions: {},
    pendingNightResults: null,
    votes: {},
    nominatedPlayers: [],
    mafiaTeamIds: [],
    executionerTarget: null,
    log: [],
    winner: null,
    winnerPlayers: [],
    roleRevealQueue: [],
    roleRevealIndex: 0,
    nightActionQueue: [],
    nightQueueIndex: 0,
  };
}

let state: GameState = createInitialState();
let logListener: LogListener | null = null;

export function setLogListener(listener: LogListener | null): void {
  logListener = listener;
}

export function addLog(msg: string, important = false): void {
  const entry: LogEntry = { msg, important, time: Date.now() };
  state.log.push(entry);
  if (logListener) logListener(msg, important);
}

export function getPlayer(id: string): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function getAlivePlayers(): Player[] {
  return state.players.filter((p) => p.alive);
}

export function getMafiaPlayers(): Player[] {
  return state.players.filter((p) => MAFIA_ROLES.includes(p.role.id) && p.alive);
}

export function getTownPlayers(): Player[] {
  return state.players.filter((p) => p.role.team === 'town' && p.alive);
}

export function getNeutralPlayers(): Player[] {
  return state.players.filter((p) => p.role.team === 'neutral' && p.alive);
}

export function initGame(
  players: LobbyPlayer[],
  settings: Partial<GameSettings>,
  roleConfig: RoleConfig
): GameState {
  const deck = buildRoleDeck(roleConfig);
  shuffleDeck(deck);

  if (deck.length !== players.length) {
    console.warn('[Game] Deck size mismatch:', deck.length, 'vs', players.length);
  }

  state = createInitialState();

  state.players = players.map((p, i) => {
    const role = deck[i] ? { ...deck[i] } : { ...ROLES.villager };
    return {
      ...p,
      role,
      alive: true,
      eliminated: false,
      lastWill: '',
      voteCount: 0,
      selfHealUsed: false,
      vests: role.id === 'survivor' ? (role.vests ?? 4) : 0,
      vigilanteGuilt: false,
      doused: false,
    };
  });

  const executioner = state.players.find((p) => p.role.id === 'executioner');
  if (executioner) {
    const townPlayers = state.players.filter(
      (p) => p.role.team === 'town' && p.id !== executioner.id
    );
    if (townPlayers.length > 0) {
      state.executionerTarget =
        townPlayers[Math.floor(Math.random() * townPlayers.length)].id;
    }
  }

  state.settings = { ...settings };
  state.phase = 'roleReveal';
  state.roleRevealQueue = [...state.players];
  state.roleRevealIndex = 0;

  return state;
}

export function getCurrentRevealPlayer(): Player | null {
  return state.roleRevealQueue[state.roleRevealIndex] || null;
}

export function nextRevealPlayer(): Player | null {
  state.roleRevealIndex++;
  if (state.roleRevealIndex >= state.roleRevealQueue.length) {
    return null;
  }
  return state.roleRevealQueue[state.roleRevealIndex];
}

export function startNight(): NightActorEntry[] {
  state.phase = 'night';
  state.nightCount++;
  state.nightActions = {};
  state.pendingNightResults = null;
  state.nightActionQueue = [];

  // Group Mafia kill as one team action
  const mafiaAll = state.players.filter((p) => p.role.team === 'mafia');
  const mafiaAlive = getMafiaPlayers();
  if (mafiaAll.length > 0) {
    const mafiaRep =
      mafiaAlive.find((p) => p.role.id === 'godfather') ||
      mafiaAlive[0] ||
      mafiaAll[0];
    state.nightActionQueue.push({
      playerId: mafiaRep.id,
      peerId: mafiaRep.peerId,
      actionType: 'mafia_kill',
      isTeamAction: true,
      roleIcon: mafiaRep.role.icon,
      roleName: 'Mafia',
      rolePrompt: mafiaRep.role.prompt,
      roleCanSelfTarget: false,
    });
  }

  const roleActionOrder: RoleId[] = [
    'escort',
    'consort',
    'framer',
    'consigliere',
    'serialKiller',
    'arsonist',
    'doctor',
    'bodyguard',
    'vigilante',
    'rambo',
    'detective',
    'spy',
    'survivor',
  ];

  for (const roleId of roleActionOrder) {
    const player = state.players.find((p) => p.role.id === roleId);
    if (player && player.role.nightAction) {
      state.nightActionQueue.push({
        playerId: player.id,
        peerId: player.peerId,
        actionType: player.role.nightAction,
        isTeamAction: false,
        roleIcon: player.role.icon,
        roleName: player.role.name,
        rolePrompt: player.role.prompt,
        roleCanSelfTarget: player.role.canSelfTarget,
      });
    }
  }

  state.nightQueueIndex = 0;
  return state.nightActionQueue;
}

export function getCurrentNightActor(): NightActorEntry | null {
  if (state.nightQueueIndex >= state.nightActionQueue.length) return null;
  return state.nightActionQueue[state.nightQueueIndex];
}

export function submitNightAction(
  actorId: string,
  targetId: string,
  actionType: NightActionType,
  note: string | null = null
): void {
  state.nightActions[actorId] = { targetId, actionType, note };
  state.nightQueueIndex++;
}

export function skipNightAction(): void {
  state.nightQueueIndex++;
}

export function resolveNightActions(): NightResults {
  const actions = state.nightActions;
  const results: NightResults = {
    killed: null,
    saved: null,
    investigated: {},
    roleblocked: [],
    guarded: null,
    guardianDied: null,
    vigilanteKill: null,
    skKill: null,
    ramboKill: null,
    arsonistKills: [],
    deathNotes: {},
  };

  // Step 1: Roleblocks (Escort, Consort)
  const roleblocked = new Set<string>();
  for (const [actorId, action] of Object.entries(actions)) {
    if (action.actionType === 'roleblock') {
      const actor = getPlayer(actorId);
      const target = getPlayer(action.targetId);
      if (actor?.alive && target && target.alive && !target.role.immuneToRoleblock) {
        roleblocked.add(action.targetId);
        results.roleblocked.push(action.targetId);
        addLog(`${actor.name} roleblocked ${target.name}`, false);
      }
    }
  }

  // Step 2: Survivor vest activation
  const survivorPlayer = state.players.find(
    (p) => p.role.id === 'survivor' && p.alive
  );
  let survivorVested = false;
  if (
    survivorPlayer &&
    actions[survivorPlayer.id]?.actionType === 'vest' &&
    survivorPlayer.vests > 0
  ) {
    survivorVested = true;
    survivorPlayer.vests--;
  }

  // Step 3: Mafia kill
  let mafiaKillTarget: string | null = null;
  let mafiaKillNote: string | null = null;
  for (const [actorId, action] of Object.entries(actions)) {
    const actor = getPlayer(actorId);
    if (
      actor?.alive &&
      action.actionType === 'mafia_kill' &&
      !roleblocked.has(actorId)
    ) {
      mafiaKillTarget = action.targetId;
      mafiaKillNote = action.note ?? null;
      break;
    }
  }

  // Step 4: Serial Killer
  let skKillTarget: string | null = null;
  let skKillNote: string | null = null;
  const skPlayer = state.players.find(
    (p) => p.role.id === 'serialKiller' && p.alive
  );
  if (skPlayer && actions[skPlayer.id]?.actionType === 'sk_kill') {
    skKillTarget = actions[skPlayer.id].targetId;
    skKillNote = actions[skPlayer.id].note ?? null;
  }

  // Step 5: Vigilante
  let vigilanteKillTarget: string | null = null;
  const vigPlayer = state.players.find(
    (p) => p.role.id === 'vigilante' && p.alive
  );
  if (
    vigPlayer &&
    actions[vigPlayer.id]?.actionType === 'vigilante_kill' &&
    !roleblocked.has(vigPlayer.id) &&
    (vigPlayer.role.usesLeft ?? 0) > 0
  ) {
    vigilanteKillTarget = actions[vigPlayer.id].targetId;
    vigPlayer.role.usesLeft = (vigPlayer.role.usesLeft ?? 1) - 1;
  }

  // Step 5.5: Rambo
  let ramboKillTarget: string | null = null;
  const ramboPlayer = state.players.find(
    (p) => p.role.id === 'rambo' && p.alive
  );
  if (
    ramboPlayer &&
    actions[ramboPlayer.id]?.actionType === 'rambo_kill' &&
    !roleblocked.has(ramboPlayer.id) &&
    (ramboPlayer.role.usesLeft ?? 0) > 0
  ) {
    ramboKillTarget = actions[ramboPlayer.id].targetId;
    ramboPlayer.role.usesLeft = (ramboPlayer.role.usesLeft ?? 1) - 1;
  }

  // Step 5.6: Arsonist douse / ignite
  let arsonistIgnite = false;
  const arsonistPlayer = state.players.find(
    (p) => p.role.id === 'arsonist' && p.alive && !roleblocked.has(p.id)
  );
  if (
    arsonistPlayer &&
    actions[arsonistPlayer.id]?.actionType === 'arsonist_action'
  ) {
    if (actions[arsonistPlayer.id].targetId === arsonistPlayer.id) {
      arsonistIgnite = true;
    } else {
      const target = getPlayer(actions[arsonistPlayer.id].targetId);
      if (target && target.alive) target.doused = true;
    }
  }

  // Step 5.7: Framer
  const framedPlayers = new Set<string>();
  const framerPlayer = state.players.find(
    (p) => p.role.id === 'framer' && p.alive && !roleblocked.has(p.id)
  );
  if (framerPlayer && actions[framerPlayer.id]?.actionType === 'frame') {
    framedPlayers.add(actions[framerPlayer.id].targetId);
  }

  // Step 6: Doctor heal
  let healedTarget: string | null = null;
  const doctorPlayer = state.players.find(
    (p) => p.role.id === 'doctor' && p.alive
  );
  if (doctorPlayer && !roleblocked.has(doctorPlayer.id)) {
    const healAction = actions[doctorPlayer.id];
    if (healAction) {
      if (healAction.targetId === doctorPlayer.id) {
        if (!doctorPlayer.selfHealUsed) {
          healedTarget = doctorPlayer.id;
          doctorPlayer.selfHealUsed = true;
        }
      } else {
        healedTarget = healAction.targetId;
      }
    }
  }

  // Step 7: Bodyguard
  let guardedTarget: string | null = null;
  const bgPlayer = state.players.find(
    (p) => p.role.id === 'bodyguard' && p.alive
  );
  if (bgPlayer && !roleblocked.has(bgPlayer.id)) {
    const guardAction = actions[bgPlayer.id];
    if (guardAction) guardedTarget = guardAction.targetId;
  }

  // Step 8: Apply kills
  const casualties: { playerId: string; cause: EliminationCause }[] = [];

  if (mafiaKillTarget) {
    const target = getPlayer(mafiaKillTarget);
    if (target && target.alive) {
      if (mafiaKillTarget === healedTarget) {
        results.saved = mafiaKillTarget;
        addLog(`🏥 ${target.name} was attacked but saved by the Doctor!`, true);
      } else if (mafiaKillTarget === guardedTarget) {
        results.guarded = mafiaKillTarget;
        if (bgPlayer) {
          bgPlayer.alive = false;
          bgPlayer.eliminated = true;
          results.guardianDied = bgPlayer.id;
          addLog(
            `🛡️ ${bgPlayer.name} (Bodyguard) died protecting ${target.name}!`,
            true
          );
        }
      } else if (mafiaKillTarget === survivorPlayer?.id && survivorVested) {
        addLog(
          `🧲 ${target.name} survived an attack with their bulletproof vest!`,
          true
        );
      } else {
        casualties.push({ playerId: mafiaKillTarget, cause: 'mafia_kill' });
        results.killed = mafiaKillTarget;
        if (mafiaKillNote) results.deathNotes[mafiaKillTarget] = mafiaKillNote;
      }
    }
  }

  if (skKillTarget) {
    const target = getPlayer(skKillTarget);
    if (target && target.alive) {
      if (skKillTarget === healedTarget) {
        addLog(
          `🏥 ${target.name} was attacked by the Serial Killer but saved!`,
          true
        );
      } else {
        casualties.push({ playerId: skKillTarget, cause: 'sk_kill' });
        results.skKill = skKillTarget;
        if (skKillNote) results.deathNotes[skKillTarget] = skKillNote;
      }
    }
  }

  if (vigilanteKillTarget) {
    const target = getPlayer(vigilanteKillTarget);
    if (target && target.alive) {
      const isInnocent = target.role.team === 'town';
      casualties.push({ playerId: vigilanteKillTarget, cause: 'vigilante_kill' });
      results.vigilanteKill = vigilanteKillTarget;
      if (isInnocent && vigPlayer) {
        vigPlayer.vigilanteGuilt = true;
        addLog(`⚠️ Vigilante shot an innocent – will die of guilt!`, true);
      }
    }
  }

  if (vigPlayer && vigPlayer.vigilanteGuilt) {
    casualties.push({ playerId: vigPlayer.id, cause: 'vigilante_guilt' });
    vigPlayer.vigilanteGuilt = false;
  }

  if (ramboKillTarget) {
    const target = getPlayer(ramboKillTarget);
    if (target && target.alive) {
      casualties.push({ playerId: ramboKillTarget, cause: 'rambo_kill' });
      results.ramboKill = ramboKillTarget;
    }
  }

  if (arsonistIgnite) {
    for (const p of state.players) {
      if (p.doused && p.alive && p.id !== arsonistPlayer?.id) {
        casualties.push({ playerId: p.id, cause: 'arsonist_ignite' });
        results.arsonistKills?.push(p.id);
        p.doused = false;
      }
    }
  }

  for (const c of casualties) {
    const p = getPlayer(c.playerId);
    if (p && p.alive) {
      p.alive = false;
      p.eliminated = true;
      p.eliminationCause = c.cause;
      addLog(`💀 ${p.name} was killed during the night.`, true);
    }
  }

  // Step 9: Detective investigation
  const detPlayer = state.players.find(
    (p) => p.role.id === 'detective' && p.alive && !roleblocked.has(p.id)
  );
  if (detPlayer && actions[detPlayer.id]) {
    const targetId = actions[detPlayer.id].targetId;
    const target = getPlayer(targetId);
    if (target) {
      let result = target.role.team;
      if (target.role.id === 'godfather') result = 'town';
      if (target.role.id === 'serialKiller') result = 'mafia';
      if (framedPlayers.has(targetId)) result = 'mafia';
      results.investigated[detPlayer.id] = {
        targetId,
        result,
        targetName: target.name,
      };
    }
  }

  // Step 10: Consigliere exact role check
  const consPlayer = state.players.find(
    (p) => p.role.id === 'consigliere' && p.alive && !roleblocked.has(p.id)
  );
  if (consPlayer && actions[consPlayer.id]) {
    const targetId = actions[consPlayer.id].targetId;
    const target = getPlayer(targetId);
    if (target) {
      results.investigated[consPlayer.id] = {
        targetId,
        exactRole: target.role.name,
        targetName: target.name,
      };
    }
  }

  state.pendingNightResults = results;
  return results;
}

export function startDay(): void {
  state.phase = 'day';
  state.dayCount++;
  state.round++;
  state.votes = {};
  state.nominatedPlayers = [];
  state.players.forEach((p) => {
    p.voteCount = 0;
  });
}

export function nominatePlayer(targetId: string): void {
  if (!state.nominatedPlayers.includes(targetId)) {
    state.nominatedPlayers.push(targetId);
    const target = getPlayer(targetId);
    if (target) addLog(`${target.name} has been nominated`, true);
  }
}

export function castVote(voterId: string, targetId: string): Record<string, string> {
  const voter = getPlayer(voterId);
  const voteWeight = voter?.role.id === 'mayor' ? 2 : 1;

  const prevVote = state.votes[voterId];
  if (prevVote && prevVote !== 'abstain') {
    const prevTarget = getPlayer(prevVote);
    if (prevTarget) prevTarget.voteCount = Math.max(0, prevTarget.voteCount - voteWeight);
  }

  state.votes[voterId] = targetId;
  const target = getPlayer(targetId);
  if (target) {
    target.voteCount += voteWeight;
    addLog(`${voter?.name ?? 'Player'} voted for ${target.name}`, false);
  }

  return state.votes;
}

export function abstainVote(voterId: string): void {
  const voter = getPlayer(voterId);
  const voteWeight = voter?.role.id === 'mayor' ? 2 : 1;

  const prev = state.votes[voterId];
  if (prev && prev !== 'abstain') {
    const prevTarget = getPlayer(prev);
    if (prevTarget) prevTarget.voteCount = Math.max(0, prevTarget.voteCount - voteWeight);
  }
  state.votes[voterId] = 'abstain';
}

export function resolveVote(): Player | null {
  const alive = getAlivePlayers();
  let maxVotes = 0;
  let candidates: Player[] = [];

  for (const p of alive) {
    if (p.voteCount > maxVotes) {
      maxVotes = p.voteCount;
      candidates = [p];
    } else if (p.voteCount === maxVotes && maxVotes > 0) {
      candidates.push(p);
    }
  }

  if (candidates.length === 0 || maxVotes === 0) {
    addLog('No consensus – no one is eliminated today.', true);
    return null;
  }

  if (candidates.length > 1) {
    addLog("It's a tie – no one is eliminated.", true);
    return null;
  }

  return candidates[0];
}

export function eliminatePlayer(
  playerId: string,
  cause: EliminationCause = 'voted_out'
): Player | undefined {
  const player = getPlayer(playerId);
  if (!player || !player.alive) return undefined;

  player.alive = false;
  player.eliminated = true;
  player.eliminationCause = cause;

  const formatter = CAUSE_MESSAGES[cause];
  addLog(formatter ? formatter(player.name) : `${player.name} was eliminated.`, true);

  // Lover heartbreak
  if (player.role.id === 'lover') {
    const otherLovers = state.players.filter(
      (p) => p.role.id === 'lover' && p.alive
    );
    for (const lover of otherLovers) {
      eliminatePlayer(lover.id, 'heartbreak');
    }
  }

  // Saint retribution
  if (player.role.id === 'saint' && cause === 'voted_out') {
    const voters = Object.entries(state.votes)
      .filter(([, targetId]) => targetId === playerId)
      .map(([voterId]) => voterId);
    for (const voterId of voters) {
      eliminatePlayer(voterId, 'saint_retribution');
    }
  }

  // Jester win
  if (player.role.id === 'jester' && cause === 'voted_out') {
    state.winner = 'jester';
    state.winnerPlayers = [player];
  }

  // Executioner win
  if (state.executionerTarget === playerId && cause === 'voted_out') {
    const exec = state.players.find((p) => p.role.id === 'executioner');
    if (exec && exec.alive) {
      state.winner = 'executioner';
      state.winnerPlayers = [exec];
    }
  }

  return player;
}

export function sheriffShoot(shooterId: string, targetId: string): void {
  const shooter = getPlayer(shooterId);
  const target = getPlayer(targetId);
  if (!shooter || !target) return;

  if (target.role.team === 'mafia' || target.role.id === 'serialKiller' || target.role.id === 'arsonist') {
    eliminatePlayer(targetId, 'sheriff_shot');
    addLog(
      `⭐ Sheriff ${shooter.name} shot ${target.name} – it was the ${target.role.name}!`,
      true
    );
  } else {
    eliminatePlayer(targetId, 'sheriff_shot');
    if (state.settings.sheriffBadge !== false) {
      eliminatePlayer(shooterId, 'sheriff_shot');
      addLog(`❌ ${target.name} was innocent! The Sheriff died too.`, true);
    } else {
      addLog(`❌ ${target.name} was innocent!`, true);
    }
  }
}

export function checkWinCondition(): WinType | null {
  if (state.winner) return state.winner;

  const alive = getAlivePlayers();
  const mafiaAlive = getMafiaPlayers();
  const townAlive = alive.filter((p) => p.role.team === 'town');
  const skAlive = alive.filter((p) => p.role.id === 'serialKiller');
  const arsoAlive = alive.filter((p) => p.role.id === 'arsonist');

  // Serial Killer wins
  if (skAlive.length > 0 && mafiaAlive.length === 0 && townAlive.length === 0 && arsoAlive.length === 0) {
    state.winner = 'serialKiller';
    state.winnerPlayers = skAlive;
    return 'serialKiller';
  }

  // Arsonist wins
  if (arsoAlive.length > 0 && mafiaAlive.length === 0 && townAlive.length === 0 && skAlive.length === 0) {
    state.winner = 'arsonist';
    state.winnerPlayers = arsoAlive;
    return 'arsonist';
  }

  // Mafia wins (equal or outnumber non-mafia)
  const threat = mafiaAlive.length;
  const nonMafia = alive.filter((p) => p.role.team !== 'mafia').length;
  if (threat >= nonMafia && alive.length > 0 && threat > 0) {
    state.winner = 'mafia';
    state.winnerPlayers = mafiaAlive;
    return 'mafia';
  }

  // Town wins (all Mafia, SK, Arsonist dead)
  if (mafiaAlive.length === 0 && skAlive.length === 0 && arsoAlive.length === 0) {
    const survivorWinner = alive.find((p) => p.role.id === 'survivor');
    if (survivorWinner && townAlive.length === 0) {
      state.winner = 'survivor';
      state.winnerPlayers = [survivorWinner];
    } else {
      state.winner = 'town';
      state.winnerPlayers = townAlive;
    }
    return state.winner;
  }

  return null;
}

// ── State Getters & Mutators ─────────────────────────────────────
export function getState(): GameState {
  return state;
}
export function getPlayers(): Player[] {
  return state.players;
}
export function getPhase(): GamePhase {
  return state.phase;
}
export function setPhase(phase: GamePhase): void {
  state.phase = phase;
}
export function getSettings(): Partial<GameSettings> {
  return state.settings;
}
export function getNightResults(): NightResults | null {
  return state.pendingNightResults;
}
export function getDayCount(): number {
  return state.dayCount;
}
export function getNightCount(): number {
  return state.nightCount;
}
export function getWinner(): WinType | null {
  return state.winner;
}
export function getWinnerPlayers(): Player[] {
  return state.winnerPlayers;
}
export function getLog(): LogEntry[] {
  return state.log;
}
export function setWinner(winner: WinType, winnerPlayers: Player[]): void {
  state.winner = winner;
  state.winnerPlayers = winnerPlayers;
  state.phase = 'win';
}

export const Game = {
  setLogListener,
  initGame,
  startNight,
  getCurrentNightActor,
  submitNightAction,
  skipNightAction,
  resolveNightActions,
  startDay,
  nominatePlayer,
  castVote,
  abstainVote,
  resolveVote,
  eliminatePlayer,
  sheriffShoot,
  checkWinCondition,
  getCurrentRevealPlayer,
  nextRevealPlayer,
  getPlayer,
  getAlivePlayers,
  getMafiaPlayers,
  getTownPlayers,
  getNeutralPlayers,
  getState,
  getPlayers,
  getPhase,
  setPhase,
  getSettings,
  getNightResults,
  getDayCount,
  getNightCount,
  getWinner,
  getWinnerPlayers,
  getLog,
  addLog,
  setWinner,
};
