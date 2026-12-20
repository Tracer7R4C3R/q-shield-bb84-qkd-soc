import { useEffect, useRef, useState } from "react";
import { Type, Bold, Italic, Underline, RotateCcw } from "lucide-react";
import { THEMES } from "../themeConfig";

export const DEFAULT_TYPOGRAPHY = {
  fontFamily: "sans",
  sizeLevel: 50, // 1 to 100 (50 = 100% standard scale)
  bold: false,
  italic: false,
  underline: false,
  textTransform: "none", // "none" | "uppercase" | "capitalize"
};

export const FONT_OPTIONS = [
  { id: "sans", label: "Modern Sans", stack: "'Inter', system-ui, -apple-system, sans-serif" },
  { id: "mono", label: "Cyber Mono", stack: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace" },
  { id: "serif", label: "Classic Serif", stack: "Georgia, Cambria, 'Times New Roman', serif" },
  { id: "tech", label: "Tech Display", stack: "'Segoe UI', 'Trebuchet MS', system-ui, sans-serif" },
  { id: "rounded", label: "Soft Rounded", stack: "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, sans-serif" },
];

export function getFontStack(fontId) {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.stack || FONT_OPTIONS[0].stack;
}

export function sizeLevelToRootPx(level) {
  const clamped = Math.max(1, Math.min(100, Number(level) || 50));
  // Maps 1..100 smoothly to 12px..21px root font size (50 -> 16px default)
  return Number((12 + (clamped / 100) * 9).toFixed(2));
}

export default function TypographyControl({
  typography = DEFAULT_TYPOGRAPHY,
  onChange,
  themeId = "cyan",
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const theme = THEMES[themeId] || THEMES.cyan;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const update = (patch) => onChange?.({ ...typography, ...patch });

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Customize Font Family, Size (1-100), Bold, Italic & Word Style"
        className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition ${
          open
            ? `${theme.accentBorder} ${theme.accentBg} ${theme.accentText}`
            : "border-slate-700/80 bg-[#0d1326] text-slate-100 hover:border-slate-500 hover:bg-[#131c36]"
        }`}
      >
        <Type className={`h-4 w-4 ${theme.accentText}`} />
        <span>Aa · Style</span>
        <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          {typography.sizeLevel}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-700/90 bg-[#090f1f]/98 p-4 shadow-2xl backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              Typography &amp; Word Style
            </span>
            <button
              type="button"
              onClick={() => onChange?.(DEFAULT_TYPOGRAPHY)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {/* 1. Font Family Selector */}
          <div className="mb-4">
            <label className="mb-1.5 block font-mono text-[11px] uppercase text-slate-400">
              Font Family
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {FONT_OPTIONS.map((f) => {
                const active = typography.fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => update({ fontFamily: f.id })}
                    style={{ fontFamily: f.stack }}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? `${theme.accentBorder} ${theme.accentBg} text-white`
                        : "border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Word Size Selector (1 to 100) */}
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
              <label className="font-mono text-[11px] uppercase text-slate-400">
                Word Size (1 – 100)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={typography.sizeLevel}
                onChange={(e) =>
                  update({
                    sizeLevel: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                  })
                }
                className="w-16 rounded-lg border border-slate-700 bg-slate-950 px-2 py-0.5 text-center font-mono text-xs font-bold text-cyan-300 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <input
              type="range"
              min={1}
              max={100}
              step={1}
              value={typography.sizeLevel}
              onChange={(e) => update({ sizeLevel: Number(e.target.value) })}
              className="neon-slider w-full cursor-pointer accent-cyan-400"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>1 (Compact)</span>
              <span>50 (Default)</span>
              <span>100 (Large)</span>
            </div>
          </div>

          {/* 3. Bold / Italic / Underline */}
          <div className="mb-4">
            <label className="mb-1.5 block font-mono text-[11px] uppercase text-slate-400">
              Text Emphasis
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => update({ bold: !typography.bold })}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                  typography.bold
                    ? `${theme.accentBorder} ${theme.accentBg} text-white`
                    : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Bold className="h-3.5 w-3.5" /> Bold
              </button>
              <button
                type="button"
                onClick={() => update({ italic: !typography.italic })}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs italic transition ${
                  typography.italic
                    ? `${theme.accentBorder} ${theme.accentBg} text-white`
                    : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Italic className="h-3.5 w-3.5" /> Italic
              </button>
              <button
                type="button"
                onClick={() => update({ underline: !typography.underline })}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs underline transition ${
                  typography.underline
                    ? `${theme.accentBorder} ${theme.accentBg} text-white`
                    : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Underline className="h-3.5 w-3.5" /> Line
              </button>
            </div>
          </div>

          {/* 4. Word Case Style */}
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase text-slate-400">
              Word Case Style
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "none", label: "Normal" },
                { id: "uppercase", label: "UPPER" },
                { id: "capitalize", label: "Title Case" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ textTransform: opt.id })}
                  className={`cursor-pointer rounded-xl border py-1.5 font-mono text-[11px] font-bold transition ${
                    typography.textTransform === opt.id
                      ? `${theme.accentBorder} ${theme.accentBg} text-white`
                      : "border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}