import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp,
  Keyboard,
  X,
  Compass,
  Award,
  Presentation,
} from "lucide-react";

const COMMAND_SECTIONS = [
  { id: "sec-verdict", label: "Verdict" },
  { id: "sec-radar", label: "Radar" },
  { id: "sec-fiber", label: "Fiber" },
  { id: "sec-stepper", label: "Stepper" },
  { id: "sec-photons", label: "Photons" },
  { id: "sec-logs", label: "Logs" },
];

const SHORTCUTS = [
  { keys: "0 / Alt+←", desc: "Switch to Full-Screen 1M1B Internship Cover" },
  { keys: "Enter / →", desc: "Enter SOC Dashboard from 1M1B Cover" },
  { keys: "1 – 5", desc: "Switch instantly between all 5 Handbook Scenarios" },
  { keys: "G", desc: "Toggle 4-Act Guided Viva Presenter Bar" },
  { keys: "Ctrl + K", desc: "Open Global SOC Command Palette" },
  { keys: "R", desc: "Re-run Qiskit BB84 channel with current parameters" },
  { keys: "L", desc: "Start / Pause Live SOC Auto-Pulse stream (3.5s)" },
  { keys: "P", desc: "Toggle Full-Width Projector / Demo View" },
  { keys: "?", desc: "Open or close this Keyboard Shortcuts guide" },
];

export default function QuickJumpDock({
  activeTab,
  shortcutsOpen,
  onToggleShortcuts,
  onOpenShowcase,
  vivaOpen,
  onToggleViva,
}) {
  const [showTop, setShowTop] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 260);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setJumpOpen(false);
    }
  }

  return (
    <>
      <div
        data-no-swipe="true"
        className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2"
      >
        <AnimatePresence>
          {activeTab === "command" && jumpOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-1 rounded-2xl border border-cyan-500/35 bg-[#080f20]/95 p-2 shadow-[0_0_30px_rgba(6,182,212,0.22)] backdrop-blur-xl"
            >
              <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                Jump To Section
              </span>
              {COMMAND_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-left font-mono text-xs text-slate-200 transition hover:bg-cyan-500/15 hover:text-cyan-200"
                >
                  {sec.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Clean Floating Action Dock */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-[#080f20]/90 p-1.5 shadow-[0_0_24px_rgba(2,6,23,0.85)] backdrop-blur-xl">
          <button
            type="button"
            onClick={onOpenShowcase}
            title="Return to 1M1B Introduction Cover (Key 0)"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 font-mono text-xs font-extrabold text-cyan-200 transition hover:border-cyan-400 hover:bg-cyan-500/20"
          >
            <Award className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">1M1B</span>
          </button>

          <button
            type="button"
            onClick={onToggleViva}
            title="Toggle 4-Act Guided Viva Presenter (Key G)"
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 font-mono text-xs font-bold transition ${
              vivaOpen
                ? "bg-violet-500/25 text-violet-100"
                : "text-slate-300 hover:bg-slate-800 hover:text-violet-200"
            }`}
          >
            <Presentation className="h-3.5 w-3.5 text-violet-400" />
            <span className="hidden sm:inline">Viva</span>
          </button>

          {activeTab === "command" && (
            <button
              type="button"
              onClick={() => setJumpOpen((prev) => !prev)}
              title="Quick-jump to dashboard sections"
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 font-mono text-xs font-bold transition ${
                jumpOpen
                  ? "bg-cyan-500/25 text-cyan-200"
                  : "text-slate-300 hover:bg-slate-800 hover:text-cyan-200"
              }`}
            >
              <Compass className="h-4 w-4 text-cyan-400" />
              <span className="hidden sm:inline">Jump</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleShortcuts}
            title="Keyboard shortcuts (?)"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
          >
            <Keyboard className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {showTop && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                title="Scroll to top"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_16px_rgba(6,182,212,0.45)] transition hover:brightness-110"
              >
                <ArrowUp className="h-4 w-4" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {shortcutsOpen && (
          <div
            data-no-swipe="true"
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onToggleShortcuts}
              className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-cyan-500/40 bg-[#080f20] p-6 shadow-[0_0_48px_rgba(6,182,212,0.22)]"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Keyboard className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                    SOC Keyboard Shortcuts
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onToggleShortcuts}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {SHORTCUTS.map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-xs"
                  >
                    <span className="text-slate-300">{s.desc}</span>
                    <kbd className="shrink-0 rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}