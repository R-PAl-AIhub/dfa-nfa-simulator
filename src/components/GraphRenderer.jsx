import { useMemo, useState, useEffect, useRef } from 'react';
import { computeForceDirectedLayout, computeEdgePaths } from '../layout/graphLayout';
import './GraphRenderer.css';

const SVG_WIDTH = 600;
const SVG_HEIGHT = 400;
const NODE_RADIUS = 28;

export default function GraphRenderer({ state, currentStep }) {
  const { states, transitions, startState, finalStates, isBuilt } = state;

  const [positions, setPositions] = useState({});
  const [draggingNode, setDraggingNode] = useState(null);
  const svgRef = useRef(null);

  // Compute graph positions initially on build
  useEffect(() => {
    if (isBuilt && states.length > 0) {
      setPositions(computeForceDirectedLayout(states, transitions, SVG_WIDTH, SVG_HEIGHT));
    } else {
      setPositions({});
    }
  }, [states, transitions, isBuilt]);

  // Handle Dragging
  const handlePointerDown = (e, stateId) => {
    // Prevent default to avoid selection issues
    e.target.setPointerCapture(e.pointerId);
    setDraggingNode(stateId);
  };

  const handlePointerMove = (e) => {
    if (!draggingNode || !svgRef.current) return;
    
    const svg = svgRef.current;
    let pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const svgP = pt.matrixTransform(ctm.inverse());

    setPositions((prev) => ({
      ...prev,
      [draggingNode]: {
        x: Math.max(NODE_RADIUS, Math.min(SVG_WIDTH - NODE_RADIUS, svgP.x)),
        y: Math.max(NODE_RADIUS, Math.min(SVG_HEIGHT - NODE_RADIUS, svgP.y)),
      },
    }));
  };

  const handlePointerUp = (e) => {
    if (draggingNode) {
      e.target.releasePointerCapture(e.pointerId);
      setDraggingNode(null);
    }
  };

  // Compute edge paths
  const edges = useMemo(() => {
    if (!isBuilt || Object.keys(positions).length === 0) return [];
    return computeEdgePaths(positions, transitions, NODE_RADIUS);
  }, [positions, transitions, isBuilt]);

  // Determine active states and edges from current step
  const activeStates = useMemo(() => {
    if (!currentStep) return new Set();
    return currentStep.toStates || new Set();
  }, [currentStep]);

  const activeEdgeKeys = useMemo(() => {
    if (!currentStep || !currentStep.activeEdges) return new Set();
    return new Set(
      currentStep.activeEdges.map((e) => `${e.from}->${e.to}`)
    );
  }, [currentStep]);

  if (!isBuilt) {
    return (
      <div className="graph-container empty">
        <div className="empty-state">
          <div className="empty-icon">◎</div>
          <p>Configure and build your automaton to see the graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className="graph-container">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className={`graph-svg ${draggingNode ? 'dragging' : ''}`}
        xmlns="http://www.w3.org/2000/svg"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Definitions */}
        <defs>
          {/* Arrowhead marker */}
          <marker
            id="arrowhead"
            viewBox="0 0 10 7"
            refX="10"
            refY="3.5"
            markerWidth="10"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
          </marker>
          <marker
            id="arrowhead-active"
            viewBox="0 0 10 7"
            refX="10"
            refY="3.5"
            markerWidth="10"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#fbbf24" />
          </marker>
          {/* Glow filter */}
          <filter id="glow-active" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-green" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Grid pattern */}
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(99,102,241,0.05)" strokeWidth="0.5" />
          </pattern>
        </defs>

        {/* Background grid */}
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Render edges */}
        {edges.map((edge, i) => {
          const isActive = activeEdgeKeys.has(`${edge.from}->${edge.to}`);
          return (
            <g key={`edge-${i}`} className={`edge-group ${isActive ? 'edge-active' : ''}`}>
              <path
                d={edge.path}
                fill="none"
                stroke={isActive ? '#fbbf24' : '#475569'}
                strokeWidth={isActive ? 2.5 : 1.5}
                markerEnd={isActive ? 'url(#arrowhead-active)' : 'url(#arrowhead)'}
                className="edge-path"
                style={isActive ? { filter: 'url(#glow-active)' } : {}}
              />
              {/* Edge label */}
              <rect
                x={edge.labelX - (edge.label.length * 4.5 + 6)}
                y={edge.labelY - 10}
                width={edge.label.length * 9 + 12}
                height={20}
                rx="6"
                fill={isActive ? 'rgba(251, 191, 36, 0.15)' : 'rgba(15, 20, 35, 0.85)'}
                stroke={isActive ? 'rgba(251, 191, 36, 0.4)' : 'rgba(99, 102, 241, 0.15)'}
                strokeWidth="1"
              />
              <text
                x={edge.labelX}
                y={edge.labelY + 4}
                textAnchor="middle"
                className={`edge-label ${isActive ? 'label-active' : ''}`}
                fill={isActive ? '#fbbf24' : '#94a3b8'}
                fontSize="13"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
              >
                {edge.label}
              </text>
            </g>
          );
        })}

        {/* Start state arrow (top-left diagonal to avoid overlap) */}
        {startState && positions[startState] && (
          <g className="start-arrow">
            <line
              x1={positions[startState].x + (NODE_RADIUS + 40) * Math.cos(-3 * Math.PI / 4)}
              y1={positions[startState].y + (NODE_RADIUS + 40) * Math.sin(-3 * Math.PI / 4)}
              x2={positions[startState].x + (NODE_RADIUS + 2) * Math.cos(-3 * Math.PI / 4)}
              y2={positions[startState].y + (NODE_RADIUS + 2) * Math.sin(-3 * Math.PI / 4)}
              stroke="#00f2ff"
              strokeWidth="2.5"
              markerEnd="url(#arrowhead)"
            />
            <text
              x={positions[startState].x + (NODE_RADIUS + 45) * Math.cos(-3 * Math.PI / 4)}
              y={positions[startState].y + (NODE_RADIUS + 45) * Math.sin(-3 * Math.PI / 4) + 4}
              textAnchor="end"
              fill="#00f2ff"
              fontSize="12"
              fontWeight="700"
              fontFamily="'Inter', sans-serif"
              style={{ textShadow: "0 0 10px rgba(0, 242, 255, 0.5)" }}
            >
              start
            </text>
          </g>
        )}

        {/* Render nodes */}
        {states.map((stateId) => {
          const pos = positions[stateId];
          if (!pos) return null;

          const isActive = activeStates.has(stateId);
          const isFinal = finalStates.includes(stateId);
          const isStart = stateId === startState;

          let fillColor = 'rgba(30, 41, 59, 0.9)';
          let strokeColor = '#475569';
          let textColor = '#e2e8f0';
          let glowFilter = '';

          if (isActive && state.simulationResult) {
            const isLastStep = state.currentStepIndex === state.simulationResult.history.length - 1;
            if (isLastStep && state.simulationResult.accepted && isFinal) {
              fillColor = 'rgba(16, 185, 129, 0.2)';
              strokeColor = '#10b981';
              textColor = '#6ee7b7';
              glowFilter = 'url(#glow-green)';
            } else if (isLastStep && !state.simulationResult.accepted) {
              fillColor = 'rgba(239, 68, 68, 0.2)';
              strokeColor = '#ef4444';
              textColor = '#fca5a5';
              glowFilter = 'url(#glow-active)';
            } else {
              fillColor = 'rgba(251, 191, 36, 0.15)';
              strokeColor = '#fbbf24';
              textColor = '#fbbf24';
              glowFilter = 'url(#glow-active)';
            }
          }

          return (
            <g
              key={stateId}
              className={`node-group ${isActive ? 'node-active' : ''}`}
              onPointerDown={(e) => handlePointerDown(e, stateId)}
              style={{ cursor: draggingNode === stateId ? 'grabbing' : 'grab' }}
            >
              {/* Outer circle (final state double circle) */}
              {isFinal && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={NODE_RADIUS + 5}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="1.5"
                  style={glowFilter ? { filter: glowFilter } : {}}
                />
              )}
              {/* Main circle */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={NODE_RADIUS}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth="2"
                className="node-circle"
                style={glowFilter ? { filter: glowFilter } : {}}
              />
              {/* State label */}
              <text
                x={pos.x}
                y={pos.y + 5}
                textAnchor="middle"
                fill={textColor}
                fontSize="14"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
                className="node-label"
              >
                {stateId}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
