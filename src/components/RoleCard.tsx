import type { RoleDefinition } from '@/types/game';

interface RoleCardProps {
  playerName: string;
  role: RoleDefinition;
  flipped: boolean;
  onFlip: () => void;
  mafiaTeamNames?: string[];
  loverNames?: string[];
  executionerTargetName?: string | null;
}

export function RoleCard({
  playerName,
  role,
  flipped,
  onFlip,
  mafiaTeamNames = [],
  loverNames = [],
  executionerTargetName,
}: RoleCardProps) {
  const teamLabel =
    role.team === 'mafia' ? 'Mafia' : role.team === 'neutral' ? 'Neutral' : 'Town';

  return (
    <div
      className={`role-card ${flipped ? 'flipped' : ''}`}
      id="role-card"
      onClick={() => {
        if (!flipped) onFlip();
      }}
    >
      <div className="role-card-inner" id="role-card-inner">
        <div className="role-card-front">
          <div className="card-question">?</div>
          <p>{playerName}, tap to reveal your role</p>
        </div>
        <div
          className="role-card-back"
          id="role-card-back"
          style={{
            borderColor: `${role.color}55`,
            background: `linear-gradient(135deg, #1a0f2e, ${role.color}22)`,
          }}
        >
          <div className="role-icon" id="reveal-icon">
            {role.icon}
          </div>
          <div className="role-name" id="reveal-name">
            {role.name}
          </div>
          <div className={`role-team ${role.team}`} id="reveal-team">
            {teamLabel}
          </div>
          <div className="role-desc" id="reveal-desc">
            {role.description}
          </div>
          <div className="role-ability" id="reveal-ability">
            {role.ability}
            {role.team === 'mafia' && mafiaTeamNames.length > 0 && (
              <>
                <br />
                <br />
                <strong>Your Mafia Teammates:</strong> {mafiaTeamNames.join(', ')}
              </>
            )}
            {role.id === 'lover' && loverNames.length > 0 && (
              <>
                <br />
                <br />
                <strong>Your Lover:</strong> {loverNames.join(', ')}
              </>
            )}
            {role.id === 'executioner' && executionerTargetName && (
              <>
                <br />
                <br />
                <strong>Your Target:</strong> {executionerTargetName}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
