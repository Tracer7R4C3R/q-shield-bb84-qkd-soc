import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Radio, Sliders, ShieldCheck, ShieldAlert } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";

const FIBER_PROFILES = [
  {
    label: "Metro Fiber (SMF-28)",
    alpha: 0.2,
    eta: 20,
    darkExp: 5, // 10^-5
    misalignDeg: 4,
    distanceKm: 45,
  },
  {
    label: "Ultra-Low-Loss Long Haul",
    alpha: 0.16,
    eta: 65,
    darkExp: 6, // 10^-6
    misalignDeg: 2.5,
    distanceKm: 110,
  },
  {
    label: "Legacy Urban Cable",
    alpha: 0.28,
    eta: 15,
    darkExp: 4.3, // ~5e-5
    misalignDeg: 6.5,
    distanceKm: 55,
  },
  {
    label: "Harsh Field Link",
    alpha: 0.32,
    eta: 12,
    darkExp: 4, // 10^-4
    misalignDeg: 9,
    distanceKm: 65,
  },
];

function binaryEntropy(p) {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function evaluateFiberLink(distKm, alphaDbKm, etaPct, darkExp, misalignDeg) {
  const repRateHz = 1e7; // 10 MHz photon source
  const eta = etaPct / 100;
  const pDark = Math.pow(10, -darkExp);
  const rad = (misalignDeg * Math.PI) / 180;
  const eOpt = Math.pow(Math.sin(rad), 2);

  const lossDb = alphaDbKm * distKm;
  const transmittance = Math.pow(10, -lossDb / 10);
  const pSignal = eta * transmittance;
  const totalYield = pSignal + 2 * pDark;
  const qber = totalYield > 0 ? (eOpt * pSignal + pDark) / totalYield : 0.5;
  const qberPct = Math.min(50, qber * 100);

  const secretFraction = Math.max(0, 1 - 2 * binaryEntropy(qber));
  const secretKeyRateKbps = (0.5 * repRateHz * totalYield * secretFraction) / 1000;

  return {
    distance: distKm,
    lossDb: Number(lossDb.toFixed(1)),
    qberPct: Number(qberPct.toFixed(2)),
    secretRateKbps: Number(secretKeyRateKbps.toFixed(2)),
    secretFractionPct: Number((secretFraction * 100).toFixed(1)),
    isSecure: qberPct < 11.0 && secretKeyRateKbps > 0,
  };
}

function FiberTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#090f1f]/95 px-3.5 py-2.5 font-mono text-xs shadow-xl">
      <p className="mb-1.5 font-bold text-white">
        Fiber Distance: {label} km ({row.lossDb} dB loss)
      </p>
      <p className="text-cyan-300">
        Secret Key Rate: {row.secretRateKbps.toFixed(2)} kbps
      </p>
      <p className={row.qberPct < 11 ? "text-emerald-400" : "text-rose-400"}>
        Projected QBER: {row.qberPct.toFixed(2)}%{" "}
        {row.qberPct < 11 ? "(SAFE)" : "(ABORT > 11%)"}
      </p>
    </div>
  );
}

export default function QuantumPhysicsLab() {
  const [activeProfile, setActiveProfile] = useState("Metro Fiber (SMF-28)");
  const [distanceKm, setDistanceKm] = useState(45);
  const [alpha, setAlpha] = useState(0.2);
  const [eta, setEta] = useState(20);
  const [darkExp, setDarkExp] = useState(5);
  const [misalignDeg, setMisalignDeg] = useState(4);

  const { curveData, currentMetrics, maxReachKm } = useMemo(() => {
    const points = [];
    let reach = 0;
    for (let d = 0; d <= 150; d += 5) {
      const m = evaluateFiberLink(d, alpha, eta, darkExp, misalignDeg);
      points.push(m);
      if (m.isSecure) reach = d;
    }
    const curr = evaluateFiberLink(distanceKm, alpha, eta, darkExp, misalignDeg);
    return { curveData: points, currentMetrics: curr, maxReachKm: reach };
  }, [distanceKm, alpha, eta, darkExp, misalignDeg]);

  function selectProfile(p) {
    setActiveProfile(p.label);
    setAlpha(p.alpha);
    setEta(p.eta);
    setDarkExp(p.darkExp);
    setMisalignDeg(p.misalignDeg);
    setDistanceKm(p.distanceKm);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6"
    >
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
              Real-World Optical Fiber &amp; Secret Key Rate Lab (0–150 km)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Models fiber attenuation, detector efficiency, dark counts, and polarization drift against the Shor–Preskill 11% boundary
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold ${
            currentMetrics.isSecure
              ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
              : "border-rose-400/50 bg-rose-500/20 text-rose-200"
          }`}
        >
          {currentMetrics.isSecure ? (
            <>
              <ShieldCheck className="h-3.5 w-3.5" /> LINK VIABLE AT {distanceKm} km
            </>
          ) : (
            <>
              <ShieldAlert className="h-3.5 w-3.5 animate-pulse" /> LINK COLLAPSED AT{" "}
              {distanceKm} km
            </>
          )}
        </span>
      </div>

      {/* Quick Optical Profiles */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-[11px] uppercase text-slate-400">
          Fiber Profiles:
        </span>
        {FIBER_PROFILES.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => selectProfile(p)}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              activeProfile === p.label
                ? "border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.3)]"
                : "border-slate-700 bg-slate-950 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Controls + Live KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Sliders */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:grid-cols-2 lg:col-span-7">
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                Target Fiber Distance
              </span>
              <span className="font-mono font-bold text-cyan-300">
                {distanceKm} km ({currentMetrics.lossDb} dB loss)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={150}
              step={5}
              value={distanceKm}
              onChange={(e) => {
                setActiveProfile("");
                setDistanceKm(Number(e.target.value));
              }}
              className="neon-slider neon-cyan w-full"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Attenuation (α)</span>
              <span className="font-mono font-bold text-violet-300">
                {alpha.toFixed(2)} dB/km
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.35}
              step={0.01}
              value={alpha}
              onChange={(e) => {
                setActiveProfile("");
                setAlpha(Number(e.target.value));
              }}
              className="neon-slider neon-violet w-full"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Detector Efficiency (η)</span>
              <span className="font-mono font-bold text-emerald-300">{eta}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              step={5}
              value={eta}
              onChange={(e) => {
                setActiveProfile("");
                setEta(Number(e.target.value));
              }}
              className="neon-slider neon-cyan w-full"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Basis Misalignment</span>
              <span className="font-mono font-bold text-amber-300">
                {misalignDeg.toFixed(1)}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={misalignDeg}
              onChange={(e) => {
                setActiveProfile("");
                setMisalignDeg(Number(e.target.value));
              }}
              className="neon-slider neon-amber w-full"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Dark Count Rate</span>
              <span className="font-mono font-bold text-rose-300">
                {Math.pow(10, -darkExp).toExponential(1)} /pulse
              </span>
            </div>
            <input
              type="range"
              min={3.5}
              max={6.5}
              step={0.1}
              value={darkExp}
              onChange={(e) => {
                setActiveProfile("");
                setDarkExp(Number(e.target.value));
              }}
              className="neon-slider neon-rose w-full"
            />
          </div>
        </div>

        {/* Live Telecom KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
            <span className="font-mono text-[10px] uppercase text-slate-400">
              Secret Key Rate
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-cyan-300">
              {currentMetrics.secretRateKbps.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-slate-400">kbps</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-500">10 MHz laser source</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
            <span className="font-mono text-[10px] uppercase text-slate-400">
              Link QBER @ {distanceKm} km
            </span>
            <p
              className={`mt-1 font-mono text-2xl font-extrabold ${
                currentMetrics.qberPct < 11 ? "text-emerald-300" : "text-rose-400"
              }`}
            >
              {currentMetrics.qberPct.toFixed(2)}%
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Limit: 11.00%</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
            <span className="font-mono text-[10px] uppercase text-slate-400">
              Max Secure Reach
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-violet-300">
              {maxReachKm}
              <span className="ml-1 text-xs font-normal text-slate-400">km</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Before QBER &gt; 11%</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
            <span className="font-mono text-[10px] uppercase text-slate-400">
              Shor–Preskill Yield
            </span>
            <p className="mt-1 font-mono text-2xl font-extrabold text-amber-300">
              {currentMetrics.secretFractionPct}%
            </p>
            <p className="mt-1 text-[11px] text-slate-500">1 − 2·h₂(QBER)</p>
          </div>
        </div>
      </div>

      {/* Spacious Dual-Axis Fiber Curve */}
      <div className="h-[350px] w-full">
        <ResponsiveContainer>
          <ComposedChart
            data={curveData}
            margin={{ top: 20, right: 30, left: 12, bottom: 26 }}
          >
            <CartesianGrid strokeDasharray="4 4" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="distance"
              unit=" km"
              stroke="#94a3b8"
              tick={{ fill: "#cbd5e1", fontSize: 12 }}
              tickMargin={10}
              label={{
                value: "Optical Fiber Length (km)",
                position: "insideBottom",
                offset: -16,
                fill: "#94a3b8",
                fontSize: 12,
              }}
            />
            <YAxis
              yAxisId="qber"
              unit="%"
              domain={[0, 32]}
              ticks={[0, 5, 11, 18, 25, 32]}
              stroke="#fb7185"
              tick={{ fill: "#fda4af", fontSize: 12 }}
              tickMargin={8}
              width={48}
            />
            <YAxis
              yAxisId="rate"
              orientation="right"
              stroke="#22d3ee"
              tick={{ fill: "#67e8f9", fontSize: 12 }}
              tickMargin={8}
              width={56}
              tickFormatter={(v) => `${Math.round(v)}k`}
            />
            <Tooltip content={<FiberTooltip />} />
            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ paddingBottom: "14px", fontSize: "12px" }}
            />

            <ReferenceLine
              yAxisId="qber"
              y={11}
              stroke="#facc15"
              strokeWidth={2}
              strokeDasharray="6 4"
              label={{
                value: "11% QBER Abort",
                position: "insideTopLeft",
                fill: "#fde047",
                fontSize: 11,
                fontWeight: 700,
                offset: 6,
              }}
            />
            <ReferenceLine
              yAxisId="qber"
              x={distanceKm}
              stroke="#a78bfa"
              strokeDasharray="3 3"
              strokeWidth={1.5}
            />

            <Area
              yAxisId="rate"
              type="monotone"
              dataKey="secretRateKbps"
              name="Secret Key Rate (kbps)"
              stroke="#22d3ee"
              strokeWidth={2.5}
              fill="rgba(34, 211, 238, 0.16)"
            />
            <Line
              yAxisId="qber"
              type="monotone"
              dataKey="qberPct"
              name="Channel QBER (%)"
              stroke="#fb7185"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: "#fb7185", stroke: "#ffffff" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
}