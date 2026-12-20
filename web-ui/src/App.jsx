import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { THEMES } from "./themeConfig";
import {
  EvaluatorNavBar,
  ContextualJumpBanner,
  ThemePaletteBar,
} from "./components/EvaluatorNavBar";
import ProjectDossierModal, {
  EvaluatorGuideButton,
} from "./components/ProjectDossierModal";
import TypographyControl, {
  DEFAULT_TYPOGRAPHY,
  getFontStack,
  sizeLevelToRootPx,
} from "./components/TypographyControl";
import InternshipShowcase from "./components/InternshipShowcase";
import ThreatHero from "./components/ThreatHero";
import QuantumChannelVisualizer from "./components/QuantumChannelVisualizer";
import QberRadialGauge from "./components/QberRadialGauge";
import SocAuditLog from "./components/SocAuditLog";
import PhotonInspectorDrawer from "./components/PhotonInspectorDrawer";
import VaultPanel from "./components/VaultPanel";
import AnalyticsPanel from "./components/AnalyticsPanel";
import CommandPalette from "./components/CommandPalette";
import BaselineComparator from "./components/BaselineComparator";
import Bb84TimeMachine from "./components/Bb84TimeMachine";
import StressTestSuite from "./components/StressTestSuite";
import QuantumPhysicsLab from "./components/QuantumPhysicsLab";
import SessionHistoryChart from "./components/SessionHistoryChart";
import QuickJumpDock from "./components/QuickJumpDock";
import VivaDemoGuide from "./components/VivaDemoGuide";
import { openPrintableAuditReport } from "./utils/exportAuditReport";
import {
  ShieldAlert,
  ShieldCheck,
  Activity,
  Radio,
  Cpu,
  Play,
  Pause,
  BarChart3,
  KeyRound,
  Waves,
  Shuffle,
  Download,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  Command,
  Monitor,
  Pin,
  FileText,
  Sliders,
  FlaskConical,
  Gauge,
  RotateCcw,
  BookmarkPlus,
  Bookmark,
  Trash2,
  Minus,
  Plus,
  Award,
  Presentation,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `http://${window.location.hostname || "127.0.0.1"}:8000/api`;
const BOOKMARK_STORAGE_KEY = "qshield_bb84_custom_bookmarks_v1";
const PHOTON_OPTIONS = [128, 256, 512, 1024];

const NOISE_PROFILES = [
  { label: "Mild 2%", depol: 2.0, readout: 1.5 },
  { label: "Mod 5%", depol: 5.0, readout: 3.0 },
  { label: "Harsh 8%", depol: 8.0, readout: 5.0 },
];

const PRESETS = [
  {
    keyHint: "1",
    label: "Ideal (No Eve)",
    tag: "0% QBER",
    p_eve: 0,
    use_noise: false,
    seed: 101,
    activeClass:
      "border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.4)]",
    idleClass:
      "border-emerald-500/30 bg-slate-900/90 text-emerald-300/90 hover:border-emerald-400 hover:bg-emerald-500/15",
  },
  {
    keyHint: "2",
    label: "Partial Eve (50%)",
    tag: "~12.5% QBER",
    p_eve: 50,
    use_noise: false,
    seed: 102,
    activeClass:
      "border-amber-400 bg-amber-500/20 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.4)]",
    idleClass:
      "border-amber-500/30 bg-slate-900/90 text-amber-300/90 hover:border-amber-400 hover:bg-amber-500/15",
  },
  {
    keyHint: "3",
    label: "Full Eve (100%)",
    tag: "~25% QBER",
    p_eve: 100,
    use_noise: false,
    seed: 103,
    activeClass:
      "border-rose-400 bg-rose-500/25 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.45)]",
    idleClass:
      "border-rose-500/30 bg-slate-900/90 text-rose-300/90 hover:border-rose-400 hover:bg-rose-500/15",
  },
  {
    keyHint: "4",
    label: "Noisy QPU (2%)",
    tag: "~2–5% QBER",
    p_eve: 0,
    use_noise: true,
    seed: 104,
    activeClass:
      "border-violet-400 bg-violet-500/25 text-violet-100 shadow-[0_0_20px_rgba(139,92,246,0.45)]",
    idleClass:
      "border-violet-500/30 bg-slate-900/90 text-violet-300/90 hover:border-violet-400 hover:bg-violet-500/15",
  },
  {
    keyHint: "5",
    label: "Noisy + Full Eve",
    tag: ">25% QBER",
    p_eve: 100,
    use_noise: true,
    seed: 105,
    activeClass:
      "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-100 shadow-[0_0_20px_rgba(217,70,239,0.45)]",
    idleClass:
      "border-fuchsia-500/30 bg-slate-900/90 text-fuchsia-300/90 hover:border-fuchsia-400 hover:bg-fuchsia-500/15",
  },
];

function loadSavedBookmarks() {
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function binaryEntropy(p) {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function AnimatedNumber({ value, suffix = "" }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    const diff = target - startVal;
    if (diff === 0) return;

    const duration = 360;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target]);

  return (
    <>
      {display}
      {suffix}
    </>
  );
}

function playTone(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "alert") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(740, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.11);
    }
  } catch {
    // Ignore browser audio restrictions
  }
}

function isInteractiveSwipeBlock(target) {
  if (!target || typeof target.closest !== "function") return false;
  return Boolean(
    target.closest(
      "input, textarea, select, button, a, [role='switch'], .recharts-wrapper, [data-no-swipe]"
    )
  );
}

export default function App() {
  const [workspaceView, setWorkspaceView] = useState("showcase");
  const [activeTab, setActiveTab] = useState("command");
  const [activePreset, setActivePreset] = useState("Ideal (No Eve)");
  const [nQubits, setNQubits] = useState(512);
  const [pEvePct, setPEvePct] = useState(0);
  const [useNoise, setUseNoise] = useState(false);
  const [depolPct, setDepolPct] = useState(2.0);
  const [readoutPct, setReadoutPct] = useState(1.5);
  const [seed, setSeed] = useState(101);

  const [dossierOpen, setDossierOpen] = useState(false);
  const [theme, setTheme] = useState("cyan");
  const [typography, setTypography] = useState(DEFAULT_TYPOGRAPHY);

  const [autoSync, setAutoSync] = useState(true);
  const [livePulse, setLivePulse] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [vivaOpen, setVivaOpen] = useState(false);
  const [vivaStep, setVivaStep] = useState(0);
  const [auditRatioPct, setAuditRatioPct] = useState(25);
  const [pinnedBaseline, setPinnedBaseline] = useState(null);
  const [savedBookmarks, setSavedBookmarks] = useState(loadSavedBookmarks);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedPhoton, setSelectedPhoton] = useState(null);
  const [pendingSweep, setPendingSweep] = useState(false);

  const [simData, setSimData] = useState(null);
  const [loadingSim, setLoadingSim] = useState(false);
  const [apiError, setApiError] = useState("");

  const currentTheme = THEMES[theme] || THEMES.cyan;

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const isFirstMount = useRef(true);
  const skipNextAutoSync = useRef(false);
  const soundRef = useRef(soundEnabled);
  const loadingSimRef = useRef(loadingSim);
  const seedRef = useRef(seed);
  const runCounterRef = useRef(0);
  const swipeStartRef = useRef(null);

  useEffect(() => {
    document.documentElement.style.fontSize = `${sizeLevelToRootPx(
      typography.sizeLevel
    )}px`;
    return () => {
      document.documentElement.style.fontSize = "16px";
    };
  }, [typography.sizeLevel]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    loadingSimRef.current = loadingSim;
  }, [loadingSim]);

  useEffect(() => {
    seedRef.current = seed;
  }, [seed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        BOOKMARK_STORAGE_KEY,
        JSON.stringify(savedBookmarks)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedBookmarks]);

  const switchWorkspace = useCallback((nextView, targetTab) => {
    if (targetTab) {
      setActiveTab(targetTab === "stress" ? "lab" : targetTab);
    }
    setWorkspaceView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSelectNavTab = useCallback((tab) => {
    setActiveTab(tab === "stress" ? "lab" : tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  function handleSwipePointerDown(e) {
    if (paletteOpen || shortcutsOpen || selectedPhoton || dossierOpen) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (isInteractiveSwipeBlock(e.target)) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  }

  function handleSwipePointerUp(e) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;

    const selectedText = window.getSelection?.()?.toString?.() || "";
    if (selectedText.length > 0) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed > 850 || Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.5) {
      return;
    }

    if (workspaceView === "showcase") {
      switchWorkspace("dashboard");
    } else if (workspaceView === "dashboard" && dx < 0) {
      switchWorkspace("showcase");
    }
  }

  const appendLog = useCallback((level, message) => {
    const time = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setAuditLogs((prev) => [{ id, time, level, message }, ...prev].slice(0, 35));
  }, []);

  const runSimulation = useCallback(
    async (overrides = {}) => {
      setLoadingSim(true);
      setApiError("");
      const reqN = overrides.n_qubits ?? nQubits;
      const reqEvePct = overrides.p_eve ?? pEvePct;
      const reqNoise = overrides.use_noise ?? useNoise;
      const reqDepol = overrides.depol_pct ?? depolPct;
      const reqReadout = overrides.readout_pct ?? readoutPct;
      const reqSeed = overrides.seed ?? seed;

      const payload = {
        n_qubits: reqN,
        p_eve: reqEvePct / 100,
        use_noise: reqNoise,
        depol_prob: reqDepol / 100,
        readout_prob: reqReadout / 100,
        seed: reqSeed,
      };

      try {
        const res = await fetch(`${API_BASE}/simulate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Simulation endpoint returned an error.");
        const json = await res.json();
        setSimData(json);
        setSelectedPhoton(null);

        if (soundRef.current) {
          playTone(json.is_secure ? "ok" : "alert");
        }

        const qberNum = Number(json.qber_percent ?? 0);
        const time = new Date().toLocaleTimeString("en-GB", { hour12: false });
        runCounterRef.current += 1;
        const runNo = runCounterRef.current;

        setSessionHistory((prev) =>
          [
            ...prev,
            {
              id: `${Date.now()}-${runNo}`,
              runNo,
              label: `#${runNo}`,
              time,
              qber: Number(qberNum.toFixed(2)),
              isSecure: Boolean(json.is_secure),
              nQubits: reqN,
              pEvePct: reqEvePct,
              useNoise: reqNoise,
              depolPct: reqDepol,
              readoutPct: reqReadout,
              seed: reqSeed,
            },
          ].slice(-18)
        );

        appendLog(
          json.is_secure ? "OK" : "CRITICAL",
          `TX ${reqN}q (Seed ${reqSeed}, Eve ${reqEvePct}%${
            reqNoise ? ", Noisy QPU" : ""
          }) -> Sifted ${json.sifted_length}b -> QBER ${qberNum.toFixed(2)}% -> ${
            json.is_secure ? "KEY ACCEPTED" : "INTRUSION ABORT"
          }`
        );
      } catch {
        const msg =
          "Cannot reach FastAPI backend on port 8000. Run: uvicorn api_server:app --reload --port 8000";
        setApiError(msg);
        appendLog("WARN", "FastAPI backend unreachable on 127.0.0.1:8000.");
      } finally {
        setLoadingSim(false);
      }
    },
    [nQubits, pEvePct, useNoise, depolPct, readoutPct, seed, appendLog]
  );

  const applyPreset = useCallback(
    (preset) => {
      skipNextAutoSync.current = true;
      setLivePulse(false);
      setActivePreset(preset.label);
      setNQubits(512);
      setPEvePct(preset.p_eve);
      setUseNoise(preset.use_noise);
      setDepolPct(2.0);
      setReadoutPct(1.5);
      setSeed(preset.seed);
      runSimulation({
        n_qubits: 512,
        p_eve: preset.p_eve,
        use_noise: preset.use_noise,
        depol_pct: 2.0,
        readout_pct: 1.5,
        seed: preset.seed,
      });
    },
    [runSimulation]
  );

  const applyCustomConfig = useCallback(
    (cfg, switchToCommand = false) => {
      skipNextAutoSync.current = true;
      setLivePulse(false);
      setActivePreset("");
      setNQubits(cfg.nQubits);
      setPEvePct(cfg.pEvePct);
      setUseNoise(cfg.useNoise);
      setDepolPct(cfg.depolPct ?? 2.0);
      setReadoutPct(cfg.readoutPct ?? 1.5);
      setSeed(cfg.seed);
      if (switchToCommand) setActiveTab("command");
      runSimulation({
        n_qubits: cfg.nQubits,
        p_eve: cfg.pEvePct,
        use_noise: cfg.useNoise,
        depol_pct: cfg.depolPct ?? 2.0,
        readout_pct: cfg.readoutPct ?? 1.5,
        seed: cfg.seed,
      });
    },
    [runSimulation]
  );

  const handleLoadMatrixCell = useCallback(
    (cell) => {
      applyCustomConfig(
        {
          nQubits: 512,
          pEvePct: cell.evePct,
          useNoise: cell.noiseCfg.useNoise,
          depolPct: cell.noiseCfg.depol || 2.0,
          readoutPct: cell.noiseCfg.readout || 1.5,
          seed: cell.seed,
        },
        true
      );
    },
    [applyCustomConfig]
  );

  const handleSelectVivaAct = useCallback(
    (stepIdx, act) => {
      setVivaStep(stepIdx);
      setActiveTab(act.tab);
      if (act.presetIndex !== null && PRESETS[act.presetIndex]) {
        applyPreset(PRESETS[act.presetIndex]);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [applyPreset]
  );

  useEffect(() => {
    runSimulation({
      n_qubits: 512,
      p_eve: 0,
      use_noise: false,
      depol_pct: 2.0,
      readout_pct: 1.5,
      seed: 101,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (skipNextAutoSync.current) {
      skipNextAutoSync.current = false;
      return;
    }
    if (!autoSync) return;

    const timer = setTimeout(() => {
      runSimulation();
    }, 260);
    return () => clearTimeout(timer);
  }, [nQubits, pEvePct, useNoise, depolPct, readoutPct, seed, autoSync, runSimulation]);

  useEffect(() => {
    if (!livePulse) return;
    const interval = setInterval(() => {
      if (loadingSimRef.current) return;
      const nextSeed = (Number(seedRef.current) || 100) + 1;
      skipNextAutoSync.current = true;
      setActivePreset("");
      setSeed(nextSeed);
      runSimulation({ seed: nextSeed });
    }, 3500);
    return () => clearInterval(interval);
  }, [livePulse, runSimulation]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        switchWorkspace("showcase");
        return;
      }
      if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        switchWorkspace("dashboard");
        return;
      }

      if (e.key === "Escape") {
        setShortcutsOpen(false);
        setVivaOpen(false);
        setDossierOpen(false);
        return;
      }

      if (paletteOpen || dossierOpen || workspaceView === "showcase") return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key === "0") {
        e.preventDefault();
        switchWorkspace("showcase");
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === "g") {
        e.preventDefault();
        setVivaOpen((prev) => !prev);
        return;
      }
      if (lower === "r") {
        e.preventDefault();
        runSimulation();
        return;
      }
      if (lower === "p") {
        e.preventDefault();
        setProjectorMode((prev) => !prev);
        return;
      }
      if (lower === "l") {
        e.preventDefault();
        setLivePulse((prev) => !prev);
        return;
      }

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < PRESETS.length) {
        applyPreset(PRESETS[idx]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [applyPreset, dossierOpen, paletteOpen, runSimulation, switchWorkspace, workspaceView]);

  const handlePinBaseline = useCallback(() => {
    if (!simData) return;
    setPinnedBaseline({
      label: activePreset || `Custom (Eve ${pEvePct}%)`,
      nQubits,
      pEvePct,
      useNoise,
      seed,
      data: simData,
    });
    appendLog(
      "INFO",
      `Pinned Baseline A: ${activePreset || "Custom"} (Seed ${seed}, QBER ${Number(
        simData.qber_percent ?? 0
      ).toFixed(2)}%)`
    );
  }, [simData, activePreset, nQubits, pEvePct, useNoise, seed, appendLog]);

  function handleSaveBookmark() {
    const label = `N${nQubits} • Eve ${pEvePct}%${useNoise ? ` • Noise ${depolPct}%` : ""}`;
    const entry = {
      id: `bm-${Date.now()}`,
      label,
      nQubits,
      pEvePct,
      useNoise,
      depolPct,
      readoutPct,
      seed,
    };
    setSavedBookmarks((prev) => [entry, ...prev].slice(0, 6));
    appendLog("INFO", `Saved custom bookmark: ${label} (Seed ${seed})`);
  }

  function handleDeleteBookmark(id) {
    setSavedBookmarks((prev) => prev.filter((item) => item.id !== id));
  }

  function handleRandomSeed() {
    setActivePreset("");
    const nextSeed = Math.floor(100 + Math.random() * 900);
    setSeed(nextSeed);
    if (!autoSync) {
      runSimulation({ seed: nextSeed });
    }
  }

  function handleNudgeEve(delta) {
    setActivePreset("");
    setPEvePct((prev) => Math.max(0, Math.min(100, prev + delta)));
  }

  const shorPreskill = useMemo(() => {
    const q = Math.max(0, Math.min(0.5, (simData?.qber_percent ?? 0) / 100));
    const h2 = binaryEntropy(q);
    const rate = Math.max(0, 1 - 2 * h2);
    const eveInfoPct = Math.min(100, h2 * 100);
    return {
      capacityPct: (rate * 100).toFixed(1),
      eveInfoPct: eveInfoPct.toFixed(1),
      extractableBits: Math.floor((simData?.final_key_length ?? 0) * rate),
    };
  }, [simData]);

  const handlePrintReport = useCallback(() => {
    if (!simData) return;
    openPrintableAuditReport({
      simData,
      params: { nQubits, pEvePct, useNoise, seed },
      shorPreskill,
    });
    appendLog("INFO", "Opened printable Q-SHIELD Executive Audit Report.");
  }, [simData, nQubits, pEvePct, useNoise, seed, shorPreskill, appendLog]);

  const handleExportSnapshot = useCallback(() => {
    if (!simData) return;
    const report = {
      project: "Q-SHIELD BB84 QKD SOC — 1M1B Quantum Computing Internship",
      author: {
        name: "Kotla Sai Siddhardha",
        enrollment_no: "A86605223037",
        branch: "B.Tech CSE",
        university: "Amity University Bengaluru",
      },
      exported_at: new Date().toISOString(),
      parameters: {
        n_qubits: nQubits,
        p_eve_percent: pEvePct,
        use_noise: useNoise,
        depol_percent: depolPct,
        readout_percent: readoutPct,
        seed,
      },
      telemetry: simData,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qshield-bb84-seed${seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendLog("INFO", `Exported session snapshot: qshield-bb84-seed${seed}.json`);
  }, [simData, nQubits, pEvePct, useNoise, depolPct, readoutPct, seed, appendLog]);

  const auditTradeoff = useMemo(() => {
    const sifted = simData?.sifted_length ?? Math.round(nQubits / 2);
    const checkBits = Math.max(1, Math.floor((sifted * auditRatioPct) / 100));
    const remainingKey = Math.max(0, sifted - checkBits);
    const pEscape = Math.pow(0.75, checkBits);
    return { checkBits, remainingKey, pEscape };
  }, [simData, nQubits, auditRatioPct]);

  const paletteActions = useMemo(
    () => [
      {
        id: "open-1m1b-showcase",
        label: "Open Full-Screen 1M1B Project Showcase Cover",
        category: "Showcase",
        hint: "Key 0 / Swipe ←",
        icon: Award,
        run: () => switchWorkspace("showcase"),
      },
      {
        id: "open-soc-dashboard",
        label: "Open Live Q-SHIELD SOC Dashboard",
        category: "Showcase",
        hint: "Enter / →",
        icon: Activity,
        run: () => switchWorkspace("dashboard"),
      },
      {
        id: "open-evaluator-guide",
        label: "Open Evaluator Guide & Handbook Results Dossier",
        category: "Presentation",
        icon: FileText,
        run: () => setDossierOpen(true),
      },
      {
        id: "toggle-viva-guide",
        label: vivaOpen ? "Close Guided 4-Act Viva Presenter" : "Launch Guided 4-Act Viva Presenter",
        category: "Presentation",
        hint: "Key G",
        icon: Presentation,
        run: () => {
          switchWorkspace("dashboard");
          setVivaOpen((prev) => !prev);
        },
      },
      {
        id: "print-report",
        label: "Open Printable Executive Audit Report (PDF)",
        category: "Exports",
        icon: FileText,
        run: handlePrintReport,
      },
      ...PRESETS.map((p) => ({
        id: `preset-${p.keyHint}`,
        label: `Run Preset: ${p.label}`,
        category: "Quick Scenarios",
        hint: `Key ${p.keyHint}`,
        icon: p.p_eve > 0 ? ShieldAlert : ShieldCheck,
        run: () => {
          switchWorkspace("dashboard");
          applyPreset(p);
        },
      })),
      {
        id: "toggle-live-pulse",
        label: livePulse
          ? "Pause Live SOC Auto-Pulse Stream"
          : "Start Live SOC Auto-Pulse Stream (3.5s)",
        category: "Live Telemetry",
        hint: "Key L",
        icon: livePulse ? Pause : Play,
        run: () => setLivePulse((prev) => !prev),
      },
      {
        id: "tab-command",
        label: "Open 01 · BB84 Channel",
        category: "Navigation",
        icon: Activity,
        run: () => switchWorkspace("dashboard", "command"),
      },
      {
        id: "tab-vault",
        label: "Open 02 · OTP Vault (OTP + Eve Wiretap)",
        category: "Navigation",
        icon: KeyRound,
        run: () => switchWorkspace("dashboard", "vault"),
      },
      {
        id: "tab-analytics",
        label: "Open 03 · Monte Carlo (±1σ & Detection)",
        category: "Navigation",
        icon: BarChart3,
        run: () => switchWorkspace("dashboard", "analytics"),
      },
      {
        id: "tab-lab",
        label: "Open 04 · Verification & Optical Fiber Lab",
        category: "Navigation",
        icon: FlaskConical,
        run: () => switchWorkspace("dashboard", "lab"),
      },
      {
        id: "run-sweep",
        label: "Run Custom Monte Carlo Sweep (±1σ Band)",
        category: "Analytics",
        icon: BarChart3,
        run: () => {
          switchWorkspace("dashboard", "analytics");
          setPendingSweep(true);
        },
      },
      {
        id: "pin-baseline",
        label: "Pin Current Run as Baseline A (A/B Compare)",
        category: "SOC Actions",
        icon: Pin,
        run: () => {
          switchWorkspace("dashboard", "command");
          handlePinBaseline();
        },
      },
      {
        id: "toggle-projector",
        label: projectorMode
          ? "Exit Projector / Demo Mode"
          : "Enter Projector / Demo Mode (Full-Width)",
        category: "View Mode",
        hint: "Key P",
        icon: Monitor,
        run: () => setProjectorMode((prev) => !prev),
      },
      {
        id: "export-json",
        label: "Export Current Session Snapshot (.JSON)",
        category: "Exports",
        icon: Download,
        run: handleExportSnapshot,
      },
    ],
    [
      switchWorkspace,
      vivaOpen,
      handlePrintReport,
      applyPreset,
      livePulse,
      handlePinBaseline,
      projectorMode,
      handleExportSnapshot,
    ]
  );

  const isSecure = simData?.is_secure ?? true;
  const qber = simData?.qber_percent ?? 0;
  const navTab = activeTab === "lab" ? "stress" : activeTab;

  return (
    <div
      onPointerDown={handleSwipePointerDown}
      onPointerUp={handleSwipePointerUp}
      style={{
        background: currentTheme.pageBg,
        fontFamily: getFontStack(typography.fontFamily),
        fontWeight: typography.bold ? 700 : undefined,
        fontStyle: typography.italic ? "italic" : "normal",
        textDecoration: typography.underline ? "underline" : "none",
        textTransform: typography.textTransform,
      }}
      className="min-h-screen overflow-x-clip text-slate-100 transition-colors duration-300"
    >
      <AnimatePresence mode="wait">
        {workspaceView === "showcase" ? (
          <motion.div
            key="workspace-showcase"
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            {/* Intro / 1M1B Showcase Top Bar */}
            <div className={`sticky top-0 z-30 border-b ${currentTheme.headerBorder} bg-slate-950/80 backdrop-blur-md`}>
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
                <span className={`font-mono text-xs font-bold uppercase tracking-widest ${currentTheme.accentText}`}>
                  Q-SHIELD · BB84 QKD Evaluation Cover
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <ThemePaletteBar themeId={theme} onChangeTheme={setTheme} />
                  <TypographyControl
                    typography={typography}
                    onChange={setTypography}
                    themeId={theme}
                  />
                  <EvaluatorGuideButton
                    themeId={theme}
                    onClick={() => setDossierOpen(true)}
                  />
                </div>
              </div>
            </div>

            <InternshipShowcase
              simData={simData}
              apiError={apiError}
              onEnterDashboard={(tab = "command") => switchWorkspace("dashboard", tab)}
              onExportReport={handlePrintReport}
            />
          </motion.div>
        ) : (
          <motion.div
            key="workspace-dashboard"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="min-h-screen pb-20"
          >
            {/* Balanced 2-Row Dashboard Header (Full-Tab Theme Aware) */}
            <header className={`sticky top-0 z-30 border-b ${currentTheme.headerBorder} bg-slate-950/85 backdrop-blur-xl`}>
              <div className="mx-auto max-w-7xl space-y-3 px-6 py-4">
                {/* Row 1: Larger Prominent Brand Left | Compact 4-Tab Protocol Navigation Flush Top-Right */}
                <div className="flex flex-wrap items-center justify-between gap-4 lg:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => switchWorkspace("showcase")}
                    title="Return to 1M1B Internship Cover (Key 0 or Swipe ←)"
                    className="group flex shrink-0 cursor-pointer items-center gap-3.5 text-left"
                  >
                    <motion.div
                      whileHover={{ rotate: 12, scale: 1.07 }}
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border bg-gradient-to-br ${currentTheme.brandIconBox}`}
                    >
                      <Radio className={`h-6 w-6 ${currentTheme.accentText}`} />
                    </motion.div>
                    <div>
                      <h1 className="text-2xl font-black leading-tight tracking-tight text-white transition group-hover:opacity-95">
                        Q-SHIELD{" "}
                        <span
                          className={`bg-gradient-to-r ${currentTheme.brandGrad} bg-clip-text font-mono text-transparent`}
                        >
                          // BB84 QKD SOC
                        </span>
                      </h1>
                      <p className="mt-0.5 text-xs font-medium tracking-wide text-slate-300/85">
                        Qiskit SDK v2.x • Z/X Conjugate Bases • Shor–Preskill 11% Radar
                      </p>
                    </div>
                  </button>

                  <div className="ml-auto flex shrink-0 justify-end">
                    <EvaluatorNavBar
                      activeTab={navTab}
                      onSelectTab={handleSelectNavTab}
                      themeId={theme}
                      isSecure={Boolean(simData?.is_secure)}
                      hasRun={Boolean(simData)}
                    />
                  </div>
                </div>

                {/* Row 2: Guide + Full-Tab Palette + Word Style Left | Pulse, Ctrl+K, Demo, Audio, JSON, LIVE Right */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <EvaluatorGuideButton
                      themeId={theme}
                      onClick={() => setDossierOpen(true)}
                    />
                    <ThemePaletteBar
                      compact
                      themeId={theme}
                      onChangeTheme={setTheme}
                    />
                    <TypographyControl
                      typography={typography}
                      onChange={setTypography}
                      themeId={theme}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLivePulse((prev) => !prev)}
                      title="Toggle continuous live Qiskit telemetry pulse (Key L)"
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-mono text-xs font-bold transition ${
                        livePulse
                          ? "border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.4)]"
                          : "border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400/60 hover:text-emerald-200"
                      }`}
                    >
                      {livePulse ? (
                        <Pause className="h-3.5 w-3.5 animate-pulse" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      <span>{livePulse ? "Pulsing" : "Pulse"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      title="Open Command Palette (Ctrl + K)"
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 font-mono text-xs text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
                    >
                      <Command className={`h-3.5 w-3.5 ${currentTheme.accentText}`} />
                      <span>Ctrl+K</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setProjectorMode((prev) => !prev)}
                      title={projectorMode ? "Exit Demo View (Key P)" : "Full-Width Demo View (Key P)"}
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-mono text-xs font-semibold transition ${
                        projectorMode
                          ? "border-violet-400 bg-violet-500/25 text-violet-100 shadow-[0_0_14px_rgba(139,92,246,0.35)]"
                          : "border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400/60 hover:text-violet-200"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      <span>{projectorMode ? "Exit Demo" : "Demo"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSoundEnabled((prev) => !prev)}
                      title={soundEnabled ? "Mute SOC audio cues" : "Enable SOC audio cues"}
                      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition ${
                        soundEnabled
                          ? `${currentTheme.accentBorder} ${currentTheme.accentBg} ${currentTheme.accentText}`
                          : "border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {soundEnabled ? (
                        <Volume2 className="h-4 w-4" />
                      ) : (
                        <VolumeX className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleExportSnapshot}
                      disabled={!simData}
                      title="Download current session JSON audit"
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 font-mono text-xs text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200 disabled:opacity-40"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>JSON</span>
                    </button>

                    <div
                      className={`flex h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-xs font-bold ${
                        apiError
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          : "border-emerald-400/40 bg-emerald-500/10 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.22)]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 animate-pulse rounded-full ${
                          apiError ? "bg-rose-400" : "bg-emerald-400"
                        }`}
                      />
                      {apiError ? "OFFLINE" : "LIVE"}
                    </div>
                  </div>
                </div>
              </div>

              <motion.div
                style={{ scaleX: smoothScrollProgress, transformOrigin: "0%" }}
                className={`h-[2px] w-full bg-gradient-to-r ${currentTheme.progressGrad}`}
              />
            </header>

            <main className="mx-auto max-w-7xl px-6 py-6">
              {apiError && (
                <div className="mb-6 rounded-xl border border-rose-500/50 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <strong>Connection Error:</strong> {apiError}
                </div>
              )}

              <div className="mb-5">
                <ContextualJumpBanner
                  activeTab={navTab}
                  isSecure={Boolean(simData?.is_secure)}
                  qber={simData?.qber_percent ?? 0}
                  finalKeyLength={simData?.final_key_length ?? 0}
                  themeId={theme}
                  onJump={handleSelectNavTab}
                />
              </div>

              <section className="mb-6">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    Quick Scenarios (N=512)
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="hidden font-mono text-[11px] text-slate-500 md:inline">
                      Key <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">0</kbd> Cover • <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">1</kbd>–<kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">5</kbd> Presets • <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-cyan-300">G</kbd> Viva
                    </span>
                    <button
                      type="button"
                      onClick={handlePinBaseline}
                      disabled={!simData}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-400/45 bg-indigo-500/15 px-3 py-1 font-mono text-[11px] font-bold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-40"
                    >
                      <Pin className="h-3.5 w-3.5" />
                      {pinnedBaseline ? "Update Baseline A" : "Pin as Baseline A"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  {PRESETS.map((p) => (
                    <motion.button
                      key={p.label}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => applyPreset(p)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        activePreset === p.label ? p.activeClass : p.idleClass
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold leading-tight">{p.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] opacity-80">{p.tag}</p>
                      </div>
                      <kbd className="rounded-md border border-white/15 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        {p.keyHint}
                      </kbd>
                    </motion.button>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {!projectorMode && (
                  <aside
                    className={`rounded-2xl border ${currentTheme.sidebarBorder} bg-slate-900/85 p-5 shadow-[0_0_28px_rgba(15,23,42,0.85)] backdrop-blur-md lg:sticky lg:top-36 lg:col-span-3 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto`}
                  >
                    <div className="mb-5 flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Cpu className={`h-4 w-4 ${currentTheme.accentText}`} />
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                          Controls
                        </h2>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyPreset(PRESETS[0])}
                          title="Reset to Ideal Default (N=512, Eve 0%, Seed 101)"
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-slate-700 bg-slate-950 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-200"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setAutoSync((prev) => !prev)}
                          title="Automatically re-run simulation after control edits"
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                            autoSync
                              ? `${currentTheme.accentBorder} ${currentTheme.accentBg} ${currentTheme.accentText}`
                              : "border-slate-700 bg-slate-950 text-slate-500"
                          }`}
                        >
                          <Zap className="h-3 w-3" />
                          {autoSync ? "AUTO" : "MANUAL"}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="text-slate-300">Photons Sent (N)</span>
                          <span className={`font-mono text-[11px] ${currentTheme.accentText}`}>
                            ~{Math.round(nQubits / 2)}b sifted
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-950/90 p-1">
                          {PHOTON_OPTIONS.map((opt) => {
                            const selected = nQubits === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setActivePreset("");
                                  setNQubits(opt);
                                }}
                                className={`relative cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold transition ${
                                  selected
                                    ? "text-white"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                {selected && (
                                  <motion.span
                                    layoutId="photonPill"
                                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                                    className={`absolute inset-0 rounded-lg border ${currentTheme.accentBorder} ${currentTheme.accentBg}`}
                                  />
                                )}
                                <span className="relative z-10">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="text-slate-300">Eve Tap (p_eve)</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleNudgeEve(-1)}
                              disabled={pEvePct <= 0}
                              title="Decrease by 1%"
                              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-950 text-slate-300 hover:border-rose-400 hover:text-rose-200 disabled:opacity-35"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span
                              className={`min-w-[44px] rounded-md border px-1.5 py-0.5 text-center font-mono text-[11px] font-bold ${
                                pEvePct > 0
                                  ? "border-rose-400/50 bg-rose-500/20 text-rose-300"
                                  : "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                              }`}
                            >
                              {pEvePct}%
                            </span>
                            <button
                              type="button"
                              onClick={() => handleNudgeEve(1)}
                              disabled={pEvePct >= 100}
                              title="Increase by 1%"
                              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-950 text-slate-300 hover:border-rose-400 hover:text-rose-200 disabled:opacity-35"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={pEvePct}
                          onChange={(e) => {
                            setActivePreset("");
                            setPEvePct(Number(e.target.value));
                          }}
                          className="neon-slider neon-rose w-full"
                        />
                        <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-500">
                          <span>0%</span>
                          <span className="text-amber-400/80">44% (~11% QBER)</span>
                          <span>100%</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-violet-500/30 bg-slate-950/75 p-3">
                        <div>
                          <p className="text-xs font-semibold text-slate-100">Noisy QPU Mode</p>
                          <p className="text-[11px] text-slate-400">AerSimulator NoiseModel</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={useNoise}
                          onClick={() => {
                            setActivePreset("");
                            setUseNoise((prev) => !prev);
                          }}
                          className={`relative flex h-6 w-11 cursor-pointer items-center rounded-full border p-0.5 transition-colors ${
                            useNoise
                              ? "border-violet-400 bg-violet-500/50 shadow-[0_0_16px_rgba(139,92,246,0.6)]"
                              : "border-slate-700 bg-slate-800"
                          }`}
                        >
                          <motion.span
                            layout
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            className={`h-4 w-4 rounded-full ${
                              useNoise ? "ml-auto bg-violet-200" : "bg-slate-400"
                            }`}
                          />
                        </button>
                      </div>

                      <AnimatePresence>
                        {useNoise && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-3 overflow-hidden rounded-xl border border-violet-400/35 bg-violet-950/25 p-3.5"
                          >
                            <div className="grid grid-cols-3 gap-1">
                              {NOISE_PROFILES.map((np) => (
                                <button
                                  key={np.label}
                                  type="button"
                                  onClick={() => {
                                    setActivePreset("");
                                    setDepolPct(np.depol);
                                    setReadoutPct(np.readout);
                                  }}
                                  className={`cursor-pointer rounded-lg border py-1 font-mono text-[10px] font-bold transition ${
                                    depolPct === np.depol && readoutPct === np.readout
                                      ? "border-violet-400 bg-violet-500/30 text-violet-100"
                                      : "border-slate-700 bg-slate-950/80 text-slate-400 hover:text-slate-200"
                                  }`}
                                >
                                  {np.label}
                                </button>
                              ))}
                            </div>

                            <div>
                              <div className="mb-1.5 flex justify-between text-xs">
                                <span className="text-slate-300">Depolarizing Error</span>
                                <span className="font-mono font-bold text-violet-300">
                                  {depolPct}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={10}
                                step={0.5}
                                value={depolPct}
                                onChange={(e) => setDepolPct(Number(e.target.value))}
                                className="neon-slider neon-violet w-full"
                              />
                            </div>
                            <div>
                              <div className="mb-1.5 flex justify-between text-xs">
                                <span className="text-slate-300">Readout Error</span>
                                <span className="font-mono font-bold text-amber-300">
                                  {readoutPct}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={10}
                                step={0.5}
                                value={readoutPct}
                                onChange={(e) => setReadoutPct(Number(e.target.value))}
                                className="neon-slider neon-amber w-full"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div>
                        <label className="mb-1.5 block text-xs text-slate-300">
                          Reproducibility Seed
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={seed}
                            onChange={(e) => {
                              setActivePreset("");
                              setSeed(Number(e.target.value));
                            }}
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-cyan-200 transition focus:border-cyan-400 focus:outline-none"
                          />
                          <motion.button
                            type="button"
                            whileHover={{ rotate: 180 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={handleRandomSeed}
                            title="Generate random quantum seed"
                            className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border ${currentTheme.accentBorder} ${currentTheme.accentBg} ${currentTheme.accentText} transition hover:brightness-125`}
                          >
                            <Shuffle className="h-4 w-4" />
                          </motion.button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                            <Sliders className="h-3.5 w-3.5 text-amber-300" />
                            Audit Ratio Explorer
                          </span>
                          <span className="font-mono font-bold text-amber-300">
                            {auditRatioPct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={50}
                          step={5}
                          value={auditRatioPct}
                          onChange={(e) => setAuditRatioPct(Number(e.target.value))}
                          className="neon-slider neon-amber w-full"
                        />
                        <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                          <div className="rounded-lg bg-slate-900/90 px-2 py-1.5">
                            <span className="block text-slate-500">Check / Key</span>
                            <span className="font-bold text-slate-200">
                              {auditTradeoff.checkBits}b / {auditTradeoff.remainingKey}b
                            </span>
                          </div>
                          <div className="rounded-lg bg-slate-900/90 px-2 py-1.5">
                            <span className="block text-slate-500">Eve Escape</span>
                            <span className={`font-bold ${currentTheme.accentText}`}>
                              {auditTradeoff.pEscape.toExponential(1)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => runSimulation()}
                        disabled={loadingSim}
                        className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-4 py-3 text-sm font-extrabold transition hover:brightness-110 disabled:opacity-50 ${currentTheme.executeBtn}`}
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {loadingSim ? "Executing Circuits..." : "Execute BB84 Channel"}
                      </motion.button>

                      <div className="border-t border-slate-800 pt-4">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-slate-400">
                            <Bookmark className={`h-3.5 w-3.5 ${currentTheme.accentText}`} />
                            Saved Setups
                          </span>
                          <button
                            type="button"
                            onClick={handleSaveBookmark}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold transition hover:brightness-125 ${currentTheme.accentBorder} ${currentTheme.accentBg} ${currentTheme.accentText}`}
                          >
                            <BookmarkPlus className="h-3 w-3" />
                            Save
                          </button>
                        </div>

                        {savedBookmarks.length === 0 ? (
                          <p className="font-mono text-[10px] text-slate-500">
                            Save any custom control state here for 1-click demo replay.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {savedBookmarks.map((bm) => (
                              <div
                                key={bm.id}
                                className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-800 bg-slate-950/85 px-2.5 py-1.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => applyCustomConfig(bm)}
                                  className="truncate text-left font-mono text-[10px] text-slate-200 transition hover:text-cyan-300"
                                  title={`Load ${bm.label} (Seed ${bm.seed})`}
                                >
                                  {bm.label}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBookmark(bm.id)}
                                  className="shrink-0 cursor-pointer text-slate-500 hover:text-rose-400"
                                  aria-label="Delete bookmark"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </aside>
                )}

                <div className={projectorMode ? "lg:col-span-12" : "lg:col-span-9"}>
                  <AnimatePresence mode="wait">
                    {activeTab === "command" && simData && (
                      <motion.div
                        key="tab-command"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="space-y-6"
                      >
                        <BaselineComparator
                          baseline={pinnedBaseline}
                          current={simData}
                          currentMeta={{
                            label: activePreset || `Custom (Eve ${pEvePct}%)`,
                            nQubits,
                            pEvePct,
                            useNoise,
                            seed,
                          }}
                          onUpdatePin={handlePinBaseline}
                          onClearPin={() => setPinnedBaseline(null)}
                        />

                        <div id="sec-verdict" className="scroll-mt-24 space-y-6">
                          <ThreatHero
                            data={simData}
                            onRunSimulation={() => runSimulation()}
                            loading={loadingSim}
                          />

                          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                            {[
                              {
                                label: "Raw Photons",
                                value: simData.n_qubits,
                                suffix: "",
                                sub: "shots = 1 / qubit",
                                accent:
                                  "border-t-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]",
                                valueColor: "text-cyan-300",
                              },
                              {
                                label: "Sifted Key",
                                value: simData.sifted_length,
                                suffix: " b",
                                sub: "~50% basis match",
                                accent:
                                  "border-t-violet-400 hover:shadow-[0_0_20px_rgba(139,92,246,0.2)]",
                                valueColor: "text-violet-300",
                              },
                              {
                                label: "Check Bits Popped",
                                value: simData.sample_size,
                                suffix: " b",
                                sub: `${simData.sample_mismatches} mismatches`,
                                accent:
                                  "border-t-amber-400 hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]",
                                valueColor: "text-amber-300",
                              },
                              {
                                label: "Final Secret Key",
                                value: simData.final_key_length,
                                suffix: " b",
                                sub: `${(simData.final_key_match_rate * 100).toFixed(1)}% agreement`,
                                accent:
                                  "border-t-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]",
                                valueColor: "text-emerald-300",
                              },
                            ].map((item, idx) => (
                              <motion.div
                                key={item.label}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                whileHover={{ y: -3 }}
                                className={`rounded-2xl border border-slate-800 border-t-2 bg-slate-900/80 p-4 transition ${item.accent}`}
                              >
                                <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                                  {item.label}
                                </p>
                                <p className={`mt-1 text-2xl font-extrabold ${item.valueColor}`}>
                                  <AnimatedNumber value={item.value} suffix={item.suffix} />
                                </p>
                                <p className="mt-1 text-xs text-slate-400">{item.sub}</p>
                              </motion.div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 px-5 py-3.5 font-mono text-xs sm:grid-cols-3">
                            <div className="flex items-center gap-2.5">
                              <Gauge className={`h-4 w-4 shrink-0 ${currentTheme.accentText}`} />
                              <div>
                                <span className="block text-[10px] text-slate-400">
                                  SHOR–PRESKILL CAPACITY [1 − 2·h₂(Q)]
                                </span>
                                <span
                                  className={`text-sm font-extrabold ${
                                    Number(shorPreskill.capacityPct) > 0
                                      ? currentTheme.accentText
                                      : "text-rose-400"
                                  }`}
                                >
                                  {shorPreskill.capacityPct}%
                                </span>
                              </div>
                            </div>

                            <div>
                              <span className="block text-[10px] text-slate-400">
                                MAX EVE MUTUAL INFO [h₂(Q)]
                              </span>
                              <span className="text-sm font-extrabold text-amber-300">
                                {shorPreskill.eveInfoPct}%
                              </span>
                            </div>

                            <div>
                              <span className="block text-[10px] text-slate-400">
                                DISTILLABLE SECURE KEY ESTIMATE
                              </span>
                              <span className="text-sm font-extrabold text-emerald-300">
                                {shorPreskill.extractableBits} bits
                              </span>
                            </div>
                          </div>
                        </div>

                        <div id="sec-radar" className="scroll-mt-24 space-y-6">
                          <QberRadialGauge qber={qber} isSecure={isSecure} />

                          <SessionHistoryChart
                            history={sessionHistory}
                            onRestoreRun={(item) => applyCustomConfig(item)}
                            onClearHistory={() => {
                              setSessionHistory([]);
                              runCounterRef.current = 0;
                            }}
                          />
                        </div>

                        <div id="sec-fiber" className="scroll-mt-24">
                          <QuantumChannelVisualizer
                            photonTrace={simData.photon_trace}
                            pEvePct={pEvePct}
                            useNoise={useNoise}
                            isSecure={isSecure}
                          />
                        </div>

                        <div id="sec-stepper" className="scroll-mt-24">
                          <Bb84TimeMachine
                            photonTrace={simData.photon_trace}
                            pEvePct={pEvePct}
                            useNoise={useNoise}
                            simData={simData}
                          />
                        </div>

                        <div
                          id="sec-photons"
                          className="scroll-mt-24 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                        >
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Waves className={`h-4 w-4 ${currentTheme.accentText}`} />
                              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                                Live 12-Photon Telemetry Grid
                              </h3>
                            </div>
                            <span className={`inline-flex items-center gap-1 font-mono text-[11px] ${currentTheme.accentText}`}>
                              <Sparkles className="h-3.5 w-3.5" />
                              Click any photon to open Bloch Sphere &amp; Qiskit Circuit
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                            {simData.photon_trace.map((q, idx) => (
                              <motion.button
                                key={q.id}
                                type="button"
                                onClick={() => setSelectedPhoton(q)}
                                initial={{ opacity: 0, scale: 0.92 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: idx * 0.025 }}
                                whileHover={{ y: -3, scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                className={`cursor-pointer rounded-xl border p-3 text-left font-mono text-xs transition ${
                                  q.status === "match"
                                    ? "border-emerald-400/45 bg-emerald-500/10 hover:border-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.12)]"
                                    : q.status === "error"
                                    ? "border-rose-500/70 bg-rose-500/15 hover:border-rose-300 shadow-[0_0_16px_rgba(244,63,94,0.25)]"
                                    : "border-slate-800 bg-slate-950/60 opacity-70 hover:border-cyan-400/50 hover:opacity-100"
                                }`}
                              >
                                <div className="flex justify-between text-[10px] text-slate-400">
                                  <span>Q#{q.id}</span>
                                  <span className={`font-bold ${currentTheme.accentText}`}>{q.state}</span>
                                </div>
                                <div className="mt-1.5 text-[11px] text-slate-100">
                                  A: {q.alice_bit} [{q.alice_basis[0]}]
                                </div>
                                <div className="text-[11px] text-slate-100">
                                  B: {q.bob_bit} [{q.bob_basis[0]}]
                                </div>
                                <div className="mt-1.5 text-[10px] font-bold uppercase">
                                  {q.status === "match" && (
                                    <span className="text-emerald-400">● Kept</span>
                                  )}
                                  {q.status === "error" && (
                                    <span className="text-rose-400">▲ Disturbed</span>
                                  )}
                                  {q.status === "dropped" && (
                                    <span className="text-slate-500">○ Dropped</span>
                                  )}
                                </div>
                              </motion.button>
                            ))}
                          </div>
                        </div>

                        {!projectorMode && (
                          <div id="sec-logs" className="scroll-mt-24">
                            <SocAuditLog
                              logs={auditLogs}
                              onClear={() => setAuditLogs([])}
                            />
                          </div>
                        )}
                      </motion.div>
                    )}

                    {activeTab === "vault" && simData && (
                      <VaultPanel
                        apiBase={API_BASE}
                        simData={simData}
                        isSecure={isSecure}
                        qber={qber}
                        onLog={appendLog}
                      />
                    )}

                    {activeTab === "analytics" && (
                      <AnalyticsPanel
                        apiBase={API_BASE}
                        onLog={appendLog}
                        pendingSweep={pendingSweep}
                        onSweepStarted={() => setPendingSweep(false)}
                      />
                    )}

                    {activeTab === "lab" && (
                      <motion.div
                        key="tab-lab"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="space-y-6"
                      >
                        <StressTestSuite
                          apiBase={API_BASE}
                          onLoadCellScenario={handleLoadMatrixCell}
                          onLog={appendLog}
                        />
                        <QuantumPhysicsLab />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </main>

            <VivaDemoGuide
              open={vivaOpen}
              activeStep={vivaStep}
              onSelectStep={handleSelectVivaAct}
              onClose={() => setVivaOpen(false)}
            />

            <QuickJumpDock
              activeTab={activeTab}
              shortcutsOpen={shortcutsOpen}
              onToggleShortcuts={() => setShortcutsOpen((prev) => !prev)}
              onOpenShowcase={() => switchWorkspace("showcase")}
              vivaOpen={vivaOpen}
              onToggleViva={() => setVivaOpen((prev) => !prev)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        actions={paletteActions}
      />

      <PhotonInspectorDrawer
        photon={selectedPhoton}
        pEvePct={pEvePct}
        useNoise={useNoise}
        onClose={() => setSelectedPhoton(null)}
      />

      <ProjectDossierModal
        isOpen={dossierOpen}
        onClose={() => setDossierOpen(false)}
        onNavigateTab={(tab) => switchWorkspace("dashboard", tab)}
        themeId={theme}
      />
    </div>
  );
}