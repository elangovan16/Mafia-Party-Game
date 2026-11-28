import { useGame } from '@/context/GameContext';
import * as GameEngine from '@/engine/game';

const EMOJIS = ['🧑', '👩', '🧔', '👴', '👵', '🧕', '🧑‍🦱', '🧑‍🦰', '🧑‍🦳', '🧑‍🦲'];

export function DayScreen() {
  const {
    currentScreen,
    dayCount,
    alivePlayers,
    dayTimerDisplay,
    nominations,
    nominatePlayer,
    triggerVote,
    openSheriffShootModal,
    showRolesInPlay,
    gameLog,
    isOnlineMode,
    isHost,
  } = useGame();
  const active = currentScreen === 'screen-day';

  const hasAliveSheriff =
    (!isOnlineMode || isHost) &&
    GameEngine.getAlivePlayers().some((p) => p.role.id === 'sheriff');

  return (
    <section id="screen-day" className={`screen ${active ? 'active' : ''}`}>
      <div className="phase-content day-phase">
        <div className="phase-header day-header">
          <div className="phase-icon day-icon">☀️</div>
          <h2 className="phase-title">
            Day <span id="day-num">{dayCount}</span>
          </h2>
          <div className="day-timer-wrap">
            <div className="day-timer" id="day-timer-display">
              {dayTimerDisplay}
            </div>
          </div>
        </div>

        <div className="players-alive-section">
          <div className="section-label">
            Players Alive{' '}
            <span className="badge" id="alive-count">
              {alivePlayers.length}
            </span>
          </div>
          <div className="players-grid" id="day-players-grid">
            {alivePlayers.map((p, i) => {
              const isNominated = nominations.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`player-day-card ${isNominated ? 'nominated' : ''}`}
                  onClick={() => nominatePlayer(p.id)}
                >
                  <div className="p-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                  <div className="p-name">{p.name}</div>
                  {(p.voteCount ?? 0) > 0 && (
                    <div className="vote-badge">{p.voteCount} votes</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {nominations.length > 0 && (
          <div className="voting-section" id="voting-section">
            <div className="section-label">Nominated Players</div>
            <div className="vote-tally" id="vote-tally">
              {nominations.map((id) => {
                const p = alivePlayers.find((ap) => ap.id === id);
                if (!p) return null;
                return (
                  <div key={id} className="tally-row">
                    <span>🎯 {p.name}</span>
                    <span>{p.voteCount ?? 0} votes</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="day-log" id="day-log">
          <div className="section-label">Game Log</div>
          <div className="log-entries" id="log-entries">
            {gameLog.map((entry, idx) => (
              <div
                key={idx}
                className={`log-entry ${entry.important ? 'important' : ''}`}
              >
                {entry.msg}
              </div>
            ))}
          </div>
        </div>

        <div className="day-controls" style={{ display: 'flex', gap: '10px', marginTop: '1rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary flex-1" onClick={showRolesInPlay}>
            <span className="btn-icon">📜</span> Roles in Play
          </button>
          {hasAliveSheriff && (
            <button className="btn btn-secondary flex-1" onClick={openSheriffShootModal}>
              <span className="btn-icon">⭐</span> Sheriff Shoot
            </button>
          )}
          {(!isOnlineMode || isHost) && (
            <button className="btn btn-warning flex-1" onClick={triggerVote}>
              <span className="btn-icon">⚖️</span> Call for Vote
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
