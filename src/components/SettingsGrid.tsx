import { SETTINGS_CONFIG } from '@/engine/roles';
import type { GameSettings } from '@/types/game';

interface SettingsGridProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  prefix?: string;
}

export function SettingsGrid({ settings, onChange, prefix = '' }: SettingsGridProps) {
  const updateField = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="settings-grid">
      {Object.entries(SETTINGS_CONFIG).map(([key, cfg]) => {
        const fieldId = prefix ? `${prefix}-${cfg.id}` : cfg.id;
        const val = settings[key as keyof GameSettings];

        if (cfg.type === 'select' && cfg.options) {
          return (
            <div key={key} className="setting-item">
              <div className="setting-label-block">
                <span className="setting-label">{cfg.label}</span>
                <span className="setting-desc">{cfg.desc}</span>
              </div>
              <select
                id={fieldId}
                className="select-field"
                value={String(val)}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (key === 'dayTime' || key === 'nightTime') {
                    updateField(key, Number(raw) as GameSettings[typeof key]);
                  } else if (key === 'startPhase') {
                    updateField('startPhase', raw as 'day' | 'night');
                  }
                }}
              >
                {cfg.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        return (
          <div key={key} className="setting-item toggle-item">
            <div className="setting-label-block">
              <span className="setting-label">{cfg.label}</span>
              <span className="setting-desc">{cfg.desc}</span>
            </div>
            <label className="toggle" htmlFor={fieldId}>
              <input
                type="checkbox"
                id={fieldId}
                checked={Boolean(val)}
                onChange={(e) =>
                  updateField(
                    key as 'sheriffBadge' | 'lastWill' | 'revealRoles',
                    e.target.checked
                  )
                }
              />
              <span className="toggle-slider" />
            </label>
          </div>
        );
      })}
    </div>
  );
}
