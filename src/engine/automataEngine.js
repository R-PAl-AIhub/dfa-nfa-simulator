/**
 * Automata Engine — DFA & NFA Simulation
 * 
 * Supports:
 * - DFA: Deterministic finite automaton simulation
 * - NFA: Non-deterministic finite automaton with ε-transitions
 * - Step-by-step execution with full transition history
 */

/**
 * Compute the ε-closure of a set of states.
 * Returns all states reachable via ε-transitions (including the input states themselves).
 */
export function epsilonClosure(states, transitions) {
  const closure = new Set(states);
  const stack = [...states];

  while (stack.length > 0) {
    const current = stack.pop();
    const trans = transitions[current];
    if (trans && trans['ε']) {
      for (const next of trans['ε']) {
        if (!closure.has(next)) {
          closure.add(next);
          stack.push(next);
        }
      }
    }
  }

  return closure;
}

/**
 * Simulate a DFA step by step.
 * 
 * @param {Object} automaton - { states, alphabet, transitions, startState, finalStates }
 * @param {string} inputString - The string to process
 * @returns {Object} - { accepted, history, finalStates: Set }
 */
export function simulateDFA(automaton, inputString) {
  const { transitions, startState, finalStates } = automaton;
  const history = [];
  let currentState = startState;

  // Initial step — show starting state
  history.push({
    step: 0,
    symbol: null,
    fromStates: new Set([currentState]),
    toStates: new Set([currentState]),
    activeEdges: [],
    description: `Start at state ${currentState}`,
  });

  // Process each symbol
  const symbols = inputString.split('');
  for (let i = 0; i < symbols.length; i++) {
    const symbol = symbols[i];
    const trans = transitions[currentState];
    let nextState = null;

    if (trans && trans[symbol] && trans[symbol].length > 0) {
      nextState = trans[symbol][0]; // DFA: exactly one transition
    }

    const activeEdges = nextState
      ? [{ from: currentState, to: nextState, symbol }]
      : [];

    const fromState = currentState;
    currentState = nextState; // Could be null (dead/trap state)

    history.push({
      step: i + 1,
      symbol,
      fromStates: new Set([fromState]),
      toStates: currentState ? new Set([currentState]) : new Set(),
      activeEdges,
      description: nextState
        ? `δ(${fromState}, ${symbol}) = ${nextState}`
        : `δ(${fromState}, ${symbol}) = ∅ (no transition — REJECTED)`,
    });

    if (currentState === null) {
      return {
        accepted: false,
        history,
        resultMessage: `Rejected: No transition defined for δ(${fromState}, ${symbol})`,
      };
    }
  }

  const accepted = finalStates.includes(currentState);
  history.push({
    step: symbols.length + 1,
    symbol: null,
    fromStates: new Set([currentState]),
    toStates: new Set([currentState]),
    activeEdges: [],
    description: accepted
      ? `State ${currentState} is a final state — ACCEPTED`
      : `State ${currentState} is not a final state — REJECTED`,
  });

  return {
    accepted,
    history,
    resultMessage: accepted
      ? `Accepted: String ends in final state ${currentState}`
      : `Rejected: String ends in non-final state ${currentState}`,
  };
}

/**
 * Simulate an NFA step by step.
 * 
 * @param {Object} automaton - { states, alphabet, transitions, startState, finalStates }
 * @param {string} inputString - The string to process
 * @returns {Object} - { accepted, history }
 */
export function simulateNFA(automaton, inputString) {
  const { transitions, startState, finalStates } = automaton;
  const history = [];

  // Start with ε-closure of start state
  let currentStates = epsilonClosure(new Set([startState]), transitions);

  history.push({
    step: 0,
    symbol: null,
    fromStates: new Set([startState]),
    toStates: new Set(currentStates),
    activeEdges: [],
    description: currentStates.size > 1
      ? `Start at ${startState}, ε-closure: {${[...currentStates].join(', ')}}`
      : `Start at state ${startState}`,
  });

  const symbols = inputString.split('');
  for (let i = 0; i < symbols.length; i++) {
    const symbol = symbols[i];
    const nextStates = new Set();
    const activeEdges = [];

    for (const state of currentStates) {
      const trans = transitions[state];
      if (trans && trans[symbol]) {
        for (const next of trans[symbol]) {
          nextStates.add(next);
          activeEdges.push({ from: state, to: next, symbol });
        }
      }
    }

    // Compute ε-closure of all next states
    const closedNextStates = epsilonClosure(nextStates, transitions);
    
    // Add ε-transition edges
    for (const state of nextStates) {
      const epsClosure = epsilonClosure(new Set([state]), transitions);
      for (const epsState of epsClosure) {
        if (epsState !== state) {
          activeEdges.push({ from: state, to: epsState, symbol: 'ε' });
        }
      }
    }

    const fromStates = new Set(currentStates);
    currentStates = closedNextStates;

    history.push({
      step: i + 1,
      symbol,
      fromStates,
      toStates: new Set(currentStates),
      activeEdges,
      description: currentStates.size > 0
        ? `δ({${[...fromStates].join(', ')}}, ${symbol}) = {${[...currentStates].join(', ')}}`
        : `δ({${[...fromStates].join(', ')}}, ${symbol}) = ∅ (no transitions)`,
    });

    if (currentStates.size === 0) {
      return {
        accepted: false,
        history,
        resultMessage: `Rejected: No reachable states after processing "${symbol}"`,
      };
    }
  }

  const accepted = [...currentStates].some((s) => finalStates.includes(s));
  const finalIntersection = [...currentStates].filter((s) => finalStates.includes(s));

  history.push({
    step: symbols.length + 1,
    symbol: null,
    fromStates: new Set(currentStates),
    toStates: new Set(currentStates),
    activeEdges: [],
    description: accepted
      ? `States {${[...currentStates].join(', ')}} ∩ Final states = {${finalIntersection.join(', ')}} — ACCEPTED`
      : `States {${[...currentStates].join(', ')}} ∩ Final states = ∅ — REJECTED`,
  });

  return {
    accepted,
    history,
    resultMessage: accepted
      ? `Accepted: Final states reached: {${finalIntersection.join(', ')}}`
      : `Rejected: No final state reached from {${[...currentStates].join(', ')}}`,
  };
}

/**
 * Validate an automaton definition.
 * Returns { valid: boolean, errors: string[] }
 */
export function validateAutomaton(automaton) {
  const errors = [];
  const { states, alphabet, transitions, startState, finalStates, mode } = automaton;

  if (!states || states.length === 0) {
    errors.push('At least one state is required.');
  }

  if (!alphabet || alphabet.length === 0) {
    errors.push('At least one alphabet symbol is required.');
  }

  if (!startState) {
    errors.push('A start state must be specified.');
  } else if (!states.includes(startState)) {
    errors.push(`Start state "${startState}" is not in the set of states.`);
  }

  if (!finalStates || finalStates.length === 0) {
    errors.push('At least one final state is required.');
  } else {
    for (const f of finalStates) {
      if (!states.includes(f)) {
        errors.push(`Final state "${f}" is not in the set of states.`);
      }
    }
  }

  // Validate transitions reference valid states and symbols
  if (transitions) {
    for (const fromState of Object.keys(transitions)) {
      if (!states.includes(fromState)) {
        errors.push(`Transition from unknown state "${fromState}".`);
      }
      for (const symbol of Object.keys(transitions[fromState])) {
        if (symbol !== 'ε' && !alphabet.includes(symbol)) {
          errors.push(`Transition uses unknown symbol "${symbol}".`);
        }
        const targets = transitions[fromState][symbol];
        if (mode === 'DFA' && symbol !== 'ε' && targets.length > 1) {
          errors.push(`DFA: Multiple transitions from ${fromState} on "${symbol}".`);
        }
        for (const t of targets) {
          if (!states.includes(t)) {
            errors.push(`Transition to unknown state "${t}".`);
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
