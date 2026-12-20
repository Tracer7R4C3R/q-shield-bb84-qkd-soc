import { useState } from "react";
import { motion } from "framer-motion";
import {
  Radio,
  Eye,
  EyeOff,
  Cpu,
  Pause,
  Play,
  Sparkles,
  Zap,
  ChevronRight,
} from "lucide-react";

export default function QuantumChannelVisualizer({
  photonTrace = [],
  pEvePct = 0,
  useNoise = false,
  isSecure = true,
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const eveActive = pEvePct > 0;
  const activePhotons = photonTrace.slice(0, 4);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#0a1020]/90 p-5 shadow-[0_0_30px_rgba(6,182,212,0.08)]"
    >
      {/* Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
            Animated Quantum Fiber Channel (Alice → Eve → Bob)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {useNoise && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 font-mono text-[11px] text-violet-300">
              <Zap className="h-3 w-3 animate-pulse" />
              QPU Noise Shimmer
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-xs text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-500/10"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause Stream
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Resume Stream
              </>
            )}
          </button>
        </div>
      </div>

      {/* Optical Channel Stage: 3 Solid Nodes + 2 Clipped Gap Tracks */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[#030712]/95 px-5 py-7 md:flex-row md:gap-0">
        {/* NODE 1: ALICE */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className="relative z-20 flex w-full shrink-0 flex-col items-center rounded-2xl border border-cyan-400/60 bg-[#0f172a] px-5 py-4 text-center shadow-[0_0_26px_rgba(6,182,212,0.25)] md:w-44"
        >
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
            <Radio className="h-5 w-5" />
          </div>
          <span className="font-mono text-xs font-bold tracking-wider text-cyan-300">
            ALICE (TX)
          </span>
          <span className="mt-0.5 text-[11px] text-slate-400">
            Z/X Laser Encoder
          </span>
          <span className="mt-2 rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
            |0⟩ |1⟩ |+⟩ |-⟩
          </span>
        </motion.div>

        {/* SEGMENT 1: ALICE -> EVE (Strictly Clipped Inside Gap) */}
        <div className="relative mx-1 hidden h-16 flex-1 items-center overflow-hidden md:flex">
          <div
            className={`h-1 w-full rounded-full ${
              eveActive
                ? "bg-gradient-to-r from-cyan-400/80 to-rose-500/80 shadow-[0_0_12px_rgba(244,63,94,0.4)]"
                : "bg-gradient-to-r from-cyan-400/80 to-indigo-400/80 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
            }`}
          />

          {/* Subtle Directional Flow Chevrons */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-around px-3 opacity-45">
            <ChevronRight className="h-4 w-4 text-cyan-300" />
            <ChevronRight className="h-4 w-4 text-cyan-300" />
            <ChevronRight className="h-4 w-4 text-cyan-300" />
          </div>

          {useNoise && isPlaying && (
            <motion.div
              animate={{ opacity: [0.2, 0.7, 0.2], scaleY: [1, 2.2, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-violet-400/50 blur-[2px]"
            />
          )}

          {/* Outgoing Encoded Photons (Alice -> Eve) */}
          {activePhotons.map((photon, index) => (
            <motion.div
              key={`seg1-${photon.id}-${photon.state}`}
              initial={{ left: "-14%", opacity: 0 }}
              animate={
                isPlaying
                  ? {
                      left: ["-14%", "114%"],
                      opacity: [0, 1, 1, 0],
                    }
                  : {
                      left: `${22 + index * 19}%`,
                      opacity: 1,
                    }
              }
              transition={{
                duration: 1.6,
                repeatDelay: 1.6,
                delay: index * 0.8,
                times: [0, 0.14, 0.86, 1],
                repeat: Infinity,
                ease: "linear",
              }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/80 bg-[#082f49] px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.75)]"
            >
              {photon.state}
            </motion.div>
          ))}
        </div>

        {/* NODE 2: EVE (Always Solid & Clearly Highlighted) */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          animate={
            eveActive
              ? {
                  boxShadow: [
                    "0 0 22px rgba(244,63,94,0.4)",
                    "0 0 42px rgba(244,63,94,0.75)",
                    "0 0 22px rgba(244,63,94,0.4)",
                  ],
                }
              : {
                  boxShadow: "0 0 26px rgba(99,102,241,0.3)",
                }
          }
          transition={
            eveActive
              ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.3 }
          }
          className={`relative z-20 flex w-full shrink-0 flex-col items-center rounded-2xl border-2 px-5 py-4 text-center transition-colors duration-300 md:w-48 ${
            eveActive
              ? "border-rose-500 bg-[#1c0c18]"
              : "border-indigo-400/75 bg-[#111831]"
          }`}
        >
          <div
            className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl border ${
              eveActive
                ? "border-rose-400/70 bg-rose-500/20 text-rose-300 shadow-[0_0_14px_rgba(244,63,94,0.4)]"
                : "border-indigo-400/60 bg-indigo-500/20 text-indigo-300 shadow-[0_0_14px_rgba(99,102,241,0.3)]"
            }`}
          >
            {eveActive ? (
              <Eye className="h-5 w-5 animate-pulse" />
            ) : (
              <EyeOff className="h-5 w-5" />
            )}
          </div>
          <span
            className={`font-mono text-xs font-bold tracking-wider ${
              eveActive ? "text-rose-300" : "text-indigo-200"
            }`}
          >
            EVE (INTERCEPT)
          </span>
          <span className="mt-0.5 text-[11px] text-slate-300">
            {eveActive ? "Measure & Resend Tap" : "Channel Unmonitored"}
          </span>
          <span
            className={`mt-2 rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
              eveActive
                ? "border-rose-400/50 bg-rose-500/25 text-rose-100"
                : "border-indigo-400/40 bg-indigo-500/20 text-indigo-200"
            }`}
          >
            {eveActive ? `TAP ACTIVE: ${pEvePct}%` : "PASSIVE: 0%"}
          </span>
        </motion.div>

        {/* SEGMENT 2: EVE -> BOB (Strictly Clipped Inside Gap) */}
        <div className="relative mx-1 hidden h-16 flex-1 items-center overflow-hidden md:flex">
          <div
            className={`h-1 w-full rounded-full ${
              eveActive
                ? "bg-gradient-to-r from-rose-500/80 to-amber-400/80 shadow-[0_0_12px_rgba(244,63,94,0.4)]"
                : "bg-gradient-to-r from-indigo-400/80 to-emerald-400/80 shadow-[0_0_12px_rgba(16,185,129,0.4)]"
            }`}
          />

          {/* Subtle Directional Flow Chevrons */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-around px-3 opacity-45">
            <ChevronRight
              className={`h-4 w-4 ${eveActive ? "text-rose-300" : "text-emerald-300"}`}
            />
            <ChevronRight
              className={`h-4 w-4 ${eveActive ? "text-rose-300" : "text-emerald-300"}`}
            />
            <ChevronRight
              className={`h-4 w-4 ${eveActive ? "text-rose-300" : "text-emerald-300"}`}
            />
          </div>

          {useNoise && isPlaying && (
            <motion.div
              animate={{ opacity: [0.2, 0.7, 0.2], scaleY: [1, 2.2, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-violet-400/50 blur-[2px]"
            />
          )}

          {/* Post-Eve Outcome Photons (Eve -> Bob) */}
          {activePhotons.map((photon, index) => {
            const pillClass =
              photon.status === "match"
                ? "border-emerald-300 bg-[#064e3b] text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.85)]"
                : photon.status === "error"
                ? "border-rose-300 bg-[#881337] text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.95)]"
                : "border-slate-500 bg-[#1e293b] text-slate-300 shadow-[0_0_10px_rgba(148,163,184,0.35)]";

            return (
              <motion.div
                key={`seg2-${photon.id}-${photon.state}-${photon.status}`}
                initial={{ left: "-14%", opacity: 0 }}
                animate={
                  isPlaying
                    ? {
                        left: ["-14%", "114%"],
                        opacity: [0, 1, 1, 0],
                        y: photon.status === "error" ? [0, -7, 7, 0] : [0, 0, 0, 0],
                      }
                    : {
                        left: `${22 + index * 19}%`,
                        opacity: 1,
                        y: 0,
                      }
                }
                transition={{
                  duration: 1.6,
                  repeatDelay: 1.6,
                  delay: index * 0.8 + 1.6,
                  times: [0, 0.14, 0.86, 1],
                  repeat: Infinity,
                  ease: "linear",
                }}
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${pillClass}`}
              >
                {photon.state}
              </motion.div>
            );
          })}
        </div>

        {/* NODE 3: BOB */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          className={`relative z-20 flex w-full shrink-0 flex-col items-center rounded-2xl border bg-[#0f172a] px-5 py-4 text-center md:w-44 ${
            isSecure
              ? "border-emerald-400/60 shadow-[0_0_26px_rgba(16,185,129,0.25)]"
              : "border-amber-400/70 shadow-[0_0_26px_rgba(245,158,11,0.28)]"
          }`}
        >
          <div
            className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl border ${
              isSecure
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-amber-400/50 bg-amber-500/15 text-amber-300"
            }`}
          >
            <Cpu className="h-5 w-5" />
          </div>
          <span
            className={`font-mono text-xs font-bold tracking-wider ${
              isSecure ? "text-emerald-300" : "text-amber-300"
            }`}
          >
            BOB (RX)
          </span>
          <span className="mt-0.5 text-[11px] text-slate-400">
            Conjugate Basis Audit
          </span>
          <span
            className={`mt-2 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
              isSecure
                ? "bg-emerald-500/15 text-emerald-200"
                : "bg-rose-500/20 text-rose-200"
            }`}
          >
            {isSecure ? "KEY VERIFIED" : "INTRUSION ALERT"}
          </span>
        </motion.div>
      </div>

      {/* Live Color Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            In Transit (Alice → Eve)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            Kept (Basis Match)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
            Disturbed (Eve / Noise Flip)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
            Dropped (Basis Mismatch)
          </span>
        </div>
        <span className="text-slate-500">
          Streaming {activePhotons.length} live Qiskit qubits
        </span>
      </div>
    </motion.section>
  );
}