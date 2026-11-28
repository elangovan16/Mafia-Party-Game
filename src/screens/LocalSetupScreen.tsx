import { useState } from 'react';
import { RoleToggleGrid } from '@/components/RoleToggleGrid';
import { SettingsGrid } from '@/components/SettingsGrid';
import { useGame } from '@/context/GameContext';
import { useUI } from '@/context/UIContext';
import { balanceVillagers, buildPresetRoleCounts, DEFAULT_GAME_SETTINGS } from '@/engine/roles';
import type { GameSettings, RoleConfig } from '@/types/game';

const EMOJIS = ['👤', '🧑', '👩', '🧔', '👴', '👵', '🧕', '🧑‍🦱', '🧑‍🦰', '🧑‍🦳', '🧑‍🦲', '🙂', '😄', '🤗', '😎', '🥸'];

export function LocalSetupScreen() {
  const {
    currentScreen,
    showScreen,
    localRoster,
    addLocalPlayer,
    removeLocalPlayer,
    organizerName,
    startLocalGame,
  } = useGame();
  const { showToast } = useUI();

  const [step, setStep] = useState<'players' | 'config'>('players');
  const [nameInput, setNameInput] = useState('');
  const [orgInput, setOrgInput] = useState(organizerName);
  const [roleCounts, setRoleCounts] = useState<RoleConfig>(() => buildPresetRoleCounts(6));
  const [settings, setSettings] = useState<GameSettings>({ ...DEFAULT_GAME_SETTINGS });

  const active = currentScreen === 'screen-local';
  const count = localRoster.length;
  const canProceed = count >= 5;
  const progressPct = Math.min(100, Math.round((count / 5) * 100));

  const goToConfig = () => {
    if (count < 5) {
      showToast('Need at least 5 players!', 'error');
      return;
    }
    const preset = buildPresetRoleCounts(count);
    setRoleCounts(balanceVillagers(preset, count));
    setStep('config');
  };

  const handleAdd = () => {
    if (!nameInput.trim()) {
      showToast('Enter a name!', 'error');
      return;
    }
    addLocalPlayer(nameInput);
    setNameInput('');
  };

  return (
    <section id="screen-local" className={`screen ${active ? 'active' : ''}`}>
      <div className="screen-header">
        <button
          className="back-btn"
          onClick={() => {
            if (step === 'config') {
              setStep('players');
            } else {
              showScreen('screen-home');
            }
          }}
        >
          ← Back
        </button>
        <h2>📱 Local Game</h2>
      </div>

      <div className="local-setup-content">
        {step === 'players' ? (
          <div id="local-players-step" className="local-step">
            <div className="local-step-header">
              <div className="local-step-icon">👥</div>
              <div>
                <div className="local-step-title">Add Players</div>
                <div className="local-step-sub">
                  Add each player — they&apos;ll see their role privately
                </div>
              </div>
            </div>

            <div className="local-player-add-form">
              <input
                type="text"
                id="local-add-name"
                className="input-field"
                placeholder="Player name..."
                maxLength={20}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
              />
              <button type="button" className="btn btn-local" onClick={handleAdd}>
                <span className="btn-icon">+</span> Add
              </button>
            </div>

            <div className="local-players-needed-bar">
              <span id="local-players-added-count" className="badge">
                {count}
              </span>
              <span className="local-needed-text"> players added (5–20)</span>
              <div className="local-progress-bar">
                <div
                  className="local-progress-fill"
                  id="local-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div id="local-players-list" className="local-players-list">
              {localRoster.map((p, i) => (
                <div key={p.id} className="local-player-row">
                  <div className="local-player-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                  <span className="local-player-name">{p.name}</span>
                  {p.isHost && <span className="player-host-tag">👑 HOST</span>}
                  <button
                    type="button"
                    className="local-remove-btn"
                    onClick={() => removeLocalPlayer(i)}
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="local-start-wrap">
              <button
                type="button"
                id="btn-next-local-config"
                className="btn btn-local glow-local full-width"
                disabled={!canProceed}
                onClick={goToConfig}
              >
                <span className="btn-icon">⚙️</span> Next: Configure Game
              </button>
              <p className="start-hint" id="local-start-hint">
                {canProceed
                  ? `Ready with ${count} players`
                  : `Add at least ${5 - count} more player${5 - count === 1 ? '' : 's'} to continue`}
              </p>
            </div>
          </div>
        ) : (
          <div id="local-config-step" className="local-step">
            <div className="local-step-header">
              <div className="local-step-icon">⚙️</div>
              <div>
                <div className="local-step-title">Game Configuration</div>
                <div className="local-step-sub">
                  Set up roles &amp; settings for {count} players
                </div>
              </div>
            </div>

            <div className="setup-section">
              <label htmlFor="local-organizer-name">Organizer / Narrator Name</label>
              <input
                type="text"
                id="local-organizer-name"
                className="input-field"
                placeholder="e.g. Alex (the host)..."
                maxLength={20}
                value={orgInput}
                onChange={(e) => setOrgInput(e.target.value)}
              />
            </div>

            <div className="setup-section">
              <label>Roles in Game</label>
              <RoleToggleGrid
                roleCounts={roleCounts}
                playerCount={count}
                onChange={setRoleCounts}
              />
            </div>

            <div className="setup-section">
              <label>Game Settings</label>
              <SettingsGrid
                settings={settings}
                onChange={setSettings}
                prefix="local"
              />
            </div>

            <div className="local-start-wrap">
              <button
                type="button"
                id="btn-start-local"
                className="btn btn-local glow-local full-width"
                onClick={() => startLocalGame(orgInput, roleCounts, settings)}
              >
                <span className="btn-icon">⚡</span> Start Game
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
