import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const STAGES = [
  {
    id: 0,
    short: "1. Alice Bits",
    title: "Stage 1 — Alice Generates Random Classical Bits",
    desc: "Alice draws a fresh uniform random sequence of 0s and 1s as candidate secret key bits.",
  },
  {
    id: 1,
    short: "2. Encode Z/X",
    title: "Stage 2 — Conjugate Basis Encoding (Rectilinear Z vs. Diagonal X)",
    desc: "Alice randomly picks basis Z (|0⟩, |1⟩) or X (|+⟩, |-⟩) for every photon and prepares each qubit with X/H gates.",
  },
  {
    id: 2,
    short: "3. Eve & Channel",
    title: "Stage 3 — Quantum Fiber Transit & Eve Intercept-Resend Tap",
    desc: "Photons travel over the quantum channel. Any wrong-basis measurement by Eve collapses the state and injects a 25% error signature.",
  },
  {
    id: 3,
    short: "4. Bob Measure",
    title: "Stage 4 — Bob Independently Measures in Random Z/X Bases",
    desc: "Without knowing Alice's basis sequence, Bob randomly chooses Z or X per photon and records his detector outcome.",
  },
  {
    id: 4,
    short: "5. Sifting",
    title: "Stage 5 — Public Classical Basis Comparison (Sifting)",
    desc: "Alice and Bob announce only their bases over a public channel. Mismatched bases (~50%) are dropped; matching bases form the sifted key.",
  },
  {
    id: 5,
    short: "6. Audit & Key",
    title: "Stage 6 — Shor-Preskill QBER Audit & Secret Key Verdict",
    desc: "25% of sifted bits are sacrificed to measure QBER. Below 11%, the remaining key is accepted; above 11%, the channel aborts immediately.",
  },
];

export default function Bb84TimeMachine({
  photonTrace = [],
  pEvePct = 0,
  useNoise = false,
  simData,
}) {
  const [stage, setStage] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const sample = photonTrace.slice(0, 8);
  const currentStage = STAGES[stage];

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setStage((prev) => (prev + 1) % STAGES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [autoPlay]);

  if (!simData || sample.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex cursor-pointer items-center gap-2.5 text-left"
        >
          <Layers className="h-4 w-4 text-violet-400" />
          <span className="text-sm font-bold uppercase tracking-wider text-slate-100">
            BB84 Protocol Time Machine (6-Stage Walkthrough)
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false);
              setStage((prev) => Math.max(0, prev - 1));
            }}
            disabled={stage === 0}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-35"
            title="Previous stage"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 font-mono text-xs font-bold transition ${
              autoPlay
                ? "border-violet-400 bg-violet-500/20 text-violet-200"
                : "border-slate-700 bg-slate-950 text-cyan-300 hover:border-cyan-400"
            }`}
          >
            {autoPlay ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Auto-Play
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoPlay(false);
              setStage((prev) => Math.min(STAGES.length - 1, prev + 1));
            }}
            disabled={stage === STAGES.length - 1}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-35"
            title="Next stage"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoPlay(false);
              setStage(0);
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-slate-400 transition hover:border-slate-500 hover:text-white"
            title="Reset to Stage 1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="p-5">
              {/* 6-Stage Pill Bar */}
              <div className="mb-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
                {STAGES.map((s) => {
                  const active = s.id === stage;
                  const passed = s.id < stage;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        setStage(s.id);
                      }}
                      className={`cursor-pointer rounded-xl border px-2.5 py-2 font-mono text-[11px] font-bold transition ${
                        active
                          ? "border-violet-400 bg-violet-500/25 text-violet-100 shadow-[0_0_14px_rgba(139,92,246,0.3)]"
                          : passed
                          ? "border-cyan-500/35 bg-cyan-500/10 text-cyan-300"
                          : "border-slate-800 bg-slate-950/70 text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {s.short}
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Explanation */}
              <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3">
                <p className="text-xs font-bold text-cyan-300">
                  {currentStage.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {currentStage.desc}
                </p>
              </div>

              {/* 8-Qubit Progressive Tape */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
                {sample.map((q) => {
                  const dimmed = stage >= 4 && q.status === "dropped";
                  const isError = stage >= 4 && q.status === "error";
                  const isKept = stage >= 4 && q.status === "match";

                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-2.5 font-mono text-xs transition-all duration-300 ${
                        isError
                          ? "border-rose-500/70 bg-rose-500/15"
                          : isKept
                          ? "border-emerald-400/50 bg-emerald-500/10"
                          : dimmed
                          ? "border-slate-800 bg-slate-950/40 opacity-40"
                          : "border-slate-800 bg-slate-950/85"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between text-[10px] text-slate-500">
                        <span>Q#{q.id}</span>
                        {stage >= 1 && (
                          <span className="font-bold text-cyan-300">{q.state}</span>
                        )}
                      </div>

                      <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">A-Bit</span>
                          <span className="font-bold text-white">{q.alice_bit}</span>
                        </div>

                        {stage >= 1 && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">A-Bas</span>
                            <span className="text-cyan-300">[{q.alice_basis[0]}]</span>
                          </div>
                        )}

                        {stage >= 2 && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Chnl</span>
                            <span
                              className={
                                pEvePct > 0
                                  ? "text-rose-400"
                                  : useNoise
                                  ? "text-violet-300"
                                  : "text-emerald-400"
                              }
                            >
                              {pEvePct > 0
                                ? `Eve ${pEvePct}%`
                                : useNoise
                                ? "Noisy"
                                : "Clean"}
                            </span>
                          </div>
                        )}

                        {stage >= 3 && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-slate-500">B-Bas</span>
                              <span className="text-violet-300">[{q.bob_basis[0]}]</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">B-Bit</span>
                              <span className="font-bold text-white">{q.bob_bit}</span>
                            </div>
                          </>
                        )}

                        {stage >= 4 && (
                          <div className="border-t border-slate-800/80 pt-1 text-center text-[10px] font-bold uppercase">
                            {q.status === "match" && (
                              <span className="text-emerald-400">KEPT</span>
                            )}
                            {q.status === "error" && (
                              <span className="text-rose-400">FLIP!</span>
                            )}
                            {q.status === "dropped" && (
                              <span className="text-slate-500">DROP</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Stage 6 Verdict Strip */}
              {stage === 5 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 font-mono text-xs ${
                    simData.is_secure
                      ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-500/55 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  <span>
                    Full Session: {simData.n_qubits} raw → {simData.sifted_length}b sifted
                    → {simData.sample_size}b audited → {simData.final_key_length}b final key
                  </span>
                  <span className="font-bold">
                    QBER {Number(simData.qber_percent ?? 0).toFixed(2)}% →{" "}
                    {simData.is_secure ? "KEY ACCEPTED" : "CHANNEL ABORTED"}
                  </span>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}