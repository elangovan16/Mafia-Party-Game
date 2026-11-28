import { useEffect, useState } from 'react';
import { RoleCard } from '@/components/RoleCard';
import { useGame } from '@/context/GameContext';
import * as GameEngine from '@/engine/game';

export function RoleRevealScreen() {
  const {
    currentScreen,
    revealPlayers,
    revealIndex,
    isLocalMode,
    isOnlineMode,
    isHost,
    myRoleInfo,
    gameSettings,
    lobbyPlayers,
    nextRoleReveal,
  } = useGame();

  const [flipped, setFlipped] = useState(false);
  const [showFooter, setShowFooter] = useState(false);
  const active = currentScreen === 'screen-role-reveal';
  const player = revealPlayers[revealIndex];

  useEffect(() => {
    setFlipped(false);
    setShowFooter(false);
  }, [revealIndex, player?.id, currentScreen]);

  if (!player) {
    return (
      <section id="screen-role-reveal" className={`screen ${active ? 'active' : ''}`} />
    );
  }

  let mafiaTeamNames: string[] = [];
  let loverNames: string[] = [];
  let executionerTargetName: string | null = null;

  if (isOnlineMode && !isHost && myRoleInfo) {
    mafiaTeamNames = myRoleInfo.mafiaTeam
      .filter((p) => p.id !== player.id)
      .map((p) => p.name);
    loverNames = myRoleInfo.lovers;
    if (myRoleInfo.executionerTarget) {
      executionerTargetName =
        lobbyPlayers.find((p) => p.id === myRoleInfo.executionerTarget)?.name ?? null;
    }
  } else {
    const state = GameEngine.getState();
    mafiaTeamNames = state.players
      .filter((p) => p.role.team === 'mafia' && p.id !== player.id)
      .map((p) => p.name);
    loverNames = state.players
      .filter((p) => p.role.id === 'lover' && p.id !== player.id)
      .map((p) => p.name);
    if (state.executionerTarget) {
      executionerTargetName =
        state.players.find((p) => p.id === state.executionerTarget)?.name ?? null;
    }
  }

  const handleFlip = () => {
    if (flipped) return;
    setFlipped(true);
    window.setTimeout(() => {
      if (isLocalMode) {
        setShowFooter(true);
      } else {
        const isLast = revealIndex >= revealPlayers.length - 1;
        if (!isLast) {
          setShowFooter(true);
        } else if (!isOnlineMode || isHost) {
          window.setTimeout(() => {
            nextRoleReveal();
          }, 1800);
        }
      }
    }, 600);
  };

  const startPhase = gameSettings.startPhase || 'night';

  return (
    <section id="screen-role-reveal" className={`screen ${active ? 'active' : ''}`}>
      <div className="role-reveal-content">
        <RoleCard
          playerName={player.name}
          role={player.role}
          flipped={flipped}
          onFlip={handleFlip}
          mafiaTeamNames={mafiaTeamNames}
          loverNames={loverNames}
          executionerTargetName={executionerTargetName}
        />

        {showFooter && (
          <div className="role-reveal-footer" id="role-reveal-footer">
            <p className="pass-device-msg">Pass the device to the next player</p>
            <button className="btn btn-primary" onClick={nextRoleReveal}>
              <span className="btn-icon">➡️</span>{' '}
              {isLocalMode
                ? 'Next Player'
                : revealIndex < revealPlayers.length - 1
                ? 'Next Player'
                : startPhase === 'day'
                ? 'Start Day Phase'
                : 'Start Night Phase'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
