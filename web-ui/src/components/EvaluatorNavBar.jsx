import {
  Activity,
  KeyRound,
  BarChart3,
  FlaskConical,
  ArrowRight,
  Lock,
  Sparkles,
  Palette,
} from "lucide-react";
import { THEMES, THEME_LIST } from "../themeConfig";

export function ThemePaletteBar({ themeId = "cyan", onChangeTheme, compact = false }) {
  return (
    <div
      className={`inline-flex h-9 items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/90 ${
        compact ? "px-3" : "px-3.5"
      }`}
      title="Switch Interface Color Palette"
    >
      <Palette className="h-4 w-4 text-slate-400" />
      {!compact && (
        <span className="mr-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
          Theme
        </span>
      )}
      {THEME_LIST.map((t) => {
        const active = t.id === themeId;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeTheme?.(t.id)}
            title={t.name}
            aria-label={`Switch to ${t.name} theme`}
            className={`h-4 w-4 cursor-pointer rounded-full transition-transform ${t.swatch} ${
              active
                ? "scale-115 ring-2 ring-white ring-offset-2 ring-offset-slate-950"
                : "opacity-70 hover:scale-110 hover:opacity-100"
            }`}
          />
        );
      })}
    </div>
  );
}

export function EvaluatorNavBar({
  activeTab,
  onSelectTab,
  themeId = "cyan",
  isSecure = true,
  hasRun = true,
  stressPassedCount = null,
}) {
  const theme = THEMES[themeId] || THEMES.cyan;

  const tabs = [
    {
      id: "command",
      label: "01 · BB84 Channel",
      icon: Activity,
      tooltip: "Live Qiskit photon transmission, basis sifting & QBER intrusion radar",
      badge: null,
    },
    {
      id: "vault",
      label: "02 · OTP Vault",
      icon: KeyRound,
      tooltip: "One-Time Pad encryption & decryption using verified BB84 secret key",
      badge: !hasRun
        ? null
        : isSecure
        ? {
            text: "KEY READY",
            cls: "border-emerald-400/50 bg-emerald-500/20 text-emerald-300 animate-pulse",
          }
        : {
            text: "LOCKED",
            cls: "border-rose-400/50 bg-rose-500/20 text-rose-300",
          },
    },
    {
      id: "analytics",
      label: "03 · Monte Carlo",
      icon: BarChart3,
      tooltip: "20-trial averaged benchmarks, ±1σ QBER sweep & detection probability",
      badge:
        hasRun && !isSecure
          ? {
              text: "SEE MEAN",
              cls: "border-cyan-400/50 bg-cyan-500/20 text-cyan-200 animate-pulse",
            }
          : null,
    },
    {
      id: "stress",
      label: "04 · Verification",
      icon: FlaskConical,
      tooltip: "Automated QKD security assertions, noise checks & edge-case tests",
      badge:
        stressPassedCount === null
          ? {
              text: "QA",
              cls: "border-amber-400/40 bg-amber-500/15 text-amber-300",
            }
          : {
              text: `${stressPassedCount}/5 PASS`,
              cls: "border-emerald-400/50 bg-emerald-500/20 text-emerald-300",
            },
    },
  ];

  return (
    <nav
      aria-label="Q-SHIELD Protocol Modules"
      className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/90 p-1 shadow-inner lg:flex-nowrap"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            title={tab.tooltip}
            onClick={() => onSelectTab?.(tab.id)}
            className={`group relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              isActive
                ? theme.activeTab
                : "border-transparent text-slate-300 hover:border-slate-700/80 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">{tab.label}</span>
            {tab.badge && (
              <span
                className={`ml-0.5 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-extrabold leading-none tracking-wider ${tab.badge.cls}`}
              >
                {tab.badge.text}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export function ContextualJumpBanner({
  activeTab,
  isSecure = true,
  qber = 0,
  finalKeyLength = 0,
  themeId = "cyan",
  onJump,
}) {
  const theme = THEMES[themeId] || THEMES.cyan;

  if (activeTab === "command") {
    if (isSecure) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-emerald-200">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <strong>{finalKeyLength}-bit verified BB84 key ready</strong> (QBER{" "}
            {Number(qber).toFixed(2)}% ≤ 11% limit). Test real One-Time Pad encryption next.
          </span>
          <button
            type="button"
            onClick={() => onJump?.("vault")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1.5 font-mono text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30"
          >
            Go to 02 · OTP Vault <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-rose-200">
          <Lock className="h-4 w-4 text-rose-400" />
          <strong>Channel Aborted (QBER {Number(qber).toFixed(2)}% &gt; 11%).</strong>{" "}
          OTP Vault is locked. Inspect multi-trial averages &amp; detection probability next.
        </span>
        <button
          type="button"
          onClick={() => onJump?.("analytics")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-mono text-xs font-bold transition ${theme.accentBorder} ${theme.accentBg} ${theme.accentText} hover:brightness-125`}
        >
          Open 03 · Monte Carlo <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (activeTab === "vault") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3 text-sm">
        <span className="text-slate-300">
          Finished testing One-Time Pad integrity? Validate theoretical QBER alignment across 20 trials.
        </span>
        <button
          type="button"
          onClick={() => onJump?.("analytics")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-mono text-xs font-bold transition ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}
        >
          Compare in 03 · Monte Carlo <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (activeTab === "analytics") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3 text-sm">
        <span className="text-slate-300">
          Ready for formal QA? Run automated pass/fail assertions across all BB84 security boundaries.
        </span>
        <button
          type="button"
          onClick={() => onJump?.("stress")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-mono text-xs font-bold transition ${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`}
        >
          Run 04 · Verification Suite <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return null;
}