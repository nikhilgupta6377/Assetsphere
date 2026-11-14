import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef, useCallback } from "react";
import { AssetBotScene } from "./AssetBotScene.jsx";
import { botAudio } from "./soundEffects.js";
import {
  GREETINGS,
  TECH_JOKES,
  FUN_REACTIONS,
  getDailyBriefing
} from "./botDialogs.js";
import { api } from "../../services/api.js";
import { useAuth } from "../../contexts/AuthContext.jsx";
import {
  Volume2,
  VolumeX,
  X,
  Minimize2,
  Maximize2,
  Sparkles,
  Sun,
  Smile,
  Activity,
  Bot,
  ChevronRight,
  RefreshCw
} from "lucide-react";
const AssetBot = ({ currentPath, onNavigate }) => {
  const { user } = useAuth();
  const [animationState, setAnimationState] = useState("idle");
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMuted, setIsMuted] = useState(() => botAudio.getMuted());
  const [speechBubble, setSpeechBubble] = useState(null);
  const [bubbleType, setBubbleType] = useState("greeting");
  const [currentJoke, setCurrentJoke] = useState(null);
  const [isPunchlineRevealed, setIsPunchlineRevealed] = useState(false);
  const [activeTab, setActiveTab] = useState("companion");
  const [stats, setStats] = useState({
    totalAssets: 0,
    availableAssets: 0,
    pendingMaintenance: 0,
    expiringLicenses: 0,
    assignedLicenses: 0,
    availableLicenses: 0
  });
  const speechTimerRef = useRef(null);
  const sleepTimerRef = useRef(null);
  const stateResetTimerRef = useRef(null);
  const lastBubbleTimeRef = useRef(0);
  const refreshStats = useCallback(async () => {
    try {
      const [dashStats, maintRes, licDash] = await Promise.allSettled([
        api.getDashboardStats(),
        api.getMaintenanceTickets({ status: "Reported" }),
        api.getLicenseDashboard()
      ]);
      const totalAssets = dashStats.status === "fulfilled" ? dashStats.value.kpis?.totalAssets || 0 : 0;
      const availableAssets = dashStats.status === "fulfilled" ? dashStats.value.kpis?.availableAssets || 0 : 0;
      const pendingMaint = maintRes.status === "fulfilled" ? maintRes.value.tickets?.length || maintRes.value.length || 0 : 0;
      const licenseSummary = licDash.status === "fulfilled" ? licDash.value.summary || {} : {};
      const expiringLics = licenseSummary.expiring_soon || 0;
      const assignedLics = licenseSummary.assigned_licenses || 0;
      const availableLics = licenseSummary.available_licenses || 0;
      setStats({
        totalAssets,
        availableAssets,
        pendingMaintenance: pendingMaint,
        expiringLicenses: expiringLics,
        assignedLicenses: assignedLics,
        availableLicenses: availableLics
      });
    } catch {
    }
  }, []);
  useEffect(() => {
    refreshStats();
    const interval = setInterval(refreshStats, 6e4);
    return () => clearInterval(interval);
  }, [refreshStats]);
  const showBubble = useCallback((text, type = "greeting", durationMs = 6500) => {
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    setSpeechBubble(text);
    setBubbleType(type);
    lastBubbleTimeRef.current = Date.now();
    speechTimerRef.current = setTimeout(() => {
      setSpeechBubble(null);
    }, durationMs);
  }, []);
  const triggerAnimation = useCallback((state, durationMs = 3e3) => {
    if (stateResetTimerRef.current) clearTimeout(stateResetTimerRef.current);
    setAnimationState(state);
    if (state !== "sleeping") {
      stateResetTimerRef.current = setTimeout(() => {
        setAnimationState("idle");
      }, durationMs);
    }
  }, []);
  useEffect(() => {
    const resetSleepTimer = () => {
      if (animationState === "sleeping") {
        triggerAnimation("greeting", 2500);
        botAudio.playChirp();
      }
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = setTimeout(() => {
        if (!isPanelOpen) {
          setAnimationState("sleeping");
        }
      }, 45e3);
    };
    window.addEventListener("mousemove", resetSleepTimer, { passive: true });
    window.addEventListener("keydown", resetSleepTimer, { passive: true });
    resetSleepTimer();
    return () => {
      window.removeEventListener("mousemove", resetSleepTimer);
      window.removeEventListener("keydown", resetSleepTimer);
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      if (stateResetTimerRef.current) clearTimeout(stateResetTimerRef.current);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    };
  }, [animationState, isPanelOpen, triggerAnimation]);
  useEffect(() => {
    const todayStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const lastWelcome = localStorage.getItem("assetbot_last_welcome");
    if (lastWelcome !== todayStr && user) {
      localStorage.setItem("assetbot_last_welcome", todayStr);
      const timer = setTimeout(() => {
        triggerAnimation("greeting", 4e3);
        botAudio.playWave();
        const userName = user.full_name?.split(" ")[0] || "Boss";
        const msg = getDailyBriefing(stats, userName);
        showBubble(msg, "greeting", 9e3);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [user, stats, showBubble, triggerAnimation]);
  useEffect(() => {
    const now = Date.now();
    if (now - lastBubbleTimeRef.current > 35e3 && Math.random() > 0.4) {
      if (currentPath === "/maintenance" && stats.pendingMaintenance > 0) {
        triggerAnimation("alert", 3500);
        botAudio.playAlert();
        showBubble(`Boss, ${stats.pendingMaintenance} maintenance tickets need our eyes here!`, "notification");
      } else if (currentPath.startsWith("/licenses") && stats.expiringLicenses > 0) {
        triggerAnimation("alert", 3500);
        showBubble(`Heads up! ${stats.expiringLicenses} software licenses are near expiry!`, "notification");
      } else if (currentPath === "/assignments") {
        triggerAnimation("happy", 2500);
        showBubble("Custody & allocation registry is up to date!", "greeting");
      } else if (currentPath === "/scanner") {
        triggerAnimation("happy", 3e3);
        botAudio.playChirp();
        showBubble("Camera scanner online! Point at any Dixon asset tag.", "greeting");
      } else if (currentPath === "/dashboard") {
        triggerAnimation("greeting", 2500);
        const randomGreeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
        showBubble(randomGreeting, "greeting");
      }
    }
  }, [currentPath, stats, showBubble, triggerAnimation]);
  const handleRobotClick = () => {
    if (animationState === "sleeping") {
      triggerAnimation("greeting", 3e3);
      botAudio.playChirp();
      showBubble("I'm awake! Ready to help, Boss!", "greeting");
      return;
    }
    triggerAnimation("greeting", 2500);
    botAudio.playWave();
    setIsPanelOpen((prev) => !prev);
  };
  const handleMakeMeSmile = () => {
    triggerAnimation("excited", 3500);
    botAudio.playCelebration();
    const reaction = FUN_REACTIONS[Math.floor(Math.random() * FUN_REACTIONS.length)];
    showBubble(reaction, "cheer", 6e3);
  };
  const handleGoodMorning = () => {
    triggerAnimation("greeting", 3500);
    botAudio.playWave();
    const userName = user?.full_name?.split(" ")[0] || "Boss";
    const msg = getDailyBriefing(stats, userName);
    showBubble(msg, "greeting", 8e3);
  };
  const handleNewJoke = () => {
    triggerAnimation("thinking", 3e3);
    botAudio.playChirp();
    const randomJoke = TECH_JOKES[Math.floor(Math.random() * TECH_JOKES.length)];
    setCurrentJoke(randomJoke);
    setIsPunchlineRevealed(false);
    showBubble(randomJoke.setup, "joke", 6e3);
  };
  const handleToggleSound = () => {
    const newMuted = botAudio.toggleMute();
    setIsMuted(newMuted);
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("aside", { "aria-label": "Interactive Mascot", className: "fixed bottom-5 right-5 z-40 flex flex-col items-end pointer-events-none", children: [
      speechBubble && !isMinimized && /* @__PURE__ */ jsxs(
        "div",
        {
          className: `pointer-events-auto mb-2 max-w-xs md:max-w-sm rounded-2xl p-3.5 shadow-xl border backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${bubbleType === "cheer" ? "bg-gradient-to-r from-amber-500/90 to-amber-600/90 text-white border-amber-300/40 shadow-amber-500/20" : bubbleType === "notification" ? "bg-gradient-to-r from-sky-600/95 to-blue-700/95 text-white border-sky-400/40 shadow-sky-500/20" : "bg-slate-900/90 text-slate-100 border-slate-700/60 shadow-slate-950/40"}`,
          children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-2", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300", children: [
                /* @__PURE__ */ jsx(Bot, { className: "w-3.5 h-3.5 text-sky-400" }),
                /* @__PURE__ */ jsx("span", { children: "ASSET-BOT" }),
                bubbleType === "cheer" && /* @__PURE__ */ jsx(Sparkles, { className: "w-3 h-3 text-amber-200" })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: () => setSpeechBubble(null),
                  className: "text-slate-400 hover:text-white transition-colors p-0.5 rounded-full hover:bg-white/10",
                  title: "Dismiss",
                  children: /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" })
                }
              )
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-xs md:text-sm font-medium mt-1 leading-snug", children: speechBubble }),
            /* @__PURE__ */ jsx(
              "div",
              {
                className: `absolute -bottom-1.5 right-10 w-3 h-3 rotate-45 border-r border-b ${bubbleType === "cheer" ? "bg-amber-600 border-amber-300/40" : bubbleType === "notification" ? "bg-blue-700 border-sky-400/40" : "bg-slate-900 border-slate-700/60"}`
              }
            )
          ]
        }
      ),
      isMinimized ? /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => {
            setIsMinimized(false);
            triggerAnimation("greeting", 2500);
            botAudio.playWave();
          },
          className: "pointer-events-auto flex items-center gap-2 px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-sky-400 border border-sky-500/30 rounded-full shadow-lg backdrop-blur-md text-xs font-medium transition-all transform hover:scale-105 active:scale-95",
          title: "Restore ASSET-BOT",
          children: [
            /* @__PURE__ */ jsx("div", { className: "w-2 h-2 rounded-full bg-sky-400" }),
            /* @__PURE__ */ jsx("span", { children: "ASSET-BOT" }),
            /* @__PURE__ */ jsx(Maximize2, { className: "w-3 h-3 text-slate-400" })
          ]
        }
      ) : (
        /* Full 3D Mascot Character Stage */
        /* @__PURE__ */ jsxs("div", { className: "relative pointer-events-auto flex flex-col items-center group", children: [
          /* @__PURE__ */ jsx("div", { className: "w-28 h-28 md:w-32 md:h-32 relative transition-transform duration-300 hover:scale-105", children: /* @__PURE__ */ jsx(
            AssetBotScene,
            {
              animationState,
              onBotClick: handleRobotClick
            }
          ) }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 mt-0.5 px-2 py-0.5 bg-slate-900/80 backdrop-blur-md rounded-full border border-slate-800 text-[10px] text-slate-400 opacity-80 hover:opacity-100 transition-opacity", children: [
            /* @__PURE__ */ jsx("span", { className: "font-semibold tracking-wide text-sky-400", children: "ASSET-BOT" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: handleToggleSound,
                className: "p-1 hover:text-white transition-colors",
                title: isMuted ? "Unmute sounds" : "Mute sounds",
                children: isMuted ? /* @__PURE__ */ jsx(VolumeX, { className: "w-3 h-3 text-red-400" }) : /* @__PURE__ */ jsx(Volume2, { className: "w-3 h-3 text-sky-400" })
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => setIsMinimized(true),
                className: "p-1 hover:text-white transition-colors",
                title: "Minimize mascot",
                children: /* @__PURE__ */ jsx(Minimize2, { className: "w-3 h-3" })
              }
            )
          ] })
        ] })
      )
    ] }),
    isPanelOpen && !isMinimized && /* @__PURE__ */ jsxs("div", { className: "fixed bottom-24 right-6 z-50 w-88 md:w-96 bg-slate-900/95 text-slate-100 rounded-2xl shadow-2xl border border-slate-700/80 backdrop-blur-xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-4 py-3 bg-slate-800/80 border-b border-slate-700/70 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-sky-500/20", children: /* @__PURE__ */ jsx(Bot, { className: "w-4 h-4" }) }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold tracking-tight text-white", children: "ASSET-BOT" }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30", children: "Online" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400", children: "IT Companion \u2022 Dixon Technologies" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: handleToggleSound,
              className: "p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors",
              title: isMuted ? "Unmute" : "Mute",
              children: isMuted ? /* @__PURE__ */ jsx(VolumeX, { className: "w-4 h-4 text-red-400" }) : /* @__PURE__ */ jsx(Volume2, { className: "w-4 h-4 text-sky-400" })
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setIsPanelOpen(false),
              className: "p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors",
              title: "Close companion",
              children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex border-b border-slate-800 text-xs font-medium", children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setActiveTab("companion"),
            className: `flex-1 py-2 text-center transition-colors border-b-2 ${activeTab === "companion" ? "border-sky-500 text-sky-400 font-semibold bg-sky-500/5" : "border-transparent text-slate-400 hover:text-slate-200"}`,
            children: "Companion"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              setActiveTab("health");
              refreshStats();
            },
            className: `flex-1 py-2 text-center transition-colors border-b-2 ${activeTab === "health" ? "border-sky-500 text-sky-400 font-semibold bg-sky-500/5" : "border-transparent text-slate-400 hover:text-slate-200"}`,
            children: "Live Pulse"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              setActiveTab("jokes");
              if (!currentJoke) handleNewJoke();
            },
            className: `flex-1 py-2 text-center transition-colors border-b-2 ${activeTab === "jokes" ? "border-sky-500 text-sky-400 font-semibold bg-sky-500/5" : "border-transparent text-slate-400 hover:text-slate-200"}`,
            children: "Tech Fun"
          }
        )
      ] }),
      activeTab === "companion" && /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 flex items-center justify-between text-xs", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "Current Mood: " }),
            /* @__PURE__ */ jsx("span", { className: "font-semibold text-sky-400", children: animationState === "happy" ? "Ecstatic \u2728" : animationState === "thinking" ? "Deep in Thought \u{1F4AD}" : animationState === "alert" ? "High Vigilance \u26A1" : "Calibrated & Attentive \u{1F916}" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "text-[11px] text-slate-500 font-mono", children: "v2.4 PBR 3D" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: handleMakeMeSmile,
              className: "flex items-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-amber-600/10 hover:from-amber-500/20 hover:to-amber-600/20 border border-amber-500/30 text-amber-300 text-xs font-medium transition-all group active:scale-95 text-left",
              children: [
                /* @__PURE__ */ jsx(Smile, { className: "w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" }),
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("div", { className: "font-semibold", children: "Make Me Smile" }),
                  /* @__PURE__ */ jsx("div", { className: "text-[10px] text-amber-200/70", children: "Celebration cheer" })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: handleGoodMorning,
              className: "flex items-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-sky-500/10 to-blue-600/10 hover:from-sky-500/20 hover:to-blue-600/20 border border-sky-500/30 text-sky-300 text-xs font-medium transition-all group active:scale-95 text-left",
              children: [
                /* @__PURE__ */ jsx(Sun, { className: "w-4 h-4 text-sky-400 shrink-0 group-hover:scale-110 transition-transform" }),
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("div", { className: "font-semibold", children: "Good Morning" }),
                  /* @__PURE__ */ jsx("div", { className: "text-[10px] text-sky-200/70", children: "Daily briefing" })
                ] })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-slate-800/30 rounded-xl border border-slate-700/40 text-xs text-slate-300 italic", children: "\u201CA clean asset tag today keeps audit discrepancies away tomorrow.\u201D" }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("div", { className: "text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2", children: "Quick Operations" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-1.5 text-xs", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => {
                  onNavigate("/dashboard");
                  setIsPanelOpen(false);
                },
                className: "flex items-center justify-between p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 hover:text-sky-300 text-slate-300 transition-colors",
                children: [
                  /* @__PURE__ */ jsx("span", { children: "Main Dashboard" }),
                  /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-500" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => {
                  onNavigate("/licenses/dashboard");
                  setIsPanelOpen(false);
                },
                className: "flex items-center justify-between p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 hover:text-sky-300 text-slate-300 transition-colors",
                children: [
                  /* @__PURE__ */ jsx("span", { children: "Software Licenses" }),
                  /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-500" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => {
                  onNavigate("/maintenance");
                  setIsPanelOpen(false);
                },
                className: "flex items-center justify-between p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 hover:text-sky-300 text-slate-300 transition-colors",
                children: [
                  /* @__PURE__ */ jsx("span", { children: "Maintenance Board" }),
                  /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-500" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => {
                  onNavigate("/scanner");
                  setIsPanelOpen(false);
                },
                className: "flex items-center justify-between p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 hover:text-sky-300 text-slate-300 transition-colors",
                children: [
                  /* @__PURE__ */ jsx("span", { children: "QR Scanner" }),
                  /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-500" })
                ]
              }
            )
          ] })
        ] })
      ] }),
      activeTab === "health" && /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxs("span", { className: "text-xs font-semibold text-slate-300 flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(Activity, { className: "w-3.5 h-3.5 text-sky-400" }),
            "Live AssetSphere Telemetry"
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: refreshStats,
              className: "text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 transition-colors",
              title: "Refresh counts",
              children: [
                /* @__PURE__ */ jsx(RefreshCw, { className: "w-3 h-3" }),
                /* @__PURE__ */ jsx("span", { children: "Sync" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 font-medium", children: "Total IT Assets" }),
            /* @__PURE__ */ jsx("div", { className: "text-lg font-bold text-white mt-0.5", children: stats.totalAssets }),
            /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-emerald-400 mt-0.5 font-medium", children: [
              stats.availableAssets,
              " in stock"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 font-medium", children: "Pending Maintenance" }),
            /* @__PURE__ */ jsx("div", { className: "text-lg font-bold text-amber-400 mt-0.5", children: stats.pendingMaintenance }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 mt-0.5", children: "Active tickets" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 font-medium", children: "Software Expiring (30d)" }),
            /* @__PURE__ */ jsx("div", { className: "text-lg font-bold text-sky-400 mt-0.5", children: stats.expiringLicenses }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 mt-0.5", children: "Requires renewal" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 font-medium", children: "Available Licenses" }),
            /* @__PURE__ */ jsx("div", { className: "text-lg font-bold text-emerald-400 mt-0.5", children: stats.availableLicenses }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-400 mt-0.5", children: "Spare seats in stock" })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-slate-800/40 rounded-xl border border-slate-700/40 text-xs", children: stats.pendingMaintenance > 0 || stats.expiringLicenses > 0 ? /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2 text-amber-300", children: [
          /* @__PURE__ */ jsx("span", { className: "text-base leading-none", children: "\u26A0\uFE0F" }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold", children: "Items Require Attention" }),
            /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-400 mt-0.5", children: [
              stats.pendingMaintenance > 0 && `${stats.pendingMaintenance} maintenance repair(s) pending. `,
              stats.expiringLicenses > 0 && `${stats.expiringLicenses} software license(s) expiring.`
            ] })
          ] })
        ] }) : /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2 text-emerald-400", children: [
          /* @__PURE__ */ jsx("span", { className: "text-base leading-none", children: "\u2705" }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold", children: "Operational Stability: 100%" }),
            /* @__PURE__ */ jsx("div", { className: "text-[11px] text-slate-400 mt-0.5", children: "All Dixon plants reporting nominal status. No critical blockers." })
          ] })
        ] }) })
      ] }),
      activeTab === "jokes" && /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-300", children: "IT & Systems Humor" }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: handleNewJoke,
              className: "text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium transition-colors",
              children: [
                /* @__PURE__ */ jsx(RefreshCw, { className: "w-3 h-3" }),
                /* @__PURE__ */ jsx("span", { children: "Next Joke" })
              ]
            }
          )
        ] }),
        currentJoke && /* @__PURE__ */ jsxs("div", { className: "p-3.5 bg-slate-800/60 rounded-xl border border-slate-700/60 space-y-3 text-xs", children: [
          /* @__PURE__ */ jsxs("p", { className: "text-slate-200 font-medium leading-relaxed", children: [
            "\u201C",
            currentJoke.setup,
            "\u201D"
          ] }),
          isPunchlineRevealed ? /* @__PURE__ */ jsx("div", { className: "p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-300 font-semibold animate-in fade-in", children: currentJoke.punchline }) : /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => {
                setIsPunchlineRevealed(true);
                triggerAnimation("happy", 2500);
                botAudio.playChirp();
              },
              className: "w-full py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs transition-colors shadow-sm",
              children: "Reveal Punchline \u{1F604}"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-[11px] text-slate-500 text-center", children: "Clean, enterprise-appropriate sysadmin humor provided by ASSET-BOT." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "px-4 py-2.5 bg-slate-800/40 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400", children: [
        /* @__PURE__ */ jsx("span", { children: "Dixon Technologies Asset Ecosystem" }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              setIsPanelOpen(false);
              setIsMinimized(true);
            },
            className: "hover:text-slate-200 transition-colors",
            children: "Minimize mascot"
          }
        )
      ] })
    ] })
  ] });
};
export {
  AssetBot
};
