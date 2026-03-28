import { useState, useMemo, useCallback } from 'react';
import { ALL_EXAMPLES } from '../data/examples';
import './InputPanel.css';

export default function InputPanel({ state, actions }) {
  const [statesText, setStatesText] = useState('');
  const [alphabetText, setAlphabetText] = useState('');

  // Parse comma-separated input into clean array
  const parseCSV = (text) =>
    text.split(',').map((s) => s.trim()).filter((s) => s.length > 0);

  const handleStatesChange = (e) => {
    const text = e.target.value;
    setStatesText(text);
    actions.setStates(parseCSV(text));
  };

  const handleAlphabetChange = (e) => {
    const text = e.target.value;
    setAlphabetText(text);
    actions.setAlphabet(parseCSV(text));
  };

  const handleLoadExample = (e) => {
    const idx = parseInt(e.target.value, 10);
    if (isNaN(idx)) return;
    const example = ALL_EXAMPLES[idx];
    actions.loadExample(example);
    setStatesText(example.states.join(', '));
    setAlphabetText(example.alphabet.join(', '));
  };

  const handleBuild = () => {
    actions.buildAutomaton();
  };

  const handleRun = () => {
    actions.runSimulation();
  };

  return (
    <div className="input-panel">
      <div className="panel-header">
        <h2>⚙️ Automaton Configuration</h2>
      </div>

      {/* Mode Toggle */}
      <div className="input-group mode-toggle">
        <label>Type</label>
        <div className="toggle-buttons">
          <button
            className={`toggle-btn ${state.mode === 'DFA' ? 'active' : ''}`}
            onClick={() => actions.setMode('DFA')}
          >
            DFA
          </button>
          <button
            className={`toggle-btn ${state.mode === 'NFA' ? 'active' : ''}`}
            onClick={() => actions.setMode('NFA')}
          >
            NFA
          </button>
        </div>
      </div>

      {/* Example Loader */}
      <div className="input-group">
        <label>Load Example</label>
        <select onChange={handleLoadExample} defaultValue="" className="example-select">
          <option value="" disabled>Choose an example…</option>
          <optgroup label="DFA Examples">
            {ALL_EXAMPLES.filter((e) => e.mode === 'DFA').map((ex, i) => (
              <option key={i} value={ALL_EXAMPLES.indexOf(ex)}>
                {ex.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="NFA Examples">
            {ALL_EXAMPLES.filter((e) => e.mode === 'NFA').map((ex, i) => (
              <option key={i} value={ALL_EXAMPLES.indexOf(ex)}>
                {ex.name}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* States */}
      <div className="input-group">
        <label>States <span className="hint">(comma-separated)</span></label>
        <input
          type="text"
          value={statesText}
          onChange={handleStatesChange}
          placeholder="q0, q1, q2"
          className="text-input"
        />
        {state.states.length > 0 && (
          <div className="tag-list">
            {state.states.map((s) => (
              <span key={s} className="tag">{s}</span>
            ))}
          </div>
        )}
      </div>

      {/* Alphabet */}
      <div className="input-group">
        <label>Alphabet <span className="hint">(comma-separated)</span></label>
        <input
          type="text"
          value={alphabetText}
          onChange={handleAlphabetChange}
          placeholder="a, b"
          className="text-input"
        />
      </div>

      {/* Transition Table */}
      <TransitionTableBuilder
        states={state.states}
        alphabet={state.alphabet}
        transitions={state.transitions}
        mode={state.mode}
        onUpdate={actions.setTransitions}
      />

      {/* Start State */}
      <div className="input-group">
        <label>Start State</label>
        <select
          value={state.startState}
          onChange={(e) => actions.setStartState(e.target.value)}
          className="text-input"
        >
          <option value="">Select…</option>
          {state.states.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Final States */}
      <div className="input-group">
        <label>Final / Accept States</label>
        <div className="checkbox-group">
          {state.states.map((s) => (
            <label key={s} className="checkbox-label">
              <input
                type="checkbox"
                checked={state.finalStates.includes(s)}
                onChange={(e) => {
                  if (e.target.checked) {
                    actions.setFinalStates([...state.finalStates, s]);
                  } else {
                    actions.setFinalStates(state.finalStates.filter((f) => f !== s));
                  }
                }}
              />
              <span className="checkmark"></span>
              {s}
            </label>
          ))}
        </div>
      </div>

      {/* Build Button */}
      <button className="btn btn-build" onClick={handleBuild}>
        🔨 Build Automaton
      </button>

      {/* Errors */}
      {state.errors.length > 0 && (
        <div className="error-box">
          <strong>⚠️ Validation Errors:</strong>
          <ul>
            {state.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Built Confirmation */}
      {state.isBuilt && (
        <div className="success-box">
          ✅ Automaton built successfully! Enter a string and simulate.
        </div>
      )}

      {/* Input String + Simulate */}
      {state.isBuilt && (
        <div className="simulation-input">
          <div className="input-group">
            <label>Input String <span className="hint">(can be empty for ε)</span></label>
            <input
              type="text"
              value={state.inputString}
              onChange={(e) => actions.setInputString(e.target.value)}
              placeholder="Enter string to test…"
              className="text-input string-input"
            />
          </div>
          <button className="btn btn-simulate" onClick={handleRun}>
            ▶️ Simulate
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Dynamic Transition Table Builder
 */
function TransitionTableBuilder({ states, alphabet, transitions, mode, onUpdate }) {
  const allSymbols = useMemo(() => {
    const syms = [...alphabet];
    if (mode === 'NFA' && !syms.includes('ε')) {
      syms.push('ε');
    }
    return syms;
  }, [alphabet, mode]);

  const handleCellChange = useCallback(
    (fromState, symbol, value) => {
      const newTransitions = JSON.parse(JSON.stringify(transitions));
      if (!newTransitions[fromState]) newTransitions[fromState] = {};

      const targets = value
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      newTransitions[fromState][symbol] = targets;
      onUpdate(newTransitions);
    },
    [transitions, onUpdate]
  );

  const getCellValue = (fromState, symbol) => {
    if (transitions[fromState] && transitions[fromState][symbol]) {
      return transitions[fromState][symbol].join(', ');
    }
    return '';
  };

  if (states.length === 0 || alphabet.length === 0) {
    return (
      <div className="input-group">
        <label>Transition Function δ</label>
        <div className="hint-box">Enter states and alphabet first to build the transition table.</div>
      </div>
    );
  }

  return (
    <div className="input-group">
      <label>Transition Function δ</label>
      <div className="transition-table-wrapper">
        <table className="transition-table">
          <thead>
            <tr>
              <th>δ</th>
              {allSymbols.map((sym) => (
                <th key={sym}>{sym}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {states.map((st) => (
              <tr key={st}>
                <td className="state-cell">{st}</td>
                {allSymbols.map((sym) => (
                  <td key={sym}>
                    <input
                      type="text"
                      value={getCellValue(st, sym)}
                      onChange={(e) => handleCellChange(st, sym, e.target.value)}
                      placeholder={mode === 'DFA' ? 'qX' : 'q1, q2'}
                      className="cell-input"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
