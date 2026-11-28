import { useState } from 'react';
import { useGame } from '@/context/GameContext';

export function JoinScreen() {
  const { currentScreen, showScreen, joinOnlineRoom } = useGame();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const active = currentScreen === 'screen-join';

  return (
    <section id="screen-join" className={`screen ${active ? 'active' : ''}`}>
      <div className="screen-header">
        <button className="back-btn" onClick={() => showScreen('screen-home')}>
          ← Back
        </button>
        <h2>Join a Game</h2>
      </div>

      <div className="join-content">
        <div className="join-illustration">🎭</div>

        <div className="setup-section">
          <label htmlFor="join-name">Your Name</label>
          <input
            type="text"
            id="join-name"
            className="input-field"
            placeholder="Enter your name..."
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="setup-section">
          <label htmlFor="room-code-input">Room Code</label>
          <div className="code-input-wrap">
            <input
              type="text"
              id="room-code-input"
              className="input-field code-input"
              placeholder="Enter 6-digit code..."
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') joinOnlineRoom(name, code);
              }}
            />
          </div>
        </div>

        <button
          className="btn btn-primary glow full-width"
          onClick={() => joinOnlineRoom(name, code)}
        >
          <span className="btn-icon">🎯</span> Join Room
        </button>

        <div className="divider">
          <span>OR</span>
        </div>

        <div className="hotspot-info">
          <div className="hotspot-card">
            <div className="hotspot-icon">📡</div>
            <div className="hotspot-text">
              <strong>Playing via Hotspot?</strong>
              <p>
                All players connect to the same WiFi/hotspot, then enter the 6-character room code
                shown on the host&apos;s screen.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
