import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FileSpreadsheet,
  ShieldAlert,
  ShieldCheck,
  Activity,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";

const SWEEP_TRIAL_OPTIONS = [10, 20, 30, 50];
const SWEEP_N_OPTIONS = [256, 512, 1024];
const SWEEP_EVE_GRID = [0, 25, 40, 50, 60, 75, 100];
const QBER_Y_TICKS = [0, 5, 11, 18, 25, 32];
const DETECT_Y_TICKS = [0, 25, 50, 75, 100];
const EVE_X_TICKS = [0, 25, 50, 75, 100];

const BENCHMARK_SCENARIOS = [
  {
    name: "Ideal (No Eve)",
    p_eve: 0.0,
    use_noise: false,
    depol_prob: 0.0,
    readout_prob: 0.0,
    theory: "0.0%",
  },
  {
    name: "Partial Eve (50%)",
    p_eve: 0.5,
    use_noise: false,
    depol_prob: 0.0,
    readout_prob: 0.0,
    theory: "~12.5%",
  },
  {
    name: "Full Eve (100%)",
    p_eve: 1.0,
    use_noise: false,
    depol_prob: 0.0,
    readout_prob: 0.0,
    theory: "~25.0%",
  },
  {
    name: "Noisy QPU (2%)",
    p_eve: 0.0,
    use_noise: true,
    depol_prob: 0.02,
    readout_prob: 0.015,
    theory: "~2–5%",
  },
  {
    name: "Noisy + Full Eve",
    p_eve: 1.0,
    use_noise: true,
    depol_prob: 0.02,
    readout_prob: 0.015,
    theory: "~26.8%",
  },
];

function SweepTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#090f1f]/95 px-3.5 py-2.5 font-mono text-xs shadow-xl">
      <p className="mb-1.5 font-bold text-white">Eve Interception: {label}%</p>
      <p className="text-cyan-300">
        Simulated Mean: {Number(row.mean_qber).toFixed(2)}%
      </p>
      <p className="text-sky-300/90">
        ±1σ Band: ±{Number(row.std_qber).toFixed(2)}% (
        {Number(row.bandBase).toFixed(2)}% –{" "}
        {Number(row.bandBase + row.bandSpan).toFixed(2)}%)
      </p>
      <p className="text-emerald-400">
        Theory (0.25 × p_eve): {Number(row.theory_qber).toFixed(2)}%
      </p>
      <p className="mt-1 border-t border-slate-800 pt-1 text-rose-300">
        Alarm Trigger Rate: {Number(row.detection_rate).toFixed(1)}% (
        {row.alarms_triggered}/{row.total_trials} trials)
      </p>
    </div>
  );
}

function DetectionTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#090f1f]/95 px-3.5 py-2.5 font-mono text-xs shadow-xl">
      <p className="mb-1.5 font-bold text-white">Eve Interception: {label}%</p>
      <p className="text-rose-300">
        Detection Rate: {Number(row.detection_rate).toFixed(1)}%
      </p>
      <p className="text-slate-300">
        Alarms Triggered: {row.alarms_triggered} / {row.total_trials} trials
      </p>
      <p className="text-cyan-300">
        Mean Measured QBER: {Number(row.mean_qber).toFixed(2)}%
      </p>
    </div>
  );
}

export default function AnalyticsPanel({
  apiBase,
  onLog,
  pendingSweep = false,
  onSweepStarted,
}) {
  const [sweepTrials, setSweepTrials] = useState(20);
  const [sweepNQubits, setSweepNQubits] = useState(1024);
  const [sweepNoise, setSweepNoise] = useState(false);
  const [sweepProgress, setSweepProgress] = useState({ done: 0, total: 0 });
  const [sweepPoints, setSweepPoints] = useState([]);
  const [loadingSweep, setLoadingSweep] = useState(false);

  const [benchmarks, setBenchmarks] = useState([]);
  const [benchmarkMode, setBenchmarkMode] = useState("single");
  const [benchProgress, setBenchProgress] = useState({ done: 0, total: 0 });
  const [loadingBench, setLoadingBench] = useState(false);

  const handleRunCustomSweep = useCallback(async () => {
    setLoadingSweep(true);
    const totalJobs = SWEEP_EVE_GRID.length * sweepTrials;
    setSweepProgress({ done: 0, total: totalJobs });

    try {
      const results = [];
      let completed = 0;

      for (const evePct of SWEEP_EVE_GRID) {
        const qberSamples = [];
        let alarmsTriggered = 0;
        const batchSize = 5;

        for (let offset = 0; offset < sweepTrials; offset += batchSize) {
          const chunk = [];
          const end = Math.min(sweepTrials, offset + batchSize);
          for (let t = offset; t < end; t++) {
            const trialSeed = 5000 + evePct * 100 + t;
            chunk.push(
              fetch(`${apiBase}/simulate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  n_qubits: sweepNQubits,
                  p_eve: evePct / 100,
                  use_noise: sweepNoise,
                  depol_prob: 0.02,
                  readout_prob: 0.015,
                  seed: trialSeed,
                }),
              }).then((r) => r.json())
            );
          }

          const settled = await Promise.all(chunk);
          settled.forEach((item) => {
            qberSamples.push(Number(item.qber_percent ?? 0));
            if (item.is_secure === false) {
              alarmsTriggered += 1;
            }
          });
          completed += settled.length;
          setSweepProgress({ done: completed, total: totalJobs });
        }

        const n = Math.max(1, qberSamples.length);
        const mean = qberSamples.reduce((acc, v) => acc + v, 0) / n;
        const variance =
          qberSamples.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
        const std = Math.sqrt(variance);
        const bandLow = Math.max(0, mean - std);
        const bandHigh = Math.min(34, mean + std);
        const detectionRate = (alarmsTriggered / n) * 100;

        results.push({
          p_eve: evePct,
          mean_qber: Number(mean.toFixed(2)),
          std_qber: Number(std.toFixed(2)),
          theory_qber: Number((0.25 * evePct).toFixed(2)),
          bandBase: Number(bandLow.toFixed(2)),
          bandSpan: Number(Math.max(0, bandHigh - bandLow).toFixed(2)),
          detection_rate: Number(detectionRate.toFixed(1)),
          alarms_triggered: alarmsTriggered,
          total_trials: n,
        });
      }

      setSweepPoints(results);
      onLog?.(
        "INFO",
        `Completed Monte Carlo & Detection sweep (${sweepTrials} trials × ${SWEEP_EVE_GRID.length} points, N=${sweepNQubits}${
          sweepNoise ? ", Noisy QPU" : ""
        }).`
      );
    } catch {
      onLog?.("WARN", "Monte Carlo sweep failed — check FastAPI server on port 8000.");
    } finally {
      setLoadingSweep(false);
    }
  }, [apiBase, sweepTrials, sweepNQubits, sweepNoise, onLog]);

  useEffect(() => {
    if (pendingSweep && !loadingSweep) {
      onSweepStarted?.();
      handleRunCustomSweep();
    }
  }, [pendingSweep, loadingSweep, onSweepStarted, handleRunCustomSweep]);

  const handleRunSingleBenchmarks = useCallback(async () => {
    setLoadingBench(true);
    setBenchProgress({ done: 0, total: 0 });
    try {
      const res = await fetch(`${apiBase}/benchmarks`);
      const json = await res.json();
      setBenchmarkMode("single");
      setBenchmarks(json.scenarios || []);
      onLog?.("INFO", "Completed single-shot 5 Handbook Benchmark scenarios (N=512).");
    } catch {
      onLog?.("WARN", "Benchmark request failed — check FastAPI server on port 8000.");
    } finally {
      setLoadingBench(false);
    }
  }, [apiBase, onLog]);

  const handleRunAveragedBenchmarks = useCallback(async () => {
    const trialsPerScenario = 20;
    const totalJobs = BENCHMARK_SCENARIOS.length * trialsPerScenario;
    setLoadingBench(true);
    setBenchProgress({ done: 0, total: totalJobs });

    try {
      const averagedRows = [];
      let completed = 0;

      for (let scIdx = 0; scIdx < BENCHMARK_SCENARIOS.length; scIdx++) {
        const sc = BENCHMARK_SCENARIOS[scIdx];
        const qbers = [];
        const siftedCounts = [];
        let alarms = 0;
        const batchSize = 5;

        for (let offset = 0; offset < trialsPerScenario; offset += batchSize) {
          const chunk = [];
          const end = Math.min(trialsPerScenario, offset + batchSize);
          for (let t = offset; t < end; t++) {
            chunk.push(
              fetch(`${apiBase}/simulate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  n_qubits: 512,
                  p_eve: sc.p_eve,
                  use_noise: sc.use_noise,
                  depol_prob: sc.depol_prob,
                  readout_prob: sc.readout_prob,
                  seed: 3000 + scIdx * 100 + t,
                }),
              }).then((r) => r.json())
            );
          }

          const settled = await Promise.all(chunk);
          settled.forEach((item) => {
            qbers.push(Number(item.qber_percent ?? 0));
            siftedCounts.push(Number(item.sifted_length ?? 0));
            if (item.is_secure === false) alarms += 1;
          });
          completed += settled.length;
          setBenchProgress({ done: completed, total: totalJobs });
        }

        const n = Math.max(1, qbers.length);
        const meanQber = qbers.reduce((a, b) => a + b, 0) / n;
        const variance =
          qbers.reduce((a, b) => a + Math.pow(b - meanQber, 2), 0) / n;
        const stdQber = Math.sqrt(variance);
        const meanSifted = Math.round(
          siftedCounts.reduce((a, b) => a + b, 0) / n
        );
        const alarmRate = (alarms / n) * 100;

        averagedRows.push({
          name: sc.name,
          qber: Number(meanQber.toFixed(2)),
          std_qber: Number(stdQber.toFixed(2)),
          mean_sifted: meanSifted,
          alarm_rate: Number(alarmRate.toFixed(1)),
          theory: sc.theory,
          is_secure: meanQber <= 11.0,
          trials: n,
        });
      }

      setBenchmarkMode("averaged");
      setBenchmarks(averagedRows);
      onLog?.(
        "INFO",
        "Completed 20-trial averaged Handbook Benchmarks (N=512, Mean QBER ± 1σ)."
      );
    } catch {
      onLog?.("WARN", "Averaged benchmark run failed — check FastAPI server.");
    } finally {
      setLoadingBench(false);
    }
  }, [apiBase, onLog]);

  const handleExportSweepCsv = useCallback(() => {
    if (sweepPoints.length === 0) return;
    const headers = [
      "p_eve_percent",
      "mean_qber_percent",
      "std_qber_percent",
      "band_low_percent",
      "band_high_percent",
      "theory_qber_percent",
      "detection_rate_percent",
      "alarms_triggered",
      "total_trials",
    ];
    const rows = sweepPoints.map((pt) => [
      pt.p_eve,
      pt.mean_qber.toFixed(4),
      pt.std_qber.toFixed(4),
      pt.bandBase.toFixed(4),
      (pt.bandBase + pt.bandSpan).toFixed(4),
      pt.theory_qber.toFixed(4),
      pt.detection_rate.toFixed(2),
      pt.alarms_triggered,
      pt.total_trials,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qshield-montecarlo-detection-${sweepTrials}t-N${sweepNQubits}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onLog?.(
      "INFO",
      `Exported Monte Carlo + Detection CSV (${sweepTrials} trials, N=${sweepNQubits}).`
    );
  }, [sweepPoints, sweepTrials, sweepNQubits, onLog]);

  return (
    <motion.div
      key="tab-analytics"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Experiment Control Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
              Configurable Monte Carlo &amp; Detection Probability Lab
            </h2>
            <p className="text-xs text-slate-400">
              Default N=1024 photons × 20 trials tightens ±1σ error bars and maps empirical alarm detection probability vs. p_eve
            </p>
          </div>
          {sweepPoints.length > 0 && (
            <button
              type="button"
              onClick={handleExportSweepCsv}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Sweep CSV
            </button>
          )}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <span className="mb-1.5 block font-mono text-[11px] text-slate-400">
              Trials per p_eve Point
            </span>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
              {SWEEP_TRIAL_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSweepTrials(t)}
                  className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold transition ${
                    sweepTrials === t
                      ? "border border-cyan-400/60 bg-cyan-500/25 text-cyan-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[11px] text-slate-400">
              Photons per Trial (N)
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
              {SWEEP_N_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSweepNQubits(n)}
                  className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold transition ${
                    sweepNQubits === n
                      ? "border border-violet-400/60 bg-violet-500/25 text-violet-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[11px] text-slate-400">
              Channel Model
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setSweepNoise(false)}
                className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold transition ${
                  !sweepNoise
                    ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Ideal
              </button>
              <button
                type="button"
                onClick={() => setSweepNoise(true)}
                className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold transition ${
                  sweepNoise
                    ? "border border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-100"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Noisy QPU
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRunCustomSweep}
            disabled={loadingSweep || loadingBench}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.35)] transition hover:brightness-110 disabled:opacity-50"
          >
            {loadingSweep
              ? `Simulating (${sweepProgress.done}/${sweepProgress.total})...`
              : `Run ${sweepTrials}-Trial QBER & Detection Sweep (N=${sweepNQubits})`}
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRunAveragedBenchmarks}
            disabled={loadingBench || loadingSweep}
            className="cursor-pointer rounded-xl border border-violet-400/60 bg-violet-500/25 px-5 py-2.5 text-sm font-bold text-violet-100 shadow-[0_0_18px_rgba(139,92,246,0.28)] transition hover:bg-violet-500/35 disabled:opacity-50"
          >
            {loadingBench && benchProgress.total > 0
              ? `Averaging (${benchProgress.done}/${benchProgress.total})...`
              : "Run 20-Trial Averaged Benchmarks (Mean ± σ)"}
          </motion.button>

          <button
            type="button"
            onClick={handleRunSingleBenchmarks}
            disabled={loadingBench || loadingSweep}
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-2.5 font-mono text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-50"
          >
            Single-Shot 5 Scenarios
          </button>
        </div>

        {(loadingSweep && sweepProgress.total > 0) ||
        (loadingBench && benchProgress.total > 0) ? (
          <div className="mt-4 rounded-xl border border-cyan-500/35 bg-slate-950/90 p-3">
            <div className="mb-1.5 flex justify-between font-mono text-xs text-cyan-300">
              <span>
                {loadingSweep
                  ? `Executing Qiskit AerSimulator sessions (N=${sweepNQubits}${
                      sweepNoise ? ", Noisy" : ""
                    })`
                  : "Averaging all 5 Handbook Scenarios across 20 trials each (N=512)"}
              </span>
              <span>
                {loadingSweep
                  ? Math.round((sweepProgress.done / sweepProgress.total) * 100)
                  : Math.round((benchProgress.done / benchProgress.total) * 100)}
                %
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-200"
                style={{
                  width: `${
                    loadingSweep
                      ? (sweepProgress.done / sweepProgress.total) * 100
                      : (benchProgress.done / benchProgress.total) * 100
                  }%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* CHART 1: QBER vs Eve Interception Rate (±1σ Band) */}
      {sweepPoints.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-100">
                <Activity className="h-4 w-4 text-cyan-400" />
                QBER vs. Eve Interception Rate (Mean ± 1σ Confidence Band)
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {sweepTrials} trials/point • N={sweepNQubits} photons •{" "}
                {sweepNoise ? "AerSimulator NoiseModel Active" : "Ideal Channel"}
              </p>
            </div>
            <span className="rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              Abort Threshold: 11.0%
            </span>
          </div>

          <div className="h-[380px] w-full">
            <ResponsiveContainer>
              <ComposedChart
                data={sweepPoints}
                margin={{ top: 22, right: 34, left: 12, bottom: 30 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#1e293b"
                  vertical={false}
                />
                <XAxis
                  dataKey="p_eve"
                  type="number"
                  domain={[0, 100]}
                  ticks={EVE_X_TICKS}
                  unit="%"
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                  label={{
                    value: "Eve Interception Rate (p_eve)",
                    position: "insideBottom",
                    offset: -18,
                    fill: "#94a3b8",
                    fontSize: 12,
                  }}
                />
                <YAxis
                  unit="%"
                  domain={[0, 34]}
                  ticks={QBER_Y_TICKS}
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                  width={52}
                />
                <Tooltip content={<SweepTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: "16px", fontSize: "12px" }}
                  formatter={(value) => (
                    <span className="text-slate-200">{value}</span>
                  )}
                />

                <Area
                  type="monotone"
                  dataKey="bandBase"
                  stackId="sigma"
                  stroke="none"
                  fill="transparent"
                  legendType="none"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="bandSpan"
                  stackId="sigma"
                  name="±1σ Empirical Band"
                  stroke="none"
                  fill="rgba(34, 211, 238, 0.24)"
                  isAnimationActive={false}
                />

                <ReferenceLine
                  y={11}
                  stroke="#facc15"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  label={{
                    value: "Shor-Preskill Limit (11%)",
                    position: "insideBottomRight",
                    fill: "#fde047",
                    fontSize: 12,
                    fontWeight: 700,
                    offset: 8,
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="mean_qber"
                  name="Simulated Mean QBER (%)"
                  stroke="#22d3ee"
                  strokeWidth={3}
                  dot={{
                    r: 5,
                    fill: "#030712",
                    stroke: "#22d3ee",
                    strokeWidth: 2.5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: "#22d3ee",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="theory_qber"
                  name="Theory (0.25 × p_eve)"
                  stroke="#10b981"
                  strokeDasharray="6 6"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* CHART 2: NEW Intrusion Detection Probability Curve */}
      {sweepPoints.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-rose-500/25 bg-slate-900/85 p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-100">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                Intrusion Detection Probability vs. Eve Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Fraction of trials triggering ABORT &amp; ALERT (QBER &gt; 11%) across {sweepTrials} runs/point at N={sweepNQubits} photons
              </p>
            </div>
            <span className="rounded-full border border-rose-400/45 bg-rose-500/15 px-3 py-1 font-mono text-xs font-bold text-rose-200">
              Threshold Crossing: p_eve ≈ 44%
            </span>
          </div>

          <div className="h-[340px] w-full">
            <ResponsiveContainer>
              <AreaChart
                data={sweepPoints}
                margin={{ top: 22, right: 34, left: 12, bottom: 30 }}
              >
                <defs>
                  <linearGradient id="detectGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#1e293b"
                  vertical={false}
                />
                <XAxis
                  dataKey="p_eve"
                  type="number"
                  domain={[0, 100]}
                  ticks={EVE_X_TICKS}
                  unit="%"
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                  label={{
                    value: "Eve Interception Rate (p_eve)",
                    position: "insideBottom",
                    offset: -18,
                    fill: "#94a3b8",
                    fontSize: 12,
                  }}
                />
                <YAxis
                  unit="%"
                  domain={[0, 100]}
                  ticks={DETECT_Y_TICKS}
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                  width={54}
                />
                <Tooltip content={<DetectionTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: "14px", fontSize: "12px" }}
                  formatter={(value) => (
                    <span className="text-slate-200">{value}</span>
                  )}
                />
                <ReferenceLine
                  x={44}
                  stroke="#facc15"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  label={{
                    value: "p_eve = 44% (11% QBER)",
                    position: "insideTopRight",
                    fill: "#fde047",
                    fontSize: 11,
                    fontWeight: 700,
                    offset: 8,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="detection_rate"
                  name="Empirical Alarm Detection Rate (%)"
                  stroke="#fb7185"
                  strokeWidth={3}
                  fill="url(#detectGrad)"
                  dot={{
                    r: 5,
                    fill: "#030712",
                    stroke: "#fb7185",
                    strokeWidth: 2.5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: "#fb7185",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* CHART 3 + TABLE: 5 Handbook Benchmark Scenarios (20-Trial Mean ± 1σ or Single-Shot) */}
      {benchmarks.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/85 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-100">
                <BarChart3 className="h-4 w-4 text-violet-400" />
                {benchmarkMode === "averaged"
                  ? "5 Handbook Scenarios — 20-Trial Averaged Mean QBER ± 1σ (N = 512)"
                  : "All 5 Handbook Benchmark Scenarios — Single-Shot (N = 512)"}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {benchmarkMode === "averaged"
                  ? "Averaging 20 real Qiskit trials eliminates single-run outliers (Noisy + Full Eve settles naturally near ~26.8%)"
                  : "Green bars accept secret keys (< 11% QBER); crimson bars abort channel"}
              </p>
            </div>
            <span className="rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              Abort Threshold: 11.0%
            </span>
          </div>

          {benchmarkMode === "averaged" && (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/85">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Scenario</th>
                    <th className="px-4 py-3">Mean Sifted</th>
                    <th className="px-4 py-3">Mean QBER ± 1σ</th>
                    <th className="px-4 py-3">Handbook</th>
                    <th className="px-4 py-3">Alarm Rate</th>
                    <th className="px-4 py-3">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {benchmarks.map((row) => (
                    <tr key={row.name} className="hover:bg-slate-900/50">
                      <td className="px-4 py-2.5 font-bold text-white">
                        {row.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        ~{row.mean_sifted} bits
                      </td>
                      <td className="px-4 py-2.5 font-bold text-cyan-300">
                        {row.qber.toFixed(2)}% ± {row.std_qber.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {row.theory}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-rose-300">
                        {row.alarm_rate.toFixed(0)}%
                      </td>
                      <td className="px-4 py-2.5">
                        {row.is_secure ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" /> ACCEPT KEY
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-200">
                            <ShieldAlert className="h-3 w-3" /> ABORT &amp; ALERT
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="h-[340px] w-full">
            <ResponsiveContainer>
              <BarChart
                data={benchmarks}
                margin={{ top: 20, right: 32, left: 12, bottom: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#1e293b"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                />
                <YAxis
                  unit="%"
                  domain={[0, 34]}
                  ticks={QBER_Y_TICKS}
                  stroke="#94a3b8"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  tickMargin={10}
                  width={52}
                />
                <Tooltip
                  formatter={(value, _name, item) => {
                    const std = item?.payload?.std_qber;
                    return [
                      std !== undefined
                        ? `${Number(value).toFixed(2)}% ± ${Number(std).toFixed(2)}%`
                        : `${Number(value).toFixed(2)}%`,
                      benchmarkMode === "averaged"
                        ? "20-Trial Mean QBER"
                        : "Measured QBER",
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: "#090f1f",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                    padding: "10px 14px",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={11}
                  stroke="#facc15"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  label={{
                    value: "11% Limit",
                    position: "insideTopRight",
                    fill: "#fde047",
                    fontSize: 12,
                    fontWeight: 700,
                    offset: 8,
                  }}
                />
                <Bar
                  dataKey="qber"
                  name="QBER (%)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={58}
                >
                  {benchmarks.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.is_secure ? "#10b981" : "#f43f5e"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}