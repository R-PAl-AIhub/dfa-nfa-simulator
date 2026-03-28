import './TransitionHistory.css';

export default function TransitionHistory({ state }) {
  const { simulationResult, currentStepIndex } = state;

  if (!simulationResult) return null;

  return (
    <div className="transition-history">
      <h3>📋 Transition History</h3>
      <div className="history-list">
        {simulationResult.history.map((step, i) => {
          const isCurrent = i === currentStepIndex;
          const isPast = i < currentStepIndex;
          const isFuture = i > currentStepIndex;

          return (
            <div
              key={i}
              className={`history-step ${isCurrent ? 'current' : ''} ${isPast ? 'past' : ''} ${isFuture ? 'future' : ''}`}
            >
              <div className="step-number">{step.step}</div>
              <div className="step-content">
                <div className="step-desc">{step.description}</div>
                {step.activeEdges && step.activeEdges.length > 0 && (
                  <div className="step-edges">
                    {step.activeEdges.map((e, j) => (
                      <span key={j} className="edge-badge">
                        {e.from} →<sup>{e.symbol}</sup> {e.to}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {isCurrent && <div className="current-indicator">◀</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
