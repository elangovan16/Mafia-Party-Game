import { useGame } from '@/context/GameContext';

export function RoleCoverScreen() {
  const {
    currentScreen,
    localCoverStep,
    localRevealIndex,
    localRevealPlayers,
    gameSettings,
    readyForLocalReveal,
    confirmLocalCloseEyes,
    finishAllLocalReveals,
  } = useGame();
  const active = currentScreen === 'screen-role-cover';
  const player = localRevealPlayers[localRevealIndex];
  const total = localRevealPlayers.length;
  const isLastPlayer = localRevealIndex >= total - 1;
  const startPhase = gameSettings.startPhase || 'night';

  return (
    <section id="screen-role-cover" className={`screen ${active ? 'active' : ''}`}>
      <div className="role-cover-content">
        {localCoverStep === 'A' && player && (
          <div id="cover-state-a">
            <div className="org-badge">📋 ORGANIZER</div>
            <div className="role-cover-moon">🌙</div>
            <div className="org-instruction-card">
              <div className="org-instruction-icon">📢</div>
              <div className="org-instruction-text" id="org-call-instruction">
                Call &ldquo;{player.name}&apos;s&rdquo; name. Tell everyone else to keep their eyes
                closed.
              </div>
            </div>
            <p className="role-cover-sub" id="role-cover-player-name">
              Player {localRevealIndex + 1} of {total}: {player.name}
            </p>
            <button
              id="btn-ready-reveal"
              className="btn btn-local glow-local"
              onClick={readyForLocalReveal}
            >
              <span className="btn-icon">👁️</span> Show {player.name}&apos;s Role
            </button>
            <div className="role-cover-shield">🛡️ Others keep eyes closed</div>
          </div>
        )}

        {localCoverStep === 'B' && player && (
          <div id="cover-state-b">
            <div className="org-badge">📋 ORGANIZER</div>
            <div className="role-cover-moon" style={{ fontSize: '3.5rem' }}>
              ✅
            </div>
            <div className="org-instruction-card">
              <div className="org-instruction-icon">📢</div>
              <div className="org-instruction-text" id="org-done-instruction">
                {player.name} has seen their role. Ask them to close their eyes, then tap Next
                Player.
              </div>
            </div>
            <button
              id="btn-next-player"
              className="btn btn-local glow-local"
              onClick={confirmLocalCloseEyes}
            >
              <span className="btn-icon">{isLastPlayer ? '✅' : '➡️'}</span>{' '}
              {isLastPlayer ? 'Finish Role Reveals' : 'Next Player'}
            </button>
          </div>
        )}

        {localCoverStep === 'done' && (
          <div id="cover-state-b">
            <div className="org-badge">📋 ORGANIZER</div>
            <div className="role-cover-moon" style={{ fontSize: '3.5rem' }}>
              {startPhase === 'day' ? '☀️' : '🌙'}
            </div>
            <div className="org-instruction-card">
              <div className="org-instruction-icon">📢</div>
              <div className="org-instruction-text">
                {startPhase === 'day'
                  ? 'All players have seen their roles! Day 1 is about to begin.'
                  : "All players have seen their roles! Keep everyone's eyes closed — Night 1 is about to begin."}
              </div>
            </div>
            <button className="btn btn-local glow-local" onClick={finishAllLocalReveals}>
              <span className="btn-icon">{startPhase === 'day' ? '☀️' : '🌙'}</span>{' '}
              {startPhase === 'day' ? 'Begin Day 1' : 'Begin Night 1'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
