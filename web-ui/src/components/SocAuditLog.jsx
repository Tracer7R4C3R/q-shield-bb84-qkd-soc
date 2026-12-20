import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal, ChevronDown, ChevronUp, Trash2 } from "lucide-react";

const LEVEL_STYLES = {
  OK: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  CRITICAL: "border-rose-400/50 bg-rose-500/20 text-rose-300",
  INFO: "border-cyan-400/40 bg-cyan-500/15 text-cyan-300",
  WARN: "border-amber-400/40 bg-amber-500/15 text-amber-300",
};

export default function SocAuditLog({ logs = [], onClear }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#050914]/95 shadow-[0_0_24px_rgba(2,6,23,0.8)]">
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-900/75 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex cursor-pointer items-center gap-2.5 text-left"
        >
          <Terminal className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-100">
            Live SOC Security Audit Console
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
            {logs.length} events
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={logs.length === 0}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>

      {/* Collapsible Log Feed */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="max-h-52 space-y-1.5 overflow-y-auto p-4 font-mono text-xs">
              {logs.length === 0 ? (
                <p className="text-slate-500">
                  No events logged yet. Execute a BB84 channel run to populate telemetry.
                </p>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-baseline gap-2 rounded-lg border border-slate-800/60 bg-slate-950/75 px-3 py-1.5"
                  >
                    <span className="text-[11px] text-slate-500">
                      [{entry.time}]
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                        LEVEL_STYLES[entry.level] || LEVEL_STYLES.INFO
                      }`}
                    >
                      {entry.level}
                    </span>
                    <span className="text-slate-200">{entry.message}</span>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}