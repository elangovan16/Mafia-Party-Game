import { QRCodeCanvas } from 'qrcode.react';
import { useGame } from '@/context/GameContext';
import { useUI } from '@/context/UIContext';

const EMOJIS = ['👤', '🧑', '👩', '🧔', '👴', '👵', '🧕', '🧑‍🦱', '🧑‍🦰', '🧑‍🦳', '🧑‍🦲', '🙂', '😄', '🤗', '😎', '🥸'];

export function LobbyScreen() {
  const {
    currentScreen,
    roomCode,
    lobbyPlayers,
    isHost,
    gameSettings,
    leaveLobby,
    startOnlineGame,
  } = useGame();
  const { showToast } = useUI();
  const active = currentScreen === 'screen-lobby';

  const targetCount = gameSettings.playerCount || 5;
  const count = lobbyPlayers.length;
  const needed = Math.max(0, targetCount - count);
  const canStart = count >= 5;

  const copyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).then(() => {
      showToast('Room code copied!', 'success');
    });
  };

  return (
    <section id="screen-lobby" className={`screen ${active ? 'active' : ''}`}>
      <div className="screen-header">
        <button className="back-btn" onClick={leaveLobby}>
          ← Leave
        </button>
        <h2>Game Lobby</h2>
      </div>

      <div className="lobby-content">
        <div className="room-code-display">
          <span className="room-label">Room Code</span>
          <div className="room-code" id="lobby-room-code">
            {roomCode || '------'}
          </div>
          <button className="copy-btn" onClick={copyCode} title="Copy code">
            📋
          </button>
        </div>

        {roomCode && isHost && (
          <div className="qr-section" id="qr-section">
            <QRCodeCanvas
              value={roomCode}
              size={120}
              bgColor="#1e0f35"
              fgColor="#ffffff"
              level="M"
            />
          </div>
        )}

        <div className="players-section">
          <div className="players-header">
            <span>
              Players{' '}
              <span id="lobby-player-count" className="badge">
                {count}
              </span>
            </span>
            {needed > 0 && (
              <span className="players-needed" id="players-needed">
                Need <span id="need-count">{needed}</span> more
              </span>
            )}
          </div>
          <div className="players-list" id="lobby-players-list">
            {lobbyPlayers.map((p, i) => (
              <div key={p.id} className="player-slot">
                <div className="player-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                <span className="player-name">{p.name}</span>
                {p.isHost && <span className="player-host-tag">👑 HOST</span>}
              </div>
            ))}
            {Array.from({ length: Math.max(0, targetCount - count) }).map((_, i) => (
              <div key={`empty-${i}`} className="player-slot empty">
                <div className="player-avatar" style={{ fontSize: '1rem' }}>
                  ···
                </div>
                <span className="player-name" style={{ color: 'var(--text-muted)' }}>
                  Waiting...
                </span>
              </div>
            ))}
          </div>
        </div>

        {isHost ? (
          <div id="host-controls">
            <button
              id="btn-start-game"
              className="btn btn-primary glow full-width"
              disabled={!canStart}
              onClick={startOnlineGame}
            >
              <span className="btn-icon">⚡</span> Start Game
            </button>
            <p className="start-hint" id="start-hint">
              {canStart
                ? `Ready to start with ${count} players!`
                : `Need at least 5 players to start (${5 - count} more)`}
            </p>
          </div>
        ) : (
          <div id="waiting-msg">
            <div className="waiting-indicator">
              <div className="pulse-dot" />
              <span>Waiting for host to start...</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
