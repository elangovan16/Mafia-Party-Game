import { useGame } from '@/context/GameContext';

const EMOJIS = ['🧑', '👩', '🧔', '👴', '👵', '🧕', '🧑‍🦱'];

export function VoteScreen() {
  const {
    currentScreen,
    isOnlineMode,
    isHost,
    alivePlayers,
    localVotes,
    updateLocalVote,
    castLocalVote,
    skipLocalVote,
    selectedVoteTarget,
    setSelectedVoteTarget,
    hasVotedOnline,
    castOnlineVote,
    abstainOnlineVote,
    forceEndOnlineVoting,
  } = useGame();
  const active = currentScreen === 'screen-vote';

  return (
    <section id="screen-vote" className={`screen ${active ? 'active' : ''}`}>
      <div className="vote-content">
        <div className="vote-header">
          <div className="vote-icon">⚖️</div>
          <h2>Voting Time</h2>
          <p>
            {!isOnlineMode
              ? 'Ask everyone to raise hands. Enter the vote count for each player below.'
              : 'Who should be eliminated?'}
          </p>
        </div>

        <div className="vote-candidates" id="vote-candidates">
          {!isOnlineMode
            ? alivePlayers.map((p, i) => {
                const count = localVotes[p.id] ?? 0;
                return (
                  <div key={p.id} className="candidate-btn local-vote-row">
                    <div className="c-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                    <div className="c-info">
                      <span className="c-name">{p.name}</span>
                    </div>
                    <div className="local-vote-controls">
                      <button
                        type="button"
                        className="btn-vote-step"
                        onClick={() => updateLocalVote(p.id, -1)}
                      >
                        −
                      </button>
                      <span className="local-vote-count">{count}</span>
                      <button
                        type="button"
                        className="btn-vote-step"
                        onClick={() => updateLocalVote(p.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })
            : alivePlayers.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={`candidate-btn ${
                    selectedVoteTarget === p.id ? 'selected' : ''
                  }`}
                  disabled={hasVotedOnline}
                  onClick={() => setSelectedVoteTarget(p.id)}
                >
                  <div className="c-avatar">{EMOJIS[i % EMOJIS.length]}</div>
                  <div className="c-info">
                    <span className="c-name">{p.name}</span>
                  </div>
                  <span className="c-votes">{p.voteCount ?? 0}</span>
                </button>
              ))}
        </div>

        <div className="vote-actions" id="vote-actions">
          {!isOnlineMode ? (
            <>
              <button
                className="btn btn-danger glow"
                id="btn-cast-vote"
                onClick={castLocalVote}
              >
                ⚖️ Tally &amp; Eliminate
              </button>
              <button className="btn btn-ghost" onClick={skipLocalVote}>
                Skip Vote (No Verdict)
              </button>
            </>
          ) : (
            <>
              {!hasVotedOnline ? (
                <>
                  <button
                    className="btn btn-danger glow"
                    id="btn-cast-vote"
                    disabled={!selectedVoteTarget}
                    onClick={castOnlineVote}
                  >
                    Cast Vote
                  </button>
                  <button className="btn btn-ghost" onClick={abstainOnlineVote}>
                    Abstain
                  </button>
                </>
              ) : (
                <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
                  ⌛ Vote cast! Waiting for other players...
                </p>
              )}
              {isHost && (
                <button className="btn btn-secondary" onClick={forceEndOnlineVoting}>
                  ⚖️ Force End Voting
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
