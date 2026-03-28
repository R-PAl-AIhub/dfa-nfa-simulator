/**
 * Force-Directed Graph Layout Engine (Fruchterman-Reingold variant)
 * 
 * No external libraries used.
 * Implements repulsive forces between all node pairs and
 * attractive forces along edges to produce readable layouts.
 */

const DEFAULTS = {
  iterations: 150,
  repulsionStrength: 10000,
  attractionStrength: 0.4,
  initialTemperature: 200,
  coolingFactor: 0.95,
  minSeparation: 150,
  nodeRadius: 30,
  padding: 100,
};

/**
 * Compute force-directed layout positions for nodes.
 *
 * @param {string[]} stateIds - Array of state identifiers
 * @param {Object} transitions - Adjacency map: { fromState: { symbol: [toStates] } }
 * @param {number} width - SVG viewport width
 * @param {number} height - SVG viewport height
 * @returns {Object} - Map of stateId → { x, y }
 */
export function computeForceDirectedLayout(stateIds, transitions, width, height) {
  if (stateIds.length === 0) return {};
  if (stateIds.length === 1) {
    return { [stateIds[0]]: { x: width / 2, y: height / 2 } };
  }

  const {
    iterations,
    repulsionStrength,
    attractionStrength,
    initialTemperature,
    coolingFactor,
    minSeparation,
    padding,
  } = DEFAULTS;

  // Initialize positions in a circle for stability
  const positions = {};
  const cx = width / 2;
  const cy = height / 2;
  const initRadius = Math.min(width, height) / 3;

  stateIds.forEach((id, i) => {
    const angle = (2 * Math.PI * i) / stateIds.length - Math.PI / 2;
    positions[id] = {
      x: cx + initRadius * Math.cos(angle),
      y: cy + initRadius * Math.sin(angle),
    };
  });

  // Collect unique edges (undirected for force calculation)
  const edgeSet = new Set();
  const edges = [];
  for (const from of Object.keys(transitions)) {
    for (const symbol of Object.keys(transitions[from])) {
      for (const to of transitions[from][symbol]) {
        const key = [from, to].sort().join('->');
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ from, to });
        }
      }
    }
  }

  let temperature = initialTemperature;

  for (let iter = 0; iter < iterations; iter++) {
    const forces = {};
    stateIds.forEach((id) => {
      forces[id] = { fx: 0, fy: 0 };
    });

    // Repulsive forces (between every pair of nodes)
    for (let i = 0; i < stateIds.length; i++) {
      for (let j = i + 1; j < stateIds.length; j++) {
        const a = stateIds[i];
        const b = stateIds[j];
        let dx = positions[a].x - positions[b].x;
        let dy = positions[a].y - positions[b].y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1) dist = 1;

        const force = repulsionStrength / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        forces[a].fx += fx;
        forces[a].fy += fy;
        forces[b].fx -= fx;
        forces[b].fy -= fy;
      }
    }

    // Attractive forces (along edges)
    for (const edge of edges) {
      const { from, to } = edge;
      if (!positions[from] || !positions[to]) continue;

      let dx = positions[from].x - positions[to].x;
      let dy = positions[from].y - positions[to].y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1) dist = 1;

      const force = (dist * dist) * attractionStrength / stateIds.length;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      forces[from].fx -= fx;
      forces[from].fy -= fy;
      forces[to].fx += fx;
      forces[to].fy += fy;
    }

    // Apply forces with temperature clamping
    for (const id of stateIds) {
      const { fx, fy } = forces[id];
      const magnitude = Math.sqrt(fx * fx + fy * fy);
      if (magnitude > 0) {
        const clampedMag = Math.min(magnitude, temperature);
        positions[id].x += (fx / magnitude) * clampedMag;
        positions[id].y += (fy / magnitude) * clampedMag;
      }

      // Boundary clamping
      positions[id].x = Math.max(padding, Math.min(width - padding, positions[id].x));
      positions[id].y = Math.max(padding, Math.min(height - padding, positions[id].y));
    }

    temperature *= coolingFactor;
  }

  // Post-process: enforce minimum separation
  for (let pass = 0; pass < 10; pass++) {
    let moved = false;
    for (let i = 0; i < stateIds.length; i++) {
      for (let j = i + 1; j < stateIds.length; j++) {
        const a = stateIds[i];
        const b = stateIds[j];
        let dx = positions[a].x - positions[b].x;
        let dy = positions[a].y - positions[b].y;
        let dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < minSeparation) {
          moved = true;
          const overlap = (minSeparation - dist) / 2 + 1;
          if (dist < 1) {
            // Nodes are on top of each other, push randomly
            const angle = Math.random() * 2 * Math.PI;
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            dist = 1;
          }
          positions[a].x += (dx / dist) * overlap;
          positions[a].y += (dy / dist) * overlap;
          positions[b].x -= (dx / dist) * overlap;
          positions[b].y -= (dy / dist) * overlap;

          // Re-clamp
          positions[a].x = Math.max(padding, Math.min(width - padding, positions[a].x));
          positions[a].y = Math.max(padding, Math.min(height - padding, positions[a].y));
          positions[b].x = Math.max(padding, Math.min(width - padding, positions[b].x));
          positions[b].y = Math.max(padding, Math.min(height - padding, positions[b].y));
        }
      }
    }
    if (!moved) break;
  }

  return positions;
}

/**
 * Compute SVG path data for edges between nodes.
 *
 * Handles:
 * - Self-loops (cubic Bézier arc above the node)
 * - Parallel edges (multiple edges between same pair, offset with curvature)
 * - Single edges (straight or slight curve)
 *
 * @param {Object} positions - Map of stateId → { x, y }
 * @param {Object} transitions - Adjacency map
 * @param {number} nodeRadius - Radius of state circles
 * @returns {Array} - Array of edge objects with path data
 */
export function computeEdgePaths(positions, transitions, nodeRadius = 30) {
  const edges = [];
  
  // Group transitions by (from, to) pair to handle parallel edges & merge labels
  const edgeMap = new Map(); // key: "from->to" → { from, to, symbols: [] }

  for (const from of Object.keys(transitions)) {
    for (const symbol of Object.keys(transitions[from])) {
      for (const to of transitions[from][symbol]) {
        const key = `${from}->${to}`;
        if (!edgeMap.has(key)) {
          edgeMap.set(key, { from, to, symbols: [] });
        }
        const entry = edgeMap.get(key);
        if (!entry.symbols.includes(symbol)) {
          entry.symbols.push(symbol);
        }
      }
    }
  }

  // Check for bidirectional edges
  const bidirectionalPairs = new Set();
  for (const [key] of edgeMap) {
    const [from, to] = key.split('->');
    const reverseKey = `${to}->${from}`;
    if (from !== to && edgeMap.has(reverseKey)) {
      bidirectionalPairs.add([from, to].sort().join('<->'));
    }
  }

  for (const [, edge] of edgeMap) {
    const { from, to, symbols } = edge;
    const label = symbols.join(', ');

    if (!positions[from] || !positions[to]) continue;

    if (from === to) {
      // Self-loop
      const pos = positions[from];
      const loopRadius = 35;
      const topY = pos.y - nodeRadius;
      
      const path = `M ${pos.x - 12} ${topY} 
                     C ${pos.x - loopRadius - 20} ${topY - loopRadius * 2.2},
                       ${pos.x + loopRadius + 20} ${topY - loopRadius * 2.2},
                       ${pos.x + 12} ${topY}`;

      edges.push({
        from,
        to,
        symbols,
        label,
        path,
        isSelfLoop: true,
        labelX: pos.x,
        labelY: topY - loopRadius * 1.9,
        // Arrow tip position for self-loop
        arrowTipX: pos.x + 12,
        arrowTipY: topY,
        arrowAngle: 75,
      });
    } else {
      const fromPos = positions[from];
      const toPos = positions[to];
      let dx = toPos.x - fromPos.x;
      let dy = toPos.y - fromPos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const nx = dx / dist;
      const ny = dy / dist;

      // Start and end points offset by node radius
      const startX = fromPos.x + nx * nodeRadius;
      const startY = fromPos.y + ny * nodeRadius;
      const endX = toPos.x - nx * nodeRadius;
      const endY = toPos.y - ny * nodeRadius;

      const pairKey = [from, to].sort().join('<->');
      const isBidirectional = bidirectionalPairs.has(pairKey);

      // Add curvature to all edges — larger curve if bidirectional
      const curvature = isBidirectional ? 35 : 20;
      const perpX = -ny * curvature;
      const perpY = nx * curvature;

      const midX = (startX + endX) / 2 + perpX;
      const midY = (startY + endY) / 2 + perpY;

      const path = `M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`;

      // Calculate arrow angle at end point of the quadratic curve
      const arrowDx = endX - midX;
      const arrowDy = endY - midY;
      const arrowAngle = (Math.atan2(arrowDy, arrowDx) * 180) / Math.PI;

      // Determine label offset distance
      const labelOffset = isBidirectional ? 18 : 16;

      edges.push({
        from,
        to,
        symbols,
        label,
        path,
        isSelfLoop: false,
        labelX: midX - ny * labelOffset,
        labelY: midY + nx * labelOffset - 5,
        arrowTipX: endX,
        arrowTipY: endY,
        arrowAngle,
      });
    }
  }

  return edges;
}
