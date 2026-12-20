import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ArrowUp,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Cpu,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Info,
  Compass,
  GitCommitHorizontal,
} from "lucide-react";

const CX = 140;
const CY = 118;
const R = 70;

function getPolarizationMeta(bit, basisRaw) {
  const basis = String(basisRaw || "Z").toUpperCase().startsWith("X") ? "X" : "Z";
  const b = Number(bit) === 1 ? 1 : 0;

  if (basis === "Z" && b === 0) {
    return {
      ket: "|0⟩",
      basisLabel: "Z (Rectilinear +)",
      angle: "0° Vertical",
      wireGates: [],
      bloch: { x: CX, y: CY - R },
      Icon: ArrowUp,
    };
  }
  if (basis === "Z" && b === 1) {
    return {
      ket: "|1⟩",
      basisLabel: "Z (Rectilinear +)",
      angle: "90° Horizontal",
      wireGates: ["X"],
      bloch: { x: CX, y: CY + R },
      Icon: ArrowRight,
    };
  }
  if (basis === "X" && b === 0) {
    return {
      ket: "|+⟩",
      basisLabel: "X (Diagonal ×)",
      angle: "+45° Diagonal",
      wireGates: ["H"],
      bloch: { x: CX + R, y: CY },
      Icon: ArrowUpRight,
    };
  }
  return {
    ket: "|-⟩",
    basisLabel: "X (Diagonal ×)",
    angle: "-45° Anti-Diagonal",
    wireGates: ["X", "H"],
    bloch: { x: CX - R, y: CY },
    Icon: ArrowDownRight,
  };
}

export default function PhotonInspectorDrawer({
  photon,
  pEvePct = 0,
  useNoise = false,
  onClose,
}) {
  useEffect(() => {
    if (!photon) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [photon, onClose]);

  const aliceMeta = photon
    ? getPolarizationMeta(photon.alice_bit, photon.alice_basis)
    : null;
  const bobMeta = photon
    ? getPolarizationMeta(photon.bob_bit, photon.bob_basis)
    : null;

  const bobBasisLetter = photon
    ? String(photon.bob_basis || "Z").toUpperCase().startsWith("X")
      ? "X"
      : "Z"
    : "Z";

  const statesDiffer =
    aliceMeta &&
    bobMeta &&
    (aliceMeta.bloch.x !== bobMeta.bloch.x ||
      aliceMeta.bloch.y !== bobMeta.bloch.y);

  const aliceGatePositions =
    aliceMeta?.wireGates.length === 2
      ? [
          { label: aliceMeta.wireGates[0], x: 58 },
          { label: aliceMeta.wireGates[1], x: 98 },
        ]
      : aliceMeta?.wireGates.length === 1
      ? [{ label: aliceMeta.wireGates[0], x: 78 }]
      : [{ label: "I", x: 78, dashed: true }];

  return (
    <AnimatePresence>
      {photon && aliceMeta && bobMeta && (
        <div className="fixed inset-0 z-50 flex justify-end" data-no-swipe="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-cyan-500/35 bg-[#090f1f] p-6 text-slate-100 shadow-[0_0_50px_rgba(6,182,212,0.2)]"
          >
            {/* Header */}
            <div className="mb-5 flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                  Quantum State &amp; Circuit Inspector
                </p>
                <h2 className="text-xl font-extrabold text-white">
                  Photon Q#{photon.id}{" "}
                  <span className="font-mono text-cyan-300">{aliceMeta.ket}</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-cyan-400 hover:text-white"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Outcome Banner */}
            <div
              className={`mb-5 rounded-xl border p-4 ${
                photon.status === "match"
                  ? "border-emerald-400/50 bg-emerald-500/15"
                  : photon.status === "error"
                  ? "border-rose-500/60 bg-rose-500/15"
                  : "border-slate-700 bg-slate-900/90"
              }`}
            >
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                {photon.status === "match" && (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">Sifted &amp; Kept</span>
                  </>
                )}
                {photon.status === "error" && (
                  <>
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    <span className="text-rose-300">
                      Basis Match — State Disturbed!
                    </span>
                  </>
                )}
                {photon.status === "dropped" && (
                  <>
                    <Info className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-300">
                      Basis Mismatch — Dropped in Sifting
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {photon.status === "match" &&
                  "Alice and Bob selected the same conjugate basis and measured identical bit values. Both Bloch vectors align."}
                {photon.status === "error" &&
                  `Alice and Bob chose the same basis, yet Bob measured bit ${photon.bob_bit} instead of ${photon.alice_bit} — a 180° Bloch flip caused by ${
                    pEvePct > 0 && useNoise
                      ? "Eve's intercept-resend collapse or QPU channel noise"
                      : pEvePct > 0
                      ? "Eve measuring in the wrong basis and collapsing the superposition"
                      : "depolarizing / readout hardware noise"
                  }.`}
                {photon.status === "dropped" &&
                  "Alice and Bob used conjugate bases (90° apart on the Bloch sphere), yielding a 50/50 random projection discarded during sifting."}
              </p>
            </div>

            {/* Interactive Bloch Sphere Visualization */}
            <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950/90 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <Compass className="h-3.5 w-3.5 text-cyan-400" />
                  Bloch Sphere (Z–X Plane)
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Alice vs. Bob Vector
                </span>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 280 236"
                  className="w-full max-w-[270px]"
                  role="img"
                  aria-label="Bloch sphere state vector comparison"
                >
                  <circle
                    cx={CX}
                    cy={CY}
                    r={R}
                    fill="rgba(15, 23, 42, 0.7)"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <ellipse
                    cx={CX}
                    cy={CY}
                    rx={R}
                    ry="20"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={CX}
                    y1={CY - R - 6}
                    x2={CX}
                    y2={CY + R + 6}
                    stroke="#334155"
                    strokeWidth="1"
                  />
                  <line
                    x1={CX - R - 6}
                    y1={CY}
                    x2={CX + R + 6}
                    y2={CY}
                    stroke="#334155"
                    strokeWidth="1"
                  />

                  <text x={CX} y="24" fill="#94a3b8" fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="middle">
                    |0⟩ (+Z)
                  </text>
                  <text x={CX} y="222" fill="#94a3b8" fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="middle">
                    |1⟩ (-Z)
                  </text>
                  <text x={CX + R + 12} y={CY + 4} fill="#94a3b8" fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="start">
                    |+⟩ (+X)
                  </text>
                  <text x={CX - R - 12} y={CY + 4} fill="#94a3b8" fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="end">
                    |-⟩ (-X)
                  </text>

                  <motion.line
                    x1={CX}
                    y1={CY}
                    initial={{ x2: CX, y2: CY }}
                    animate={{ x2: aliceMeta.bloch.x, y2: aliceMeta.bloch.y }}
                    transition={{ type: "spring", stiffness: 160, damping: 18 }}
                    stroke="#22d3ee"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <motion.circle
                    initial={{ cx: CX, cy: CY }}
                    animate={{ cx: aliceMeta.bloch.x, cy: aliceMeta.bloch.y }}
                    transition={{ type: "spring", stiffness: 160, damping: 18 }}
                    r="6"
                    fill="#22d3ee"
                    style={{ filter: "drop-shadow(0 0 8px rgba(34,211,238,0.9))" }}
                  />

                  {statesDiffer && (
                    <>
                      <motion.line
                        x1={CX}
                        y1={CY}
                        initial={{ x2: CX, y2: CY }}
                        animate={{ x2: bobMeta.bloch.x, y2: bobMeta.bloch.y }}
                        transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.1 }}
                        stroke={photon.status === "error" ? "#f43f5e" : "#a78bfa"}
                        strokeWidth="2.5"
                        strokeDasharray="5 3"
                        strokeLinecap="round"
                      />
                      <motion.circle
                        initial={{ cx: CX, cy: CY }}
                        animate={{ cx: bobMeta.bloch.x, cy: bobMeta.bloch.y }}
                        transition={{ type: "spring", stiffness: 140, damping: 18, delay: 0.1 }}
                        r="5.5"
                        fill={photon.status === "error" ? "#f43f5e" : "#a78bfa"}
                      />
                    </>
                  )}
                  <circle cx={CX} cy={CY} r="3.5" fill="#e2e8f0" />
                </svg>
              </div>
            </div>

            {/* NEW: Live Qiskit Single-Qubit Circuit Wire Diagram */}
            <div className="mb-5 rounded-xl border border-slate-800 bg-slate-950/90 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  <GitCommitHorizontal className="h-3.5 w-3.5 text-violet-400" />
                  Live Qiskit Circuit Diagram
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  shots = 1
                </span>
              </div>

              <svg
                viewBox="0 0 380 92"
                className="w-full"
                role="img"
                aria-label="Single-qubit BB84 quantum circuit"
              >
                {/* Quantum Wire q[0] */}
                <text x="8" y="38" fill="#67e8f9" fontSize="11" fontFamily="monospace" fontWeight="700">
                  |0⟩
                </text>
                <line x1="34" y1="34" x2="320" y2="34" stroke="#475569" strokeWidth="2" />

                {/* Classical Register Double Wire c[0] */}
                <text x="6" y="75" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  c[0]
                </text>
                <line x1="34" y1="70" x2="344" y2="70" stroke="#334155" strokeWidth="1.2" />
                <line x1="34" y1="74" x2="344" y2="74" stroke="#334155" strokeWidth="1.2" />

                {/* Alice Gates */}
                {aliceGatePositions.map((g) => (
                  <g key={`${g.label}-${g.x}`}>
                    <rect
                      x={g.x}
                      y="19"
                      width="28"
                      height="30"
                      rx="6"
                      fill={g.dashed ? "#0f172a" : "#082f49"}
                      stroke="#22d3ee"
                      strokeWidth="1.6"
                      strokeDasharray={g.dashed ? "3 2" : "none"}
                    />
                    <text
                      x={g.x + 14}
                      y="38"
                      fill="#e0f2fe"
                      fontSize="12"
                      fontFamily="monospace"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {g.label}
                    </text>
                  </g>
                ))}

                {/* Channel / Eve Block */}
                <rect
                  x="146"
                  y="18"
                  width="62"
                  height="32"
                  rx="7"
                  fill={pEvePct > 0 ? "#4c0519" : useNoise ? "#2e1065" : "#0f172a"}
                  stroke={pEvePct > 0 ? "#f43f5e" : useNoise ? "#a78bfa" : "#475569"}
                  strokeWidth="1.6"
                />
                <text
                  x="177"
                  y="38"
                  fill={pEvePct > 0 ? "#fecdd3" : useNoise ? "#ddd6fe" : "#cbd5e1"}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {pEvePct > 0 ? "EVE TAP" : useNoise ? "NOISE" : "FIBER"}
                </text>

                {/* Bob H Gate (only when Bob measures in X basis) */}
                {bobBasisLetter === "X" && (
                  <g>
                    <rect
                      x="228"
                      y="19"
                      width="28"
                      height="30"
                      rx="6"
                      fill="#064e3b"
                      stroke="#34d399"
                      strokeWidth="1.6"
                    />
                    <text
                      x="242"
                      y="38"
                      fill="#d1fae5"
                      fontSize="12"
                      fontFamily="monospace"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      H
                    </text>
                  </g>
                )}

                {/* Measurement Gate M + Classical Drop Arrow */}
                <rect
                  x="276"
                  y="19"
                  width="32"
                  height="30"
                  rx="6"
                  fill="#1e293b"
                  stroke="#facc15"
                  strokeWidth="1.6"
                />
                <text
                  x="292"
                  y="38"
                  fill="#fef08a"
                  fontSize="12"
                  fontFamily="monospace"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  M
                </text>
                <line x1="290" y1="49" x2="290" y2="70" stroke="#facc15" strokeWidth="1.5" />
                <line x1="294" y1="49" x2="294" y2="70" stroke="#facc15" strokeWidth="1.5" />

                {/* Output Classical Bit */}
                <circle
                  cx="356"
                  cy="72"
                  r="11"
                  fill={photon.status === "error" ? "#881337" : "#064e3b"}
                  stroke={photon.status === "error" ? "#fb7185" : "#34d399"}
                  strokeWidth="1.6"
                />
                <text
                  x="356"
                  y="76"
                  fill="#ffffff"
                  fontSize="11"
                  fontFamily="monospace"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {photon.bob_bit}
                </text>
              </svg>
            </div>

            {/* Side-by-Side Polarization Comparison */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-cyan-500/35 bg-slate-950/90 p-4 text-center">
                <div className="mb-2 flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold text-cyan-300">
                  <Radio className="h-3.5 w-3.5" /> ALICE SENT
                </div>
                <div className="mx-auto my-2 flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
                  <aliceMeta.Icon className="h-5 w-5" />
                </div>
                <p className="font-mono text-sm font-extrabold text-white">
                  Bit {photon.alice_bit} • {aliceMeta.ket}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {aliceMeta.basisLabel}
                </p>
                <p className="font-mono text-[10px] text-cyan-400">
                  {aliceMeta.angle}
                </p>
              </div>

              <div
                className={`rounded-xl border bg-slate-950/90 p-4 text-center ${
                  photon.status === "error"
                    ? "border-rose-500/60"
                    : photon.status === "match"
                    ? "border-emerald-400/45"
                    : "border-slate-700"
                }`}
              >
                <div className="mb-2 flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" /> BOB MEASURED
                </div>
                <div
                  className={`mx-auto my-2 flex h-11 w-11 items-center justify-center rounded-2xl border ${
                    photon.status === "error"
                      ? "border-rose-400/60 bg-rose-500/20 text-rose-300"
                      : "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  <bobMeta.Icon className="h-5 w-5" />
                </div>
                <p className="font-mono text-sm font-extrabold text-white">
                  Bit {photon.bob_bit} • {bobMeta.ket}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {bobMeta.basisLabel}
                </p>
                <p className="font-mono text-[10px] text-emerald-400">
                  {bobMeta.angle}
                </p>
              </div>
            </div>

            <p className="mt-auto pt-5 text-center font-mono text-[10px] text-slate-500">
              Press ESC or click outside to close
            </p>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}