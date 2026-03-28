import { useReducer, useCallback, useRef, useEffect } from 'react';
import { simulateDFA, simulateNFA, validateAutomaton } from '../engine/automataEngine';

const initialState = {
  // Automaton definition
  mode: 'DFA',
  states: [],
  alphabet: [],
  transitions: {},
  startState: '',
  finalStates: [],

  // Simulation runtime
  simulationResult: null,   // { accepted, history, resultMessage }
  currentStepIndex: 0,
  isRunning: false,
  isComplete: false,
  autoPlaySpeed: 800,       // ms between auto-play steps
  
  // Input
  inputString: '',

  // Validation
  errors: [],
  isBuilt: false,
};

function simulationReducer(state, action) {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.payload, isBuilt: false, simulationResult: null, currentStepIndex: 0, isComplete: false, isRunning: false };

    case 'SET_STATES':
      return { ...state, states: action.payload, isBuilt: false, simulationResult: null };

    case 'SET_ALPHABET':
      return { ...state, alphabet: action.payload, isBuilt: false, simulationResult: null };

    case 'SET_TRANSITIONS':
      return { ...state, transitions: action.payload, isBuilt: false, simulationResult: null };

    case 'SET_START_STATE':
      return { ...state, startState: action.payload, isBuilt: false, simulationResult: null };

    case 'SET_FINAL_STATES':
      return { ...state, finalStates: action.payload, isBuilt: false, simulationResult: null };

    case 'SET_INPUT_STRING':
      return { ...state, inputString: action.payload, simulationResult: null, currentStepIndex: 0, isComplete: false, isRunning: false };

    case 'BUILD_AUTOMATON': {
      const validation = validateAutomaton({
        states: state.states,
        alphabet: state.alphabet,
        transitions: state.transitions,
        startState: state.startState,
        finalStates: state.finalStates,
        mode: state.mode,
      });
      if (!validation.valid) {
        return { ...state, errors: validation.errors, isBuilt: false };
      }
      return { ...state, errors: [], isBuilt: true, simulationResult: null, currentStepIndex: 0, isComplete: false, isRunning: false };
    }

    case 'RUN_SIMULATION': {
      const simulate = state.mode === 'DFA' ? simulateDFA : simulateNFA;
      const result = simulate(
        {
          states: state.states,
          alphabet: state.alphabet,
          transitions: state.transitions,
          startState: state.startState,
          finalStates: state.finalStates,
        },
        state.inputString
      );
      return { ...state, simulationResult: result, currentStepIndex: 0, isComplete: false, isRunning: false };
    }

    case 'STEP_FORWARD': {
      if (!state.simulationResult) return state;
      const maxStep = state.simulationResult.history.length - 1;
      const nextStep = Math.min(state.currentStepIndex + 1, maxStep);
      const isComplete = nextStep >= maxStep;
      return { ...state, currentStepIndex: nextStep, isComplete, isRunning: isComplete ? false : state.isRunning };
    }

    case 'STEP_BACKWARD': {
      if (!state.simulationResult) return state;
      const prevStep = Math.max(state.currentStepIndex - 1, 0);
      return { ...state, currentStepIndex: prevStep, isComplete: false };
    }

    case 'JUMP_TO_STEP':
      return { ...state, currentStepIndex: action.payload, isComplete: action.payload >= (state.simulationResult?.history.length - 1), isRunning: false };

    case 'START_AUTO_PLAY':
      return { ...state, isRunning: true };

    case 'STOP_AUTO_PLAY':
      return { ...state, isRunning: false };

    case 'SET_SPEED':
      return { ...state, autoPlaySpeed: action.payload };

    case 'RESET_SIMULATION':
      return { ...state, simulationResult: null, currentStepIndex: 0, isComplete: false, isRunning: false, inputString: '' };

    case 'FULL_RESET':
      return { ...initialState };

    case 'SET_ERRORS':
      return { ...state, errors: action.payload };

    case 'LOAD_EXAMPLE':
      return {
        ...state,
        ...action.payload,
        isBuilt: false,
        simulationResult: null,
        currentStepIndex: 0,
        isComplete: false,
        isRunning: false,
        errors: [],
      };

    default:
      return state;
  }
}

export function useSimulation() {
  const [state, dispatch] = useReducer(simulationReducer, initialState);
  const autoPlayRef = useRef(null);

  // Auto-play logic
  useEffect(() => {
    if (state.isRunning && state.simulationResult && !state.isComplete) {
      autoPlayRef.current = setInterval(() => {
        dispatch({ type: 'STEP_FORWARD' });
      }, state.autoPlaySpeed);
    }
    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [state.isRunning, state.autoPlaySpeed, state.isComplete, state.simulationResult]);

  const setMode = useCallback((mode) => dispatch({ type: 'SET_MODE', payload: mode }), []);
  const setStates = useCallback((s) => dispatch({ type: 'SET_STATES', payload: s }), []);
  const setAlphabet = useCallback((a) => dispatch({ type: 'SET_ALPHABET', payload: a }), []);
  const setTransitions = useCallback((t) => dispatch({ type: 'SET_TRANSITIONS', payload: t }), []);
  const setStartState = useCallback((s) => dispatch({ type: 'SET_START_STATE', payload: s }), []);
  const setFinalStates = useCallback((f) => dispatch({ type: 'SET_FINAL_STATES', payload: f }), []);
  const setInputString = useCallback((s) => dispatch({ type: 'SET_INPUT_STRING', payload: s }), []);
  const buildAutomaton = useCallback(() => dispatch({ type: 'BUILD_AUTOMATON' }), []);
  const runSimulation = useCallback(() => dispatch({ type: 'RUN_SIMULATION' }), []);
  const stepForward = useCallback(() => dispatch({ type: 'STEP_FORWARD' }), []);
  const stepBackward = useCallback(() => dispatch({ type: 'STEP_BACKWARD' }), []);
  const jumpToStep = useCallback((i) => dispatch({ type: 'JUMP_TO_STEP', payload: i }), []);
  const startAutoPlay = useCallback(() => dispatch({ type: 'START_AUTO_PLAY' }), []);
  const stopAutoPlay = useCallback(() => dispatch({ type: 'STOP_AUTO_PLAY' }), []);
  const setSpeed = useCallback((s) => dispatch({ type: 'SET_SPEED', payload: s }), []);
  const resetSimulation = useCallback(() => dispatch({ type: 'RESET_SIMULATION' }), []);
  const fullReset = useCallback(() => dispatch({ type: 'FULL_RESET' }), []);
  const loadExample = useCallback((ex) => dispatch({ type: 'LOAD_EXAMPLE', payload: ex }), []);

  // Get current step data
  const currentStep = state.simulationResult?.history?.[state.currentStepIndex] || null;

  return {
    state,
    currentStep,
    actions: {
      setMode,
      setStates,
      setAlphabet,
      setTransitions,
      setStartState,
      setFinalStates,
      setInputString,
      buildAutomaton,
      runSimulation,
      stepForward,
      stepBackward,
      jumpToStep,
      startAutoPlay,
      stopAutoPlay,
      setSpeed,
      resetSimulation,
      fullReset,
      loadExample,
    },
  };
}
