import { Confetti } from '@/components/Confetti';
import { useGame, WIN_DATA } from '@/context/GameContext';

export function WinScreen() {
  const { currentScreen, winData, playAgain, goHome } = useGame();
  const active = currentScreen === 'screen-win';

  const info = winData ? WIN_DATA[winData.winner] : WIN_DATA.town;

  return (
    <section id="screen-win" className={`screen ${active ? 'active' : ''}`}>
      <div className="win-content">
        {active && <Confetti primaryColor={info.color} />}
        <div className="win-badge" id="win-badge">
          {info.badge}
        </div>
        <h2 className="win-title" id="win-title" style={{ color: info.color }}>
          {info.title}
        </h2>
        <p className="win-subtitle" id="win-subtitle">
          {info.subtitle}
        </p>

        {winData && winData.winnerPlayers.length > 0 && (
          <div className="win-stats" id="win-stats">
            {winData.winnerPlayers.map((p) => (
              <div key={p.id} className="win-player-pill">
                🏆 {p.name}
              </div>
            ))}
          </div>
        )}

        {winData && (
          <div className="all-roles-reveal" id="all-roles-reveal">
            <div className="section-label">All Roles Revealed</div>
            <div className="roles-reveal-list" id="roles-reveal-list">
              {winData.allPlayers.map((p) => (
                <div key={p.id} className="all-role-row">
                  <span>
                    {p.role.icon} {p.name} {!p.alive && '💀'}
                  </span>
                  <span style={{ color: p.role.color, fontWeight: 700 }}>
                    {p.role.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="win-buttons">
          <button className="btn btn-primary glow" onClick={playAgain}>
            <span className="btn-icon">🔄</span> Play Again
          </button>
          <button className="btn btn-ghost" onClick={goHome}>
            <span className="btn-icon">🏠</span> Main Menu
          </button>
        </div>
      </div>
    </section>
  );
}
