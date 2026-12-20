import { motion } from "framer-motion";
import {
  GitCompare,
  X,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";

function formatDelta(val, suffix = "", decimals = 0) {
  const num = Number(val) || 0;
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(decimals)}${suffix}`;
}

export default function BaselineComparator({
  baseline,
  current,
  currentMeta,
  onUpdatePin,
  onClearPin,
}) {
  if (!baseline || !current) return null;

  const qberA = Number(baseline.data.qber_percent ?? 0);
  const qberB = Number(current.qber_percent ?? 0);
  const deltaQber = qberB - qberA;

  const siftedA = Number(baseline.data.sifted_length ?? 0);
  const siftedB = Number(current.sifted_length ?? 0);
  const deltaSifted = siftedB - siftedA;

  const keyA = Number(baseline.data.final_key_length ?? 0);
  const keyB = Number(current.final_key_length ?? 0);
  const deltaKey = keyB - keyA;

  const secureA = Boolean(baseline.data.is_secure);
  const secureB = Boolean(current.is_secure);

  return (
    <motion.section
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-indigo-400/35 bg-[#0b1124]/95 p-5 shadow-[0_0_26px_rgba(99,102,241,0.12)]"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
            A / B Scenario Comparator
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUpdatePin}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <RefreshCw className="h-3 w-3" /> Re-Pin Current as A
          </button>
          <button
            type="button"
            onClick={onClearPin}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300"
          >
            <X className="h-3 w-3" /> Unpin
          </button>
        </div>
      </div>

      {/* 3-Column Comparison Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Baseline A */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-300">
              BASELINE A
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                secureA ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {secureA ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              {secureA ? "SECURE" : "ABORT"}
            </span>
          </div>
          <p className="text-xs font-bold text-white">{baseline.label}</p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
            N={baseline.nQubits} • Eve {baseline.pEvePct}% • Seed {baseline.seed}
            {baseline.useNoise ? " • Noisy" : ""}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-2.5 font-mono text-xs">
            <div>
              <span className="block text-[10px] text-slate-500">QBER</span>
              <span className="font-bold text-white">{qberA.toFixed(2)}%</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">FINAL KEY</span>
              <span className="font-bold text-white">{keyA} b</span>
            </div>
          </div>
        </div>

        {/* Live Run B */}
        <div className="rounded-xl border border-cyan-500/35 bg-slate-950/85 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
              LIVE RUN B
            </span>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                secureB ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {secureB ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              {secureB ? "SECURE" : "ABORT"}
            </span>
          </div>
          <p className="text-xs font-bold text-white">{currentMeta.label}</p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
            N={currentMeta.nQubits} • Eve {currentMeta.pEvePct}% • Seed{" "}
            {currentMeta.seed}
            {currentMeta.useNoise ? " • Noisy" : ""}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-2.5 font-mono text-xs">
            <div>
              <span className="block text-[10px] text-slate-500">QBER</span>
              <span className="font-bold text-cyan-300">{qberB.toFixed(2)}%</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">FINAL KEY</span>
              <span className="font-bold text-cyan-300">{keyB} b</span>
            </div>
          </div>
        </div>

        {/* Delta Card (B - A) */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/90 p-4 font-mono">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Live Delta (Run B − Baseline A)
          </span>

          <div className="my-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Δ QBER</span>
              <span
                className={`font-bold ${
                  deltaQber > 0.01
                    ? "text-rose-400"
                    : deltaQber < -0.01
                    ? "text-emerald-400"
                    : "text-slate-300"
                }`}
              >
                {formatDelta(deltaQber, "%", 2)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Δ Sifted Key</span>
              <span className="font-bold text-slate-200">
                {formatDelta(deltaSifted, " b", 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Δ Final Key</span>
              <span
                className={`font-bold ${
                  deltaKey >= 0 ? "text-emerald-300" : "text-amber-300"
                }`}
              >
                {formatDelta(deltaKey, " b", 0)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[11px]">
            <span className="text-slate-500">Verdict</span>
            <span className="inline-flex items-center gap-1.5 font-bold">
              <span className={secureA ? "text-emerald-400" : "text-rose-400"}>
                {secureA ? "ACCEPT" : "ABORT"}
              </span>
              <ArrowRight className="h-3 w-3 text-slate-500" />
              <span className={secureB ? "text-emerald-400" : "text-rose-400"}>
                {secureB ? "ACCEPT" : "ABORT"}
              </span>
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}