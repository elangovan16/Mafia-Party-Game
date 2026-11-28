import { useGame } from '@/context/GameContext';

export function EliminationScreen() {
  const {
    currentScreen,
    eliminationData,
    gameSettings,
    isOnlineMode,
    isHost,
    continueAfterElimination,
  } = useGame();
  const active = currentScreen === 'screen-elimination';

  const cause = eliminationData?.cause ?? 'voted_out';
  const role = eliminationData?.role;
  const revealRoles = gameSettings.revealRoles !== false;
  const teamBadgeStyle =
    role?.team === 'mafia'
      ? { background: 'rgba(229,62,62,0.2)', color: 'var(--accent-red)' }
      : role?.team === 'neutral'
      ? { background: 'rgba(246,201,14,0.2)', color: 'var(--accent-gold)' }
      : { background: 'rgba(16,185,129,0.2)', color: 'var(--accent-green)' };

  return (
    <section id="screen-elimination" className={`screen ${active ? 'active' : ''}`}>
      <div className="elimination-content">
        <div className="elimination-icon" id="elim-icon">
          {cause === 'voted_out' ? '⚖️' : '💀'}
        </div>
        <h2 className="elimination-title" id="elim-title">
          {cause === 'voted_out' ? 'The Town Has Voted' : 'Player Eliminated'}
        </h2>

        <div className="eliminated-player-card" id="elim-player-card">
          {revealRoles && role ? (
            <>
              <div style={{ fontSize: '3rem' }}>{role.icon}</div>
              <div className="elim-player-name">{eliminationData?.playerName}</div>
              <div className="elim-role-reveal">
                <span>Was the</span>
                <strong style={{ color: role.color }}>{role.name}</strong>
              </div>
              <span className="badge" style={teamBadgeStyle}>
                {role.team.toUpperCase()}
              </span>
            </>
          ) : (
            <>
              <div style={{ fontSize: '3rem' }}>👻</div>
              <div className="elim-player-name">
                {eliminationData?.playerName ?? 'Unknown'}
              </div>
              <div className="elim-role-reveal">
                <span>Their role remains a secret.</span>
              </div>
            </>
          )}
        </div>

        {gameSettings.lastWill && eliminationData?.lastWill && (
          <div className="last-will-section" id="last-will-section">
            <div className="last-will-title">📜 Last Will</div>
            <div className="last-will-text" id="last-will-text">
              {eliminationData.lastWill}
            </div>
          </div>
        )}

        {(!isOnlineMode || isHost) ? (
          <button className="btn btn-primary glow" onClick={continueAfterElimination}>
            Continue <span>→</span>
          </button>
        ) : (
          <p style={{ color: 'var(--text-secondary)' }}>Waiting for host to continue...</p>
        )}
      </div>
    </section>
  );
}
