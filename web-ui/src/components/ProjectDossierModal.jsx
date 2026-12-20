import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  X,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Printer,
  ArrowUpRight,
  Cpu,
  Sigma,
  Table2,
} from "lucide-react";
import { THEMES } from "../themeConfig";

const HANDBOOK_RESULTS = [
  {
    scenario: "Ideal (No Eve)",
    sifted: "~256 bits",
    theory: "0.00%",
    averaged: "0.00% ± 0.00%",
    verdict: "ACCEPT KEY",
    secure: true,
  },
  {
    scenario: "Partial Eve (50%)",
    sifted: "~256 bits",
    theory: "~12.50%",
    averaged: "12.69% ± 2.8%",
    verdict: "ABORT & ALERT",
    secure: false,
  },
  {
    scenario: "Full Eve (100%)",
    sifted: "~256 bits",
    theory: "~25.00%",
    averaged: "25.64% ± 2.9%",
    verdict: "ABORT & ALERT",
    secure: false,
  },
  {
    scenario: "Noisy QPU (2% Depol + 1.5% RO)",
    sifted: "~256 bits",
    theory: "~2–5%",
    averaged: "3.08% ± 1.4%",
    verdict: "ACCEPT KEY",
    secure: true,
  },
  {
    scenario: "Noisy QPU + Full Eve (100%)",
    sifted: "~256 bits",
    theory: "~26.80%",
    averaged: "25.61% – 27.27%",
    verdict: "ABORT & ALERT",
    secure: false,
  },
];

const RUBRIC_ITEMS = [
  {
    title: "1. BB84 Photon Transmission & Basis Sifting",
    desc: "Qiskit AerSimulator single-qubit circuits with Z/X basis reconciliation (~50% sifting).",
    tab: "command",
  },
  {
    title: "2. Shor-Preskill 11% QBER Intrusion Radar",
    desc: "Real-time 25% check-bit audit with automatic ACCEPT KEY / ABORT & ALERT verdict.",
    tab: "command",
  },
  {
    title: "3. Hardware NoiseModel (Depolarizing + Readout)",
    desc: "Separates benign QPU noise (~3%) from active intercept-resend attacks (>11%).",
    tab: "command",
  },
  {
    title: "4. Verified One-Time Pad (OTP) Encryption Vault",
    desc: "Encrypts & decrypts plaintext using the sifted BB84 secret key; locks automatically on breach.",
    tab: "vault",
  },
  {
    title: "5. Monte Carlo Sweep & Detection Probability",
    desc: "Multi-trial Mean ± 1σ confidence bands and empirical alarm trigger rate vs. p_eve.",
    tab: "analytics",
  },
  {
    title: "6. Automated Protocol Verification Suite",
    desc: "Reproducible pass/fail assertions confirming physics, OTP integrity, and edge cases.",
    tab: "stress",
  },
];

export function EvaluatorGuideButton({ onClick, themeId = "cyan" }) {
  const theme = THEMES[themeId] || THEMES.cyan;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-700/80 bg-[#0d1326] px-4 py-1.5 text-xs font-bold text-slate-100 shadow-sm transition hover:border-slate-500 hover:bg-[#131c36]"
      title="Open Project Explanation, Handbook Results Table & Evaluator Rubric"
    >
      <BookOpen className={`h-3.5 w-3.5 ${theme.accentText}`} />
      <span>Evaluator Guide</span>
    </button>
  );
}

export default function ProjectDossierModal({
  isOpen,
  onClose,
  onNavigateTab,
  themeId = "cyan",
}) {
  const theme = THEMES[themeId] || THEMES.cyan;

  const handlePrintBrief = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#080d1c] shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-6 py-4">
              <div>
                <p className={`font-mono text-[10px] font-bold uppercase tracking-[0.2em] ${theme.accentText}`}>
                  Project 14 · Amity University Bengaluru / 1M1B Internship Dossier
                </p>
                <h2 className="text-lg font-extrabold text-white">
                  Q-SHIELD: BB84 Quantum Key Distribution &amp; Eavesdropper Detector
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintBrief}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold transition ${theme.accentBorder} ${theme.accentBg} ${theme.accentText} hover:brightness-125`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Evaluator Guide"
                  className="cursor-pointer rounded-full border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="space-y-6 overflow-y-auto px-6 py-5 text-sm text-slate-300">
              {/* 1. Executive Explanation */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                  <Cpu className={`h-4 w-4 ${theme.accentText}`} />
                  Architecture &amp; Scientific Authenticity
                </h3>
                <p className="leading-relaxed text-slate-300">
                  Q-SHIELD simulates the <strong>BB84 Quantum Key Distribution protocol</strong> live on{" "}
                  <strong>IBM Qiskit AerSimulator</strong> behind a FastAPI backend and React SOC interface.
                  Every photon is prepared in random rectilinear (Z) or diagonal (X) bases, optionally intercepted
                  by Eve via intercept-resend collapse, and passed through a configurable{" "}
                  <strong>QPU NoiseModel</strong> (2% depolarizing + 1.5% readout error). Single-shot runs at{" "}
                  <code className="text-cyan-300">N = 512</code> naturally exhibit finite-key binomial variance
                  around theoretical means, while multi-trial Monte Carlo sweeps confirm convergence to textbook
                  bounds.
                </p>
              </section>

              {/* 2. Main Results & Handbook Table */}
              <section>
                <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                  <Table2 className={`h-4 w-4 ${theme.accentText}`} />
                  Main Results vs. Handbook Theoretical Benchmarks (N = 512 Raw Photons)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Scenario</th>
                        <th className="px-4 py-2.5">Sifted Key</th>
                        <th className="px-4 py-2.5">Handbook Theory</th>
                        <th className="px-4 py-2.5">Multi-Trial Mean</th>
                        <th className="px-4 py-2.5">Verdict</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {HANDBOOK_RESULTS.map((r) => (
                        <tr key={r.scenario} className="hover:bg-slate-900/40">
                          <td className="px-4 py-2.5 font-bold text-white">{r.scenario}</td>
                          <td className="px-4 py-2.5 text-slate-300">{r.sifted}</td>
                          <td className="px-4 py-2.5 text-slate-400">{r.theory}</td>
                          <td className={`px-4 py-2.5 font-bold ${theme.accentText}`}>{r.averaged}</td>
                          <td className="px-4 py-2.5">
                            {r.secure ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                <ShieldCheck className="h-3 w-3" /> {r.verdict}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-200">
                                <ShieldAlert className="h-3 w-3" /> {r.verdict}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 3. Physics & Security Formulas */}
              <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-300">
                    <Sigma className="h-3.5 w-3.5" /> Theoretical QBER
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-white">Q = 0.25 × p_eve</p>
                  <p className="mt-1 text-xs text-slate-400">
                    50% wrong basis × 50% bit flip = 25% error rate under full eavesdropping.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-300">
                    <Sigma className="h-3.5 w-3.5" /> Shor-Preskill Limit
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-white">QBER ≤ 11.00%</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Positive secret key capacity 1 − 2·h₂(Q) &gt; 0 holds only below 11%.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-rose-300">
                    <Sigma className="h-3.5 w-3.5" /> Eve Escape Risk
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-white">P(escape) = (3/4)^k</p>
                  <p className="mt-1 text-xs text-slate-400">
                    With k ≈ 64 check bits, detection confidence exceeds 99.999998%.
                  </p>
                </div>
              </section>

              {/* 4. Clickable Evaluator Rubric Navigator */}
              <section>
                <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Interactive Handbook Rubric (Click Any Item to Jump Directly)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {RUBRIC_ITEMS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                        onNavigateTab?.(item.tab);
                        onClose?.();
                      }}
                      className="group flex cursor-pointer items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-left transition hover:border-slate-600 hover:bg-slate-900"
                    >
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-cyan-200">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-cyan-300" />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}