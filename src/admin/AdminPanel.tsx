import { useEffect, useState } from 'react';
import { useUI } from '@/context/UIContext';
import { Game } from '@/engine/game';
import { getPresetForCount, ROLE_ORDER, ROLES } from '@/engine/roles';
import type { LobbyPlayer, NightActionType, NightResults, RoleConfig, RoleId, Team } from '@/types/game';
import '@/styles/admin.css';

type AdminTab = 'setup' | 'players' | 'night' | 'vote' | 'roles' | 'log';
type NameStyle = 'classic' | 'medieval' | 'mystery' | 'random';

const NAMES: Record<NameStyle, string[]> = {
  classic: ['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank', 'Grace', 'Hank', 'Iris', 'Jack', 'Kate', 'Leo', 'Mia', 'Nate', 'Olivia', 'Pete'],
  medieval: ['Arthur', 'Merlin', 'Lancelot', 'Guinevere', 'Percival', 'Morgana', 'Galahad', 'Isolde', 'Tristan', 'Elaine', 'Gawain', 'Viviane', 'Bors', 'Nimue', 'Pellinore', 'Agravaine'],
  mystery: ['Shadow', 'Ghost', 'Cipher', 'Raven', 'Wraith', 'Phantom', 'Specter', 'Mirage', 'Nexus', 'Void', 'Echo', 'Flux', 'Vector', 'Nox', 'Reaper', 'Sable'],
  random: ['Ajax', 'Blaze', 'Colt', 'Dusk', 'Ember', 'Forge', 'Grim', 'Hawk', 'Jinx', 'Kira', 'Lux', 'Maven', 'Nyx', 'Orion', 'Pyre', 'Quinn'],
};

interface AdminLogEntry {
  msg: string;
  type: 'info' | 'success' | 'action' | 'error';
  time: string;
}

export function AdminPanel({ onBackToGame }: { onBackToGame: () => void }) {
  const { showToast, showModal } = useUI();

  const [tab, setTab] = useState<AdminTab>('setup');
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  const [pendingPlayers, setPendingPlayers] = useState<LobbyPlayer[]>([]);
  const [genCount, setGenCount] = useState(8);
  const [genStyle, setGenStyle] = useState<NameStyle>('classic');
  const [genRoles, setGenRoles] = useState<'preset' | 'all_town' | 'all_mafia'>('preset');
  const [addName, setAddName] = useState('');
  const [addIsHost, setAddIsHost] = useState(false);
  const [customRoleConfig, setCustomRoleConfig] = useState<RoleConfig>({});

  const [nightActorId, setNightActorId] = useState('');
  const [nightActionType, setNightActionType] = useState('mafia_kill');
  const [nightTargetId, setNightTargetId] = useState('');
  const [pendingNightActions, setPendingNightActions] = useState<
    Array<{ actorId: string; actorName: string; actionType: string; targetId: string; targetName: string }>
  >([]);
  const [nightResults, setNightResults] = useState<NightResults | null>(null);

  const [voterId, setVoterId] = useState('');
  const [voteTargetId, setVoteTargetId] = useState('');
  const [adminVotes, setAdminVotes] = useState<Record<string, string>>({});

  const [roleFilter, setRoleFilter] = useState<'all' | Team>('all');

  const [logEntries, setLogEntries] = useState<AdminLogEntry[]>([
    { msg: 'Admin Panel ready.', type: 'info', time: new Date().toLocaleTimeString() },
  ]);

  const appendAdminLog = (msg: string, type: AdminLogEntry['type'] = 'info') => {
    setLogEntries((prev) => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);
  };

  useEffect(() => {
    Game.setLogListener((msg, important) => {
      appendAdminLog(msg, important ? 'action' : 'info');
    });
    return () => Game.setLogListener(null);
  }, []);

  const state = Game.getState();
  const players = state.players;
  const alivePlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

  const generatePlayers = () => {
    const pool = NAMES[genStyle] || NAMES.classic;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const list: LobbyPlayer[] = Array.from({ length: genCount }, (_, i) => ({
      id: `dummy_${Date.now()}_${i}`,
      name:
        shuffled[i % shuffled.length] +
        (i >= shuffled.length ? ` ${Math.floor(i / shuffled.length) + 1}` : ''),
      peerId: 'local',
      isHost: i === 0,
    }));
    setPendingPlayers(list);

    if (genRoles === 'all_town') {
      setCustomRoleConfig({ villager: genCount });
    } else if (genRoles === 'all_mafia') {
      const h = Math.floor(genCount / 2);
      setCustomRoleConfig({ godfather: 1, mafioso: Math.max(1, h - 1), villager: genCount - h });
    } else {
      setCustomRoleConfig({});
    }
    appendAdminLog(`Generated ${genCount} dummy players (${genStyle})`, 'success');
    showToast(`Generated ${genCount} players`, 'success');
  };

  const addManualPlayer = () => {
    const clean = addName.trim();
    if (!clean) {
      showToast('Enter a player name', 'error');
      return;
    }
    setPendingPlayers((prev) => {
      const base = addIsHost ? prev.map((p) => ({ ...p, isHost: false })) : prev;
      return [
        ...base,
        { id: `manual_${Date.now()}`, name: clean, peerId: 'local', isHost: addIsHost },
      ];
    });
    setAddName('');
    appendAdminLog(`Added player: ${clean}`, 'info');
  };

  const launchGameWith = (queue: LobbyPlayer[], configOverride?: RoleConfig) => {
    if (queue.length < 5) {
      showToast('Need at least 5 players to launch!', 'error');
      return;
    }
    const baseCfg =
      configOverride && Object.keys(configOverride).length > 0
        ? { ...configOverride }
        : Object.keys(customRoleConfig).length > 0
          ? { ...customRoleConfig }
          : { ...getPresetForCount(queue.length) };

    const others = Object.entries(baseCfg)
      .filter(([id]) => id !== 'villager')
      .reduce((a, [, v]) => a + (v || 0), 0);
    baseCfg.villager = Math.max(0, queue.length - others);

    Game.initGame(queue, { dayTime: 120, nightTime: 30, revealRoles: true }, baseCfg);
    setPendingNightActions([]);
    setNightResults(null);
    setAdminVotes({});
    refresh();
    appendAdminLog(`Game launched with ${queue.length} players!`, 'success');
    showToast(`Game started (${queue.length} players)`, 'success');
    setTab('players');
  };

  const quickStart = (count: number) => {
    const pool = [...NAMES.classic].sort(() => Math.random() - 0.5);
    const list: LobbyPlayer[] = Array.from({ length: count }, (_, i) => ({
      id: `qs_${Date.now()}_${i}`,
      name: pool[i % pool.length],
      peerId: 'local',
      isHost: i === 0,
    }));
    setPendingPlayers(list);
    launchGameWith(list, getPresetForCount(count));
  };

  const submitAdminNightAction = () => {
    const actor = Game.getPlayer(nightActorId);
    const target = Game.getPlayer(nightTargetId);
    if (!actor || !target) {
      showToast('Select both actor and target', 'error');
      return;
    }
    Game.submitNightAction(actor.id, target.id, nightActionType as NightActionType);
    setPendingNightActions((prev) => [
      ...prev,
      {
        actorId: actor.id,
        actorName: actor.name,
        actionType: nightActionType,
        targetId: target.id,
        targetName: target.name,
      },
    ]);
    appendAdminLog(`Night action: ${actor.name} (${nightActionType}) -> ${target.name}`, 'action');
    refresh();
  };

  const resolveAdminNight = () => {
    const res = Game.resolveNightActions();
    setNightResults(res);
    setPendingNightActions([]);
    refresh();
    appendAdminLog('Resolved night actions.', 'success');
  };

  const castAdminVote = () => {
    if (!voterId || !voteTargetId) {
      showToast('Select voter and target', 'error');
      return;
    }
    Game.castVote(voterId, voteTargetId);
    setAdminVotes((prev) => ({ ...prev, [voterId]: voteTargetId }));
    refresh();
  };

  const resolveAdminVote = () => {
    const eliminated = Game.resolveVote();
    if (!eliminated) {
      showToast('Tie or no majority — no elimination', 'warning');
    } else {
      Game.eliminatePlayer(eliminated.id, 'voted_out');
      showToast(`${eliminated.name} was voted out!`, 'success');
    }
    refresh();
  };

  const exportLog = () => {
    const text = logEntries
      .map((e) => `[${e.time}] [${e.type.toUpperCase()}] ${e.msg}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mafia-log-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Log exported!', 'success');
  };

  const filteredRoles = ROLE_ORDER.map((id) => ROLES[id]).filter(
    (r) => roleFilter === 'all' || r.team === roleFilter
  );

  return (
    <div className="admin-root" data-tick={tick}>
      <header className="admin-header">
        <div className="header-left">
          <span className="header-logo">🛠️</span>
          <div>
            <h1 className="header-title">MAFIA — Admin Panel</h1>
            <p className="header-sub">Developer and Tester Dashboard</p>
          </div>
        </div>
        <div className="header-right">
          <span className={`status-badge ${players.length > 0 ? 'running' : ''}`}>
            {players.length > 0 ? '● RUNNING' : '● IDLE'}
          </span>
          <button className="btn-header" onClick={onBackToGame}>
            ← Back to Game
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="sidebar-section">
            <h3 className="sidebar-title">⚡ Quick Launch</h3>
            <button className="sidebar-btn btn-green" onClick={() => quickStart(5)}>
              ▶ 5-Player Game
            </button>
            <button className="sidebar-btn btn-green" onClick={() => quickStart(8)}>
              ▶ 8-Player Game
            </button>
            <button className="sidebar-btn btn-green" onClick={() => quickStart(12)}>
              ▶ 12-Player Game
            </button>
            <button className="sidebar-btn btn-purple" onClick={() => launchGameWith(pendingPlayers)}>
              ⚙ Custom Launch
            </button>
          </div>

          <div className="sidebar-section">
            <h3 className="sidebar-title">🎮 Phase Controls</h3>
            <button
              className="sidebar-btn"
              onClick={() => {
                Game.startNight();
                refresh();
              }}
            >
              🌙 Force Night
            </button>
            <button
              className="sidebar-btn"
              onClick={() => {
                Game.startDay();
                refresh();
              }}
            >
              ☀️ Force Day
            </button>
            <button
              className="sidebar-btn"
              onClick={() => {
                Game.setPhase('vote');
                refresh();
              }}
            >
              ⚖️ Force Vote
            </button>
            <button
              className="sidebar-btn btn-red"
              onClick={() => {
                Game.setWinner('town', Game.getTownPlayers());
                refresh();
                showToast('Forced Town Win', 'success');
              }}
            >
              🏆 Town Win
            </button>
            <button
              className="sidebar-btn btn-red"
              onClick={() => {
                Game.setWinner('mafia', Game.getMafiaPlayers());
                refresh();
                showToast('Forced Mafia Win', 'success');
              }}
            >
              🔪 Mafia Win
            </button>
          </div>

          <div className="sidebar-section">
            <h3 className="sidebar-title">📊 Game State</h3>
            <div className="state-grid">
              <div className="state-item">
                <span className="state-label">Phase</span>
                <span className="state-val">{players.length ? state.phase : '—'}</span>
              </div>
              <div className="state-item">
                <span className="state-label">Round</span>
                <span className="state-val">{state.round}</span>
              </div>
              <div className="state-item">
                <span className="state-label">Day</span>
                <span className="state-val">{state.dayCount}</span>
              </div>
              <div className="state-item">
                <span className="state-label">Night</span>
                <span className="state-val">{state.nightCount}</span>
              </div>
              <div className="state-item">
                <span className="state-label">Alive</span>
                <span className="state-val">{alivePlayers.length}</span>
              </div>
              <div className="state-item">
                <span className="state-label">Dead</span>
                <span className="state-val">{deadPlayers.length}</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="admin-main">
          <div className="tab-bar">
            {(
              [
                ['setup', '👥 Player Setup'],
                ['players', '🎭 Live Players'],
                ['night', '🌙 Night Tester'],
                ['vote', '⚖️ Vote Tester'],
                ['roles', '📖 Role Browser'],
                ['log', '📋 Event Log'],
              ] as Array<[AdminTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                className={`tab-btn ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'setup' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>👥 Dummy Player Generator</h2>
                  <p>Add dummy players with fake names to test any game scenario.</p>
                </div>

                <div className="setup-grid">
                  <div className="card">
                    <h3 className="card-title">🎲 Auto-Generate Players</h3>
                    <div className="form-row">
                      <label>Count</label>
                      <input
                        type="number"
                        className="admin-input"
                        min={5}
                        max={16}
                        value={genCount}
                        onChange={(e) => setGenCount(Number(e.target.value))}
                      />
                    </div>
                    <div className="form-row">
                      <label>Name Style</label>
                      <select
                        className="admin-select"
                        value={genStyle}
                        onChange={(e) => setGenStyle(e.target.value as NameStyle)}
                      >
                        <option value="classic">Classic (Alice, Bob…)</option>
                        <option value="medieval">Medieval (Arthur, Merlin…)</option>
                        <option value="mystery">Mystery (Shadow, Ghost…)</option>
                        <option value="random">Random Mix</option>
                      </select>
                    </div>
                    <div className="form-row">
                      <label>Role Distribution</label>
                      <select
                        className="admin-select"
                        value={genRoles}
                        onChange={(e) =>
                          setGenRoles(e.target.value as 'preset' | 'all_town' | 'all_mafia')
                        }
                      >
                        <option value="preset">Auto Preset</option>
                        <option value="all_town">All Town</option>
                        <option value="all_mafia">Heavy Mafia</option>
                      </select>
                    </div>
                    <button className="btn-action btn-green" onClick={generatePlayers}>
                      ⚡ Generate and Add Players
                    </button>
                  </div>

                  <div className="card">
                    <h3 className="card-title">✏️ Add Individual Player</h3>
                    <div className="form-row">
                      <label>Name</label>
                      <input
                        type="text"
                        className="admin-input"
                        placeholder="Player name..."
                        value={addName}
                        onChange={(e) => setAddName(e.target.value)}
                      />
                    </div>
                    <div className="form-row">
                      <label>Is Host?</label>
                      <input
                        type="checkbox"
                        style={{ width: 'auto', accentColor: 'var(--a-purple)' }}
                        checked={addIsHost}
                        onChange={(e) => setAddIsHost(e.target.checked)}
                      />
                    </div>
                    <button className="btn-action" onClick={addManualPlayer}>
                      ➕ Add Player
                    </button>
                  </div>

                  <div className="card full-width">
                    <h3 className="card-title">
                      👥 Pending Queue ({pendingPlayers.length})
                    </h3>
                    <div className="player-queue" style={{ marginBottom: '1rem' }}>
                      {pendingPlayers.length === 0 ? (
                        <p className="empty-msg">No players queued. Generate or add players above.</p>
                      ) : (
                        pendingPlayers.map((p, idx) => (
                          <div key={p.id} className="queue-item">
                            <span>
                              {idx + 1}. {p.name} {p.isHost ? '👑' : ''}
                            </span>
                            <button
                              className="btn-sm btn-red"
                              onClick={() =>
                                setPendingPlayers((prev) => prev.filter((x) => x.id !== p.id))
                              }
                            >
                              ✕
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn-action btn-green"
                        onClick={() => launchGameWith(pendingPlayers)}
                      >
                        🚀 Launch Game
                      </button>
                      <button
                        className="btn-action"
                        style={{ background: 'var(--a-surface2)' }}
                        onClick={() => setPendingPlayers([])}
                      >
                        🗑️ Clear
                      </button>
                    </div>
                  </div>

                  <div className="card full-width">
                    <h3 className="card-title">🎭 Custom Role Configuration</h3>
                    <div className="role-config-grid">
                      {ROLE_ORDER.map((id) => {
                        const role = ROLES[id];
                        return (
                          <div key={id} className="role-cfg-item">
                            <div className="role-cfg-label">
                              <span className="role-cfg-icon">{role.icon}</span>
                              <span className="role-cfg-name">{role.name}</span>
                            </div>
                            <input
                              type="number"
                              className="role-cfg-count"
                              min={0}
                              max={role.maxPerGame || 4}
                              value={customRoleConfig[id] || 0}
                              onChange={(e) => {
                                const v = Number(e.target.value) || 0;
                                setCustomRoleConfig((prev) => ({ ...prev, [id]: v }));
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'players' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>🎭 Live Players Inspector</h2>
                  <p>Inspect, kill, revive, or swap roles for active players.</p>
                </div>
                <div className="bulk-actions" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                  <button
                    className="btn-action btn-red"
                    style={{ width: 'auto' }}
                    onClick={() => {
                      players.forEach((p) => {
                        p.alive = false;
                        p.eliminated = true;
                      });
                      refresh();
                    }}
                  >
                    💀 Kill All
                  </button>
                  <button
                    className="btn-action btn-green"
                    style={{ width: 'auto' }}
                    onClick={() => {
                      players.forEach((p) => {
                        p.alive = true;
                        p.eliminated = false;
                      });
                      refresh();
                    }}
                  >
                    💊 Revive All
                  </button>
                </div>
                <div className="players-inspector">
                  {players.length === 0 ? (
                    <p className="empty-msg">No active game. Launch a game first.</p>
                  ) : (
                    players.map((p) => (
                      <div key={p.id} className={`player-card ${p.alive ? '' : 'dead'}`}>
                        <div className="pc-header">
                          <span className="pc-name">
                            {p.role.icon} {p.name}
                          </span>
                          <span className={`pc-status ${p.alive ? 'alive' : 'dead'}`}>
                            {p.alive ? 'ALIVE' : 'DEAD'}
                          </span>
                        </div>
                        <div className="pc-role">{p.role.name}</div>
                        <div className="pc-actions">
                          {p.alive ? (
                            <button
                              className="btn-sm btn-red"
                              onClick={() => {
                                p.alive = false;
                                refresh();
                              }}
                            >
                              Kill
                            </button>
                          ) : (
                            <button
                              className="btn-sm btn-green"
                              onClick={() => {
                                p.alive = true;
                                p.eliminated = false;
                                refresh();
                              }}
                            >
                              Revive
                            </button>
                          )}
                          <select
                            className="admin-select"
                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.72rem' }}
                            value={p.role.id}
                            onChange={(e) => {
                              const nextRole = ROLES[e.target.value as RoleId];
                              if (nextRole) {
                                p.role = { ...nextRole };
                                refresh();
                              }
                            }}
                          >
                            {ROLE_ORDER.map((rid) => (
                              <option key={rid} value={rid}>
                                {ROLES[rid].name}
                              </option>
                            ))}
                          </select>
                          <button
                            className="btn-sm"
                            onClick={() =>
                              showModal({
                                header: `${p.role.icon} ${p.name}`,
                                body: (
                                  <pre style={{ fontSize: '0.75rem', whiteSpace: 'pre-wrap' }}>
                                    {JSON.stringify(p, null, 2)}
                                  </pre>
                                ),
                                buttons: [{ text: 'Close', className: 'btn-primary' }],
                              })
                            }
                          >
                            Inspect
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'night' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>🌙 Night Action Tester</h2>
                </div>
                <div className="night-tester-grid">
                  <div className="card">
                    <h3 className="card-title">Submit Night Action</h3>
                    <div className="form-row">
                      <label>Actor</label>
                      <select
                        className="admin-select"
                        value={nightActorId}
                        onChange={(e) => setNightActorId(e.target.value)}
                      >
                        <option value="">-- Select Actor --</option>
                        {alivePlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.role.name})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-row">
                      <label>Action Type</label>
                      <select
                        className="admin-select"
                        value={nightActionType}
                        onChange={(e) => setNightActionType(e.target.value)}
                      >
                        <option value="mafia_kill">Mafia Kill</option>
                        <option value="heal">Doctor Heal</option>
                        <option value="investigate">Detective Investigate</option>
                        <option value="roleblock">Escort/Consort Roleblock</option>
                        <option value="guard">Bodyguard Guard</option>
                        <option value="sk_kill">Serial Killer Kill</option>
                        <option value="vigilante_kill">Vigilante Kill</option>
                        <option value="consigliere_check">Consigliere Check</option>
                        <option value="vest">Survivor Vest</option>
                      </select>
                    </div>
                    <div className="form-row">
                      <label>Target</label>
                      <select
                        className="admin-select"
                        value={nightTargetId}
                        onChange={(e) => setNightTargetId(e.target.value)}
                      >
                        <option value="">-- Select Target --</option>
                        {alivePlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn-action btn-purple" onClick={submitAdminNightAction}>
                        ✅ Submit
                      </button>
                      <button className="btn-action btn-green" onClick={resolveAdminNight}>
                        ⚡ Resolve Night
                      </button>
                    </div>
                  </div>

                  <div className="card">
                    <h3 className="card-title">Pending Actions ({pendingNightActions.length})</h3>
                    {pendingNightActions.length === 0 ? (
                      <p className="empty-msg">No actions queued.</p>
                    ) : (
                      pendingNightActions.map((a, idx) => (
                        <div key={idx} className="queue-item">
                          {a.actorName} [{a.actionType}] → {a.targetName}
                        </div>
                      ))
                    )}
                    {nightResults && (
                      <pre style={{ marginTop: '1rem', fontSize: '0.75rem', whiteSpace: 'pre-wrap' }}>
                        {JSON.stringify(nightResults, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'vote' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>⚖️ Vote Tester</h2>
                </div>
                <div className="vote-tester-grid">
                  <div className="card">
                    <h3 className="card-title">Cast Vote</h3>
                    <div className="form-row">
                      <label>Voter</label>
                      <select
                        className="admin-select"
                        value={voterId}
                        onChange={(e) => setVoterId(e.target.value)}
                      >
                        <option value="">-- Select Voter --</option>
                        {alivePlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-row">
                      <label>Target</label>
                      <select
                        className="admin-select"
                        value={voteTargetId}
                        onChange={(e) => setVoteTargetId(e.target.value)}
                      >
                        <option value="">-- Select Target --</option>
                        {alivePlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn-action btn-purple" onClick={castAdminVote}>
                        🗳️ Cast Vote
                      </button>
                      <button className="btn-action btn-green" onClick={resolveAdminVote}>
                        ⚖️ Resolve Vote
                      </button>
                    </div>
                  </div>

                  <div className="card">
                    <h3 className="card-title">Live Tally ({Object.keys(adminVotes).length} votes)</h3>
                    {alivePlayers.map((p) => (
                      <div key={p.id} className="queue-item">
                        <span>{p.name}</span>
                        <span>{p.voteCount} votes</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'roles' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>📖 Role Browser</h2>
                </div>
                <div className="role-filter-bar" style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem' }}>
                  {(['all', 'town', 'mafia', 'neutral'] as Array<'all' | Team>).map((f) => (
                    <button
                      key={f}
                      className={`role-filter-btn ${roleFilter === f ? 'active' : ''}`}
                      onClick={() => setRoleFilter(f)}
                    >
                      {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
                <div className="roles-browser">
                  {filteredRoles.map((r) => (
                    <div key={r.id} className="role-card">
                      <div className="rc-header">
                        <span className="rc-icon">{r.icon}</span>
                        <span className="rc-name">{r.name}</span>
                        <span className={`rc-team ${r.team}`}>{r.team.toUpperCase()}</span>
                      </div>
                      <p className="rc-desc">{r.description}</p>
                      <p className="rc-ability">{r.ability}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'log' && (
            <div className="tab-content active">
              <div className="panel">
                <div className="panel-header">
                  <h2>📋 Event Log</h2>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                  <button
                    className="btn-action"
                    style={{ width: 'auto', background: 'var(--a-surface2)' }}
                    onClick={() =>
                      setLogEntries([
                        { msg: 'Log cleared.', type: 'info', time: new Date().toLocaleTimeString() },
                      ])
                    }
                  >
                    🗑️ Clear Log
                  </button>
                  <button className="btn-action btn-purple" style={{ width: 'auto' }} onClick={exportLog}>
                    💾 Export .txt
                  </button>
                </div>
                <div className="event-log">
                  {logEntries.map((entry, idx) => (
                    <div key={idx} className={`log-entry log-${entry.type}`}>
                      [{entry.time}] {entry.msg}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
