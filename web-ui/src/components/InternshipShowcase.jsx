import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  GraduationCap,
  Hash,
  Building2,
  User,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  Radio,
  Sparkles,
  FileText,
  ChevronRight,
  Palette,
  Activity,
  KeyRound,
  BarChart3,
  FlaskConical,
  ChevronsDown,
} from "lucide-react";

const THEME_STORAGE_KEY = "qshield_showcase_theme_v1";

const COVER_THEMES = {
  cyan: {
    id: "cyan",
    name: "Cyber Cyan",
    swatch: "from-cyan-400 to-violet-500",
    glowA: "bg-cyan-500/14",
    glowB: "bg-violet-500/14",
    ringA: "border-cyan-500/14",
    ringB: "border-violet-500/15",
    badgeBorder: "border-cyan-400/45",
    badgeGrad: "from-cyan-400 via-sky-400 to-violet-500",
    eyebrowBorder:
      "border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 via-sky-500/15 to-violet-500/20",
    eyebrowText: "text-cyan-200",
    titleGrad: "from-cyan-400 via-sky-300 to-violet-400",
    cardBorder: "border-cyan-500/30",
    moduleHover: "hover:border-cyan-400/55",
    ctaGrad:
      "from-cyan-400 via-sky-400 to-violet-500 shadow-[0_0_34px_rgba(6,182,212,0.42)]",
    accentText: "text-cyan-300",
  },
  gold: {
    id: "gold",
    name: "Quantum Gold",
    swatch: "from-amber-300 to-indigo-400",
    glowA: "bg-amber-500/14",
    glowB: "bg-indigo-500/16",
    ringA: "border-amber-400/14",
    ringB: "border-indigo-400/16",
    badgeBorder: "border-amber-400/45",
    badgeGrad: "from-amber-300 via-yellow-400 to-indigo-400",
    eyebrowBorder:
      "border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-yellow-500/12 to-indigo-500/20",
    eyebrowText: "text-amber-200",
    titleGrad: "from-amber-300 via-yellow-200 to-indigo-300",
    cardBorder: "border-amber-400/30",
    moduleHover: "hover:border-amber-400/55",
    ctaGrad:
      "from-amber-300 via-amber-400 to-indigo-400 shadow-[0_0_34px_rgba(251,191,36,0.35)]",
    accentText: "text-amber-300",
  },
  emerald: {
    id: "emerald",
    name: "Matrix Emerald",
    swatch: "from-emerald-400 to-teal-400",
    glowA: "bg-emerald-500/14",
    glowB: "bg-teal-500/14",
    ringA: "border-emerald-400/14",
    ringB: "border-teal-400/15",
    badgeBorder: "border-emerald-400/45",
    badgeGrad: "from-emerald-400 via-teal-400 to-cyan-400",
    eyebrowBorder:
      "border-emerald-400/50 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20",
    eyebrowText: "text-emerald-200",
    titleGrad: "from-emerald-400 via-teal-300 to-cyan-300",
    cardBorder: "border-emerald-400/30",
    moduleHover: "hover:border-emerald-400/55",
    ctaGrad:
      "from-emerald-400 via-teal-400 to-cyan-400 shadow-[0_0_34px_rgba(16,185,129,0.4)]",
    accentText: "text-emerald-300",
  },
  crimson: {
    id: "crimson",
    name: "Breach Crimson",
    swatch: "from-rose-500 to-fuchsia-600",
    glowA: "bg-rose-500/14",
    glowB: "bg-fuchsia-500/14",
    ringA: "border-rose-400/14",
    ringB: "border-fuchsia-400/15",
    badgeBorder: "border-rose-400/45",
    badgeGrad: "from-rose-400 via-pink-400 to-fuchsia-500",
    eyebrowBorder:
      "border-rose-400/50 bg-gradient-to-r from-rose-500/20 via-pink-500/15 to-fuchsia-500/20",
    eyebrowText: "text-rose-200",
    titleGrad: "from-rose-400 via-pink-300 to-fuchsia-400",
    cardBorder: "border-rose-400/30",
    moduleHover: "hover:border-rose-400/55",
    ctaGrad:
      "from-rose-400 via-pink-400 to-fuchsia-500 shadow-[0_0_34px_rgba(244,63,94,0.4)]",
    accentText: "text-rose-300",
  },
  violet: {
    id: "violet",
    name: "Ultraviolet",
    swatch: "from-violet-400 to-fuchsia-500",
    glowA: "bg-violet-500/16",
    glowB: "bg-fuchsia-500/14",
    ringA: "border-violet-400/15",
    ringB: "border-fuchsia-400/15",
    badgeBorder: "border-violet-400/45",
    badgeGrad: "from-violet-400 via-purple-400 to-fuchsia-500",
    eyebrowBorder:
      "border-violet-400/50 bg-gradient-to-r from-violet-500/20 via-purple-500/15 to-fuchsia-500/20",
    eyebrowText: "text-violet-200",
    titleGrad: "from-violet-400 via-purple-300 to-fuchsia-400",
    cardBorder: "border-violet-400/30",
    moduleHover: "hover:border-violet-400/55",
    ctaGrad:
      "from-violet-400 via-purple-400 to-fuchsia-400 shadow-[0_0_34px_rgba(139,92,246,0.42)]",
    accentText: "text-violet-300",
  },
  cobalt: {
    id: "cobalt",
    name: "Cobalt Ice",
    swatch: "from-blue-400 to-indigo-600",
    glowA: "bg-blue-500/15",
    glowB: "bg-indigo-500/15",
    ringA: "border-blue-400/14",
    ringB: "border-indigo-400/15",
    badgeBorder: "border-blue-400/45",
    badgeGrad: "from-blue-400 via-sky-400 to-indigo-500",
    eyebrowBorder:
      "border-blue-400/50 bg-gradient-to-r from-blue-500/20 via-sky-500/15 to-indigo-500/20",
    eyebrowText: "text-blue-200",
    titleGrad: "from-blue-400 via-sky-300 to-indigo-400",
    cardBorder: "border-blue-400/30",
    moduleHover: "hover:border-blue-400/55",
    ctaGrad:
      "from-blue-400 via-sky-400 to-indigo-500 shadow-[0_0_34px_rgba(59,130,246,0.42)]",
    accentText: "text-blue-300",
  },
};

const IDENTITY_ITEMS = [
  {
    label: "Intern Name",
    value: "Kotla Sai Siddhardha",
    icon: User,
    accent: "text-cyan-300 border-cyan-400/35 bg-cyan-500/10",
  },
  {
    label: "Enrollment No.",
    value: "A86605223037",
    icon: Hash,
    accent: "text-violet-300 border-violet-400/35 bg-violet-500/10",
  },
  {
    label: "Branch",
    value: "B.Tech CSE",
    icon: GraduationCap,
    accent: "text-emerald-300 border-emerald-400/35 bg-emerald-500/10",
  },
  {
    label: "University",
    value: "Amity University Bengaluru",
    icon: Building2,
    accent: "text-amber-300 border-amber-400/35 bg-amber-500/10",
  },
];

const QUICK_MODULES = [
  {
    id: "command",
    title: "BB84 Channel",
    detail: "Live Basis Sifting, Radial QBER Radar, Fiber Stream & Bloch Sphere",
    tag: "MODULE 01",
    icon: Activity,
  },
  {
    id: "vault",
    title: "OTP Vault",
    detail: "One-Time Pad XOR, Cascade Reconciliation & Eve Wiretap Proof",
    tag: "MODULE 02",
    icon: KeyRound,
  },
  {
    id: "analytics",
    title: "Monte Carlo",
    detail: "Monte Carlo ±1σ Sweeps, Detection Probability & 20-Trial Benchmarks",
    tag: "MODULE 03",
    icon: BarChart3,
  },
  {
    id: "lab",
    title: "Verification",
    detail: "6-Test Compliance Suite, 2D Stress Matrix & 150 km Optical Link",
    tag: "MODULE 04",
    icon: FlaskConical,
  },
];

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && COVER_THEMES[saved]) return saved;
  } catch {
    // Ignore storage read errors
  }
  return "cyan";
}

export default function InternshipShowcase({
  simData,
  apiError,
  themeId: controlledThemeId,
  onChangeTheme,
  onEnterDashboard,
  onExportReport,
}) {
  const [localThemeId, setLocalThemeId] = useState(getInitialTheme);
  const wheelLockRef = useRef(false);

  const activeThemeId = controlledThemeId || localThemeId;
  const theme = COVER_THEMES[activeThemeId] || COVER_THEMES.cyan;

  const isSecure = simData?.is_secure ?? true;
  const qberText = simData ? `${Number(simData.qber_percent ?? 0).toFixed(2)}%` : "0.00%";
  const keyLenText = simData ? `${simData.final_key_length ?? 0} bits` : "209 bits";

  function handleChangeTheme(id) {
    setLocalThemeId(id);
    onChangeTheme?.(id);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // Ignore storage write errors
    }
  }

  // Effortless Keyboard Launch (Enter / Space / Right Arrow) & Bottom Scroll-Wheel Launch
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        onEnterDashboard("command");
      }
    };

    const onWheel = (e) => {
      if (wheelLockRef.current) return;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 16;
      if (atBottom && e.deltaY > 55) {
        wheelLockRef.current = true;
        onEnterDashboard("command");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, [onEnterDashboard]);

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-transparent text-slate-100 select-none">
      {/* Ambient Animated Quantum Orbital Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
          className={`absolute top-1/2 left-1/2 h-[660px] w-[660px] -translate-x-1/2 -translate-y-1/2 rounded-full border ${theme.ringA}`}
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
          className={`absolute top-1/2 left-1/2 h-[450px] w-[450px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed ${theme.ringB}`}
        />
        <div
          className={`absolute -top-28 left-1/4 h-80 w-80 rounded-full blur-[115px] transition-colors duration-500 ${theme.glowA}`}
        />
        <div
          className={`absolute right-1/4 -bottom-28 h-80 w-80 rounded-full blur-[115px] transition-colors duration-500 ${theme.glowB}`}
        />
      </div>

      {/* Top Bar: 1M1B Badge (Left) + Synced 6-Theme Switcher & Launch Actions (Right) */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 pt-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.38 }}
          className={`flex items-center gap-3 rounded-2xl border bg-[#081024]/90 px-4 py-2.5 shadow-[0_0_26px_rgba(6,182,212,0.16)] backdrop-blur-md transition-colors duration-300 ${theme.badgeBorder}`}
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br font-mono text-sm font-black tracking-tight text-slate-950 ${theme.badgeGrad}`}
          >
            1M1B
          </div>
          <div>
            <p className="font-mono text-sm font-extrabold tracking-wide text-white">
              1M1B <span className={theme.accentText}>//</span> INTERNSHIP SHOWCASE
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              1 Million for 1 Billion • Quantum Computing Track
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.38 }}
          className="flex flex-wrap items-center gap-2.5"
        >
          {/* Synced 6-Palette Cover Theme Picker */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 px-2.5 py-1.5">
            <Palette className="h-3.5 w-3.5 text-slate-400" />
            {Object.values(COVER_THEMES).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleChangeTheme(t.id)}
                title={`Switch Theme: ${t.name}`}
                aria-label={`Switch to ${t.name} theme`}
                className={`h-5 w-5 cursor-pointer rounded-full bg-gradient-to-br transition-transform ${t.swatch} ${
                  activeThemeId === t.id
                    ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-950"
                    : "opacity-65 hover:scale-105 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onExportReport}
            disabled={!simData}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 font-mono text-xs font-semibold text-slate-200 transition hover:text-white disabled:opacity-40 ${theme.moduleHover}`}
          >
            <FileText className={`h-3.5 w-3.5 ${theme.accentText}`} />
            PDF Report
          </button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onEnterDashboard("command")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110 ${theme.ctaGrad}`}
          >
            Enter SOC
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.button>
        </motion.div>
      </header>

      {/* Center Stage: Popping Heading + Project Title + Credentials + Quick Module Jump */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-7">
        {/* Popping Main Eyebrow Heading */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.06 }}
          className={`mb-5 inline-flex items-center gap-2.5 rounded-full border px-5 py-2 shadow-[0_0_30px_rgba(6,182,212,0.2)] transition-colors duration-300 ${theme.eyebrowBorder}`}
        >
          <Award className={`h-4 w-4 ${theme.accentText}`} />
          <span
            className={`font-mono text-xs font-extrabold uppercase tracking-[0.22em] sm:text-sm ${theme.eyebrowText}`}
          >
            Quantum Computing Internship Project
          </span>
          <Sparkles className={`h-4 w-4 ${theme.accentText}`} />
        </motion.div>

        {/* Project Name Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.14 }}
          className="max-w-4xl text-center"
        >
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
            Q-SHIELD{" "}
            <span
              className={`bg-gradient-to-r bg-clip-text text-transparent ${theme.titleGrad}`}
            >
              BB84 QKD SOC
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Interactive Quantum Key Distribution Security Operations Center built on
            Qiskit SDK v2.x — featuring real-time eavesdropper detection, Shor–Preskill
            11% intrusion radar, Bloch sphere inspection, and One-Time Pad vault encryption.
          </p>
        </motion.div>

        {/* Student & University Credentials Panel */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.22 }}
          className={`mt-7 w-full max-w-5xl rounded-3xl border bg-[#080f20]/90 p-5 shadow-[0_0_40px_rgba(6,182,212,0.1)] backdrop-blur-xl transition-colors duration-300 sm:p-6 ${theme.cardBorder}`}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
            <div className="flex items-center gap-2">
              <Radio className={`h-4 w-4 ${theme.accentText}`} />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                Project Author &amp; Academic Credentials
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                  apiError
                    ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
                    : "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 animate-pulse rounded-full ${
                    apiError ? "bg-rose-400" : "bg-emerald-400"
                  }`}
                />
                {apiError ? "QISKIT STANDBY" : "QISKIT LIVE"}
              </span>
              <span className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                THEME: {theme.name.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {IDENTITY_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + idx * 0.05 }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-slate-800 bg-slate-950/85 p-4 transition hover:border-slate-600"
                >
                  <div
                    className={`mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-white">
                    {item.value}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Live Synchronized Quantum Telemetry Preview Strip */}
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-800/90 bg-slate-950/90 px-4 py-3 font-mono text-xs sm:grid-cols-3">
            <div className="flex items-center gap-2.5">
              {isSecure ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 animate-pulse text-rose-400" />
              )}
              <div>
                <span className="block text-[10px] text-slate-500">
                  LIVE CHANNEL VERDICT
                </span>
                <span
                  className={`font-bold ${
                    isSecure ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {isSecure ? "ACCEPT KEY (SECURE)" : "INTRUSION DETECTED"}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[10px] text-slate-500">
                CURRENT MEASURED QBER
              </span>
              <span className={`font-bold ${theme.accentText}`}>
                {qberText} <span className="text-slate-500">/ 11.00% limit</span>
              </span>
            </div>

            <div>
              <span className="block text-[10px] text-slate-500">
                VERIFIED SECRET KEY BUFFER
              </span>
              <span className="font-bold text-violet-300">{keyLenText}</span>
            </div>
          </div>
        </motion.section>

        {/* Clickable Direct-Launch Module Cards */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.34 }}
          className="mt-5 grid w-full max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {QUICK_MODULES.map((card) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onEnterDashboard(card.id)}
                className={`group cursor-pointer rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 text-left backdrop-blur-md transition hover:bg-slate-900/95 ${theme.moduleHover}`}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={`font-mono text-[9px] font-bold tracking-widest ${theme.accentText}`}
                  >
                    {card.tag}
                  </span>
                  <Icon className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" />
                </div>
                <p className="flex items-center justify-between text-xs font-bold text-white">
                  <span>{card.title}</span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 ${theme.accentText}`}
                  />
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {card.detail}
                </p>
              </motion.button>
            );
          })}
        </motion.section>

        {/* Primary Launch + Effortless Swipe / Scroll / Shortcut Hints */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.42 }}
          className="mt-7 flex flex-col items-center gap-3"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onEnterDashboard("command")}
            className={`group inline-flex cursor-pointer items-center gap-3 rounded-2xl bg-gradient-to-r px-8 py-3.5 text-sm font-black tracking-wide text-slate-950 transition hover:brightness-110 ${theme.ctaGrad}`}
          >
            <Cpu className="h-4 w-4" />
            LAUNCH INTERACTIVE BB84 SOC DASHBOARD
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </motion.button>

          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ChevronsDown className={`h-3.5 w-3.5 animate-bounce ${theme.accentText}`} />
              Scroll Down
            </span>
            <span>•</span>
            <span>Swipe Left / Right</span>
            <span>•</span>
            <span>
              Press{" "}
              <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">
                Enter
              </kbd>{" "}
              or{" "}
              <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">
                →
              </kbd>
            </span>
          </div>
        </motion.div>
      </main>

      {/* Bottom Attribution Strip */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/60 px-6 py-3 text-center font-mono text-[11px] text-slate-500">
        1M1B Quantum Computing Internship • Kotla Sai Siddhardha (A86605223037) • B.Tech CSE • Amity University Bengaluru
      </footer>
    </div>
  );
}