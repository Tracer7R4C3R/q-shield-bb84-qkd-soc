import { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Play,
  Grid,
  ShieldCheck,
  Download,
  ArrowUpRight,
} from "lucide-react";

const EVE_LEVELS = [0, 25, 50, 75, 100];
const NOISE_LEVELS = [
  { label: "0% (Ideal)", useNoise: false, depol: 0, readout: 0 },
  { label: "2% (Mild)", useNoise: true, depol: 2, readout: 1.5 },
  { label: "5% (Moderate)", useNoise: true, depol: 5, readout: 3.0 },
  { label: "8% (Severe)", useNoise: true, depol: 8, readout: 5.0 },
];

export default function StressTestSuite({
  apiBase,
  onLoadCellScenario,
  onLog,
}) {
  // Automated 6-Test Compliance Runner state
  const [tests, setTests] = useState([]);
  const [runningTests, setRunningTests] = useState(false);

  // 2D Eve x Noise Stress Matrix state
  const [matrix, setMatrix] = useState([]);
  const [runningMatrix, setRunningMatrix] = useState(false);
  const [matrixProgress, setMatrixProgress] = useState({ done: 0, total: 20 });

  async function runComplianceSuite() {
    setRunningTests(true);
    const initial = [
      { id: "T1", name: "Ideal Channel Zero-QBER Check (Seed 101)", status: "pending", detail: "", ms: 0 },
      { id: "T2", name: "Basis Sifting Yield ~50% Physics Check", status: "pending", detail: "", ms: 0 },
      { id: "T3", name: "Partial Eve (50%) Intrusion Detection (Seed 102)", status: "pending", detail: "", ms: 0 },
      { id: "T4", name: "Full Eve (100%) Channel Abort Check (Seed 103)", status: "pending", detail: "", ms: 0 },
      { id: "T5", name: "Noisy QPU (2%) Resilience (< 11% QBER, Seed 104)", status: "pending", detail: "", ms: 0 },
      { id: "T6", name: "End-to-End One-Time Pad Bit-Exact Recovery", status: "pending", detail: "", ms: 0 },
    ];
    setTests(initial);

    const updateTest = (idx, patch) => {
      setTests((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
      );
    };

    try {
      // T1 & T2: Ideal Run
      updateTest(0, { status: "running" });
      let t0 = performance.now();
      const resIdeal = await fetch(`${apiBase}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          n_qubits: 512,
          p_eve: 0,
          use_noise: false,
          depol_prob: 0,
          readout_prob: 0,
          seed: 101,
        }),
      });
      const ideal = await resIdeal.json();
      const t1Ms = Math.round(performance.now() - t0);
      const t1Pass = ideal.is_secure === true && Number(ideal.qber_percent) === 0;
      updateTest(0, {
        status: t1Pass ? "pass" : "fail",
        detail: `QBER ${Number(ideal.qber_percent).toFixed(2)}% • ${ideal.final_key_length}b secret key`,
        ms: t1Ms,
      });

      const siftRatio = (ideal.sifted_length / ideal.n_qubits) * 100;
      const t2Pass = siftRatio >= 40 && siftRatio <= 60;
      updateTest(1, {
        status: t2Pass ? "pass" : "fail",
        detail: `${ideal.sifted_length}/${ideal.n_qubits} bits sifted (${siftRatio.toFixed(1)}%)`,
        ms: 1,
      });

      // T3: Partial Eve 50%
      updateTest(2, { status: "running" });
      t0 = performance.now();
      const resHalf = await fetch(`${apiBase}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          n_qubits: 512,
          p_eve: 0.5,
          use_noise: false,
          depol_prob: 0,
          readout_prob: 0,
          seed: 102,
        }),
      });
      const half = await resHalf.json();
      const t3Ms = Math.round(performance.now() - t0);
      const t3Pass = half.is_secure === false && Number(half.qber_percent) > 11;
      updateTest(2, {
        status: t3Pass ? "pass" : "fail",
        detail: `QBER ${Number(half.qber_percent).toFixed(2)}% > 11.00% -> Aborted`,
        ms: t3Ms,
      });

      // T4: Full Eve 100%
      updateTest(3, { status: "running" });
      t0 = performance.now();
      const resFull = await fetch(`${apiBase}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          n_qubits: 512,
          p_eve: 1.0,
          use_noise: false,
          depol_prob: 0,
          readout_prob: 0,
          seed: 103,
        }),
      });
      const full = await resFull.json();
      const t4Ms = Math.round(performance.now() - t0);
      const t4Pass = full.is_secure === false && Number(full.qber_percent) > 11;
      updateTest(3, {
        status: t4Pass ? "pass" : "fail",
        detail: `QBER ${Number(full.qber_percent).toFixed(2)}% • Confidence ${full.p_detect_percent}%`,
        ms: t4Ms,
      });

      // T5: Noisy QPU 2%
      updateTest(4, { status: "running" });
      t0 = performance.now();
      const resNoisy = await fetch(`${apiBase}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          n_qubits: 512,
          p_eve: 0,
          use_noise: true,
          depol_prob: 0.02,
          readout_prob: 0.015,
          seed: 104,
        }),
      });
      const noisy = await resNoisy.json();
      const t5Ms = Math.round(performance.now() - t0);
      const t5Pass = noisy.is_secure === true && Number(noisy.qber_percent) < 11;
      updateTest(4, {
        status: t5Pass ? "pass" : "fail",
        detail: `QBER ${Number(noisy.qber_percent).toFixed(2)}% < 11.00% -> Key Accepted`,
        ms: t5Ms,
      });

      // T6: End-to-End OTP Recovery
      updateTest(5, { status: "running" });
      t0 = performance.now();
      const samplePlain = "Q-SHIELD PASS";
      const resOtp = await fetch(`${apiBase}/otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: samplePlain,
          alice_key: ideal.final_alice_key,
          bob_key: ideal.final_bob_key,
        }),
      });
      const otp = await resOtp.json();
      const t6Ms = Math.round(performance.now() - t0);
      const t6Pass = otp.exact_match === true && otp.decrypted_text === samplePlain;
      updateTest(5, {
        status: t6Pass ? "pass" : "fail",
        detail: `Encrypted ${otp.bits_used}b -> Decrypted "${otp.decrypted_text}"`,
        ms: t6Ms,
      });

      onLog?.("OK", "Completed 6-test QKD compliance verification suite.");
    } catch {
      onLog?.("WARN", "Compliance suite failed — verify FastAPI backend on port 8000.");
    } finally {
      setRunningTests(false);
    }
  }

  async function runStressMatrix() {
    setRunningMatrix(true);
    const total = NOISE_LEVELS.length * EVE_LEVELS.length;
    setMatrixProgress({ done: 0, total });
    const rows = [];
    let completed = 0;

    try {
      for (let rIdx = 0; rIdx < NOISE_LEVELS.length; rIdx++) {
        const noiseCfg = NOISE_LEVELS[rIdx];
        const calls = EVE_LEVELS.map((evePct, cIdx) =>
          fetch(`${apiBase}/simulate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              n_qubits: 256,
              p_eve: evePct / 100,
              use_noise: noiseCfg.useNoise,
              depol_prob: noiseCfg.depol / 100,
              readout_prob: noiseCfg.readout / 100,
              seed: 700 + rIdx * 20 + cIdx,
            }),
          })
            .then((r) => r.json())
            .then((data) => ({
              evePct,
              noiseCfg,
              seed: 700 + rIdx * 20 + cIdx,
              qber: Number(data.qber_percent ?? 0),
              isSecure: Boolean(data.is_secure),
              finalKey: Number(data.final_key_length ?? 0),
            }))
        );

        const rowCells = await Promise.all(calls);
        completed += rowCells.length;
        setMatrixProgress({ done: completed, total });
        rows.push({ noiseCfg, cells: rowCells });
      }

      setMatrix(rows);
      onLog?.("INFO", "Completed 20-cell Eve × Noise Qiskit security stress matrix.");
    } catch {
      onLog?.("WARN", "Stress matrix failed — verify FastAPI backend on port 8000.");
    } finally {
      setRunningMatrix(false);
    }
  }

  function exportComplianceJson() {
    if (tests.length === 0) return;
    const payload = {
      suite: "Q-SHIELD BB84 QKD Compliance Verification",
      executed_at: new Date().toISOString(),
      passed: tests.filter((t) => t.status === "pass").length,
      total: tests.length,
      results: tests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qshield-compliance-report.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const passedCount = tests.filter((t) => t.status === "pass").length;

  return (
    <div className="space-y-6">
      {/* SECTION 1: Automated 6-Test QKD Compliance Suite */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                Automated 6-Test QKD Compliance Audit
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Executes live Qiskit circuits against all handbook assertions and verifies end-to-end OTP recovery
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tests.length > 0 && !runningTests && (
              <button
                type="button"
                onClick={exportComplianceJson}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
              >
                <Download className="h-3.5 w-3.5" />
                Certificate JSON
              </button>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={runComplianceSuite}
              disabled={runningTests}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_18px_rgba(16,185,129,0.35)] transition hover:brightness-110 disabled:opacity-50"
            >
              {runningTests ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              {runningTests ? "Running 6 Qiskit Tests..." : "Run Verification Suite"}
            </motion.button>
          </div>
        </div>

        {tests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/60 px-4 py-6 text-center font-mono text-xs text-slate-500">
            Click &quot;Run Verification Suite&quot; to execute all 6 live handbook parity checks against FastAPI.
          </div>
        ) : (
          <div className="space-y-2.5">
            {!runningTests && (
              <div
                className={`mb-3 flex items-center justify-between rounded-xl border px-4 py-2.5 font-mono text-xs font-bold ${
                  passedCount === tests.length
                    ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                    : "border-amber-400/45 bg-amber-500/15 text-amber-200"
                }`}
              >
                <span>
                  COMPLIANCE SCORE: {passedCount} / {tests.length} CHECKS PASSED
                </span>
                <span>{passedCount === tests.length ? "HANDBOOK VERIFIED" : "REVIEW WARNINGS"}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {tests.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                    t.status === "pass"
                      ? "border-emerald-500/35 bg-emerald-500/10"
                      : t.status === "fail"
                      ? "border-rose-500/50 bg-rose-500/10"
                      : "border-slate-800 bg-slate-950/75"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {t.status === "pass" && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                    {t.status === "fail" && (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    {t.status === "running" && (
                      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-cyan-400" />
                    )}
                    {t.status === "pending" && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600" />
                    )}

                    <div>
                      <p className="text-xs font-bold text-slate-100">
                        <span className="mr-1.5 font-mono text-cyan-300">{t.id}</span>
                        {t.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {t.detail || (t.status === "running" ? "Executing Qiskit Aer..." : "Queued")}
                      </p>
                    </div>
                  </div>

                  {t.ms > 0 && (
                    <span className="shrink-0 rounded-md bg-slate-950/90 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {t.ms} ms
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.section>

      {/* SECTION 2: Interactive 2D Security Stress Matrix (Eve x Noise) */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Grid className="h-4 w-4 text-violet-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                2D Security Boundary Matrix (Eve Interception × Hardware Noise)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Runs 20 live Qiskit circuits (N=256) to map safe vs. breached zones. Click any cell to inspect it live in Command Center.
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={runStressMatrix}
            disabled={runningMatrix}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-violet-400/50 bg-violet-500/20 px-4 py-2 text-xs font-bold text-violet-100 shadow-[0_0_16px_rgba(139,92,246,0.25)] transition hover:bg-violet-500/30 disabled:opacity-50"
          >
            {runningMatrix ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Grid className="h-3.5 w-3.5" />
            )}
            {runningMatrix
              ? `Scanning (${matrixProgress.done}/${matrixProgress.total})...`
              : "Scan 20-Cell Stress Matrix"}
          </motion.button>
        </div>

        {runningMatrix && (
          <div className="mb-4 rounded-xl border border-violet-500/35 bg-slate-950/90 p-3">
            <div className="mb-1.5 flex justify-between font-mono text-xs text-violet-300">
              <span>Mapping Eve × Depolarizing Noise phase space...</span>
              <span>{Math.round((matrixProgress.done / matrixProgress.total) * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400 transition-all duration-200"
                style={{ width: `${(matrixProgress.done / matrixProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {matrix.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/60 px-4 py-6 text-center font-mono text-xs text-slate-500">
            Click &quot;Scan 20-Cell Stress Matrix&quot; to generate the interactive Eve × Noise QBER heatmap.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-separate border-spacing-2 font-mono text-xs">
              <thead>
                <tr>
                  <th className="px-2 py-1.5 text-left text-[11px] uppercase text-slate-400">
                    Noise \ Eve
                  </th>
                  {EVE_LEVELS.map((eve) => (
                    <th
                      key={eve}
                      className="px-2 py-1.5 text-center text-[11px] uppercase text-cyan-300"
                    >
                      Eve {eve}%
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.noiseCfg.label}>
                    <td className="whitespace-nowrap rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5 text-[11px] font-bold text-slate-300">
                      {row.noiseCfg.label}
                    </td>
                    {row.cells.map((cell) => {
                      const marginal = cell.isSecure && cell.qber >= 7.5;
                      const style = !cell.isSecure
                        ? "border-rose-500/60 bg-rose-500/20 text-rose-100 hover:border-rose-300"
                        : marginal
                        ? "border-amber-400/55 bg-amber-500/20 text-amber-100 hover:border-amber-300"
                        : "border-emerald-400/45 bg-emerald-500/15 text-emerald-100 hover:border-emerald-300";

                      return (
                        <td key={`${row.noiseCfg.label}-${cell.evePct}`}>
                          <button
                            type="button"
                            onClick={() => onLoadCellScenario?.(cell)}
                            title="Click to load this exact scenario in Command Center"
                            className={`group flex w-full cursor-pointer flex-col items-center rounded-xl border px-2.5 py-2.5 transition hover:scale-[1.03] ${style}`}
                          >
                            <div className="flex items-center gap-1 text-sm font-extrabold">
                              <span>{cell.qber.toFixed(1)}%</span>
                              <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                            </div>
                            <span className="mt-0.5 text-[10px] opacity-80">
                              {cell.isSecure ? `SAFE • ${cell.finalKey}b` : "ABORT"}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.section>
    </div>
  );
}