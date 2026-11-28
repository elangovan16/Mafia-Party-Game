import { useState } from 'react';
import { RoleToggleGrid } from '@/components/RoleToggleGrid';
import { SettingsGrid } from '@/components/SettingsGrid';
import { useGame } from '@/context/GameContext';
import { buildPresetRoleCounts } from '@/engine/roles';

export function SetupScreen() {
  const {
    currentScreen,
    showScreen,
    onlinePlayerCount,
    setOnlinePlayerCount,
    onlineRoleCounts,
    setOnlineRoleCounts,
    onlineSettings,
    setOnlineSettings,
    createOnlineRoom,
  } = useGame();
  const [hostName, setHostName] = useState('');
  const active = currentScreen === 'screen-setup';

  const handlePlayerCountChange = (count: number) => {
    setOnlinePlayerCount(count);
    setOnlineRoleCounts(buildPresetRoleCounts(count));
  };

  return (
    <section id="screen-setup" className={`screen ${active ? 'active' : ''}`}>
      <div className="screen-header">
        <button className="back-btn" onClick={() => showScreen('screen-home')}>
          ← Back
        </button>
        <h2>Game Setup</h2>
      </div>

      <div className="setup-content">
        <div className="setup-section">
          <label htmlFor="host-name">Your Name</label>
          <input
            type="text"
            id="host-name"
            className="input-field"
            placeholder="Enter your name..."
            maxLength={20}
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') createOnlineRoom(hostName);
            }}
          />
        </div>

        <div className="setup-section">
          <label htmlFor="player-count">
            Number of Players{' '}
            <span id="player-count-display" className="badge">
              {onlinePlayerCount}
            </span>
          </label>
          <input
            type="range"
            id="player-count"
            min={5}
            max={16}
            value={onlinePlayerCount}
            className="slider"
            onChange={(e) => handlePlayerCountChange(Number(e.target.value))}
          />
          <div className="slider-labels">
            <span>5</span>
            <span>16</span>
          </div>
        </div>

        <div className="setup-section">
          <label>Roles in Game</label>
          <RoleToggleGrid
            roleCounts={onlineRoleCounts}
            playerCount={onlinePlayerCount}
            onChange={setOnlineRoleCounts}
          />
        </div>

        <div className="setup-section">
          <label>Game Settings</label>
          <SettingsGrid settings={onlineSettings} onChange={setOnlineSettings} />
        </div>

        <button
          className="btn btn-primary glow full-width"
          onClick={() => createOnlineRoom(hostName)}
        >
          <span className="btn-icon">🚀</span> Create Game Room
        </button>
      </div>
    </section>
  );
}
