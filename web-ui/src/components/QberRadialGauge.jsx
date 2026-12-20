import { useEffect, useState } from "react";
import { motion, useSpring } from "framer-motion";
import { ShieldCheck, ShieldAlert, Radio, AlertTriangle } from "lucide-react";

const MAX_QBER = 35;
const THRESHOLD = 11;
const CX = 180;
const CY = 166;
const R = 118;
const ARC_LENGTH = Math.PI * R;

function polarPoint(value, radius = R) {
  const clamped = Math.max(0, Math.min(MAX_QBER, value));
  const rad = Math.PI * (1 - clamped / MAX_QBER);
  return {
    x: CX + radius * Math.cos(rad),
    y: CY - radius * Math.sin(rad),
  };
}

function semiArc(radius) {
  const start = polarPoint(0, radius);
  const end = polarPoint(MAX_QBER, radius);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

function SirenBeaconSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 overflow-visible" fill="none">
      {/* Flashing siren light rays */}
      <motion.g
        animate={{ opacity: [0.2, 1, 0.2], scale: [0.92, 1.12, 0.92] }}
        transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "12px 11px" }}
        stroke="#fda4af"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <line x1="12" y1="1.5" x2="12" y2="4.2" />
        <line x1="4.2" y1="4.8" x2="6.2" y2="6.8" />
        <line x1="19.8" y1="4.8" x2="17.8" y2="6.8" />
        <line x1="2" y1="11.5" x2="4.6" y2="11.5" />
        <line x1="19.4" y1="11.5" x2="22" y2="11.5" />
      </motion.g>
      {/* Glowing siren dome */}
      <motion.path
        d="M7.5 16.5V12a4.5 4.5 0 0 1 9 0v4.5"
        fill="rgba(244, 63, 94, 0.45)"
        stroke="#fb7185"
        strokeWidth="2"
        animate={{
          fill: [
            "rgba(244, 63, 94, 0.35)",
            "rgba(251, 113, 133, 0.9)",
            "rgba(244, 63, 94, 0.35)",
          ],
        }}
        transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Rotating inner reflection highlight */}
      <motion.line
        x1="10.2"
        y1="10.5"
        x2="10.2"
        y2="14.2"
        stroke="#fff1f2"
        strokeWidth="1.6"
        strokeLinecap="round"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 0.7, repeat: Infinity }}
      />
      {/* Siren base */}
      <rect x="5" y="16.5" width="14" height="3.2" rx="1.2" fill="#f43f5e" />
    </svg>
  );
}

const TICKS = Array.from({ length: 36 }, (_, i) => i);
const MAJOR_TICKS = new Set([0, 5, 11, 18, 25, 30, 35]);

export default function QberRadialGauge({ qber = 0, isSecure = true }) {
  const rawQber = Math.max(0, Number(qber) || 0);
  const clampedQber = Math.min(MAX_QBER, rawQber);
  const fillRatio = clampedQber / MAX_QBER;
  const dashOffset = ARC_LENGTH * (1 - fillRatio);
  const needleDeg = -90 + fillRatio * 180;
  const deltaFromLimit = rawQber - THRESHOLD;
  const isBreach = !isSecure;

  const springDeg = useSpring(needleDeg, { stiffness: 105, damping: 15 });
  const [displayDeg, setDisplayDeg] = useState(needleDeg);

  useEffect(() => {
    springDeg.set(needleDeg);
  }, [needleDeg, springDeg]);

  useEffect(() => {
    return springDeg.on("change", (latest) => {
      setDisplayDeg(latest);
    });
  }, [springDeg]);

  const p0 = polarPoint(0);
  const p11 = polarPoint(THRESHOLD);
  const p35 = polarPoint(MAX_QBER);
  const tick11Inner = polarPoint(THRESHOLD, R - 16);
  const tick11Outer = polarPoint(THRESHOLD, R + 16);
  const label11 = polarPoint(THRESHOLD, R + 30);

  const fullArcPath = `M ${p0.x} ${p0.y} A ${R} ${R} 0 0 1 ${p35.x} ${p35.y}`;
  const safeArcPath = `M ${p0.x} ${p0.y} A ${R} ${R} 0 0 1 ${p11.x} ${p11.y}`;
  const dangerArcPath = `M ${p11.x} ${p11.y} A ${R} ${R} 0 0 1 ${p35.x} ${p35.y}`;
  const domeClipPath = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY} Z`;

  const activeThresholdIndex =
    rawQber <= 0.5 ? 0 : rawQber <= 11 ? 1 : rawQber <= 18 ? 2 : 3;

  return (
    <motion.div
      animate={
        isBreach
          ? {
              boxShadow: [
                "0 0 28px rgba(244,63,94,0.16), inset 0 0 24px rgba(244,63,94,0.06)",
                "0 0 46px rgba(244,63,94,0.38), inset 0 0 38px rgba(244,63,94,0.14)",
                "0 0 28px rgba(244,63,94,0.16), inset 0 0 24px rgba(244,63,94,0.06)",
              ],
            }
          : {
              boxShadow: "0 0 32px rgba(6,182,212,0.1)",
            }
      }
      transition={
        isBreach
          ? { duration: 1.35, repeat: Infinity, ease: "easeInOut" }
          : { duration: 0.35 }
      }
      className={`relative overflow-hidden rounded-2xl border p-6 transition-colors duration-300 ${
        isSecure
          ? "border-cyan-500/25 bg-gradient-to-b from-slate-900/95 via-[#070d1f]/95 to-slate-950/95"
          : "border-rose-500/55 bg-gradient-to-b from-slate-900/95 via-[#1a0815]/95 to-slate-950/95"
      }`}
    >
      {/* Top Sweeping Emergency Siren Lightbar (Breach Only) */}
      {isBreach && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] overflow-hidden bg-rose-950/80">
          <motion.div
            animate={{ x: ["-100%", "220%"] }}
            transition={{ duration: 1.25, repeat: Infinity, ease: "easeInOut" }}
            className="h-full w-1/2 bg-gradient-to-r from-transparent via-rose-500 via-50% to-amber-300 shadow-[0_0_16px_rgba(244,63,94,0.95)]"
          />
        </div>
      )}

      {/* Ambient Corner Siren Glow */}
      <motion.div
        animate={
          isBreach
            ? { opacity: [0.45, 1, 0.45], scale: [0.95, 1.15, 0.95] }
            : { opacity: 1, scale: 1 }
        }
        transition={
          isBreach
            ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.3 }
        }
        className={`pointer-events-none absolute -left-24 -top-24 h-60 w-60 rounded-full blur-3xl ${
          isSecure ? "bg-cyan-500/10" : "bg-rose-600/25"
        }`}
      />
      <motion.div
        animate={
          isBreach
            ? { opacity: [0.35, 0.9, 0.35], scale: [1.05, 0.92, 1.05] }
            : { opacity: 1, scale: 1 }
        }
        transition={
          isBreach
            ? { duration: 1.1, repeat: Infinity, ease: "easeInOut", delay: 0.55 }
            : { duration: 0.3 }
        }
        className={`pointer-events-none absolute -bottom-24 right-0 h-60 w-60 rounded-full blur-3xl ${
          isSecure ? "bg-emerald-500/10" : "bg-fuchsia-600/20"
        }`}
      />

      {/* Header */}
      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {/* Top-Left Icon / Popping Siren Beacon */}
          <div className="relative flex h-11 w-11 items-center justify-center">
            {isBreach && (
              <>
                <motion.span
                  animate={{ scale: [1, 1.85], opacity: [0.75, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-rose-500/80"
                />
                <motion.span
                  animate={{ scale: [1, 2.1], opacity: [0.55, 0] }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    ease: "easeOut",
                    delay: 0.5,
                  }}
                  className="pointer-events-none absolute inset-0 rounded-xl border border-amber-400/70"
                />
              </>
            )}

            <motion.div
              key={isBreach ? "siren-on" : "siren-off"}
              initial={isBreach ? { scale: 0.65, rotate: -10 } : false}
              animate={
                isBreach
                  ? {
                      scale: [1, 1.1, 1],
                      rotate: [0, -4, 4, 0],
                    }
                  : { scale: 1, rotate: 0 }
              }
              transition={
                isBreach
                  ? {
                      scale: { duration: 0.85, repeat: Infinity, ease: "easeInOut" },
                      rotate: { duration: 0.85, repeat: Infinity, ease: "easeInOut" },
                    }
                  : { duration: 0.25 }
              }
              className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border ${
                isSecure
                  ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.25)]"
                  : "border-rose-400/80 bg-gradient-to-br from-rose-600/35 to-amber-500/20 text-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.65)]"
              }`}
            >
              {isSecure ? <Radio className="h-5 w-5" /> : <SirenBeaconSvg />}
            </motion.div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold uppercase tracking-wider text-white">
                Real-Time QBER Intrusion Radar
              </h3>
              {isBreach && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: [1, 0.45, 1] }}
                  transition={{
                    scale: { type: "spring", stiffness: 420, damping: 18 },
                    opacity: { duration: 0.8, repeat: Infinity },
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-400/70 bg-rose-500/25 px-2 py-0.5 font-mono text-[10px] font-black tracking-widest text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.5)]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-300" />
                  SIREN ACTIVE
                </motion.span>
              )}
            </div>
            <p className="font-mono text-xs text-slate-400">
              Shor–Preskill Quantum Security Boundary at{" "}
              <span className="font-bold text-amber-300">11.00%</span>
            </p>
          </div>
        </div>

        <motion.span
          animate={
            isBreach
              ? {
                  scale: [1, 1.05, 1],
                  boxShadow: [
                    "0 0 14px rgba(244,63,94,0.3)",
                    "0 0 28px rgba(244,63,94,0.75)",
                    "0 0 14px rgba(244,63,94,0.3)",
                  ],
                }
              : { scale: 1 }
          }
          transition={
            isBreach ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : {}
          }
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs font-extrabold tracking-wider ${
            isSecure
              ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)]"
              : "border-rose-400/80 bg-rose-500/25 text-rose-100"
          }`}
        >
          {isSecure ? (
            <>
              <ShieldCheck className="h-4 w-4" /> SAFE ZONE
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4 animate-pulse" /> BREACH DETECTED
            </>
          )}
        </motion.span>
      </div>

      {/* Main Radar + Reference Grid */}
      <div className="relative grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        {/* Left: Futuristic Cockpit Gauge */}
        <div className="flex flex-col items-center md:col-span-7">
          <svg
            viewBox="0 0 360 198"
            className="w-full max-w-[390px] overflow-visible"
            role="img"
            aria-label={`Measured QBER ${rawQber.toFixed(2)} percent`}
          >
            <defs>
              <clipPath id="radarDomeClip">
                <path d={domeClipPath} />
              </clipPath>
              <linearGradient id="qberSafeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="55%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
              <linearGradient id="qberBreachGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="48%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#d946ef" />
              </linearGradient>
              <radialGradient id="radarAuraSafe" cx="50%" cy="88%" r="60%">
                <stop offset="0%" stopColor="rgba(34,211,238,0.22)" />
                <stop offset="70%" stopColor="rgba(16,185,129,0.05)" />
                <stop offset="100%" stopColor="rgba(3,7,18,0)" />
              </radialGradient>
              <radialGradient id="radarAuraBreach" cx="50%" cy="88%" r="60%">
                <stop offset="0%" stopColor="rgba(244,63,94,0.34)" />
                <stop offset="68%" stopColor="rgba(217,70,239,0.09)" />
                <stop offset="100%" stopColor="rgba(3,7,18,0)" />
              </radialGradient>
              <linearGradient id="needleGradSafe" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#0891b2" />
                <stop offset="100%" stopColor="#a5f3fc" />
              </linearGradient>
              <linearGradient id="needleGradBreach" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#fecdd3" />
              </linearGradient>
              <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ambient Dome Glow */}
            <motion.path
              d={domeClipPath}
              fill={isSecure ? "url(#radarAuraSafe)" : "url(#radarAuraBreach)"}
              animate={isBreach ? { opacity: [0.65, 1, 0.65] } : { opacity: 1 }}
              transition={
                isBreach ? { duration: 0.95, repeat: Infinity, ease: "easeInOut" } : {}
              }
            />

            {/* Clipped Expanding Siren Shockwave Ripples Inside Radar Dome (Breach Only) */}
            {isBreach && (
              <g clipPath="url(#radarDomeClip)">
                <motion.circle
                  cx={CX}
                  cy={CY}
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="2.4"
                  initial={{ r: 16, opacity: 0.85 }}
                  animate={{ r: [16, R - 4], opacity: [0.85, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                />
                <motion.circle
                  cx={CX}
                  cy={CY}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.6"
                  initial={{ r: 16, opacity: 0.7 }}
                  animate={{ r: [16, R - 4], opacity: [0.7, 0] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    ease: "easeOut",
                    delay: 0.65,
                  }}
                />
              </g>
            )}

            {/* Concentric Radar Range Rings */}
            <path
              d={semiArc(R * 0.74)}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
              strokeDasharray="4 5"
            />
            <path
              d={semiArc(R * 0.46)}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            {/* Subtle Crosshair Spokes */}
            {[8.75, 17.5, 26.25].map((val) => {
              const pt = polarPoint(val, R - 14);
              return (
                <line
                  key={val}
                  x1={CX}
                  y1={CY}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="rgba(148, 163, 184, 0.1)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              );
            })}

            {/* Baseline Horizon */}
            <line
              x1={CX - R - 12}
              y1={CY}
              x2={CX + R + 12}
              y2={CY}
              stroke="rgba(148, 163, 184, 0.18)"
              strokeWidth="1"
            />

            {/* Outer Track Housing */}
            <path
              d={fullArcPath}
              fill="none"
              stroke="#090f1f"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d={fullArcPath}
              fill="none"
              stroke="#1e293b"
              strokeWidth="15"
              strokeLinecap="round"
            />

            {/* Safe & Breach Zone Underlays */}
            <path
              d={safeArcPath}
              fill="none"
              stroke="rgba(16, 185, 129, 0.16)"
              strokeWidth="15"
              strokeLinecap="butt"
            />
            <path
              d={dangerArcPath}
              fill="none"
              stroke="rgba(244, 63, 94, 0.22)"
              strokeWidth="15"
              strokeLinecap="butt"
            />

            {/* Precision Degree Ticks */}
            {TICKS.map((v) => {
              const isMajor = MAJOR_TICKS.has(v);
              const inner = polarPoint(v, R - (isMajor ? 14 : 11));
              const outer = polarPoint(v, R - 7);
              const isDangerTick = v > THRESHOLD;
              return (
                <line
                  key={v}
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={
                    v === THRESHOLD
                      ? "#fcd34d"
                      : isDangerTick
                      ? "rgba(251, 113, 133, 0.55)"
                      : "rgba(103, 232, 249, 0.5)"
                  }
                  strokeWidth={isMajor ? "2" : "1"}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Live Active Progress Arc */}
            <motion.path
              d={fullArcPath}
              fill="none"
              stroke={isSecure ? "url(#qberSafeGrad)" : "url(#qberBreachGrad)"}
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={ARC_LENGTH}
              initial={false}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ type: "spring", stiffness: 105, damping: 17 }}
              filter="url(#neonGlow)"
            />

            {/* 11% Shor-Preskill Security Cutoff Marker */}
            <line
              x1={tick11Inner.x}
              y1={tick11Inner.y}
              x2={tick11Outer.x}
              y2={tick11Outer.y}
              stroke="#fde047"
              strokeWidth="3.2"
              strokeLinecap="round"
              filter="url(#neonGlow)"
            />
            <text
              x={label11.x - 14}
              y={label11.y}
              fill="#fde047"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="800"
              textAnchor="middle"
            >
              11% LIMIT
            </text>

            {/* Scale Labels */}
            <text
              x={CX - R}
              y={CY + 20}
              fill="#94a3b8"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="700"
              textAnchor="middle"
            >
              0%
            </text>
            <text
              x={CX}
              y={CY - R - 16}
              fill="#94a3b8"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="700"
              textAnchor="middle"
            >
              17.5%
            </text>
            <text
              x={CX + R}
              y={CY + 20}
              fill="#94a3b8"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="700"
              textAnchor="middle"
            >
              35%+
            </text>

            {/* Tapered Laser Needle + Radar Sweep Cone */}
            <g transform={`rotate(${displayDeg.toFixed(2)} ${CX} ${CY})`}>
              <motion.polygon
                points={`${CX},${CY} ${CX - 18},${CY - 96} ${CX + 18},${CY - 96}`}
                fill={
                  isSecure
                    ? "rgba(34, 211, 238, 0.12)"
                    : "rgba(244, 63, 94, 0.22)"
                }
                animate={isBreach ? { opacity: [0.55, 1, 0.55] } : { opacity: 1 }}
                transition={
                  isBreach ? { duration: 0.75, repeat: Infinity } : {}
                }
              />
              <polygon
                points={`${CX - 3.5},${CY} ${CX + 3.5},${CY} ${CX},${CY - 96}`}
                fill={isSecure ? "url(#needleGradSafe)" : "url(#needleGradBreach)"}
                filter="url(#neonGlow)"
              />
              <motion.circle
                cx={CX}
                cy={CY - 96}
                r={isBreach ? 4.8 : 4.2}
                fill={isSecure ? "#ecfeff" : "#fff1f2"}
                stroke={isSecure ? "#22d3ee" : "#fb7185"}
                strokeWidth="2"
                animate={isBreach ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }}
                transition={
                  isBreach ? { duration: 0.6, repeat: Infinity } : {}
                }
              />
            </g>

            {/* Reactor Pivot Hub */}
            <motion.circle
              cx={CX}
              cy={CY}
              r="15"
              fill={isSecure ? "rgba(34,211,238,0.12)" : "rgba(244,63,94,0.28)"}
              animate={isBreach ? { r: [14, 20, 14], opacity: [0.5, 1, 0.5] } : { r: 15 }}
              transition={
                isBreach ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : {}
              }
            />
            <circle
              cx={CX}
              cy={CY}
              r="10"
              fill="#030712"
              stroke={isSecure ? "#22d3ee" : "#f43f5e"}
              strokeWidth="3"
              filter="url(#neonGlow)"
            />
            <circle
              cx={CX}
              cy={CY}
              r="3.5"
              fill={isSecure ? "#a5f3fc" : "#fda4af"}
            />
          </svg>

          {/* Upgraded Digital Cyber-HUD Readout with Siren Pop */}
          <motion.div
            key={isBreach ? "hud-breach" : "hud-safe"}
            initial={isBreach ? { scale: 0.9, y: 6 } : false}
            animate={
              isBreach
                ? {
                    scale: 1,
                    y: 0,
                    boxShadow: [
                      "0 0 22px rgba(244,63,94,0.25)",
                      "0 0 38px rgba(244,63,94,0.58)",
                      "0 0 22px rgba(244,63,94,0.25)",
                    ],
                  }
                : { scale: 1, y: 0 }
            }
            transition={
              isBreach
                ? {
                    scale: { type: "spring", stiffness: 360, damping: 18 },
                    boxShadow: { duration: 1.0, repeat: Infinity, ease: "easeInOut" },
                  }
                : { duration: 0.25 }
            }
            className={`mt-2 flex w-full max-w-[276px] flex-col items-center rounded-2xl border bg-[#050914]/95 px-6 py-3.5 text-center backdrop-blur-md ${
              isSecure
                ? "border-cyan-400/40 shadow-[0_0_24px_rgba(6,182,212,0.18)]"
                : "border-rose-500/75"
            }`}
          >
            <div className="flex items-baseline gap-1">
              <span
                className={`font-mono text-3xl font-black tracking-tight ${
                  isSecure
                    ? "bg-gradient-to-r from-emerald-300 via-cyan-300 to-sky-300 bg-clip-text text-transparent"
                    : "bg-gradient-to-r from-amber-300 via-rose-400 to-fuchsia-400 bg-clip-text text-transparent"
                }`}
              >
                {rawQber.toFixed(2)}%
              </span>
            </div>
            <span className="mt-0.5 font-mono text-[10px] font-bold tracking-[0.2em] text-slate-400">
              MEASURED QBER
            </span>
            <motion.div
              animate={isBreach ? { scale: [1, 1.04, 1] } : { scale: 1 }}
              transition={
                isBreach ? { duration: 0.85, repeat: Infinity, ease: "easeInOut" } : {}
              }
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                isSecure
                  ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-400/70 bg-rose-500/20 text-rose-100"
              }`}
            >
              {isSecure ? (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  {Math.abs(deltaFromLimit).toFixed(2)}% BELOW ABORT LIMIT
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3 animate-pulse text-amber-300" />+
                  {deltaFromLimit.toFixed(2)}% ABOVE ABORT LIMIT
                </>
              )}
            </motion.div>
          </motion.div>
        </div>

        {/* Right: Benchmark Threshold Cards */}
        <div className="space-y-2.5 md:col-span-5">
          {[
            {
              label: "Ideal Noiseless Channel",
              value: "0.00%",
              sub: "Zero basis disturbance",
              dot: "bg-emerald-400",
              activeBorder: "border-emerald-400/50 bg-emerald-500/10",
            },
            {
              label: "Shor–Preskill Abort Limit",
              value: "11.00%",
              sub: "Max tolerable QBER",
              dot: "bg-amber-300",
              activeBorder: "border-amber-400/50 bg-amber-500/10",
            },
            {
              label: "Partial Eve (50%) Theory",
              value: "12.50%",
              sub: "Intercept-resend breach",
              dot: "bg-orange-400",
              activeBorder: "border-orange-400/50 bg-orange-500/10",
            },
            {
              label: "Full Eve (100%) Theory",
              value: "25.00%",
              sub: "Total channel compromise",
              dot: "bg-rose-500",
              activeBorder: "border-rose-400/60 bg-rose-500/15",
            },
          ].map((row, idx) => {
            const isHighlighted = idx === activeThresholdIndex;
            return (
              <div
                key={row.label}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs transition ${
                  isHighlighted
                    ? row.activeBorder
                    : "border-slate-800/90 bg-slate-950/75 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.dot} ${
                      isHighlighted ? "animate-pulse ring-4 ring-white/10" : ""
                    }`}
                  />
                  <div>
                    <p className="font-bold text-slate-100">{row.label}</p>
                    <p className="font-mono text-[10px] text-slate-400">{row.sub}</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-extrabold text-white">
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}