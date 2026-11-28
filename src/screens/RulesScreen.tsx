import { useState } from 'react';
import { useGame } from '@/context/GameContext';
import { ROLE_ORDER, ROLES } from '@/engine/roles';
import type { Team } from '@/types/game';

type RulesTab = 'tab-howtoplay' | 'tab-roles' | 'tab-winning' | 'tab-tips';

export function RulesScreen() {
  const { currentScreen, showScreen } = useGame();
  const [activeTab, setActiveTab] = useState<RulesTab>('tab-howtoplay');
  const [teamFilter, setTeamFilter] = useState<'all' | Team>('all');
  const active = currentScreen === 'screen-rules';

  return (
    <section id="screen-rules" className={`screen ${active ? 'active' : ''}`}>
      <div className="screen-header">
        <button className="back-btn" onClick={() => showScreen('screen-home')}>
          ← Back
        </button>
        <h2>Rules &amp; Roles</h2>
      </div>

      <div className="rules-content">
        <div className="rules-tabs">
          <button
            className={`tab-btn ${activeTab === 'tab-howtoplay' ? 'active' : ''}`}
            onClick={() => setActiveTab('tab-howtoplay')}
          >
            How to Play
          </button>
          <button
            className={`tab-btn ${activeTab === 'tab-roles' ? 'active' : ''}`}
            onClick={() => setActiveTab('tab-roles')}
          >
            Roles
          </button>
          <button
            className={`tab-btn ${activeTab === 'tab-winning' ? 'active' : ''}`}
            onClick={() => setActiveTab('tab-winning')}
          >
            Winning
          </button>
          <button
            className={`tab-btn ${activeTab === 'tab-tips' ? 'active' : ''}`}
            onClick={() => setActiveTab('tab-tips')}
          >
            Tips
          </button>
        </div>

        <div className={`tab-content ${activeTab === 'tab-howtoplay' ? 'active' : ''}`} id="tab-howtoplay">
          <div className="rules-card">
            <h3>🎯 Objective</h3>
            <p>
              MAFIA is a social deduction game where two groups compete: the <strong>Town</strong>{' '}
              (civilians) and the <strong>Mafia</strong>. The town tries to eliminate all mafia
              members, while the mafia tries to eliminate enough townspeople to gain majority
              control.
            </p>
          </div>
          <div className="rules-card">
            <h3>🌙 Night Phase</h3>
            <p>Everyone &ldquo;closes their eyes.&rdquo; Special roles wake up and take actions:</p>
            <ul>
              <li><strong>Mafia</strong> choose a target to kill</li>
              <li><strong>Doctor</strong> chooses someone to save</li>
              <li><strong>Detective</strong> investigates a player</li>
              <li><strong>Other roles</strong> use their special abilities</li>
            </ul>
          </div>
          <div className="rules-card">
            <h3>☀️ Day Phase</h3>
            <p>
              The results of the night are revealed. Players discuss who might be mafia. Any player
              can nominate someone, and a vote is held. The player with the most votes is
              eliminated.
            </p>
          </div>
          <div className="rules-card">
            <h3>🔄 Cycle</h3>
            <p>
              Day and night alternate until one side wins. Eliminated players cannot speak but can
              observe the game.
            </p>
          </div>
        </div>

        <div className={`tab-content ${activeTab === 'tab-roles' ? 'active' : ''}`} id="tab-roles">
          <div className="roles-filter">
            <button
              className={`filter-btn ${teamFilter === 'all' ? 'active' : ''}`}
              onClick={() => setTeamFilter('all')}
            >
              All
            </button>
            <button
              className={`filter-btn ${teamFilter === 'town' ? 'active' : ''}`}
              onClick={() => setTeamFilter('town')}
            >
              🏘️ Town
            </button>
            <button
              className={`filter-btn ${teamFilter === 'mafia' ? 'active' : ''}`}
              onClick={() => setTeamFilter('mafia')}
            >
              🔪 Mafia
            </button>
            <button
              className={`filter-btn ${teamFilter === 'neutral' ? 'active' : ''}`}
              onClick={() => setTeamFilter('neutral')}
            >
              ⚖️ Neutral
            </button>
          </div>
          <div className="roles-list" id="rules-roles-list">
            {ROLE_ORDER.map((id) => {
              const role = ROLES[id];
              if (!role) return null;
              if (teamFilter !== 'all' && role.team !== teamFilter) return null;
              return (
                <div key={id} className="role-info-card" data-team={role.team}>
                  <div className="ric-icon">{role.icon}</div>
                  <div className="ric-body">
                    <div className="ric-header">
                      <span className="ric-name">{role.name}</span>
                      <span className={`ric-team team-${role.team}`}>
                        {role.team.charAt(0).toUpperCase() + role.team.slice(1)}
                      </span>
                    </div>
                    <div className="ric-desc">{role.description}</div>
                    <div className="ric-ability">{role.ability}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`tab-content ${activeTab === 'tab-winning' ? 'active' : ''}`} id="tab-winning">
          <div className="rules-card win-card town-win">
            <h3>🏘️ Town Wins When...</h3>
            <p>All Mafia members, Serial Killers, and Arsonists are eliminated from the game.</p>
          </div>
          <div className="rules-card win-card mafia-win">
            <h3>🔪 Mafia Wins When...</h3>
            <p>Mafia members equal or outnumber the remaining non-Mafia players.</p>
          </div>
          <div className="rules-card win-card jester-win">
            <h3>🃏 Jester Wins When...</h3>
            <p>The Jester is voted out and eliminated by the Town during the day phase.</p>
          </div>
          <div className="rules-card win-card sk-win">
            <h3>🗡️ Serial Killer / Arsonist Wins When...</h3>
            <p>They are the last player standing, having eliminated all others.</p>
          </div>
        </div>

        <div className={`tab-content ${activeTab === 'tab-tips' ? 'active' : ''}`} id="tab-tips">
          <div className="rules-card">
            <h3>💡 Town Strategy</h3>
            <ul>
              <li>Pay attention to who votes together</li>
              <li>Watch for players who are suspiciously quiet</li>
              <li>Trust the Detective&apos;s findings (unless they could be Godfather)</li>
              <li>Don&apos;t eliminate players without solid reasoning</li>
            </ul>
          </div>
          <div className="rules-card">
            <h3>🎭 Mafia Strategy</h3>
            <ul>
              <li>Blend in with the Town during discussions</li>
              <li>Vote with the majority to avoid suspicion</li>
              <li>Claim a Town role if accused</li>
              <li>Coordinate kills to eliminate key roles first</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
