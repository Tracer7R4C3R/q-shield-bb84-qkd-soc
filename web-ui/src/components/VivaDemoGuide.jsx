import { motion, AnimatePresence } from "framer-motion";
import { Presentation, ChevronLeft, ChevronRight, X, Sparkles } from "lucide-react";

const ACTS = [
  {
    step: 1,
    title: "Act 1 — Ideal Quantum Channel (0% QBER)",
    tab: "command",
    presetIndex: 0,
    note: "With no eavesdropper (Seed 101), Alice and Bob sift ~50% of 512 photons, audit 25%, measure 0.00% QBER, and achieve 100% Shor–Preskill key capacity.",
  },
  {
    step: 2,
    title: "Act 2 — Full Eve Intercept-Resend Breach",
    tab: "command",
    presetIndex: 2,
    note: "When Eve intercepts 100% of photons (Seed 103), wrong-basis measurements collapse states, pushing QBER past 11% and triggering an immediate SOC abort.",
  },
  {
    step: 3,
    title: "Act 3 — Quantum Vault & Wiretap Proof",
    tab: "vault",
    presetIndex: 0,
    note: "Encrypt a secret payload with verified BB84 bits to prove 100% bit-exact recovery for Bob while Eve's classical wiretap sees ~1.0 bit entropy and zero leaked data.",
  },
  {
    step: 4,
    title: "Act 4 — 6-Test Compliance & 150 km Fiber Lab",
    tab: "lab",
    presetIndex: null,
    note: "Run the automated 6-test Qiskit compliance audit, scan the 20-cell Eve × Noise matrix, and explore real-world optical fiber attenuation up to 150 km.",
  },
];

export default function VivaDemoGuide({
  open,
  activeStep,
  onSelectStep,
  onClose,
}) {
  const current = ACTS[activeStep] || ACTS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.2 }}
          data-no-swipe="true"
          className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-cyan-400/45 bg-[#070e1f]/95 p-4 shadow-[0_0_40px_rgba(6,182,212,0.28)] backdrop-blur-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Presentation className="h-4 w-4 text-cyan-400" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Guided Viva Presenter • Step {current.step} / {ACTS.length}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
              aria-label="Close viva guide"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                {current.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {current.note}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectStep(Math.max(0, activeStep - 1), ACTS[Math.max(0, activeStep - 1)])}
                disabled={activeStep === 0}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-cyan-400 disabled:opacity-35"
                title="Previous Act"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onSelectStep(
                    Math.min(ACTS.length - 1, activeStep + 1),
                    ACTS[Math.min(ACTS.length - 1, activeStep + 1)]
                  )
                }
                disabled={activeStep === ACTS.length - 1}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-3.5 font-mono text-xs font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Step Dots */}
          <div className="mt-3 flex gap-1.5">
            {ACTS.map((act, idx) => (
              <button
                key={act.step}
                type="button"
                onClick={() => onSelectStep(idx, act)}
                className={`h-1.5 flex-1 cursor-pointer rounded-full transition ${
                  idx === activeStep
                    ? "bg-gradient-to-r from-cyan-400 to-violet-400"
                    : idx < activeStep
                    ? "bg-cyan-500/45"
                    : "bg-slate-800 hover:bg-slate-700"
                }`}
                title={act.title}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}