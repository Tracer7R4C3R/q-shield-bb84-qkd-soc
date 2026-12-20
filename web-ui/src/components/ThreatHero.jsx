import { motion } from "framer-motion";
import { ShieldCheck, ShieldAlert, RefreshCw } from "lucide-react";

export default function ThreatHero({ data, onRunSimulation, loading }) {
  if (!data) return null;

  const isSecure = Boolean(data.is_secure);
  const qberPct = Number(data.qber_percent ?? 0).toFixed(2);
  const thresholdPct = Number(data.threshold_percent ?? 11).toFixed(2);
  const pEscape = Number(data.p_escape ?? 0).toExponential(2);

  return (
    <motion.section
      key={isSecure ? "secure" : "alert"}
      initial={{ opacity: 0.75, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-label="ThreatHero"
      className="w-full"
    >
      <div
        className={`flex min-h-[130px] flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl border bg-[#0f172a]/95 px-4 py-6 text-white backdrop-blur-md transition-all duration-300 sm:px-[27px] ${
          isSecure
            ? "border-[#06b6d4] shadow-[0_0_26px_rgba(6,182,212,0.2)]"
            : "border-[#f43f5e] shadow-[0_0_34px_rgba(244,63,94,0.34)]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-4">
          <motion.div
            animate={
              isSecure
                ? { scale: [1, 1.05, 1] }
                : { scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] }
            }
            transition={{ duration: isSecure ? 2.8 : 1.1, repeat: Infinity }}
            aria-hidden="true"
            className={`grid size-12 shrink-0 place-items-center rounded-xl border ${
              isSecure
                ? "border-[#10b98166] bg-[#10b98126] text-[#10b981] shadow-[0_0_16px_rgba(16,185,129,0.28)]"
                : "border-[#f43f5e66] bg-[#f43f5e26] text-[#f43f5e] shadow-[0_0_20px_rgba(244,63,94,0.45)]"
            }`}
          >
            {isSecure ? (
              <ShieldCheck className="size-6" />
            ) : (
              <ShieldAlert className="size-6" />
            )}
          </motion.div>

          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-mono text-[11px]/[14px] font-semibold tracking-[0.55px] text-[#94a3b8]">
              QUANTUM CHANNEL VERDICT
            </p>
            <h2 className="text-xl/6 font-extrabold">{data.action}</h2>
            <p className="text-xs/4 font-normal text-[#cbd5e1]">
              Measured QBER:{" "}
              <span className="font-mono font-semibold text-white">
                {qberPct}%
              </span>{" "}
              vs. Shor-Preskill Limit (
              <span className="font-mono font-semibold text-amber-300">
                {thresholdPct}%
              </span>
              )
            </p>
          </div>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-col items-end gap-0.5 rounded-xl border border-[#ffffff1a] bg-[#030712] px-[15px] py-[9px] text-right">
            <p className="font-mono text-[10px]/3 tracking-[0.25px] text-[#94a3b8]">
              DETECTION CONFIDENCE
            </p>
            <p className="font-mono text-base/5 font-bold text-[#06b6d4]">
              {data.p_detect_percent}%
            </p>
            <p className="font-mono text-[10px]/3 text-[#64748b]">
              (3/4)^{data.sample_size} = {pEscape}
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onRunSimulation}
            disabled={loading}
            className="group inline-flex min-h-11 cursor-pointer items-center rounded-xl text-[#030712] focus-visible:outline-[#06b6d4] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#06b6d4] to-[#38bdf8] px-4 py-2.5 text-xs/4 font-bold shadow-[0_0_20px_rgba(6,182,212,0.45)] transition group-hover:brightness-110">
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Scanning..." : "Re-Run Scan"}
            </span>
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}