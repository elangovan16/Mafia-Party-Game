import { useGame } from '@/context/GameContext';

export function LoadingScreen() {
  const { currentScreen } = useGame();
  const active = currentScreen === 'screen-loading';

  return (
    <section id="screen-loading" className={`screen ${active ? 'active' : ''}`}>
      <div className="loader-wrap">
        <div className="loader-moon">🌕</div>
        <div className="loader-text">MAFIA</div>
        <div className="loader-bar">
          <div className="loader-fill" />
        </div>
      </div>
    </section>
  );
}
