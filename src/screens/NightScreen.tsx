import { useEffect, useState } from 'react';
import { getNightAnnouncement, useGame } from '@/context/GameContext';
import * as GameEngine from '@/engine/game';

const EMOJIS = ['🧑', '👩', '🧔', '👴', '👵', '🧕', '🧑‍🦱'];

export function NightScreen() {
  const {
    currentScreen,
    isOnlineMode,
    isLocalMode,
    isHost,
    nightCount,
    nightActionQueue,
    nightQueueIdx,
    narratorStep,
    clientNightAction,
    alivePlayers,
    nightTimerDisplay,
    nightTimerActive,
    onNarratorReady,
    onNarratorCloseEyesNext,
    submitNightAction,
    skipNightAction,
    finishNightPhase,
  } = useGame();

  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [deathNote, setDeathNote] = useState('');
  const active = currentScreen === 'screen-night';

  useEffect(() => {
    setSelectedTarget(null);
    setDeathNote('');
  }, [nightQueueIdx, narratorStep, clientNightAction?.playerId, currentScreen]);

  const currentActor = nightActionQueue[nightQueueIdx];
  const currentActorPlayer = currentActor ? GameEngine.getPlayer(currentActor.playerId) : null;

  const activeAction = isOnlineMode ? clientNightAction : currentActor;
  const showActionPanel =
    (isOnlineMode && Boolean(clientNightAction)) ||
    (!isOnlineMode && narratorStep === 'action' && Boolean(currentActor));

  const actorRoleIcon = isOnlineMode
    ? activeAction?.roleIcon ?? '🌙'
    : currentActorPlayer?.role.icon ?? '🌙';
  const actorRoleName = isOnlineMode
    ? activeAction?.isTeamAction
      ? 'Mafia'
      : activeAction?.roleName ?? 'Role'
    : currentActor?.isTeamAction
    ? 'Mafia'
    : currentActorPlayer?.role.name ?? 'Role';
  const actorPrompt = isOnlineMode
    ? activeAction?.rolePrompt ?? 'Choose a target'
    : currentActorPlayer?.role.prompt ?? 'Choose a target';
  const canSelfTarget = isOnlineMode
    ? Boolean(activeAction?.roleCanSelfTarget)
    : Boolean(currentActorPlayer?.role.canSelfTarget);
  const actorId = activeAction?.playerId ?? '';

  const filteredTargets = alivePlayers.filter((p) => {
    if (!canSelfTarget && p.id === actorId) return false;
    return true;
  });

  const supportsDeathNote =
    activeAction?.actionType === 'mafia_kill' || activeAction?.actionType === 'sk_kill';

  return (
    <section id="screen-night" className={`screen ${active ? 'active' : ''}`}>
      <div className="night-overlay" />
      <div className="phase-content">
        <div className="phase-header">
          <div className="phase-icon night-icon">🌙</div>
          <h2 className="phase-title">Night Falls...</h2>
          <div className="night-number">
            Night <span id="night-num">{nightCount}</span>
          </div>
        </div>

        <div className="night-queue" id="night-queue">
          <p className="night-instructions" id="night-instructions">
            {isOnlineMode && !clientNightAction
              ? isHost
                ? '⌛ Waiting for all players to finish their night actions...'
                : '🌙 You have no night action. Wait for dawn...'
              : 'Close your eyes. Special roles will awaken in turn...'}
          </p>
        </div>

        {!isOnlineMode && isLocalMode && narratorStep === 'pre' && currentActor && currentActorPlayer && (
          <div className="narrator-step" id="narrator-step">
            <div className="org-badge">📋 ORGANIZER</div>
            <div className="org-instruction-card org-instruction-card--night">
              <div className="org-instruction-icon" id="narrator-step-icon">
                {currentActorPlayer.role.icon}
              </div>
              <div className="org-instruction-text" id="narrator-step-text">
                {getNightAnnouncement(
                  currentActor.actionType,
                  currentActor.isTeamAction ? 'Mafia' : currentActorPlayer.role.name
                )}
              </div>
            </div>
            <button
              className="btn btn-local glow-local"
              id="btn-show-action"
              onClick={onNarratorReady}
            >
              <span className="btn-icon">👁️</span> Show Action Panel
            </button>
          </div>
        )}

        {!isOnlineMode && isLocalMode && narratorStep === 'post' && currentActor && currentActorPlayer && (
          <div className="narrator-step" id="narrator-step">
            <div className="org-badge">📋 ORGANIZER</div>
            <div className="org-instruction-card org-instruction-card--night">
              <div className="org-instruction-icon">😌</div>
              <div className="org-instruction-text">
                {currentActor.isTeamAction ? 'Mafia' : currentActorPlayer.role.name}, close your
                eyes
              </div>
            </div>
            <button className="btn btn-local glow-local" onClick={onNarratorCloseEyesNext}>
              <span className="btn-icon">➡️</span> Next Role
            </button>
          </div>
        )}

        {showActionPanel && activeAction && (
          <div className="action-panel" id="action-panel">
            <div className="action-panel-header">
              <div className="action-role-icon" id="action-role-icon">
                {actorRoleIcon}
              </div>
              <div className="action-role-name" id="action-role-name">
                {actorRoleName}
              </div>
              <div className="action-prompt" id="action-prompt">
                {actorPrompt}
              </div>
            </div>

            <div className="target-list" id="target-list">
              {filteredTargets.map((target, i) => (
                <button
                  key={target.id}
                  type="button"
                  className={`target-btn ${selectedTarget === target.id ? 'selected' : ''}`}
                  onClick={() => setSelectedTarget(target.id)}
                >
                  <div className="t-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                  <span>{target.name}</span>
                </button>
              ))}
            </div>

            {supportsDeathNote && (
              <div className="night-note-wrap" id="night-note-wrap" style={{ marginTop: '1rem' }}>
                <input
                  type="text"
                  id="night-action-note"
                  className="input-field"
                  placeholder="Leave a Death Note (optional)..."
                  maxLength={80}
                  autoComplete="off"
                  value={deathNote}
                  onChange={(e) => setDeathNote(e.target.value)}
                />
              </div>
            )}

            {nightTimerActive && (
              <div className="action-timer" id="action-timer">
                <div className="timer-bar">
                  <div className="timer-fill" id="timer-fill" />
                </div>
                <span id="timer-text">{nightTimerDisplay}</span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-danger"
              id="btn-confirm-action"
              disabled={!selectedTarget}
              onClick={() => {
                if (selectedTarget) submitNightAction(selectedTarget, deathNote.trim() || null);
              }}
            >
              Confirm Action
            </button>
            <button type="button" className="btn btn-ghost" onClick={skipNightAction}>
              Skip / No Action
            </button>
          </div>
        )}

        {((isOnlineMode && isHost && !clientNightAction) ||
          (!isOnlineMode && narratorStep === 'done')) && (
          <div className="narrator-panel" id="narrator-panel">
            <button className="btn btn-primary glow" onClick={finishNightPhase}>
              <span>Continue to Dawn ➡️</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
