import { useGame } from '@/context/GameContext';
import * as GameEngine from '@/engine/game';

export function DawnScreen() {
  const { currentScreen, dawnResults, continueFromDawn } = useGame();
  const active = currentScreen === 'screen-dawn';

  const newsItems: { icon: string; text: string; note?: string }[] = [];

  if (dawnResults) {
    if (dawnResults.killed) {
      const victim = GameEngine.getPlayer(dawnResults.killed);
      if (victim) {
        newsItems.push({
          icon: '💀',
          text: `${victim.name} was killed during the night!`,
          note: dawnResults.deathNotes[victim.id],
        });
      }
    }
    if (dawnResults.skKill) {
      const victim = GameEngine.getPlayer(dawnResults.skKill);
      if (victim) {
        newsItems.push({
          icon: '🗡️',
          text: `${victim.name} was murdered by the Serial Killer!`,
          note: dawnResults.deathNotes[victim.id],
        });
      }
    }
    if (dawnResults.vigilanteKill) {
      const victim = GameEngine.getPlayer(dawnResults.vigilanteKill);
      if (victim) {
        newsItems.push({
          icon: '🏹',
          text: `${victim.name} was shot by a Vigilante!`,
        });
      }
    }
    if (dawnResults.ramboKill) {
      const victim = GameEngine.getPlayer(dawnResults.ramboKill);
      if (victim) {
        newsItems.push({
          icon: '💥',
          text: `${victim.name} was blown away by Rambo!`,
        });
      }
    }
    if (dawnResults.arsonistKills && dawnResults.arsonistKills.length > 0) {
      dawnResults.arsonistKills.forEach((id) => {
        const victim = GameEngine.getPlayer(id);
        if (victim) {
          newsItems.push({
            icon: '🔥',
            text: `${victim.name} was incinerated in a mysterious fire!`,
          });
        }
      });
    }
    if (dawnResults.guardianDied) {
      const bg = GameEngine.getPlayer(dawnResults.guardianDied);
      if (bg) {
        newsItems.push({
          icon: '🛡️',
          text: `${bg.name} died heroically protecting someone!`,
        });
      }
    }
    if (dawnResults.saved) {
      newsItems.push({
        icon: '🏥',
        text: 'Someone was attacked last night, but the Doctor saved them!',
      });
    }
  }

  const investigations = dawnResults ? Object.entries(dawnResults.investigated) : [];

  return (
    <section id="screen-dawn" className={`screen ${active ? 'active' : ''}`}>
      <div className="dawn-content">
        <div className="dawn-icon">🌅</div>
        <h2 className="dawn-title">Dawn Breaks</h2>
        <div className="dawn-news" id="dawn-news">
          {newsItems.length === 0 ? (
            <div className="dawn-item">
              <span>☀️</span>
              <span>A peaceful night — nobody died!</span>
            </div>
          ) : (
            newsItems.map((item, idx) => (
              <div key={idx} className="dawn-item">
                <span>{item.icon}</span>
                <div>
                  <div>{item.text}</div>
                  {item.note && (
                    <div
                      style={{
                        fontSize: '0.8rem',
                        fontStyle: 'italic',
                        color: 'var(--text-secondary)',
                        marginTop: '0.25rem',
                      }}
                    >
                      📝 Note: &ldquo;{item.note}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {investigations.length > 0 && (
            <div
              style={{
                marginTop: '1rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--accent-gold)',
                  fontWeight: 700,
                  marginBottom: '0.4rem',
                }}
              >
                🔍 PRIVATE INVESTIGATIONS (Narrator / Actor Only)
              </div>
              {investigations.map(([actorId, info]) => (
                <div key={actorId} style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  {info.exactRole ? (
                    <>
                      📋 Consigliere: <strong>{info.targetName}</strong> is{' '}
                      <strong>{info.exactRole}</strong>
                    </>
                  ) : (
                    <>
                      🔍 Detective: <strong>{info.targetName}</strong> appears{' '}
                      <strong>{info.result?.toUpperCase()}</strong>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <button className="btn btn-primary glow" onClick={continueFromDawn}>
          Begin Discussion ☀️
        </button>
      </div>
    </section>
  );
}
