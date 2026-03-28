# 🔮 Interactive DFA / NFA Visual Simulator

A high-performance, web-based interactive visualizer for Finite Automata (DFA & NFA). Built from scratch without external graph libraries, this tool acts as an educational simulator designed to help students and developers visualize how state machines process strings step-by-step.

Built as a Mini Project for the Theory of Computation course.

---

## ✨ Features
*   **Dual Engine Support:** Simulate both **Deterministic (DFA)** and **Non-Deterministic (NFA)** Finite Automata, including support for ε-transitions (Epsilon closures).
*   **Custom Physics-Based Graph Layout:** Includes a bespoke Force-Directed Layout algorithm (Fruchterman-Reingold) that dynamically arranges nodes to prevent overlap.
*   **Drag-and-Drop Interactivity:** Manually drag states around the canvas. All connecting edges, arrows, and labels recalculate and stretch in real-time.
*   **Step-by-Step Animation Engine:** Watch your input strings get evaluated symbol-by-symbol with highlighting for active states, transitioning edges, and accept/reject outcomes.
*   **Transition Logger:** A detailed log panel tracks exactly which mathematical transitions \(\delta(q, a)\) are being taken at each step.
*   **Cyber-Neon Aesthetics:** Implemented with a highly polished "glassmorphism" UI featuring a dark and vibrant Neon Cyan / Neon Magenta palette.
*   **Pre-Loaded Examples:** Jump right into 10 classic academic examples (5 DFAs, 5 NFAs) to see immediate results.

---

## 🚀 Tech Stack
*   **Frontend Framework:** React 18 + Vite
*   **Styling:** Custom CSS with CSS Variables & Glassmorphism design patterns
*   **Visualization:** Native HTML5 `<svg>` rendering manipulation
*   **State Management:** Complex flow handled via specialized React `useReducer` hooks.
*   **Language:** JavaScript (ES6+)

---

## 💻 Getting Started (Local Installation)

1. **Clone the repository:**
   ```bash
   git clone <YOUR-GITHUB-REPO-URL>
   cd dfa-nfa-simulator
   ```

2. **Install dependencies:**
    Make sure you have [Node.js](https://nodejs.org/) installed, then run:
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
4. **Open your browser:** Go to `http://localhost:5174/`

---

## 📖 How to Use the Simulator (Step-by-Step)

### Option 1: Load a Pre-built Example
1. On the left control panel, look for the **Load Example** dropdown.
2. Select an automaton (e.g., "DFA: Strings ending with 'ab'").
3. The configuration fields will auto-populate.
4. Click the vibrant **Build Automaton** button.
5. The graph will render and animate onto the screen on the right!

### Option 2: Build Your Own Automaton
1. **Toggle the Mode:** Select either `DFA` or `NFA` mode in the top right corner.
2. **Define States:** Enter your states separated by commas (e.g., `q0, q1, q2`).
3. **Define Alphabet (\(\Sigma\)):** Enter input symbols (e.g., `0, 1` or `a, b`). *Note: for NFA, you don't need to specify \(\epsilon\) here; it's handled internally.*
4. **Transition Table:** A table will dynamically generate. Fill in the destination states for each state/symbol intersection. 
    *   *Tip for NFA:* You can enter multiple target states separated by commas (e.g., `q0, q1`).
5. **Set Logic:** Pick your **Start State** from the dropdown and check the boxes next to your **Final/Accept States**.
6. **Deploy:** Click **Build Automaton**.
7. *Bonus:* Once built, you can **click and drag any circle state** to rearrange the layout to your liking!

### 💡 Simulating an Input String
1. After building, scroll down to the **Input String** field on the left.
2. Type a string to test (e.g., `1011` or `aab`) based on your defined alphabet. Leave blank to test the empty string \(\epsilon\).
3. Click the bright green **▶ Simulate** button.
4. Use the custom media controls beneath the graph (⏮, ▶, ⏭, ⟲) to step forward and backward in time.
5. See the nodes glow Yellow for processing, Green for Accepted, and Red for Rejected! Read the Transition History below the graph to verify the logic.

---

## 👷‍♂️ Developer Architecture

*   `src/engine/automataEngine.js`: Contains the purely mathematical and logical evaluation mechanisms ensuring academic correctness of the simulation, validation algorithms, and NFA state-branching trees.
*   `src/layout/graphLayout.js`: Standalone force calculation module utilizing repulsive node forces and attractive edge spring forces to dynamically map `x, y` graph coordinates seamlessly.
*   `src/components/GraphRenderer.jsx`: The custom SVG graphics engine intercepting React's lifecycle to render complex geometries, self-loops, curved arrows, and drag-events natively.

---
*Created as an interactive submission for Theory of Computation.*
