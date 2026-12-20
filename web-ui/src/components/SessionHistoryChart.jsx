import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, ChevronDown, ChevronUp, Trash2, RotateCcw } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";

const HISTORY_Y_TICKS = [0, 11, 22, 34];

function HistoryTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#090f1f]/95 px-3.5 py-2.5 font-mono text-xs shadow-xl">
      <p className="mb-1 font-bold text-white">
        Run #{row.runNo} • {row.time}
      </p>
      <p className={row.isSecure ? "text-emerald-300" : "text-rose-400"}>
        QBER: {row.qber.toFixed(2)}% ({row.isSecure ? "ACCEPT" : "ABORT"})
      </p>
      <p className="text-slate-300">
        N={row.nQubits} • Eve {row.pEvePct}% • Seed {row.seed}
        {row.useNoise ? " • Noisy" : ""}
      </p>
      <p className="mt-1 text-[10px] text-cyan-400">
        Click any run pill below to replay
      </p>
    </div>
  );
}

export default function SessionHistoryChart({
  history = [],
  onRestoreRun,
  onClearHistory,
}) {
  const [expanded, setExpanded] = useState(true);

  if (history.length === 0) return null;

  const breachCount = history.filter((h) => !h.isSecure).length;
  const safeCount = history.length - breachCount;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex cursor-pointer items-center gap-2.5 text-left"
        >
          <TrendingUp className="h-4 w-4 text-cyan-400" />
          <span className="text-sm font-bold uppercase tracking-wider text-slate-100">
            Live Session QBER Timeline
          </span>
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
            {safeCount} Safe
          </span>
          <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
            {breachCount} Abort
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onClearHistory}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300"
        >
          <Trash2 className="h-3 w-3" />
          Reset Feed
        </button>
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
              <div className="h-[220px] w-full">
                <ResponsiveContainer>
                  <AreaChart
                    data={history}
                    margin={{ top: 14, right: 24, left: 6, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient id="sessionQberFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="4 4"
                      stroke="#1e293b"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="#94a3b8"
                      tick={{ fill: "#cbd5e1", fontSize: 11 }}
                      tickMargin={8}
                    />
                    <YAxis
                      unit="%"
                      domain={[0, 34]}
                      ticks={HISTORY_Y_TICKS}
                      stroke="#94a3b8"
                      tick={{ fill: "#cbd5e1", fontSize: 11 }}
                      width={46}
                    />
                    <Tooltip content={<HistoryTooltip />} />
                    <ReferenceLine
                      y={11}
                      stroke="#facc15"
                      strokeWidth={1.8}
                      strokeDasharray="5 4"
                      label={{
                        value: "11% Limit",
                        position: "insideTopRight",
                        fill: "#fde047",
                        fontSize: 11,
                        fontWeight: 700,
                        offset: 6,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="qber"
                      stroke="#22d3ee"
                      strokeWidth={2.5}
                      fill="url(#sessionQberFill)"
                      dot={(props) => {
                        const { cx, cy, payload } = props;
                        if (cx == null || cy == null) return null;
                        return (
                          <circle
                            key={payload.id}
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill={payload.isSecure ? "#10b981" : "#f43f5e"}
                            stroke="#030712"
                            strokeWidth={2}
                          />
                        );
                      }}
                      activeDot={{ r: 7, stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Clickable Recent Runs Strip */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3">
                <span className="mr-1 font-mono text-[10px] uppercase text-slate-500">
                  Replay Run:
                </span>
                {history.slice(-8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onRestoreRun?.(item)}
                    title={`Replay Run #${item.runNo} (N=${item.nQubits}, Eve ${item.pEvePct}%, Seed ${item.seed})`}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition hover:scale-105 ${
                      item.isSecure
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-300"
                        : "border-rose-500/45 bg-rose-500/15 text-rose-200 hover:border-rose-300"
                    }`}
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    #{item.runNo} ({item.qber.toFixed(1)}%)
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}