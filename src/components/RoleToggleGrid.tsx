/* ================================================================
   components/RoleToggleGrid.tsx – Shared Role Selector & Summary
   Used by both Online SetupScreen and LocalSetupScreen
   ================================================================ */

import { ROLE_ORDER, ROLES } from '@/engine/roles';
import type { RoleConfig, RoleId } from '@/types/game';

interface RoleToggleGridProps {
  roleCounts: RoleConfig;
  playerCount: number;
  onChange: (next: RoleConfig) => void;
}

const CORE_ROLES: RoleId[] = ['villager', 'mafioso'];

export function RoleToggleGrid({
  roleCounts,
  playerCount,
  onChange,
}: RoleToggleGridProps) {
  const toggleRole = (roleId: RoleId) => {
    if (CORE_ROLES.includes(roleId)) return;
    const next = { ...roleCounts };
    if ((next[roleId] ?? 0) > 0) {
      delete next[roleId];
    } else {
      next[roleId] = 1;
    }
    onChange(next);
  };

  const stepRole = (roleId: RoleId, delta: number) => {
    const current = roleCounts[roleId] ?? 0;
    const nextVal = Math.max(1, current + delta);
    onChange({ ...roleCounts, [roleId]: nextVal });
  };

  const totalSelected = Object.values(roleCounts).reduce((a, b) => a + (b ?? 0), 0);
  const diff = totalSelected - playerCount;
  const parts = Object.entries(roleCounts)
    .filter(([, count]) => (count ?? 0) > 0)
    .map(([id, count]) => {
      const role = ROLES[id as RoleId];
      return role ? `${role.icon} ${role.name} ×${count}` : '';
    })
    .filter(Boolean);

  return (
    <>
      <div className="roles-grid">
        {ROLE_ORDER.map((roleId) => {
          const role = ROLES[roleId];
          if (!role) return null;
          const isCore = CORE_ROLES.includes(roleId);
          const count = roleCounts[roleId] ?? 0;
          const isSelected = isCore || count > 0;

          return (
            <div
              key={roleId}
              className={`role-toggle-card ${isSelected ? 'selected has-stepper' : ''} ${
                isCore ? 'always-on' : ''
              }`}
              onClick={() => toggleRole(roleId)}
            >
              <div className="r-icon">{role.icon}</div>
              <div className="r-name">{role.name}</div>
              <div className="r-team">
                {role.team.charAt(0).toUpperCase() + role.team.slice(1)}
              </div>
              {isSelected && (
                <div className="r-stepper" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => stepRole(roleId, -1)}
                  >
                    −
                  </button>
                  <span className="stepper-val">{count}</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() => stepRole(roleId, 1)}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="recommended-roles">
        <strong>🃏 Role Breakdown:</strong> {parts.join(', ')}
        <br />
        {diff === 0 ? (
          <span style={{ color: 'var(--accent-green)' }}>
            ✅ Perfect! {totalSelected} roles for {playerCount} players
          </span>
        ) : diff > 0 ? (
          <span style={{ color: 'var(--accent-gold)' }}>
            ⚠️ {totalSelected} roles for {playerCount} players (+{diff} extra — villagers will be
            reduced)
          </span>
        ) : (
          <span style={{ color: 'var(--accent-red)' }}>
            ⚠️ {totalSelected} roles for {playerCount} players ({Math.abs(diff)} short — villagers
            will be added)
          </span>
        )}
      </div>
    </>
  );
}
