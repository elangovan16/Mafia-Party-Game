import { useGame } from '@/context/GameContext';

export function HomeScreen() {
  const { currentScreen, showScreen } = useGame();
  const active = currentScreen === 'screen-home';

  return (
    <section id="screen-home" className={`screen ${active ? 'active' : ''}`}>
      <div className="bg-overlay" />
      <div className="home-content">
        <div className="logo-area">
          <div className="moon-icon">🌕</div>
          <h1 className="game-title">MAFIA</h1>
          <p className="game-subtitle">The Ultimate Party Game</p>
        </div>

        <div className="home-buttons">
          <button
            className="btn btn-primary glow"
            id="btn-host"
            onClick={() => showScreen('screen-setup')}
          >
            <span className="btn-icon">👑</span> Host Online Game
          </button>
          <button
            className="btn btn-local glow-local"
            id="btn-local"
            onClick={() => showScreen('screen-local')}
          >
            <span className="btn-icon">📱</span> Local / Pass &amp; Play
          </button>
          <button
            className="btn btn-secondary"
            id="btn-join"
            onClick={() => showScreen('screen-join')}
          >
            <span className="btn-icon">🎭</span> Join Online Game
          </button>
          <button
            className="btn btn-ghost"
            id="btn-rules"
            onClick={() => showScreen('screen-rules')}
          >
            <span className="btn-icon">📜</span> Rules &amp; Roles
          </button>
          <a
            href="#/admin"
            className="btn btn-ghost"
            id="btn-admin"
            style={{
              textAlign: 'center',
              textDecoration: 'none',
              fontSize: '0.78rem',
              opacity: 0.55,
              padding: '0.5rem 1rem',
              borderColor: 'rgba(255,255,255,0.1)',
            }}
          >
            <span className="btn-icon" style={{ fontSize: '0.9rem' }}>
              🛠️
            </span>{' '}
            Admin / Dev
          </a>
        </div>

        <div className="home-footer">
          <span>Play online • Hotspot • Local pass &amp; play</span>
        </div>
      </div>
    </section>
  );
}
