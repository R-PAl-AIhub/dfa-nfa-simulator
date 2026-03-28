import './SimulationControls.css';

export default function SimulationControls({ state, currentStep, actions }) {
  const { simulationResult, currentStepIndex, isRunning, isComplete, autoPlaySpeed } = state;

  if (!simulationResult) return null;

  const totalSteps = simulationResult.history.length;
  const progress = ((currentStepIndex + 1) / totalSteps) * 100;

  return (
    <div className="simulation-controls">
      {/* Progress Bar */}
      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progress}%` }}></div>
        <span className="progress-text">
          Step {currentStepIndex + 1} / {totalSteps}
        </span>
      </div>

      {/* Current Step Info */}
      {currentStep && (
        <div className="step-info">
          <span className="step-description">{currentStep.description}</span>
          {currentStep.symbol && (
            <span className="step-symbol">
              Reading: <strong>"{currentStep.symbol}"</strong>
            </span>
          )}
        </div>
      )}

      {/* Control Buttons */}
      <div className="control-buttons">
        <button
          className="ctrl-btn"
          onClick={actions.stepBackward}
          disabled={currentStepIndex <= 0 || isRunning}
          title="Previous Step"
        >
          ⏮
        </button>

        {isRunning ? (
          <button className="ctrl-btn ctrl-pause" onClick={actions.stopAutoPlay} title="Pause">
            ⏸
          </button>
        ) : (
          <button
            className="ctrl-btn ctrl-play"
            onClick={actions.startAutoPlay}
            disabled={isComplete}
            title="Auto-Play"
          >
            ▶
          </button>
        )}

        <button
          className="ctrl-btn"
          onClick={actions.stepForward}
          disabled={isComplete || isRunning}
          title="Next Step"
        >
          ⏭
        </button>

        <button
          className="ctrl-btn ctrl-reset"
          onClick={() => {
            actions.stopAutoPlay();
            actions.jumpToStep(0);
          }}
          title="Restart"
        >
          ⟲
        </button>
      </div>

      {/* Speed Control */}
      <div className="speed-control">
        <label>Speed</label>
        <input
          type="range"
          min="200"
          max="2000"
          step="100"
          value={2200 - autoPlaySpeed}
          onChange={(e) => actions.setSpeed(2200 - parseInt(e.target.value, 10))}
          className="speed-slider"
        />
        <span className="speed-value">{autoPlaySpeed}ms</span>
      </div>

      {/* Result */}
      {isComplete && (
        <div className={`result-banner ${simulationResult.accepted ? 'accepted' : 'rejected'}`}>
          <span className="result-icon">{simulationResult.accepted ? '✓' : '✗'}</span>
          <span className="result-text">
            {simulationResult.accepted ? 'ACCEPTED' : 'REJECTED'}
          </span>
          <span className="result-msg">{simulationResult.resultMessage}</span>
        </div>
      )}
    </div>
  );
}
