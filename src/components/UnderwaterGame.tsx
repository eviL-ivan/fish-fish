/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ComboAndPopupsOverlay,
  CompassBar,
  SpeciesAbilityButton,
  StoryChapterCard,
} from "./CompassAndStoryHud";
import FishStudioModal from "./FishStudioModal";
import GameMenuModal, { MenuTab } from "./GameMenuModal";
import GrandWorldModal from "./GrandWorldModal";
import MiniMap from "./MiniMap";
import MobileControls, { VirtualInputState } from "./MobileControls";
import NpcDialogModal from "./NpcDialogModal";
import PwaInstallPrompt from "./PwaInstallPrompt";
import ReefBuilderBar from "./ReefBuilderBar";
import WorldAtlasModal from "./WorldAtlasModal";
import { getUpgradeCost } from "@/game/progression";
import { SPECIES_ABILITIES } from "@/game/storySystem";
import { UnderwaterEngine } from "@/game/UnderwaterEngine";
import {
  BuildingTypeId,
  DEFAULT_CUSTOM_STYLE,
  FishSkinId,
  HOME_BUILD_COST,
  HOME_FURNITURE_DEFS,
  HudState,
  MerchantItemId,
  OCEAN_REGIONS,
  PLAYER_SKINS,
  UPGRADE_DEFS,
  UpgradeId,
} from "@/game/types";

function formatTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  const mStr = mins > 0 ? `${String(mins).padStart(2, "0")}:` : "";
  return `${mStr}${String(whole).padStart(2, "0")}.${tenths}`;
}

const AQUARIUM_BUBBLES = [
  { left: "2.5%", size: 9, dur: "6.8s", delay: "0s" },
  { left: "5%", size: 5, dur: "5.4s", delay: "1.6s" },
  { left: "93%", size: 11, dur: "7.2s", delay: "0.7s" },
  { left: "95.5%", size: 6, dur: "5.8s", delay: "2.4s" },
  { left: "97%", size: 8, dur: "6.4s", delay: "1.1s" },
];

const INITIAL_HUD: HudState = {
  started: false,
  showIntroStory: false,
  paused: false,
  activeSaveSlot: 1,
  saveSlots: [
    { slot: 1, empty: true, nickname: "Пустой слот 1", skin: "clownfish", level: 1, currency: 6, storyChapter: 0 },
    { slot: 2, empty: true, nickname: "Пустой слот 2", skin: "clownfish", level: 1, currency: 6, storyChapter: 0 },
    { slot: 3, empty: true, nickname: "Пустой слот 3", skin: "clownfish", level: 1, currency: 6, storyChapter: 0 },
  ],
  currency: 6,
  fishLevel: 1,
  fishXp: 0,
  fishXpNext: 25,
  upgrades: {
    speed: 1,
    stamina: 1,
    sonar: 1,
    flock: 1,
    aura: 1,
    mining: 1,
    trade: 1,
    hull: 1,
  },
  currentRegion: OCEAN_REGIONS[0],
  regionBanner: null,
  nearbyNpc: null,
  activeNpc: null,
  buildings: [],
  crabs: [],
  crabsFound: 0,
  totalCrabs: 10,
  secrets: [],
  secretsFound: 0,
  totalSecrets: 5,
  hookCapture: { active: false, progress: 0, timeLeft: 0, boatName: "" },
  inCurrentName: null,
  aboveWater: false,
  pendingFlockCount: 0,
  turboElixirTimer: 0,
  treasureMapTimer: 0,
  hoboFollowing: false,
  hoboAsked: false,
  dungeon: {
    active: false,
    nearPortal: false,
    nearReturnPortal: false,
    nearChest: false,
    nearRiddleGate: null,
    activeRiddle: null,
    stage: 1,
    stageLabel: "Зал I • Болотные Жабы",
    enemiesAlive: 0,
    chestsOpened: 0,
    totalChests: 3,
    dungeonClearedCount: 0,
    playerHp: 100,
    playerMaxHp: 100,
    weaponLevel: 1,
    armorLevel: 1,
  },
  home: {
    built: false,
    inside: false,
    nearSite: false,
    nearDoor: false,
    nearBed: false,
    nearExit: false,
    canBuild: false,
    resources: { coralWood: 0, shellStone: 0, glowCrystal: 0 },
    ownedFurniture: [],
    sleepingFade: false,
    wellRestedTimer: 0,
  },
  nearHermitCrabName: null,
  wearingShellColor: null,
  shellsStolenCount: 0,
  studioUnlocked: true,
  customStyle: { ...DEFAULT_CUSTOM_STYLE },
  activeMap: "main_ocean",
  bottlesFound: 0,
  totalBottles: 10,
  story: {
    chapterIndex: 0,
    totalChapters: 15,
    chapterRoman: "I",
    title: "Зов Рыбьей Деревушки",
    speakerName: "Сом-Старейшина Борис",
    speakerRole: "Мудрец Лагуны",
    speakerColor: "#fbbf24",
    dialogue: "«Просыпайся, малёк! Собери 5 жемчужин и загляни в Рыбью Деревушку!»",
    lore: "Начало пути в Fish Fish Live: знакомство с Лагуной и жителями Рыбьей Деревушки.",
    objectiveText: "Собери жемчужины (0/5) и поговори с жителем Деревушки",
    progress: 0,
    target: 6,
    rewardPearls: 18,
    rewardXp: 50,
    completedCampaign: false,
    waypoint: {
      label: "Рыбья Деревушка",
      x: 42,
      z: 148,
      targetMap: "main_ocean",
      targetRegionId: "fish_village",
      color: "#fbbf24",
    },
  },
  ability: {
    def: SPECIES_ABILITIES.reef_call,
    cooldownLeft: 0,
    activeLeft: 0,
    ready: true,
  },
  combo: { count: 0, multiplier: 1, timerRatio: 0, lastAction: "" },
  popups: [],
  boosting: false,
  oceanEvent: {
    id: "calm",
    title: "Спокойный Океан",
    subtitle: "Чистые течения",
    timeLeft: 26,
    accent: "#94a3b8",
    lightningFlash: 0,
  },
  boss: {
    active: false,
    name: "Древний Кракен Бездны",
    hp: 180,
    maxHp: 180,
    defeated: false,
    defeatedCount: 0,
    playerHp: 100,
    playerMaxHp: 100,
  },
  escape: {
    phase: "none",
    scenarioId: "atac_market",
    title: "Супермаркет «АТАК» — Рыбный отдел",
    locationBadge: "Исход 1 из 3",
    introText: "",
    objectiveText: "",
    hazardWarning: null,
    progress: 0,
    target: 3,
    exitOpen: false,
    escapesCompleted: [],
    trapNearbyName: null,
  },
  empire: {
    nickname: "Капитан Рыбка",
    depthZoneLabel: "Солнечная зона",
    armorId: "none",
    ownedArmors: ["none"],
    growthStage: 0,
    guildId: "none",
    guildRating: 0,
    guildWins: 0,
    tournamentWins: 0,
    kingdomOwned: false,
    kingdomUnderSiege: false,
    kingdomLost: false,
    kingdomTreasury: 0,
    siegesDefended: 0,
    ownedVehicles: [],
    activeVehicle: "none",
    ownedCompanions: [],
    activeCompanion: "none",
    geeseEggsFound: 0,
    claimedContracts: [],
    resources: {
      ironOre: 0,
      goldOre: 0,
      forestHerb: 0,
      ancientAmber: 0,
      abyssCrystal: 0,
      mithril: 0,
    },
    ownedRealEstate: [],
    realEstateIncomeVault: 0,
    forgeMiningLevel: 0,
    forgeWeaponLevel: 0,
    hotelBuffTimer: 0,
    groceryBuffTimer: 0,
    claimedClanChallenges: [],
    nearbyVenueLabel: null,
    maxDepthReached: 0,
    oresMinedEver: 0,
    herbsGatheredEver: 0,
    rareSalesEver: 0,
    hotelStaysEver: 0,
    forgeCraftsEver: 0,
    activeActivity: {
      kind: "none",
      title: "",
      subtitle: "",
      progress: 0,
      target: 1,
      timeLeft: 0,
      playerHp: 100,
      playerMaxHp: 100,
    },
  },
  unlockedAchievements: [],
  minimap: {
    playerX: 0,
    playerZ: 18,
    playerYaw: Math.PI,
    npcs: [],
    relics: [],
    crabs: [],
    boats: [],
    buildings: [],
    landmarks: [],
    activeGate: null,
    dungeonPortal: { x: 74, z: 152 },
    homeSite: { x: -18, z: 88, built: false },
  },
  pearls: 0,
  totalPearls: 28,
  relics: [],
  relicsFound: 0,
  totalRelics: 8,
  landmarksFound: [],
  quests: [],
  activeQuest: null,
  nearestRelicHint: null,
  flockCount: 0,
  maxFlockEver: 0,
  depth: 36,
  stamina: 100,
  speed: 8,
  ringsPassed: 0,
  timeMode: "day",
  dayPhaseLabel: "День",
  cameraMode: "third",
  muted: false,
  skin: "clownfish",
  toast: null,
  raceStatus: "idle",
  raceCountdown: 3,
  raceGate: 0,
  raceTotalGates: 12,
  racePosition: 1,
  raceTotalRacers: 6,
  raceTime: 0,
  bestRaceTime: null,
  raceStandings: [],
};

function StatRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-[10px] font-bold text-white/65 sm:w-22 sm:text-[11px]">
        {label}
      </span>
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-all duration-300"
            style={{
              backgroundColor: i <= value ? color : "rgba(255,255,255,0.12)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function UnderwaterGame() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<UnderwaterEngine | null>(null);
  const desktopSkinRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [menuTab, setMenuTab] = useState<MenuTab>("quests");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [homeDecorOpen, setHomeDecorOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [empireOpen, setEmpireOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [touchUiEnabled, setTouchUiEnabled] = useState(false);
  const [nickInput, setNickInput] = useState("Рыбка #1");
  const [confirmClearSlot, setConfirmClearSlot] = useState<1 | 2 | 3 | null>(null);
  const [splashPhase, setSplashPhase] = useState<"intro" | "fading" | "done">(
    "intro"
  );
  const swipeStartX = useRef<number | null>(null);

  useEffect(() => {
    setNickInput(hud.empire.nickname);
  }, [hud.empire.nickname, hud.activeSaveSlot]);

  useEffect(() => {
    const t1 = window.setTimeout(() => setSplashPhase("fading"), 1650);
    const t2 = window.setTimeout(() => setSplashPhase("done"), 2250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const detectTouch = () => {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const small = window.innerWidth < 1024;
      setTouchUiEnabled(coarse || small);
    };
    detectTouch();
    window.addEventListener("resize", detectTouch);

    const container = mountRef.current;
    if (!container) {
      return () => window.removeEventListener("resize", detectTouch);
    }

    const engine = new UnderwaterEngine(container, (nextState) => {
      setHud(nextState);
    });
    engineRef.current = engine;

    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Escape") {
        setEmpireOpen(false);
        setStudioOpen(false);
        setAtlasOpen(false);
        setBuilderOpen(false);
        setHomeDecorOpen(false);
        setViewMenuOpen(false);
        return;
      }
      if (e.code === "KeyB") {
        setBuilderOpen((prev) => !prev);
      } else if (e.code === "KeyM") {
        setAtlasOpen((prev) => !prev);
      } else if (e.code === "KeyI") {
        setEmpireOpen((prev) => !prev);
      } else if (e.code === "KeyH") {
        setPhotoMode((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("resize", detectTouch);
      window.removeEventListener("keydown", onKey);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const activeBtn = desktopSkinRefs.current[hud.skin];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [hud.skin]);

  const handleVirtualInput = React.useCallback((next: VirtualInputState) => {
    engineRef.current?.setVirtualInput(next);
  }, []);

  const handleSelectSkin = (id: FishSkinId) => {
    engineRef.current?.setSkin(id);
  };

  const handleCycleSkin = (delta: number) => {
    const idx = PLAYER_SKINS.findIndex((s) => s.id === hud.skin);
    const nextIdx =
      (idx + delta + PLAYER_SKINS.length) % PLAYER_SKINS.length;
    engineRef.current?.setSkin(PLAYER_SKINS[nextIdx].id);
  };

  const handleTitleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      swipeStartX.current = e.touches[0].clientX;
    }
  };

  const handleTitleTouchEnd = (e: React.TouchEvent) => {
    if (swipeStartX.current === null || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) > 42) {
      handleCycleSkin(dx < 0 ? 1 : -1);
    }
  };

  const handleOpenMenu = (tab: MenuTab) => {
    setBuilderOpen(false);
    setMenuTab(tab);
    engineRef.current?.setPaused(true);
  };

  const handleCloseMenu = () => {
    engineRef.current?.setPaused(false);
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    engineRef.current?.buyUpgrade(id);
  };

  const handleBuyMerchantItem = (item: MerchantItemId) => {
    engineRef.current?.buyMerchantItem(item);
  };

  const handlePlaceBuilding = (type: BuildingTypeId) => {
    const ok = engineRef.current?.placeBuilding(type);
    if (ok) setBuilderOpen(false);
  };

  const currentSkinIndex = Math.max(
    0,
    PLAYER_SKINS.findIndex((s) => s.id === hud.skin)
  );
  const currentSkin = PLAYER_SKINS[currentSkinIndex] ?? PLAYER_SKINS[0];

  const isRacing =
    hud.raceStatus === "countdown" || hud.raceStatus === "racing";

  const canBuyAnyUpgrade = UPGRADE_DEFS.some(
    (u) =>
      hud.upgrades[u.id] < u.maxLevel &&
      hud.currency >= getUpgradeCost(u.id, hud.upgrades[u.id])
  );

  return (
    <div className="fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#041d31]">
      {/* Live 3D Ocean / Aquarium Canvas */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Subtle depth edge vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 55% 45%, transparent 58%, rgba(2, 14, 28, 0.42) 100%)",
        }}
      />

      {/* ================================================================ */}
      {/* CINEMATIC ANIMATED SPLASH INTRO (tap anywhere to skip)           */}
      {/* ================================================================ */}
      {splashPhase !== "done" && !hud.started && (
        <div
          onClick={() => setSplashPhase("done")}
          className={`absolute inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#063959] via-[#041d31] to-[#020c1b] transition-opacity duration-600 ${
            splashPhase === "fading"
              ? "pointer-events-none opacity-0"
              : "opacity-100"
          }`}
        >
          {/* Illustrated Ocean Tavern Backdrop + Volumetric Scrim */}
          <img
            src="/art/tavern-banner.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/40 to-slate-950/85" />

          {/* Sweeping underwater volumetric light shafts */}
          <div className="animate-shimmer-beam pointer-events-none absolute -top-24 left-1/4 h-[140vh] w-36 bg-gradient-to-b from-cyan-200/30 via-teal-300/10 to-transparent blur-2xl" />
          <div className="animate-shimmer-beam pointer-events-none absolute -top-24 right-1/4 h-[140vh] w-28 bg-gradient-to-b from-sky-200/25 via-cyan-300/10 to-transparent blur-2xl" />

          {/* Glowing Abyssal Emblem + Title Reveal */}
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40 opacity-40" />
              <span className="absolute inset-2 rounded-full border border-cyan-200/50 bg-cyan-400/10 backdrop-blur-md" />
              <svg
                viewBox="0 0 64 64"
                className="relative h-10 w-10 text-cyan-200 drop-shadow-[0_0_16px_rgba(34,211,238,0.85)]"
                fill="none"
              >
                <path
                  d="M12 32C20 18 38 16 52 32C38 48 20 46 12 32Z"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  d="M12 32L4 22V42L12 32Z"
                  fill="currentColor"
                  opacity="0.85"
                />
                <circle cx="40" cy="30" r="3" fill="#ffd60a" />
              </svg>
            </div>

            <div className="text-[11px] font-extrabold tracking-[0.38em] text-cyan-300/85 uppercase">
              Рыбья-Рыбья Жизнь
            </div>
            <h1 className="animate-splash-title mt-2 bg-gradient-to-r from-white via-cyan-100 to-teal-300 bg-clip-text text-3xl font-black text-transparent sm:text-6xl">
              FISH FISH LIVE
            </h1>
            <div className="mt-4 h-0.5 w-36 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-full animate-pulse bg-gradient-to-r from-cyan-400 via-teal-200 to-amber-300" />
            </div>
            <div className="mt-4 text-[11px] font-semibold tracking-widest text-white/45 uppercase">
              Погружение в 3D-аквариум...
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MOBILE-OPTIMIZED EDITORIAL AQUARIUM MAIN MENU                    */}
      {/* ================================================================ */}
      {!hud.started && (
        <div
          onTouchStart={handleTitleTouchStart}
          onTouchEnd={handleTitleTouchEnd}
          className="pointer-events-none absolute inset-0 flex flex-col justify-between px-3 pt-[max(0.65rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 lg:p-6"
        >
          {/* Beveled Aquarium Glass Perimeter & Specular Reflection */}
          <div
            className="pointer-events-none absolute inset-1.5 rounded-[1.5rem] border border-cyan-100/25 shadow-[inset_0_0_70px_rgba(34,211,238,0.22),inset_0_1px_0_rgba(255,255,255,0.45)] sm:inset-3 sm:rounded-[2rem]"
            style={{
              background:
                "linear-gradient(120deg, rgba(255,255,255,0.1) 0%, transparent 18%, transparent 82%, rgba(165,243,252,0.08) 100%)",
            }}
          />

          {/* Subtle Rising Airstone Bubbles along Glass Edges */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {AQUARIUM_BUBBLES.map((b, idx) => (
              <span
                key={idx}
                className="aquarium-bubble absolute -bottom-4 rounded-full border border-cyan-100/50 bg-cyan-200/15"
                style={
                  {
                    left: b.left,
                    width: `${b.size}px`,
                    height: `${b.size}px`,
                    "--dur": b.dur,
                    "--delay": b.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Top Bar: Compact on mobile, editorial on desktop */}
          <div className="relative z-10 flex flex-col gap-2 px-1.5 pt-1 sm:px-2">
            <div className="flex items-center justify-between gap-2 sm:items-start">
              <div className="min-w-0">
                <div className="hidden text-[10px] font-extrabold tracking-[0.28em] text-cyan-200/80 uppercase sm:block">
                  Рыбья-Рыбья Жизнь • 54 рыбы • 21 локация • Дно 1000м • Деревни и Кланы
                </div>
                <h1 className="truncate bg-gradient-to-r from-white via-cyan-100 to-teal-300 bg-clip-text text-xl font-black tracking-tight text-transparent sm:mt-0.5 sm:text-4xl lg:text-5xl">
                  FISH FISH LIVE
                </h1>
              </div>

              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="cursor-pointer rounded-full border border-fuchsia-300/55 bg-fuchsia-500/28 px-3 py-1.5 text-[11px] font-black text-fuchsia-100 backdrop-blur-md transition hover:bg-fuchsia-500/45 sm:px-4 sm:py-2 sm:text-xs"
                >
                  Кастом рыбы
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.dropAquariumFood()}
                  className="cursor-pointer rounded-full border border-amber-200/35 bg-slate-950/50 px-3 py-1.5 text-[11px] font-bold text-amber-100 backdrop-blur-md transition hover:bg-amber-400/25 sm:px-4 sm:py-2 sm:text-xs"
                >
                  Корм
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleTimeMode()}
                  className="cursor-pointer rounded-full border border-white/20 bg-slate-950/50 px-3 py-1.5 text-[11px] font-bold text-white/90 backdrop-blur-md transition hover:bg-white/15 sm:px-4 sm:py-2 sm:text-xs"
                >
                  {hud.dayPhaseLabel}
                </button>
              </div>
            </div>

            {/* Smart PWA Install Banner (Android Chrome native prompt + iOS Safari guide) */}
            <PwaInstallPrompt />
          </div>

          {/* BIG, UNMISTAKABLE LEFT / RIGHT ARROWS FOR SWITCHING FISH (Mobile + Desktop!) */}
          <div className="pointer-events-none absolute top-[32%] right-2.5 left-2.5 z-20 flex -translate-y-1/2 items-center justify-between sm:top-[35%] sm:right-4 sm:left-4 lg:top-1/2 lg:right-8 lg:left-[350px]">
            <button
              type="button"
              aria-label="Предыдущая рыбка"
              onClick={() => handleCycleSkin(-1)}
              className="pointer-events-auto flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-cyan-200/40 bg-slate-950/55 text-white shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:scale-105 hover:border-cyan-300 hover:bg-cyan-400/25 active:scale-90 sm:h-16 sm:w-16"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 sm:h-8 sm:w-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              aria-label="Следующая рыбка"
              onClick={() => handleCycleSkin(1)}
              className="pointer-events-auto flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-cyan-200/40 bg-slate-950/55 text-white shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:scale-105 hover:border-cyan-300 hover:bg-cyan-400/25 active:scale-90 sm:h-16 sm:w-16"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 sm:h-8 sm:w-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          {/* DESKTOP MIDDLE: Left compact dossier so the Hero 3D Fish sits dead-center! */}
          <div className="relative z-10 my-auto hidden items-center justify-between px-2 lg:flex">
            <div className="pointer-events-auto w-full max-w-[315px] rounded-3xl border border-white/15 bg-slate-950/55 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold tracking-[0.18em] text-cyan-300 uppercase">
                  {currentSkin.title}
                </span>
                <span className="rounded-full border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[10px] font-extrabold text-cyan-200">
                  {currentSkinIndex + 1} / {PLAYER_SKINS.length}
                </span>
              </div>

              <h2 className="mt-1 text-2xl font-black text-white">
                {currentSkin.name}
              </h2>

              <div className="mt-1 inline-block rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-bold text-cyan-100">
                Старт: {currentSkin.startRegionName}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-cyan-50/80">
                {currentSkin.storyText}
              </p>

              <div className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-[11px] font-bold text-cyan-100">
                {currentSkin.conditionNote}
              </div>

              <div className="mt-3.5 space-y-2">
                <StatRow
                  label="Скорость"
                  value={currentSkin.stats.speed}
                  color="#38bdf8"
                />
                <StatRow
                  label="Выносливость"
                  value={currentSkin.stats.stamina}
                  color="#34d399"
                />
                <StatRow
                  label="Сонар / Усы"
                  value={currentSkin.stats.sonar}
                  color="#fbbf24"
                />
                <StatRow
                  label="Свечение"
                  value={currentSkin.stats.glow}
                  color="#c084fc"
                />
              </div>

              {/* 3 Save Slots Selector (Desktop) */}
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold tracking-widest text-cyan-200/80 uppercase">
                  <span>Ячейки сохранения</span>
                  <span className="text-amber-200">Слот #{hud.activeSaveSlot}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {hud.saveSlots.map((s) => {
                    const active = hud.activeSaveSlot === s.slot;
                    return (
                      <div
                        key={s.slot}
                        className={`relative flex flex-col rounded-xl border p-1.5 text-left transition ${
                          active
                            ? "border-amber-300 bg-amber-400/18"
                            : "border-white/12 bg-white/[0.04] hover:bg-white/10"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmClearSlot(null);
                            engineRef.current?.selectSaveSlot(s.slot);
                          }}
                          className="w-full cursor-pointer text-left"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-amber-200">
                              #{s.slot}
                            </span>
                            {!s.empty && (
                              <span className="font-mono text-[9px] font-bold text-cyan-200">
                                Ур.{s.level}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-[10px] font-extrabold text-white">
                            {s.empty ? "Пустой" : s.nickname}
                          </div>
                          <div className="font-mono text-[9px] text-white/55">
                            {s.empty ? "Новая игра" : `${s.currency} ж.`}
                          </div>
                        </button>
                        {!s.empty && (
                          <button
                            type="button"
                            title="Очистить слот"
                            onClick={() => {
                              if (confirmClearSlot === s.slot) {
                                engineRef.current?.clearSaveSlot(s.slot);
                                setConfirmClearSlot(null);
                              } else {
                                setConfirmClearSlot(s.slot);
                              }
                            }}
                            className={`mt-1 w-full cursor-pointer rounded py-0.5 text-[9px] font-black ${
                              confirmClearSlot === s.slot
                                ? "bg-rose-500 text-white"
                                : "bg-white/8 text-rose-200/80 hover:bg-rose-500/30"
                            }`}
                          >
                            {confirmClearSlot === s.slot ? "Точно?" : "Сброс"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/75 px-3 py-1.5">
                <span className="text-[10px] font-extrabold tracking-wider text-cyan-300 uppercase">
                  Ник
                </span>
                <input
                  type="text"
                  maxLength={20}
                  value={nickInput}
                  onChange={(e) => {
                    setNickInput(e.target.value);
                    engineRef.current?.setNickname(e.target.value);
                  }}
                  className="w-full bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/35"
                  placeholder="Введи ник..."
                />
              </div>

              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="cursor-pointer rounded-2xl border border-fuchsia-300/50 bg-fuchsia-500/22 px-3.5 py-3 text-xs font-black text-fuchsia-100 transition hover:bg-fuchsia-500/38"
                >
                  Кастом
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startGame()}
                  className="flex-1 cursor-pointer rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 py-3 text-sm font-black tracking-wide text-slate-950 shadow-[0_8px_28px_rgba(45,212,191,0.42)] transition hover:scale-[1.015] hover:brightness-110 active:scale-[0.985]"
                >
                  Начать игру
                </button>
              </div>
            </div>
          </div>

          {/* MOBILE & TABLET BOTTOM SHEET (compact 100dvh-safe card so Start CTA ALWAYS fits!) */}
          <div className="pointer-events-auto relative z-10 flex shrink-0 flex-col gap-1.5 px-0.5 lg:hidden">
            {/* Compact Species Pagination Dots + Counter right below the centered 3D fish */}
            <div className="flex items-center justify-center gap-1.5">
              <span className="shrink-0 rounded-full border border-white/15 bg-slate-950/65 px-2 py-0.5 font-mono text-[10px] font-extrabold text-cyan-200 backdrop-blur-md">
                {currentSkinIndex + 1}/{PLAYER_SKINS.length}
              </span>
              <div className="flex max-w-[78vw] items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-1 backdrop-blur-md no-scrollbar">
                {PLAYER_SKINS.map((s) => {
                  const active = hud.skin === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={s.name}
                      onClick={() => handleSelectSkin(s.id)}
                      className={`h-2 shrink-0 cursor-pointer rounded-full transition-all ${
                        active
                          ? "w-5 bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.85)]"
                          : "w-2 bg-white/30"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Compact Mobile Fish Info + Guaranteed Visible Start CTA */}
            <div className="rounded-2xl border border-white/15 bg-slate-950/72 px-3 py-2.5 shadow-2xl backdrop-blur-xl sm:p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[9px] font-extrabold tracking-widest text-cyan-300 uppercase">
                    {currentSkin.title}
                  </div>
                  <h2 className="truncate text-base leading-tight font-black text-white sm:text-lg">
                    {currentSkin.name}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-cyan-100">
                  {currentSkin.startRegionName}
                </span>
              </div>

              <p className="mt-1 line-clamp-1 text-[11px] leading-snug text-cyan-50/80 sm:line-clamp-2">
                {currentSkin.conditionNote}
              </p>

              {/* Ultra-Compact 2x2 Stats Grid */}
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                <StatRow
                  label="Скорость"
                  value={currentSkin.stats.speed}
                  color="#38bdf8"
                />
                <StatRow
                  label="Выносл."
                  value={currentSkin.stats.stamina}
                  color="#34d399"
                />
                <StatRow
                  label="Сонар"
                  value={currentSkin.stats.sonar}
                  color="#fbbf24"
                />
                <StatRow
                  label="Свечение"
                  value={currentSkin.stats.glow}
                  color="#c084fc"
                />
              </div>

              {/* Compact Mobile Save Slots + Nickname Row */}
              <div className="mt-2 grid grid-cols-3 gap-1">
                {hud.saveSlots.map((s) => {
                  const active = hud.activeSaveSlot === s.slot;
                  return (
                    <button
                      key={s.slot}
                      type="button"
                      onClick={() => engineRef.current?.selectSaveSlot(s.slot)}
                      className={`cursor-pointer rounded-lg border px-2 py-1 text-left transition ${
                        active
                          ? "border-amber-300 bg-amber-400/20 text-white"
                          : "border-white/12 bg-white/5 text-white/75"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] font-black">
                        <span className="text-amber-200">Слот {s.slot}</span>
                        {!s.empty && <span className="text-cyan-200">Ур.{s.level}</span>}
                      </div>
                      <div className="truncate text-[10px] font-bold">
                        {s.empty ? "Пустой" : s.nickname}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1">
                <span className="text-[10px] font-extrabold text-cyan-300 uppercase">
                  Ник:
                </span>
                <input
                  type="text"
                  maxLength={20}
                  value={nickInput}
                  onChange={(e) => {
                    setNickInput(e.target.value);
                    engineRef.current?.setNickname(e.target.value);
                  }}
                  className="w-full bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/35"
                  placeholder="Твоё имя рыбки..."
                />
              </div>

              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="cursor-pointer rounded-xl border border-fuchsia-300/50 bg-fuchsia-500/25 px-3 py-2.5 text-xs font-black text-fuchsia-100 active:scale-95"
                >
                  Кастом
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startGame()}
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 py-2.5 text-sm font-black tracking-wide text-slate-950 shadow-[0_6px_22px_rgba(45,212,191,0.42)] active:scale-[0.98]"
                >
                  Начать игру
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP BOTTOM RAIL (single sleek scrollable strip for all 13 species!) */}
          <div className="pointer-events-auto relative z-10 hidden px-2 pb-1 lg:block">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {PLAYER_SKINS.map((s) => {
                const active = hud.skin === s.id;
                return (
                  <button
                    key={s.id}
                    ref={(el) => {
                      desktopSkinRefs.current[s.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectSkin(s.id)}
                    className={`flex w-[142px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-2.5 py-2 text-left backdrop-blur-md transition ${
                      active
                        ? "border-cyan-300 bg-slate-950/88 shadow-[0_0_24px_rgba(34,211,238,0.32)]"
                        : "border-white/15 bg-slate-950/48 hover:border-white/30 hover:bg-slate-950/68"
                    }`}
                  >
                    <div className="flex shrink-0 -space-x-1">
                      {s.swatch.slice(0, 2).map((hex, i) => (
                        <span
                          key={i}
                          className="h-3 w-3 rounded-full border border-white/40"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-extrabold text-white">
                        {s.name}
                      </div>
                      <div className="truncate text-[9px] text-white/55">
                        {s.startRegionName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* STARTING ORIGIN STORY PROLOGUE OVERLAY                           */}
      {/* ================================================================ */}
      {hud.started && hud.showIntroStory && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-cyan-200/25 bg-slate-950/90 p-5 text-center shadow-2xl backdrop-blur-xl sm:p-7">
            <div className="text-[11px] font-extrabold tracking-[0.25em] text-cyan-300 uppercase">
              Глава I • {currentSkin.startRegionName}
            </div>
            <h2 className="mt-2 text-3xl font-black text-white">
              {currentSkin.storyTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-cyan-50/90 sm:text-base">
              {currentSkin.storyText}
            </p>
            <div className="mt-4 text-xs font-semibold text-white/55">
              Ты начинаешь соло. Оглянись вокруг: в океане тебя ждут потоки,
              руины, бездонные расщелины, редкие крабы, кальмары-торговцы и
              рыбацкие лодки у поверхности.
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.dismissIntroStory()}
              className="mt-6 cursor-pointer rounded-2xl bg-white px-8 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-cyan-100"
            >
              Выплыть в океан <span className="hidden lg:inline">(Пробел)</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* CINEMATIC DEPTH / BOOST ATMOSPHERE VIGNETTE                      */}
      {/* ================================================================ */}
      {hud.started && !hud.showIntroStory && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] transition-opacity duration-300"
          style={{
            boxShadow: hud.boosting
              ? "inset 0 0 90px rgba(56, 189, 248, 0.34)"
              : hud.depth > 62
                ? "inset 0 0 110px rgba(7, 16, 48, 0.55)"
                : "inset 0 0 60px rgba(2, 16, 36, 0.22)",
          }}
        />
      )}

      {/* STORM LIGHTNING SKY FLASH OVERLAY */}
      {hud.started && hud.oceanEvent.lightningFlash > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 z-[6] bg-sky-100"
          style={{ opacity: hud.oceanEvent.lightningFlash * 0.42 }}
        />
      )}

      {/* PHOTO MODE EXIT PILL */}
      {hud.started && !hud.showIntroStory && photoMode && (
        <button
          type="button"
          onClick={() => setPhotoMode(false)}
          className="pointer-events-auto absolute top-3 right-3 z-30 cursor-pointer rounded-full border border-white/25 bg-slate-950/60 px-4 py-1.5 text-xs font-bold text-white/85 backdrop-blur-md transition hover:bg-slate-950/85"
        >
          Показать интерфейс [H]
        </button>
      )}

      {/* ================================================================ */}
      {/* IN-GAME ZERO-OVERLAP HUD                                         */}
      {/* ================================================================ */}
      {hud.started && !hud.showIntroStory && !photoMode && (
        <>
          {/* TOP-CENTER COMPASS WITH STORY WAYPOINT (cleanly below top action bar, zero overlap!) */}
          {!hud.paused &&
            !hud.home.inside &&
            !hud.dungeon.active &&
            hud.escape.phase === "none" && (
            <div className="pointer-events-none absolute top-16 left-1/2 z-10 -translate-x-1/2">
              <CompassBar
                playerX={hud.minimap.playerX}
                playerZ={hud.minimap.playerZ}
                playerYaw={hud.minimap.playerYaw}
                activeMap={hud.activeMap}
                story={hud.story}
              />
            </div>
          )}

          {/* STRICT NON-OVERLAPPING TOP LAYOUT */}
          <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-start justify-between gap-3">
            {/* TOP-LEFT COLUMN: Stats Strip -> Active Quest -> Flock Invite */}
            <div className="flex flex-col items-start gap-2">
              <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-950/65 px-3 py-2 text-xs font-bold whitespace-nowrap shadow-lg backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => handleOpenMenu("upgrades")}
                  className="cursor-pointer rounded-lg bg-cyan-400/20 px-2 py-0.5 font-mono text-[11px] font-black text-cyan-200 hover:bg-cyan-400/35"
                >
                  УР.{hud.fishLevel}
                </button>
                <button
                  type="button"
                  onClick={() => setEmpireOpen(true)}
                  title="Изменить Ник, Броню, Рост и Королевство"
                  className="max-w-[115px] cursor-pointer truncate font-black text-white hover:text-amber-200 sm:max-w-[180px]"
                >
                  {hud.empire.nickname}
                </button>
                <span className="text-white/20">|</span>
                <span className="text-amber-200">{hud.currency} ж.</span>
                <span className="hidden text-white/20 md:inline">|</span>
                <span className="hidden text-sky-200 md:inline">
                  {hud.aboveWater
                    ? hud.empire.depthZoneLabel
                    : `${hud.depth} м • ${hud.empire.depthZoneLabel}`}
                </span>
              </div>

              {/* 5-Chapter Story Campaign Tracker (hidden inside Escape Tank for clean unobstructed framing!) */}
              {!isRacing &&
                !hud.paused &&
                !hud.activeNpc &&
                hud.escape.phase === "none" && (
                  <StoryChapterCard
                    story={hud.story}
                    onNavigate={() =>
                      engineRef.current?.navigateToStoryObjective()
                    }
                    onOpenJournal={() => handleOpenMenu("story")}
                  />
                )}

              {/* Live Ocean Event Banner (Pearl Shower / Ghost Galleon / Firefly Tide / Storm!) */}
              {!isRacing &&
                !hud.paused &&
                !hud.activeNpc &&
                hud.activeMap === "main_ocean" &&
                !hud.dungeon.active &&
                !hud.home.inside &&
                hud.escape.phase === "none" &&
                hud.oceanEvent.id !== "calm" && (
                  <div className="pointer-events-auto w-full max-w-[270px] rounded-2xl border border-cyan-300/45 bg-slate-950/75 px-3.5 py-2 shadow-lg backdrop-blur-md">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-black tracking-[0.16em] uppercase"
                        style={{ color: hud.oceanEvent.accent }}
                      >
                        Событие • {hud.oceanEvent.timeLeft}с
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          engineRef.current?.triggerNextOceanEvent()
                        }
                        className="cursor-pointer rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white/75 hover:bg-white/20"
                      >
                        След.
                      </button>
                    </div>
                    <div className="mt-0.5 text-xs font-black text-white">
                      {hud.oceanEvent.title}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-cyan-100/75">
                      {hud.oceanEvent.subtitle}
                    </p>
                  </div>
                )}

              {/* Active Side Quest (desktop cleanly nested below story card, hidden inside Escape Tank) */}
              {!isRacing &&
                !hud.paused &&
                !hud.activeNpc &&
                hud.escape.phase === "none" &&
                hud.activeQuest && (
                <button
                  type="button"
                  onClick={() => handleOpenMenu("quests")}
                  className="pointer-events-auto hidden w-full max-w-[270px] cursor-pointer rounded-2xl border border-white/12 bg-slate-950/50 px-3.5 py-2.5 text-left backdrop-blur-md transition hover:border-cyan-300/40 hover:bg-slate-950/70 md:block"
                >
                  <div className="flex items-center justify-between text-[10px] font-extrabold tracking-widest text-cyan-300/85 uppercase">
                    <span>Текущая цель</span>
                    <span className="font-mono text-amber-200">
                      +{hud.activeQuest.reward} ж.
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold text-white">
                    {hud.activeQuest.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-cyan-400"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (hud.activeQuest.progress /
                                Math.max(1, hud.activeQuest.target)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-white/65">
                      {hud.activeQuest.progress}/{hud.activeQuest.target}
                    </span>
                  </div>
                </button>
              )}

              {/* Optional Flock Invite Prompt (Solo OR Flock by your choice!) */}
              {!isRacing && !hud.paused && hud.pendingFlockCount > 0 && (
                <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-cyan-300/40 bg-slate-950/75 px-3.5 py-2 text-xs font-bold text-cyan-50 shadow-lg backdrop-blur-md">
                  <span>
                    {hud.pendingFlockCount} рыб просятся в стаю
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.acceptFlockInvites()}
                    className="cursor-pointer rounded-lg bg-cyan-400 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:brightness-110"
                  >
                    Принять <span className="hidden lg:inline">[G]</span>
                  </button>
                </div>
              )}

              {/* Compact Home-Building Resource Tracker (until house is built, hidden in Escape/Dungeon!) */}
              {!hud.home.built &&
                !hud.dungeon.active &&
                hud.escape.phase === "none" &&
                !isRacing && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-300/30 bg-slate-950/70 px-3 py-1.5 text-[10px] font-extrabold text-emerald-100 backdrop-blur-md">
                  <span className="text-emerald-300 uppercase">Ресурсы дома:</span>
                  <span>
                    Коралл {hud.home.resources.coralWood}/
                    {HOME_BUILD_COST.coralWood}
                  </span>
                  <span>•</span>
                  <span>
                    Ракушки {hud.home.resources.shellStone}/
                    {HOME_BUILD_COST.shellStone}
                  </span>
                  <span>•</span>
                  <span>
                    Кристаллы {hud.home.resources.glowCrystal}/
                    {HOME_BUILD_COST.glowCrystal}
                  </span>
                </div>
              )}

              {hud.home.wellRestedTimer > 0 && (
                <div className="rounded-full border border-amber-300/45 bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-md">
                  Бодрый сон (+20% скорость): {hud.home.wellRestedTimer}с
                </div>
              )}

              {hud.wearingShellColor && (
                <div className="flex items-center gap-1.5 rounded-full border border-pink-300/40 bg-slate-950/70 px-3 py-1 text-[11px] font-extrabold text-pink-100 backdrop-blur-md">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/60"
                    style={{ backgroundColor: hud.wearingShellColor }}
                  />
                  <span>Угнанная ракушка на спине ({hud.shellsStolenCount})</span>
                </div>
              )}

              {hud.empire.nearbyVenueLabel && !isRacing && (
                <button
                  type="button"
                  onClick={() => {
                    setBuilderOpen(false);
                    setStudioOpen(false);
                    setAtlasOpen(false);
                    setEmpireOpen(true);
                  }}
                  className="pointer-events-auto cursor-pointer rounded-2xl border border-amber-300/60 bg-amber-500/20 px-3.5 py-1.5 text-left text-[11px] font-black text-amber-100 shadow-lg backdrop-blur-md transition hover:bg-amber-400/35"
                >
                  Рядом: {hud.empire.nearbyVenueLabel} • Нажми, чтобы зайти
                </button>
              )}

              {hud.escape.trapNearbyName && hud.escape.phase === "none" && (
                <div className="rounded-2xl border border-rose-400/60 bg-rose-950/80 px-3.5 py-1.5 text-[11px] font-black text-rose-100 shadow-lg backdrop-blur-md">
                  Осторожно! Рядом {hud.escape.trapNearbyName} — не попадись на приманку!
                </div>
              )}

              {/* Active Jetstream Current / Hobo Stink Curse / Dungeon Combat Status / Buffs */}
              {hud.hoboFollowing && (
                <div className="rounded-2xl border border-lime-400/50 bg-lime-950/75 px-3.5 py-1.5 text-[11px] font-extrabold text-lime-200 shadow-lg backdrop-blur-md">
                  Дымок вони Бродяги • Купи мыло у Булька или прыгни из воды 3 раза!
                </div>
              )}

              {hud.dungeon.active && (
                <div className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl border border-violet-300/40 bg-slate-950/80 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-black text-violet-200">
                      {hud.dungeon.stageLabel}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-amber-300">
                      Сундуки: {hud.dungeon.chestsOpened}/{hud.dungeon.totalChests}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold text-rose-300 uppercase">
                      HP
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-150"
                        style={{
                          width: `${Math.round(
                            (hud.dungeon.playerHp /
                              Math.max(1, hud.dungeon.playerMaxHp)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-black text-white">
                      {hud.dungeon.playerHp}/{hud.dungeon.playerMaxHp}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-cyan-100/75">
                    <span>Врагов в подземелье: {hud.dungeon.enemiesAlive}</span>
                    <span>Волна Ур.{hud.dungeon.weaponLevel}</span>
                  </div>
                </div>
              )}

              {hud.inCurrentName && (
                <div className="rounded-full border border-cyan-300/45 bg-cyan-500/25 px-3.5 py-1 text-[11px] font-extrabold text-cyan-100 backdrop-blur-md">
                  Поток: {hud.inCurrentName}
                </div>
              )}

              {hud.nearestRelicHint && !isRacing && (
                <div className="rounded-full border border-amber-300/40 bg-amber-500/20 px-3.5 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-md">
                  Поблизости: {hud.nearestRelicHint.name} (
                  {hud.nearestRelicHint.distance} м)
                </div>
              )}

              {(hud.turboElixirTimer > 0 || hud.treasureMapTimer > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {hud.turboElixirTimer > 0 && (
                    <span className="rounded-full border border-fuchsia-300/40 bg-fuchsia-500/25 px-3 py-1 text-[11px] font-extrabold text-fuchsia-100 backdrop-blur-md">
                      Турбо-эликсир: {hud.turboElixirTimer}с
                    </span>
                  )}
                  {hud.treasureMapTimer > 0 && (
                    <span className="rounded-full border border-amber-300/40 bg-amber-500/25 px-3 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-md">
                      Карта сокровищ: {hud.treasureMapTimer}с
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* TOP-RIGHT ROW: Clean Single-Row AAA Action Bar (never wraps on desktop!) */}
            <div className="pointer-events-auto relative flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenMenu("quests")}
                className="relative cursor-pointer rounded-xl border border-white/20 bg-slate-950/65 px-3 py-2 text-xs font-extrabold text-white backdrop-blur-md transition hover:bg-white/15"
              >
                Меню
                {canBuyAnyUpgrade && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
                )}
              </button>

              {!isRacing && (
                <button
                  type="button"
                  onClick={() => {
                    setBuilderOpen(false);
                    setEmpireOpen(false);
                    setAtlasOpen(false);
                    setStudioOpen((v) => !v);
                  }}
                  className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-black backdrop-blur-md transition ${
                    studioOpen
                      ? "border-fuchsia-300 bg-fuchsia-500/35 text-fuchsia-50"
                      : "border-fuchsia-300/45 bg-slate-950/65 text-fuchsia-200 hover:bg-fuchsia-500/20"
                  }`}
                >
                  Кастом
                </button>
              )}

              {!isRacing && (
                <button
                  type="button"
                  onClick={() => {
                    setBuilderOpen(false);
                    setStudioOpen(false);
                    setAtlasOpen(false);
                    setEmpireOpen((v) => !v);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-black backdrop-blur-md transition ${
                    hud.empire.kingdomUnderSiege
                      ? "animate-pulse border-rose-300 bg-rose-500/80 text-white"
                      : empireOpen
                        ? "border-amber-300 bg-amber-400/30 text-amber-50"
                        : "border-amber-300/45 bg-slate-950/65 text-amber-200 hover:bg-amber-400/20"
                  }`}
                >
                  {hud.empire.kingdomUnderSiege ? "ОСАДА!" : "Город"}
                </button>
              )}

              {hud.empire.activeVehicle !== "none" && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.exitVehicle()}
                  className="cursor-pointer rounded-xl border border-rose-300/50 bg-rose-500/25 px-3 py-2 text-xs font-black text-rose-100 backdrop-blur-md hover:bg-rose-500/40"
                >
                  Выйти из авто
                </button>
              )}

              {!isRacing && (
                <button
                  type="button"
                  onClick={() => {
                    setBuilderOpen(false);
                    setStudioOpen(false);
                    setEmpireOpen(false);
                    setAtlasOpen((a) => !a);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition ${
                    atlasOpen
                      ? "border-cyan-300 bg-cyan-500/30 text-cyan-50"
                      : "border-cyan-300/35 bg-slate-950/60 text-cyan-200 hover:bg-cyan-500/20"
                  }`}
                >
                  Карта
                </button>
              )}

              {hud.escape.phase === "escaping" && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.abortEscapeToOcean()}
                  className="cursor-pointer rounded-xl border border-amber-300/45 bg-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100 backdrop-blur-md transition hover:bg-amber-500/35"
                >
                  В Океан
                </button>
              )}

              {!isRacing && hud.activeMap !== "main_ocean" && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.travelToMap("main_ocean")}
                  className="cursor-pointer rounded-xl border border-amber-300/45 bg-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100 backdrop-blur-md transition hover:bg-amber-500/35"
                >
                  В Океан
                </button>
              )}

              {!isRacing && (
                <button
                  type="button"
                  onClick={() => {
                    setBuilderOpen(false);
                    setAtlasOpen(false);
                    setStudioOpen((s) => !s);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition ${
                    studioOpen
                      ? "border-fuchsia-300 bg-fuchsia-500/30 text-fuchsia-50"
                      : "border-fuchsia-300/35 bg-slate-950/60 text-fuchsia-200 hover:bg-fuchsia-500/20"
                  }`}
                >
                  Редактор
                </button>
              )}

              {hud.home.inside ? (
                <>
                  <button
                    type="button"
                    onClick={() => setHomeDecorOpen((o) => !o)}
                    className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-black backdrop-blur-md transition ${
                      homeDecorOpen
                        ? "border-pink-300 bg-pink-500/35 text-pink-50"
                        : "border-pink-300/50 bg-slate-950/70 text-pink-100 hover:bg-pink-500/25"
                    }`}
                  >
                    Обставить ({hud.home.ownedFurniture.length}/
                    {HOME_FURNITURE_DEFS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.sleepInHome()}
                    className="cursor-pointer rounded-xl border border-amber-300/50 bg-amber-400/20 px-3 py-2 text-xs font-black text-amber-100 backdrop-blur-md hover:bg-amber-400/35"
                  >
                    Поспать
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHomeDecorOpen(false);
                      engineRef.current?.exitHome();
                    }}
                    className="cursor-pointer rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 text-xs font-bold text-white/90 backdrop-blur-md hover:bg-white/15"
                  >
                    На улицу
                  </button>
                </>
              ) : hud.dungeon.active ? (
                <>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerAttack()}
                    className="cursor-pointer rounded-xl border border-rose-300/60 bg-gradient-to-r from-rose-500 to-amber-500 px-3.5 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                  >
                    Удар <span className="hidden lg:inline">[F / Клик]</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.exitDungeon()}
                    className="cursor-pointer rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 text-xs font-bold text-white/90 backdrop-blur-md hover:bg-white/15"
                  >
                    Выйти
                  </button>
                </>
              ) : !isRacing && hud.escape.phase === "none" ? (
                <button
                  type="button"
                  onClick={() => setBuilderOpen((o) => !o)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition ${
                    builderOpen
                      ? "border-emerald-300 bg-emerald-400/25 text-emerald-100"
                      : "border-white/15 bg-slate-950/60 text-emerald-200 hover:bg-emerald-500/20"
                  }`}
                >
                  Строить <span className="hidden lg:inline">[B]</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engineRef.current?.exitRace()}
                  className="cursor-pointer rounded-xl border border-rose-300/40 bg-rose-500/85 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
                >
                  Выйти
                </button>
              )}

              {!hud.dungeon.active &&
                !hud.home.inside &&
                hud.escape.phase === "none" && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerSonarCall()}
                  className="cursor-pointer rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-xs font-bold text-cyan-200 backdrop-blur-md transition hover:bg-cyan-500/20"
                >
                  Сонар <span className="hidden lg:inline">[F]</span>
                </button>
              )}

              {hud.flockCount > 0 && !isRacing && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.releaseFlockToSolo()}
                  title="Отпустить стаю и плыть соло (X)"
                  className="hidden cursor-pointer rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-xs font-bold text-white/80 backdrop-blur-md hover:bg-white/15 xl:inline-block"
                >
                  Стая: {hud.flockCount}
                </button>
              )}

              {/* Compact "Вид" Popover holding Time, Camera, Event, Photo & Sound so top bar NEVER wraps! */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setViewMenuOpen((v) => !v)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition ${
                    viewMenuOpen
                      ? "border-cyan-300 bg-cyan-400/25 text-cyan-50"
                      : "border-white/15 bg-slate-950/65 text-white/90 hover:bg-white/15"
                  }`}
                >
                  Вид
                </button>
                {viewMenuOpen && (
                  <div className="absolute top-11 right-0 z-30 flex w-44 flex-col gap-1 rounded-2xl border border-white/15 bg-slate-950/94 p-2 shadow-2xl backdrop-blur-xl">
                    {!isRacing &&
                      hud.activeMap === "main_ocean" &&
                      !hud.dungeon.active &&
                      !hud.home.inside &&
                      hud.escape.phase === "none" && (
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.triggerNextOceanEvent();
                            setViewMenuOpen(false);
                          }}
                          className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-emerald-200 hover:bg-white/10"
                        >
                          Событие океана
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleTimeMode()}
                      className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-white hover:bg-white/10"
                    >
                      Время: {hud.dayPhaseLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleCameraMode()}
                      className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-white hover:bg-white/10"
                    >
                      Камера: {hud.cameraMode === "third" ? "3-е лицо" : "1-е лицо"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMenuOpen(false);
                        setPhotoMode(true);
                      }}
                      className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-cyan-200 hover:bg-white/10"
                    >
                      Фоторежим [H]
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleMute()}
                      className="cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-bold text-white hover:bg-white/10"
                    >
                      Звук: {hud.muted ? "Выкл" : "Вкл"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CENTER FLOATING BANNERS (top-16 during Escape so Ginger Cat & ATAC diorama stay unobstructed!) */}
          <div
            className={`pointer-events-none absolute left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-3 ${
              hud.escape.phase === "escaping" ? "top-14" : "top-28"
            }`}
          >
            {/* LIVE 3.0 GUILD WAR / KINGDOM SIEGE / TOURNAMENT HUD BAR */}
            {hud.empire.activeActivity.kind !== "none" && !hud.paused && (
              <div className="pointer-events-auto w-full rounded-2xl border border-amber-300/60 bg-slate-950/88 px-4 py-2.5 shadow-[0_0_32px_rgba(251,191,36,0.35)] backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black tracking-[0.16em] text-amber-300 uppercase">
                    {hud.empire.activeActivity.title}
                  </span>
                  <span className="font-mono text-[11px] font-black text-white">
                    {hud.empire.activeActivity.progress}/
                    {hud.empire.activeActivity.target} •{" "}
                    {hud.empire.activeActivity.timeLeft}с
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (hud.empire.activeActivity.progress /
                          Math.max(1, hud.empire.activeActivity.target)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold text-cyan-100/85">
                  <span>
                    HP: {hud.empire.activeActivity.playerHp}/
                    {hud.empire.activeActivity.playerMaxHp}
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerAttack()}
                    className="cursor-pointer rounded-lg bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 hover:brightness-110"
                  >
                    Огонь [F / клик]
                  </button>
                </div>
              </div>
            )}

            {/* 3D CAPTURE ESCAPE MISSION HUD BAR (АТАК / Зоомагазин / Квартира людей!) */}
            {hud.escape.phase === "escaping" && !hud.paused && (
              <div className="pointer-events-auto w-full rounded-2xl border border-rose-400/60 bg-slate-950/88 px-4 py-2.5 shadow-[0_0_32px_rgba(244,63,94,0.38)] backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black tracking-[0.16em] text-rose-300 uppercase">
                    ПОБЕГ • {hud.escape.title}
                  </span>
                  <span className="font-mono text-[11px] font-black text-amber-200">
                    {hud.escape.progress}/{hud.escape.target}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      hud.escape.exitOpen
                        ? "bg-gradient-to-r from-emerald-400 to-cyan-300"
                        : "bg-gradient-to-r from-amber-400 to-rose-400"
                    }`}
                    style={{
                      width: `${Math.round(
                        (hud.escape.progress / Math.max(1, hud.escape.target)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-cyan-100/90">
                  <span className="leading-snug">{hud.escape.objectiveText}</span>
                  {!hud.escape.exitOpen && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.triggerAttack()}
                      className="shrink-0 cursor-pointer rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-black text-slate-950 hover:brightness-110"
                    >
                      Сломать [F]
                    </button>
                  )}
                </div>
                {hud.escape.hazardWarning && (
                  <div className="mt-1.5 rounded-xl bg-rose-500/25 px-3 py-1 text-center text-[11px] font-black text-rose-200">
                    {hud.escape.hazardWarning}
                  </div>
                )}
              </div>
            )}

            {/* ANCIENT KRAKEN BOSS HEALTH BAR (Leviathan Canyon!) */}
            {hud.boss.active && !hud.boss.defeated && !hud.paused && (
              <div className="pointer-events-auto w-full rounded-2xl border border-fuchsia-400/55 bg-slate-950/85 px-4 py-2.5 shadow-[0_0_32px_rgba(192,132,252,0.4)] backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black tracking-[0.16em] text-fuchsia-300 uppercase">
                    Босс • {hud.boss.name}
                  </span>
                  <span className="font-mono text-[11px] font-black text-white">
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-purple-400 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-cyan-100/80">
                  <span>
                    Твоё HP: {hud.boss.playerHp}/{hud.boss.playerMaxHp}
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerAttack()}
                    className="cursor-pointer rounded-lg bg-cyan-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 hover:brightness-110"
                  >
                    Гидро-Волна [F / клик]
                  </button>
                </div>
              </div>
            )}
            {hud.regionBanner && !isRacing && (
              <div className="rounded-2xl border border-white/20 bg-slate-950/75 px-6 py-2 text-center shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-center gap-2 text-xs font-black tracking-[0.16em] text-white uppercase">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: hud.regionBanner.color }}
                  />
                  <span>{hud.regionBanner.name}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-cyan-100/75">
                  {hud.regionBanner.subtitle}
                </div>
              </div>
            )}

            {isRacing && (
              <div className="flex items-center gap-5 rounded-2xl border border-amber-300/45 bg-slate-950/75 px-6 py-2 shadow-xl backdrop-blur-xl">
                <div className="text-center">
                  <div className="text-[10px] font-bold tracking-widest text-amber-200/80 uppercase">
                    Место
                  </div>
                  <div className="font-mono text-lg font-black text-white">
                    {hud.racePosition}/{hud.raceTotalRacers}
                  </div>
                </div>
                <div className="h-7 w-px bg-white/15" />
                <div className="text-center">
                  <div className="text-[10px] font-bold tracking-widest text-cyan-200/80 uppercase">
                    Кольца
                  </div>
                  <div className="font-mono text-lg font-black text-cyan-200">
                    {hud.raceGate}/{hud.raceTotalGates}
                  </div>
                </div>
                <div className="h-7 w-px bg-white/15" />
                <div className="text-center">
                  <div className="text-[10px] font-bold tracking-widest text-white/60 uppercase">
                    Время
                  </div>
                  <div className="font-mono text-lg font-black text-amber-300">
                    {formatTime(hud.raceTime)}
                  </div>
                </div>
              </div>
            )}

            {hud.toast && (
              <div className="rounded-full border border-cyan-200/25 bg-slate-950/80 px-5 py-1.5 text-xs font-bold text-cyan-50 shadow-xl backdrop-blur-md">
                {hud.toast}
              </div>
            )}

            <ComboAndPopupsOverlay combo={hud.combo} popups={hud.popups} />
          </div>

          {/* FISHING HOOK CAPTURE ESCAPE MINI-GAME! */}
          {hud.hookCapture.active && (
            <div className="pointer-events-auto absolute top-1/2 left-1/2 z-30 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 px-4">
              <div className="rounded-3xl border-2 border-rose-400/80 bg-slate-950/90 p-5 text-center shadow-[0_0_50px_rgba(244,63,94,0.5)] backdrop-blur-xl">
                <div className="text-[11px] font-black tracking-[0.22em] text-rose-400 uppercase">
                  Опасность • {hud.hookCapture.boatName}
                </div>
                <h3 className="mt-1 text-xl font-black text-white">
                  ТЕБЯ ПОЙМАЛИ НА КРЮЧОК!
                </h3>
                <p className="mt-1 text-xs text-rose-100/80">
                  Быстро нажимай Пробел, чтобы порвать леску! Осталось{" "}
                  <span className="font-mono font-bold text-white">
                    {Math.max(0, hud.hookCapture.timeLeft).toFixed(1)} с
                  </span>
                </p>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-75"
                    style={{ width: `${hud.hookCapture.progress}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => engineRef.current?.struggleHookEscape()}
                  className="mt-4 w-full cursor-pointer rounded-2xl bg-gradient-to-r from-rose-500 to-amber-400 py-3.5 text-sm font-black text-slate-950 shadow-lg active:scale-95"
                >
                  ВЫРВАТЬСЯ! <span className="hidden lg:inline">(Пробел)</span>
                </button>
              </div>
            </div>
          )}

          {/* HOME / SHELL-HEIST / DUNGEON PORTAL / RIDDLE GATE / NPC INTERACTION PROMPT */}
          {!hud.paused &&
            !hud.activeNpc &&
            !hud.dungeon.activeRiddle &&
            !hud.hookCapture.active &&
            !isRacing &&
            (hud.home.nearBed ||
              hud.home.nearExit ||
              hud.home.nearSite ||
              hud.home.nearDoor ||
              hud.nearHermitCrabName ||
              hud.dungeon.nearPortal ||
              hud.dungeon.nearReturnPortal ||
              hud.dungeon.nearRiddleGate !== null ||
              hud.nearbyNpc) && (
              <div className="pointer-events-auto absolute bottom-44 left-1/2 z-20 -translate-x-1/2 lg:bottom-24">
                {hud.home.nearBed ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.sleepInHome()}
                    className="cursor-pointer rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-500/90 to-pink-500/90 px-5 py-3 text-xs font-black whitespace-nowrap text-slate-950 shadow-2xl backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Поспать в кровати-ракушке{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.home.nearExit ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHomeDecorOpen(false);
                      engineRef.current?.exitHome();
                    }}
                    className="cursor-pointer rounded-2xl border border-teal-300/80 bg-slate-950/88 px-5 py-3 text-xs font-black whitespace-nowrap text-teal-100 shadow-2xl backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Выйти из дома в океан{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.home.nearSite ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.buildPersonalHome()}
                    className={`cursor-pointer rounded-2xl border-2 px-5 py-3 text-xs font-black whitespace-nowrap shadow-2xl backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm ${
                      hud.home.canBuild
                        ? "border-emerald-200 bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-[0_0_30px_rgba(52,211,153,0.6)]"
                        : "border-white/25 bg-slate-950/85 text-white/85"
                    }`}
                  >
                    {hud.home.canBuild
                      ? "Построить свой Подводный Дом!"
                      : `Площадка дома: собери ${HOME_BUILD_COST.coralWood} корал., ${HOME_BUILD_COST.shellStone} рак., ${HOME_BUILD_COST.glowCrystal} крист.`}{" "}
                    {hud.home.canBuild && (
                      <span className="hidden lg:inline">[T]</span>
                    )}
                  </button>
                ) : hud.home.nearDoor ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.enterHome()}
                    className="cursor-pointer rounded-2xl border-2 border-pink-300/80 bg-gradient-to-r from-pink-500/90 to-amber-400/90 px-5 py-3 text-xs font-black whitespace-nowrap text-slate-950 shadow-2xl backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Войти в свой Подводный Дом{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.nearHermitCrabName ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.stealCrabShell()}
                    className="cursor-pointer rounded-2xl border-2 border-orange-300/85 bg-gradient-to-r from-orange-500/95 to-pink-500/95 px-5 py-3 text-xs font-black whitespace-nowrap text-white shadow-[0_0_28px_rgba(249,115,22,0.55)] backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Угнать ракушку у «{hud.nearHermitCrabName}»!{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.dungeon.nearPortal ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.enterDungeon()}
                    className="cursor-pointer rounded-2xl border-2 border-violet-300/80 bg-gradient-to-r from-violet-600/90 to-cyan-600/90 px-5 py-3 text-xs font-black whitespace-nowrap text-white shadow-[0_0_30px_rgba(168,85,247,0.65)] backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Войти в Подземелье Загадок{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.dungeon.nearReturnPortal ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.exitDungeon()}
                    className="cursor-pointer rounded-2xl border-2 border-cyan-300/80 bg-gradient-to-r from-cyan-500/90 to-emerald-500/90 px-5 py-3 text-xs font-black whitespace-nowrap text-slate-950 shadow-2xl backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Вернуться в Рыбью Деревушку{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : hud.dungeon.nearRiddleGate !== null ? (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.openNearbyRiddle()}
                    className="cursor-pointer rounded-2xl border-2 border-amber-300/80 bg-slate-950/90 px-5 py-3 text-xs font-black whitespace-nowrap text-amber-200 shadow-[0_0_28px_rgba(251,191,36,0.45)] backdrop-blur-md transition hover:scale-105 sm:px-6 sm:text-sm"
                  >
                    Разгадать Загадку Врат{" "}
                    <span className="hidden lg:inline">[T]</span>
                  </button>
                ) : (
                  hud.nearbyNpc && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.openNearbyNpc()}
                      className="cursor-pointer rounded-2xl border border-white/30 bg-slate-950/85 px-5 py-2.5 text-xs font-black whitespace-nowrap text-white shadow-2xl backdrop-blur-md transition hover:scale-105 hover:border-cyan-300 sm:px-6 sm:text-sm"
                    >
                      Поговорить: {hud.nearbyNpc.name}{" "}
                      <span className="hidden lg:inline">[T]</span>
                    </button>
                  )
                )}
              </div>
            )}

          {/* ANCIENT DUNGEON RIDDLE MODAL */}
          {hud.dungeon.activeRiddle && (
            <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
              <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-violet-300/40 bg-slate-950/95 p-6 shadow-[0_24px_80px_rgba(124,58,237,0.4)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-[0.22em] text-violet-300 uppercase">
                    Врата Загадок • Испытание {hud.dungeon.activeRiddle.gateIndex + 1}/3
                  </span>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.closeDungeonRiddle()}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-white/75 hover:bg-white/15"
                  >
                    Закрыть
                  </button>
                </div>

                <h3 className="mt-3 text-lg leading-snug font-black text-white sm:text-xl">
                  «{hud.dungeon.activeRiddle.question}»
                </h3>

                <p className="mt-2 text-xs text-cyan-200/75">
                  Подсказка: {hud.dungeon.activeRiddle.hint}
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  {hud.dungeon.activeRiddle.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        engineRef.current?.answerDungeonRiddle(idx)
                      }
                      className="cursor-pointer rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-left text-sm font-extrabold text-white transition hover:border-cyan-300 hover:bg-cyan-400/20 active:scale-[0.98]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HOME INTERIOR FURNITURE DECORATOR MODAL */}
          {hud.home.inside && homeDecorOpen && (
            <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
              <div className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-pink-300/35 bg-slate-950/94 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 p-5">
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.22em] text-pink-300 uppercase">
                      Обустройство твоего дома
                    </div>
                    <h3 className="mt-0.5 text-xl font-black text-white">
                      Мебель и уют ({hud.home.ownedFurniture.length}/
                      {HOME_FURNITURE_DEFS.length})
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-1.5 text-xs font-extrabold text-amber-200">
                      Жемчуг: {hud.currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHomeDecorOpen(false)}
                      className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/85 hover:bg-white/15"
                    >
                      Закрыть
                    </button>
                  </div>
                </div>

                <div className="grid flex-1 touch-pan-y grid-cols-1 gap-2.5 overflow-y-auto p-5 sm:grid-cols-2">
                  {HOME_FURNITURE_DEFS.map((item) => {
                    const owned = hud.home.ownedFurniture.includes(item.id);
                    const canAfford = hud.currency >= item.cost;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                          owned
                            ? "border-emerald-400/40 bg-emerald-500/10"
                            : "border-white/10 bg-white/[0.04]"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-black text-white">
                            {item.name}
                          </div>
                          <p className="mt-1 text-xs leading-snug text-cyan-100/75">
                            {item.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={owned || !canAfford}
                          onClick={() =>
                            engineRef.current?.buyHomeFurniture(item.id)
                          }
                          className={`mt-3 w-full rounded-xl py-2 text-xs font-black transition ${
                            owned
                              ? "bg-emerald-500/20 text-emerald-200"
                              : canAfford
                                ? "cursor-pointer bg-gradient-to-r from-pink-400 to-amber-300 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          {owned ? "Установлено" : `Поставить • ${item.cost} ж.`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* DREAMY SLEEP FADE OVERLAY */}
          {hud.home.sleepingFade && (
            <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/92 backdrop-blur-md transition-opacity duration-500">
              <div className="text-xs font-extrabold tracking-[0.3em] text-amber-200/80 uppercase">
                Сладкий подводный сон
              </div>
              <div className="mt-2 text-2xl font-black text-white sm:text-4xl">
                Ты спишь в уютной ракушке...
              </div>
            </div>
          )}

          {/* LIVE MINI-MAP RADAR (Bottom-Right, hidden inside Dungeon, Home, Escape Tank or Expedition Maps) */}
          {!hud.paused &&
            !hud.activeNpc &&
            !hud.dungeon.active &&
            !hud.home.inside &&
            hud.escape.phase === "none" &&
            hud.activeMap === "main_ocean" && (
              <div
                onClick={() => setAtlasOpen(true)}
                title="Открыть Атлас Океана и Карты Экспедиций [M]"
                className="pointer-events-auto absolute right-3 bottom-3 z-10 cursor-pointer transition hover:scale-[1.03]"
              >
                <MiniMap
                  data={hud.minimap}
                  currentRegion={hud.currentRegion}
                />
              </div>
            )}

          {/* LIVE RACE STANDINGS */}
          {isRacing && hud.raceStandings.length > 0 && (
            <div className="pointer-events-none absolute top-28 right-3 hidden w-48 rounded-2xl border border-white/15 bg-slate-950/60 p-3 backdrop-blur-md md:block">
              <div className="mb-1.5 text-[10px] font-extrabold tracking-widest text-cyan-200/80 uppercase">
                Лидеры заплыва
              </div>
              <div className="space-y-1">
                {hud.raceStandings.map((r) => (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 text-xs font-bold ${
                      r.isPlayer
                        ? "bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50"
                        : "text-white/80"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-4 text-white/50">{r.place}.</span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: r.color }}
                      />
                      <span className="truncate">{r.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-white/55">
                      {Math.round(r.progress * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COUNTDOWN OVERLAY */}
          {hud.raceStatus === "countdown" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                key={hud.raceCountdown}
                className="animate-countdown text-center drop-shadow-[0_10px_40px_rgba(0,0,0,0.65)]"
              >
                <div className="text-xs font-extrabold tracking-[0.28em] text-cyan-200 uppercase">
                  Большая Гонка рифа
                </div>
                <div className="bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 bg-clip-text text-8xl font-black text-transparent sm:text-9xl">
                  {hud.raceCountdown > 0 ? hud.raceCountdown : "СТАРТ!"}
                </div>
              </div>
            </div>
          )}

          {/* FINISH PODIUM MODAL */}
          {hud.raceStatus === "finished" && !hud.paused && !hud.activeNpc && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-3xl border border-amber-300/35 bg-slate-950/90 p-6 text-center shadow-2xl backdrop-blur-xl">
                <div className="text-xs font-extrabold tracking-[0.22em] text-amber-300 uppercase">
                  Финиш заплыва
                </div>
                <h2 className="mt-1 text-3xl font-black text-white">
                  {hud.racePosition === 1
                    ? "Победа в гонке!"
                    : `${hud.racePosition}-е место`}
                </h2>
                <p className="mt-1 font-mono text-sm text-cyan-200">
                  Время: {formatTime(hud.raceTime)} с
                  {hud.bestRaceTime !== null && (
                    <span className="ml-3 text-amber-300">
                      Рекорд: {formatTime(hud.bestRaceTime)} с
                    </span>
                  )}
                </p>

                <div className="mt-4 space-y-1.5 text-left">
                  {hud.raceStandings.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                        r.isPlayer
                          ? "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/50"
                          : "bg-white/5 text-white/80"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-5 text-white/50">#{r.place}</span>
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: r.color }}
                        />
                        <span>{r.name}</span>
                      </span>
                      <span className="font-mono text-cyan-200">
                        {r.finishTime !== null
                          ? `${formatTime(r.finishTime)} с`
                          : "в пути"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startRace()}
                    className="flex-1 cursor-pointer rounded-xl bg-amber-400 py-3 text-xs font-black text-slate-950 hover:brightness-110"
                  >
                    Реванш
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.exitRace()}
                    className="flex-1 cursor-pointer rounded-xl border border-white/20 bg-white/10 py-3 text-xs font-bold text-white hover:bg-white/20"
                  >
                    В открытый океан
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* NPC DIALOG & SHOP MODAL */}
          {hud.activeNpc && (
            <NpcDialogModal
              npc={hud.activeNpc}
              hud={hud}
              onClose={() => engineRef.current?.closeNpc()}
              onBuyItem={handleBuyMerchantItem}
              onBuyUpgrade={handleBuyUpgrade}
              onStartRace={() => engineRef.current?.startRace()}
              onAcceptHobo={() => engineRef.current?.acceptHoboSleepover()}
              onDeclineHobo={() => engineRef.current?.declineHoboSleepover()}
            />
          )}

          {/* FULL GAME MENU MODAL */}
          {hud.paused && (
            <GameMenuModal
              hud={hud}
              activeTab={menuTab}
              onTabChange={setMenuTab}
              onClose={handleCloseMenu}
              onBuyUpgrade={handleBuyUpgrade}
              onSelectSkin={handleSelectSkin}
              onReleaseFlock={() => engineRef.current?.releaseFlockToSolo()}
              onToggleTime={() => engineRef.current?.toggleTimeMode()}
              onToggleCamera={() => engineRef.current?.toggleCameraMode()}
              onToggleMute={() => engineRef.current?.toggleMute()}
              onSetNickname={(nick) => engineRef.current?.setNickname(nick)}
              onOpenStudio={() => setStudioOpen(true)}
              onNavigateStory={() => {
                handleCloseMenu();
                engineRef.current?.navigateToStoryObjective();
              }}
              onReturnToMenu={() => {
                setEmpireOpen(false);
                setAtlasOpen(false);
                setBuilderOpen(false);
                setStudioOpen(false);
                engineRef.current?.returnToStartMenu();
              }}
              onRestartGame={() => {
                setEmpireOpen(false);
                setAtlasOpen(false);
                setBuilderOpen(false);
                setStudioOpen(false);
                engineRef.current?.restartGameFromScratch();
              }}
            />
          )}

          {/* MULTI-TOUCH MOBILE CONTROLS (Virtual Joystick + Up/Down/Boost/Attack buttons) */}
          {touchUiEnabled &&
            !hud.paused &&
            !hud.activeNpc &&
            !hud.dungeon.activeRiddle &&
            !hud.hookCapture.active &&
            !builderOpen && (
              <MobileControls
                onInputChange={handleVirtualInput}
                stamina={hud.stamina}
                aboveWater={hud.aboveWater}
                inDungeon={
                  hud.dungeon.active ||
                  (hud.boss.active && !hud.boss.defeated) ||
                  hud.escape.phase === "escaping" ||
                  hud.empire.activeActivity.kind !== "none" ||
                  hud.empire.activeVehicle !== "none"
                }
                onAttack={() => engineRef.current?.triggerAttack()}
              />
            )}

          {/* REEF BUILDER BAR (full clean width on mobile & desktop!) */}
          {builderOpen &&
            !isRacing &&
            !hud.paused &&
            !hud.activeNpc &&
            !hud.hookCapture.active && (
              <div className="pointer-events-none fixed right-3 bottom-4 left-3 z-20 flex justify-center lg:bottom-20">
                <ReefBuilderBar
                  currency={hud.currency}
                  builtCount={hud.buildings.length}
                  onBuild={handlePlaceBuilding}
                  onClose={() => setBuilderOpen(false)}
                />
              </div>
            )}

          {/* MOBILE SIGNATURE ABILITY BUTTON (bottom-left above joystick) */}
          {touchUiEnabled &&
            !hud.paused &&
            !hud.activeNpc &&
            !hud.dungeon.activeRiddle &&
            !hud.hookCapture.active &&
            !builderOpen && (
              <div className="pointer-events-none absolute bottom-44 left-3 z-20 lg:hidden">
                <SpeciesAbilityButton
                  ability={hud.ability}
                  onTrigger={() => engineRef.current?.triggerSpeciesAbility()}
                />
              </div>
            )}

          {/* BOTTOM CENTER: DESKTOP SPEED / BOOST METER + SIGNATURE ABILITY + CUTE EMOTES */}
          {!hud.paused && !hud.activeNpc && !hud.hookCapture.active && (
            <div className="pointer-events-none absolute right-44 bottom-3 left-4 z-10 hidden flex-col items-center gap-2 lg:flex">
              {emotesOpen && (
                <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-pink-300/40 bg-slate-950/88 p-1.5 shadow-2xl backdrop-blur-xl">
                  {(
                    [
                      { id: "heart", label: "Сердечки", col: "text-rose-200" },
                      { id: "flip", label: "Сальто", col: "text-amber-200" },
                      { id: "music", label: "Музыка", col: "text-cyan-200" },
                      { id: "feed", label: "Покормить", col: "text-emerald-200" },
                    ] as const
                  ).map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => engineRef.current?.triggerFishEmote(em.id)}
                      className={`cursor-pointer rounded-xl bg-white/8 px-3 py-1.5 text-[11px] font-black transition hover:bg-white/20 ${em.col}`}
                    >
                      {em.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <SpeciesAbilityButton
                  ability={hud.ability}
                  onTrigger={() => engineRef.current?.triggerSpeciesAbility()}
                />
                <button
                  type="button"
                  onClick={() => setEmotesOpen((e) => !e)}
                  title="Милые эмоции и трюки [Q]"
                  className={`pointer-events-auto cursor-pointer rounded-2xl border px-3.5 py-2.5 text-xs font-black shadow-lg backdrop-blur-md transition ${
                    emotesOpen
                      ? "border-pink-300 bg-pink-500/30 text-pink-50"
                      : "border-pink-300/45 bg-slate-950/70 text-pink-200 hover:bg-pink-500/20"
                  }`}
                >
                  Эмоции [Q]
                </button>
                <div className="flex w-64 items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-2.5 backdrop-blur-md">
                  <span className="text-[10px] font-extrabold tracking-widest text-cyan-300 uppercase">
                    Рывок
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-teal-300 to-amber-300 transition-all duration-100"
                      style={{ width: `${hud.stamina}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-mono text-xs font-bold text-white/85">
                    {hud.speed} узл.
                  </span>
                </div>
              </div>

              <div className="hidden items-center gap-2.5 rounded-full border border-white/10 bg-slate-950/45 px-4 py-1 text-[11px] font-semibold whitespace-nowrap text-white/65 backdrop-blur-md xl:flex">
                <span>WASD / Мышь — курс</span>
                <span>•</span>
                <span>Пробел / C — глубина и прыжок</span>
                <span>•</span>
                <span>Shift — рывок</span>
                <span>•</span>
                <span>E — способность</span>
                <span>•</span>
                <span>Q — эмоции</span>
                <span>•</span>
                <span>F — сонар</span>
                <span>•</span>
                <span>M — карта</span>
              </div>
            </div>
          )}
        </>
      )}
      {/* CAPTURE TRAP INTRO MODAL ("ТЕБЯ ПОЙМАЛИ!" — 3 OUTCOMES!) */}
      {hud.started && hud.escape.phase === "intro" && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border-2 border-rose-400/70 bg-slate-950/96 p-5 shadow-[0_24px_90px_rgba(244,63,94,0.45)] sm:p-6">
            <div className="mb-4 flex h-24 w-full items-center justify-center rounded-2xl border border-rose-300/35 bg-gradient-to-r from-rose-950 via-slate-900 to-amber-950 px-4 text-center shadow-lg">
              <div>
                <div className="text-[10px] font-black tracking-[0.28em] text-amber-300 uppercase">
                  Операция «Побег из ловушки»
                </div>
                <div className="mt-1 text-lg font-black text-white">
                  Выберись обратно в большой океан!
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black tracking-[0.22em] text-rose-400 uppercase">
                ТЕБЯ ПОЙМАЛИ В ЛОВУШКУ!
              </span>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-200">
                Побегов: {hud.escape.escapesCompleted.length}/3
              </span>
            </div>

            <div className="mt-2 inline-block rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-black text-amber-200">
              {hud.escape.locationBadge}
            </div>

            <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
              {hud.escape.title}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-cyan-50/85">
              {hud.escape.introText}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => engineRef.current?.startEscapeFromIntro()}
                className="flex-1 cursor-pointer rounded-2xl bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 py-3.5 text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98]"
              >
                Начать побег!
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.cycleEscapeIntroScenario()}
                className="cursor-pointer rounded-2xl border border-white/20 bg-white/10 px-4 py-3.5 text-xs font-extrabold text-white transition hover:bg-white/20"
              >
                Другой исход
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CITY, VENUES, REAL ESTATE, ARMOR, EVOLUTION, CLANS, TOURNAMENTS, TAVERN & KINGDOM MODAL */}
      {hud.started && empireOpen && (
        <GrandWorldModal
          currency={hud.currency}
          maxFlockEver={Math.max(hud.flockCount, hud.maxFlockEver)}
          empire={hud.empire}
          onSetNickname={(nick) => engineRef.current?.setNickname(nick)}
          onBuyOrEquipArmor={(id) => engineRef.current?.buyOrEquipArmor(id)}
          onEvolveGrowth={() => engineRef.current?.evolveGrowthStage()}
          onJoinGuild={(id) => engineRef.current?.joinGuild(id)}
          onStartGuildWar={() => engineRef.current?.startGuildWar()}
          onStartTournament={(id) => engineRef.current?.startTournament(id)}
          onBuyTavernDrink={(id) => engineRef.current?.buyTavernDrink(id)}
          onSpinTavernBarrel={() => engineRef.current?.spinTavernBarrel()}
          onClaimContract={(id) => engineRef.current?.claimNoticeContract(id)}
          onClaimKingdom={() => engineRef.current?.claimKingdom()}
          onCollectTaxes={() => engineRef.current?.collectKingdomTaxes()}
          onStartKingdomSiege={() =>
            engineRef.current?.launchKingdomSiegeOrReconquest()
          }
          onBuyOrToggleVehicle={(id) =>
            engineRef.current?.buyOrToggleVehicle(id)
          }
          onBuyOrEquipCompanion={(id) =>
            engineRef.current?.buyOrEquipCompanion(id)
          }
          onBuyGrocery={(id) => engineRef.current?.buyGroceryItem(id)}
          onSellResource={(id) => engineRef.current?.sellRareResource(id)}
          onSellAllResources={() => engineRef.current?.sellAllRareResources()}
          onCraftForge={(id) => engineRef.current?.craftForgeRecipe(id)}
          onBookHotel={(id) => engineRef.current?.bookHotelPackage(id)}
          onBuyRealEstate={(id) => engineRef.current?.buyRealEstate(id)}
          onCollectRealEstate={() =>
            engineRef.current?.collectRealEstateIncome()
          }
          onTeleportRealEstate={(id) =>
            engineRef.current?.teleportToRealEstate(id)
          }
          onClaimClanChallenge={(id) =>
            engineRef.current?.claimClanChallenge(id)
          }
          onClose={() => setEmpireOpen(false)}
        />
      )}

      {/* WORLD ATLAS & EXPEDITION MAPS MODAL */}
      {hud.started && atlasOpen && (
        <WorldAtlasModal
          activeMap={hud.activeMap}
          currentRegionId={hud.currentRegion.id}
          storyTargetMap={hud.story.waypoint?.targetMap}
          storyTargetRegionId={hud.story.waypoint?.targetRegionId}
          bottlesFound={hud.bottlesFound}
          totalBottles={hud.totalBottles}
          escapesCompleted={hud.escape.escapesCompleted}
          onTravelMap={(mapId) => {
            engineRef.current?.travelToMap(mapId);
            setAtlasOpen(false);
          }}
          onTravelRegion={(regionId) => {
            engineRef.current?.travelToRegion(regionId);
            setAtlasOpen(false);
          }}
          onTriggerTrapScenario={(scenario) => {
            engineRef.current?.triggerQuickTrapEscape(scenario);
            setAtlasOpen(false);
          }}
          onClose={() => setAtlasOpen(false)}
        />
      )}

      {/* FISH STUDIO / CUSTOMIZATION EDITOR MODAL (works on Start Screen AND In-Game!) */}
      {studioOpen && (
        <FishStudioModal
          unlocked={hud.studioUnlocked}
          currency={hud.currency}
          style={hud.customStyle}
          onUnlock={() => engineRef.current?.unlockFishStudio()}
          onChangeStyle={(next) => engineRef.current?.setCustomStyle(next)}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
}
