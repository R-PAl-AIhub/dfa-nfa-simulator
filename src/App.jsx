import { useSimulation } from './hooks/useSimulation';
import InputPanel from './components/InputPanel';
import GraphRenderer from './components/GraphRenderer';
import SimulationControls from './components/SimulationControls';
import TransitionHistory from './components/TransitionHistory';
import './App.css';

function App() {
  const { state, currentStep, actions } = useSimulation();

  return (
    <div className="app">
      {/* Ambient background effects */}
      <div className="ambient-bg">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
      </div>

      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo-icon">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="14" stroke="url(#logo-gradient)" strokeWidth="2.5" />
                <circle cx="16" cy="16" r="8" stroke="url(#logo-gradient)" strokeWidth="2" />
                <circle cx="16" cy="16" r="3" fill="url(#logo-gradient)" />
                <defs>
                  <linearGradient id="logo-gradient" x1="0" y1="0" x2="32" y2="32">
                    <stop stopColor="#00f2ff" />
                    <stop offset="1" stopColor="#d400ff" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div>
              <h1 className="app-title">DFA / NFA Visual Simulator</h1>
              <p className="app-subtitle">Theory of Computation — Interactive Automata Visualizer</p>
            </div>
          </div>
          <div className="header-badge">
            <span className={`mode-badge ${state.mode.toLowerCase()}`}>
              {state.mode}
            </span>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="app-main">
        {/* Left Panel: Input */}
        <aside className="left-panel">
          <InputPanel state={state} actions={actions} />
        </aside>

        {/* Right Panel: Visualization + Controls */}
        <section className="right-panel">
          <GraphRenderer state={state} currentStep={currentStep} />
          <SimulationControls state={state} currentStep={currentStep} actions={actions} />
          <TransitionHistory state={state} />
        </section>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>Theory of Computation Mini Project • Built with React + SVG</p>
      </footer>
    </div>
  );
}

export default App;
