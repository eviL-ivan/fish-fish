import {
  ACHIEVEMENT_DEFS,
  AchievementDef,
  AchievementId,
  ARMOR_DEFS,
  ArmorId,
  BUILDING_DEFS,
  BuildingTypeId,
  CompanionId,
  DEFAULT_CUSTOM_STYLE,
  EscapeScenarioId,
  FishCustomStyle,
  FishSkinConfig,
  FishSkinId,
  GROWTH_STAGES,
  GuildId,
  HomeFurnitureId,
  HomeResources,
  PlacedBuilding,
  QuestState,
  RealEstateId,
  SaveSlotId,
  SaveSlotSummary,
  UPGRADE_DEFS,
  UpgradeId,
  UpgradeLevels,
  VehicleId,
  WorldResources,
} from "./types";

const ACTIVE_SLOT_KEY = "fish_fish_live_active_slot";
const SLOT_KEY_PREFIX = "fish_fish_live_save_v6_slot_";
const LEGACY_STORAGE_KEYS = ["fish_fish_live_save_v6", "fish_fish_live_save_v5", "fish_save_v4"];

function slotStorageKey(slot: SaveSlotId): string {
  return `${SLOT_KEY_PREFIX}${slot}`;
}

function calcLevelFromXp(xp: number): number {
  let level = 1;
  let remaining = xp;
  while (true) {
    const req = 25 + (level - 1) * 20;
    if (remaining >= req) {
      remaining -= req;
      level++;
    } else {
      return level;
    }
  }
}

export interface SavedProgress {
  skin?: FishSkinId;
  currency: number;
  xp: number;
  upgrades: UpgradeLevels;
  foundRelicIds: string[];
  foundCrabIds: string[];
  foundSecretIds: string[];
  foundLandmarks: string[];
  completedQuestIds: string[];
  placedBuildings: PlacedBuilding[];
  merchantTrades: number;
  hookEscapes: number;
  maxFlockEver: number;
  racesFinished: number;
  racesWon: number;
  geysersRidden: number;
  ringsTotal: number;
  pearlsEver: number;
  // 2.0 Persistent Story, Home, Studio & Exploration
  storyChapterIndex: number;
  talkedVillageNpc: boolean;
  visitedSubmarineBay: boolean;
  bottlesFoundCount: number;
  sleptInHome: boolean;
  dungeonChestsOpenedEver: number;
  leviathanCrystalsFound: number;
  studioUnlocked: boolean;
  customStyle: FishCustomStyle;
  homeBuilt: boolean;
  homeResources: HomeResources;
  ownedFurniture: HomeFurnitureId[];
  shellsStolenCount: number;
  // 2.5 Achievements & Event Stats
  unlockedAchievements: AchievementId[];
  breachJumpsEver: number;
  maxComboEver: number;
  krakenDefeatedCount: number;
  galleonTreasuresEver: number;
  escapedScenarios: EscapeScenarioId[];
  // 3.0 Empire, Nickname, Armor, Growth, Guilds, Kingdom & Vehicles
  nickname: string;
  armorId: ArmorId;
  ownedArmors: ArmorId[];
  growthStage: number;
  guildId: GuildId;
  guildRating: number;
  guildWins: number;
  tournamentWins: number;
  kingdomOwned: boolean;
  kingdomLost: boolean;
  siegesDefended: number;
  ownedVehicles: Exclude<VehicleId, "none">[];
  ownedCompanions: Exclude<CompanionId, "none">[];
  activeCompanion: CompanionId;
  geeseEggsFound: number;
  claimedContracts: string[];
  // 6.0 Fish Fish Live: Resources, Real Estate, Forge, Hotels, Clan Trials & 1000m Depth
  resources: WorldResources;
  ownedRealEstate: RealEstateId[];
  realEstateIncomeVault: number;
  forgeMiningLevel: number;
  forgeWeaponLevel: number;
  claimedClanChallenges: string[];
  maxDepthReached: number;
  oresMinedEver: number;
  herbsGatheredEver: number;
  rareSalesEver: number;
  hotelStaysEver: number;
  forgeCraftsEver: number;
}

export const DEFAULT_UPGRADES: UpgradeLevels = {
  speed: 1,
  stamina: 1,
  sonar: 1,
  flock: 1,
  aura: 1,
  mining: 1,
  trade: 1,
  hull: 1,
};

export const DEFAULT_WORLD_RESOURCES: WorldResources = {
  ironOre: 0,
  goldOre: 0,
  forestHerb: 0,
  ancientAmber: 0,
  abyssCrystal: 0,
  mithril: 0,
};

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) return 999;
  return def.baseCost + (currentLevel - 1) * def.costStep;
}

export class ProgressionManager {
  public activeSlot: SaveSlotId = 1;
  public savedSkin: FishSkinId = "clownfish";
  public currency = 6;
  public xp = 0;
  public upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES };
  public foundRelicIds = new Set<string>();
  public foundCrabIds = new Set<string>();
  public foundSecretIds = new Set<string>();
  public foundLandmarks = new Set<string>();
  public completedQuestIds = new Set<string>();
  public placedBuildings: PlacedBuilding[] = [];
  public merchantTrades = 0;
  public hookEscapes = 0;
  public maxFlockEver = 0;
  public racesFinished = 0;
  public racesWon = 0;
  public geysersRidden = 0;
  public ringsTotal = 0;
  public pearlsEver = 0;
  // 2.0 Persistent Story, Home, Studio & Exploration
  public storyChapterIndex = 0;
  public talkedVillageNpc = false;
  public visitedSubmarineBay = false;
  public bottlesFoundCount = 0;
  public sleptInHome = false;
  public dungeonChestsOpenedEver = 0;
  public leviathanCrystalsFound = 0;
  public studioUnlocked = false;
  public customStyle: FishCustomStyle = { ...DEFAULT_CUSTOM_STYLE };
  public homeBuilt = false;
  public homeResources: HomeResources = {
    coralWood: 0,
    shellStone: 0,
    glowCrystal: 0,
  };
  public ownedFurniture: HomeFurnitureId[] = [];
  public shellsStolenCount = 0;
  public unlockedAchievements = new Set<AchievementId>();
  public breachJumpsEver = 0;
  public maxComboEver = 0;
  public krakenDefeatedCount = 0;
  public galleonTreasuresEver = 0;
  public escapedScenarios = new Set<EscapeScenarioId>();
  // 3.0 Empire & Vehicles
  public nickname = "Капитан Рыбка";
  public armorId: ArmorId = "none";
  public ownedArmors = new Set<ArmorId>(["none"]);
  public growthStage = 0;
  public guildId: GuildId = "none";
  public guildRating = 0;
  public guildWins = 0;
  public tournamentWins = 0;
  public kingdomOwned = false;
  public kingdomLost = false;
  public siegesDefended = 0;
  public ownedVehicles = new Set<Exclude<VehicleId, "none">>();
  public ownedCompanions = new Set<Exclude<CompanionId, "none">>();
  public activeCompanion: CompanionId = "none";
  public geeseEggsFound = 0;
  public claimedContracts = new Set<string>();
  // 6.0 Fish Fish Live Expansion
  public resources: WorldResources = { ...DEFAULT_WORLD_RESOURCES };
  public ownedRealEstate = new Set<RealEstateId>();
  public realEstateIncomeVault = 0;
  public forgeMiningLevel = 0;
  public forgeWeaponLevel = 0;
  public claimedClanChallenges = new Set<string>();
  public maxDepthReached = 0;
  public oresMinedEver = 0;
  public herbsGatheredEver = 0;
  public rareSalesEver = 0;
  public hotelStaysEver = 0;
  public forgeCraftsEver = 0;

  constructor() {
    if (typeof window !== "undefined") {
      const savedSlot = Number(window.localStorage.getItem(ACTIVE_SLOT_KEY));
      if (savedSlot === 1 || savedSlot === 2 || savedSlot === 3) {
        this.activeSlot = savedSlot;
      }
    }
    this.load();
  }

  private resetInMemoryState(): void {
    this.savedSkin = "clownfish";
    this.currency = 6;
    this.xp = 0;
    this.upgrades = { ...DEFAULT_UPGRADES };
    this.foundRelicIds = new Set<string>();
    this.foundCrabIds = new Set<string>();
    this.foundSecretIds = new Set<string>();
    this.foundLandmarks = new Set<string>();
    this.completedQuestIds = new Set<string>();
    this.placedBuildings = [];
    this.merchantTrades = 0;
    this.hookEscapes = 0;
    this.maxFlockEver = 0;
    this.racesFinished = 0;
    this.racesWon = 0;
    this.geysersRidden = 0;
    this.ringsTotal = 0;
    this.pearlsEver = 0;
    this.storyChapterIndex = 0;
    this.talkedVillageNpc = false;
    this.visitedSubmarineBay = false;
    this.bottlesFoundCount = 0;
    this.sleptInHome = false;
    this.dungeonChestsOpenedEver = 0;
    this.leviathanCrystalsFound = 0;
    this.studioUnlocked = true;
    this.customStyle = { ...DEFAULT_CUSTOM_STYLE };
    this.homeBuilt = false;
    this.homeResources = { coralWood: 0, shellStone: 0, glowCrystal: 0 };
    this.ownedFurniture = [];
    this.shellsStolenCount = 0;
    this.unlockedAchievements = new Set<AchievementId>();
    this.breachJumpsEver = 0;
    this.maxComboEver = 0;
    this.krakenDefeatedCount = 0;
    this.galleonTreasuresEver = 0;
    this.escapedScenarios = new Set<EscapeScenarioId>();
    this.nickname = `Рыбка #${this.activeSlot}`;
    this.armorId = "none";
    this.ownedArmors = new Set<ArmorId>(["none"]);
    this.growthStage = 0;
    this.guildId = "none";
    this.guildRating = 0;
    this.guildWins = 0;
    this.tournamentWins = 0;
    this.kingdomOwned = false;
    this.kingdomLost = false;
    this.siegesDefended = 0;
    this.ownedVehicles = new Set<Exclude<VehicleId, "none">>();
    this.ownedCompanions = new Set<Exclude<CompanionId, "none">>();
    this.activeCompanion = "none";
    this.geeseEggsFound = 0;
    this.claimedContracts = new Set<string>();
    this.resources = { ...DEFAULT_WORLD_RESOURCES };
    this.ownedRealEstate = new Set<RealEstateId>();
    this.realEstateIncomeVault = 0;
    this.forgeMiningLevel = 0;
    this.forgeWeaponLevel = 0;
    this.claimedClanChallenges = new Set<string>();
    this.maxDepthReached = 0;
    this.oresMinedEver = 0;
    this.herbsGatheredEver = 0;
    this.rareSalesEver = 0;
    this.hotelStaysEver = 0;
    this.forgeCraftsEver = 0;
  }

  public switchSlot(slot: SaveSlotId): void {
    this.activeSlot = slot;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
      } catch {
        // ignore
      }
    }
    this.load();
  }

  public resetSlot(slot: SaveSlotId = this.activeSlot): void {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(slotStorageKey(slot));
        if (slot === 1) {
          for (const k of LEGACY_STORAGE_KEYS) {
            window.localStorage.removeItem(k);
          }
        }
      } catch {
        // ignore
      }
    }
    if (slot === this.activeSlot) {
      this.resetInMemoryState();
    }
  }

  public getSaveSlotSummaries(): SaveSlotSummary[] {
    const slots: SaveSlotId[] = [1, 2, 3];
    if (typeof window === "undefined") {
      return slots.map((slot) => ({
        slot,
        empty: true,
        nickname: `Слот ${slot}`,
        skin: "clownfish",
        level: 1,
        currency: 6,
        storyChapter: 0,
      }));
    }
    return slots.map((slot) => {
      try {
        let raw = window.localStorage.getItem(slotStorageKey(slot));
        if (!raw && slot === 1) {
          for (const k of LEGACY_STORAGE_KEYS) {
            raw = window.localStorage.getItem(k);
            if (raw) break;
          }
        }
        if (!raw) {
          return {
            slot,
            empty: true,
            nickname: `Пустой слот ${slot}`,
            skin: "clownfish",
            level: 1,
            currency: 6,
            storyChapter: 0,
          };
        }
        const parsed = JSON.parse(raw) as Partial<SavedProgress>;
        return {
          slot,
          empty: false,
          nickname: parsed.nickname?.trim() || `Рыбка #${slot}`,
          skin: parsed.skin ?? "clownfish",
          level: calcLevelFromXp(parsed.xp ?? 0),
          currency: parsed.currency ?? 6,
          storyChapter: parsed.storyChapterIndex ?? 0,
        };
      } catch {
        return {
          slot,
          empty: true,
          nickname: `Пустой слот ${slot}`,
          skin: "clownfish",
          level: 1,
          currency: 6,
          storyChapter: 0,
        };
      }
    });
  }

  private load(): void {
    this.resetInMemoryState();
    if (typeof window === "undefined") return;
    try {
      let raw = window.localStorage.getItem(slotStorageKey(this.activeSlot));
      if (!raw && this.activeSlot === 1) {
        for (const k of LEGACY_STORAGE_KEYS) {
          raw = window.localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      if (parsed.skin) this.savedSkin = parsed.skin;
      if (typeof parsed.currency === "number") this.currency = parsed.currency;
      if (typeof parsed.xp === "number") this.xp = parsed.xp;
      if (parsed.upgrades) {
        this.upgrades = { ...DEFAULT_UPGRADES, ...parsed.upgrades };
      }
      if (Array.isArray(parsed.foundRelicIds)) {
        this.foundRelicIds = new Set(parsed.foundRelicIds);
      }
      if (Array.isArray(parsed.foundCrabIds)) {
        this.foundCrabIds = new Set(parsed.foundCrabIds);
      }
      if (Array.isArray(parsed.foundSecretIds)) {
        this.foundSecretIds = new Set(parsed.foundSecretIds);
      }
      if (Array.isArray(parsed.foundLandmarks)) {
        this.foundLandmarks = new Set(parsed.foundLandmarks);
      }
      if (Array.isArray(parsed.completedQuestIds)) {
        this.completedQuestIds = new Set(parsed.completedQuestIds);
      }
      if (Array.isArray(parsed.placedBuildings)) {
        this.placedBuildings = parsed.placedBuildings;
      }
      if (typeof parsed.merchantTrades === "number") {
        this.merchantTrades = parsed.merchantTrades;
      }
      if (typeof parsed.hookEscapes === "number") {
        this.hookEscapes = parsed.hookEscapes;
      }
      if (typeof parsed.maxFlockEver === "number") {
        this.maxFlockEver = parsed.maxFlockEver;
      }
      if (typeof parsed.racesFinished === "number") {
        this.racesFinished = parsed.racesFinished;
      }
      if (typeof parsed.racesWon === "number") {
        this.racesWon = parsed.racesWon;
      }
      if (typeof parsed.geysersRidden === "number") {
        this.geysersRidden = parsed.geysersRidden;
      }
      if (typeof parsed.ringsTotal === "number") {
        this.ringsTotal = parsed.ringsTotal;
      }
      if (typeof parsed.pearlsEver === "number") {
        this.pearlsEver = parsed.pearlsEver;
      }
      if (typeof parsed.storyChapterIndex === "number") {
        this.storyChapterIndex = parsed.storyChapterIndex;
      }
      if (typeof parsed.talkedVillageNpc === "boolean") {
        this.talkedVillageNpc = parsed.talkedVillageNpc;
      }
      if (typeof parsed.visitedSubmarineBay === "boolean") {
        this.visitedSubmarineBay = parsed.visitedSubmarineBay;
      }
      if (typeof parsed.bottlesFoundCount === "number") {
        this.bottlesFoundCount = parsed.bottlesFoundCount;
      }
      if (typeof parsed.sleptInHome === "boolean") {
        this.sleptInHome = parsed.sleptInHome;
      }
      if (typeof parsed.dungeonChestsOpenedEver === "number") {
        this.dungeonChestsOpenedEver = parsed.dungeonChestsOpenedEver;
      }
      if (typeof parsed.leviathanCrystalsFound === "number") {
        this.leviathanCrystalsFound = parsed.leviathanCrystalsFound;
      }
      if (typeof parsed.studioUnlocked === "boolean") {
        this.studioUnlocked = parsed.studioUnlocked;
      }
      if (parsed.customStyle) {
        this.customStyle = { ...DEFAULT_CUSTOM_STYLE, ...parsed.customStyle };
      }
      if (typeof parsed.homeBuilt === "boolean") {
        this.homeBuilt = parsed.homeBuilt;
      }
      if (parsed.homeResources) {
        this.homeResources = { ...this.homeResources, ...parsed.homeResources };
      }
      if (Array.isArray(parsed.ownedFurniture)) {
        this.ownedFurniture = parsed.ownedFurniture;
      }
      if (typeof parsed.shellsStolenCount === "number") {
        this.shellsStolenCount = parsed.shellsStolenCount;
      }
      if (Array.isArray(parsed.unlockedAchievements)) {
        this.unlockedAchievements = new Set(parsed.unlockedAchievements);
      }
      if (typeof parsed.breachJumpsEver === "number") {
        this.breachJumpsEver = parsed.breachJumpsEver;
      }
      if (typeof parsed.maxComboEver === "number") {
        this.maxComboEver = parsed.maxComboEver;
      }
      if (typeof parsed.krakenDefeatedCount === "number") {
        this.krakenDefeatedCount = parsed.krakenDefeatedCount;
      }
      if (typeof parsed.galleonTreasuresEver === "number") {
        this.galleonTreasuresEver = parsed.galleonTreasuresEver;
      }
      if (Array.isArray(parsed.escapedScenarios)) {
        this.escapedScenarios = new Set(parsed.escapedScenarios);
      }
      if (typeof parsed.nickname === "string" && parsed.nickname.trim()) {
        this.nickname = parsed.nickname.trim().slice(0, 20);
      }
      if (parsed.armorId) this.armorId = parsed.armorId;
      if (Array.isArray(parsed.ownedArmors)) {
        this.ownedArmors = new Set(["none", ...parsed.ownedArmors]);
      }
      if (typeof parsed.growthStage === "number") {
        this.growthStage = Math.max(
          0,
          Math.min(GROWTH_STAGES.length - 1, parsed.growthStage)
        );
      }
      if (parsed.guildId) this.guildId = parsed.guildId;
      if (typeof parsed.guildRating === "number")
        this.guildRating = parsed.guildRating;
      if (typeof parsed.guildWins === "number") this.guildWins = parsed.guildWins;
      if (typeof parsed.tournamentWins === "number")
        this.tournamentWins = parsed.tournamentWins;
      if (typeof parsed.kingdomOwned === "boolean")
        this.kingdomOwned = parsed.kingdomOwned;
      if (typeof parsed.kingdomLost === "boolean")
        this.kingdomLost = parsed.kingdomLost;
      if (typeof parsed.siegesDefended === "number")
        this.siegesDefended = parsed.siegesDefended;
      if (Array.isArray(parsed.ownedVehicles)) {
        this.ownedVehicles = new Set(parsed.ownedVehicles);
      }
      if (Array.isArray(parsed.ownedCompanions)) {
        this.ownedCompanions = new Set(parsed.ownedCompanions);
      }
      if (parsed.activeCompanion) {
        this.activeCompanion = parsed.activeCompanion;
      }
      if (typeof parsed.geeseEggsFound === "number")
        this.geeseEggsFound = parsed.geeseEggsFound;
      if (Array.isArray(parsed.claimedContracts)) {
        this.claimedContracts = new Set(parsed.claimedContracts);
      }
      if (parsed.resources) {
        this.resources = { ...DEFAULT_WORLD_RESOURCES, ...parsed.resources };
      }
      if (Array.isArray(parsed.ownedRealEstate)) {
        this.ownedRealEstate = new Set(parsed.ownedRealEstate);
      }
      if (typeof parsed.realEstateIncomeVault === "number") {
        this.realEstateIncomeVault = parsed.realEstateIncomeVault;
      }
      if (typeof parsed.forgeMiningLevel === "number") {
        this.forgeMiningLevel = parsed.forgeMiningLevel;
      }
      if (typeof parsed.forgeWeaponLevel === "number") {
        this.forgeWeaponLevel = parsed.forgeWeaponLevel;
      }
      if (Array.isArray(parsed.claimedClanChallenges)) {
        this.claimedClanChallenges = new Set(parsed.claimedClanChallenges);
      }
      if (typeof parsed.maxDepthReached === "number") {
        this.maxDepthReached = parsed.maxDepthReached;
      }
      if (typeof parsed.oresMinedEver === "number") {
        this.oresMinedEver = parsed.oresMinedEver;
      }
      if (typeof parsed.herbsGatheredEver === "number") {
        this.herbsGatheredEver = parsed.herbsGatheredEver;
      }
      if (typeof parsed.rareSalesEver === "number") {
        this.rareSalesEver = parsed.rareSalesEver;
      }
      if (typeof parsed.hotelStaysEver === "number") {
        this.hotelStaysEver = parsed.hotelStaysEver;
      }
      if (typeof parsed.forgeCraftsEver === "number") {
        this.forgeCraftsEver = parsed.forgeCraftsEver;
      }
    } catch {
      // Ignore malformed storage
    }
  }

  public save(): void {
    if (typeof window === "undefined") return;
    const payload: SavedProgress = {
      skin: this.savedSkin,
      currency: this.currency,
      xp: this.xp,
      upgrades: this.upgrades,
      foundRelicIds: Array.from(this.foundRelicIds),
      foundCrabIds: Array.from(this.foundCrabIds),
      foundSecretIds: Array.from(this.foundSecretIds),
      foundLandmarks: Array.from(this.foundLandmarks),
      completedQuestIds: Array.from(this.completedQuestIds),
      placedBuildings: this.placedBuildings,
      merchantTrades: this.merchantTrades,
      hookEscapes: this.hookEscapes,
      maxFlockEver: this.maxFlockEver,
      racesFinished: this.racesFinished,
      racesWon: this.racesWon,
      geysersRidden: this.geysersRidden,
      ringsTotal: this.ringsTotal,
      pearlsEver: this.pearlsEver,
      storyChapterIndex: this.storyChapterIndex,
      talkedVillageNpc: this.talkedVillageNpc,
      visitedSubmarineBay: this.visitedSubmarineBay,
      bottlesFoundCount: this.bottlesFoundCount,
      sleptInHome: this.sleptInHome,
      dungeonChestsOpenedEver: this.dungeonChestsOpenedEver,
      leviathanCrystalsFound: this.leviathanCrystalsFound,
      studioUnlocked: this.studioUnlocked,
      customStyle: this.customStyle,
      homeBuilt: this.homeBuilt,
      homeResources: this.homeResources,
      ownedFurniture: this.ownedFurniture,
      shellsStolenCount: this.shellsStolenCount,
      unlockedAchievements: Array.from(this.unlockedAchievements),
      breachJumpsEver: this.breachJumpsEver,
      maxComboEver: this.maxComboEver,
      krakenDefeatedCount: this.krakenDefeatedCount,
      galleonTreasuresEver: this.galleonTreasuresEver,
      escapedScenarios: Array.from(this.escapedScenarios),
      nickname: this.nickname,
      armorId: this.armorId,
      ownedArmors: Array.from(this.ownedArmors),
      growthStage: this.growthStage,
      guildId: this.guildId,
      guildRating: this.guildRating,
      guildWins: this.guildWins,
      tournamentWins: this.tournamentWins,
      kingdomOwned: this.kingdomOwned,
      kingdomLost: this.kingdomLost,
      siegesDefended: this.siegesDefended,
      ownedVehicles: Array.from(this.ownedVehicles),
      ownedCompanions: Array.from(this.ownedCompanions),
      activeCompanion: this.activeCompanion,
      geeseEggsFound: this.geeseEggsFound,
      claimedContracts: Array.from(this.claimedContracts),
      resources: this.resources,
      ownedRealEstate: Array.from(this.ownedRealEstate),
      realEstateIncomeVault: this.realEstateIncomeVault,
      forgeMiningLevel: this.forgeMiningLevel,
      forgeWeaponLevel: this.forgeWeaponLevel,
      claimedClanChallenges: Array.from(this.claimedClanChallenges),
      maxDepthReached: this.maxDepthReached,
      oresMinedEver: this.oresMinedEver,
      herbsGatheredEver: this.herbsGatheredEver,
      rareSalesEver: this.rareSalesEver,
      hotelStaysEver: this.hotelStaysEver,
      forgeCraftsEver: this.forgeCraftsEver,
    };
    try {
      window.localStorage.setItem(
        slotStorageKey(this.activeSlot),
        JSON.stringify(payload)
      );
    } catch {
      // Ignore
    }
  }

  public getLevelInfo(): { level: number; currentXp: number; nextXp: number } {
    let level = 1;
    let remaining = this.xp;
    while (true) {
      const req = 25 + (level - 1) * 20;
      if (remaining >= req) {
        remaining -= req;
        level++;
      } else {
        return { level, currentXp: remaining, nextXp: req };
      }
    }
  }

  public addReward(pearls: number, xpGain: number): boolean {
    const beforeLevel = this.getLevelInfo().level;
    this.currency += pearls;
    this.xp += xpGain;
    this.save();
    return this.getLevelInfo().level > beforeLevel;
  }

  public spendCurrency(amount: number): boolean {
    if (this.currency < amount) return false;
    this.currency -= amount;
    this.save();
    return true;
  }

  public buyUpgrade(id: UpgradeId): { ok: boolean; newLevel: number } {
    const def = UPGRADE_DEFS.find((d) => d.id === id);
    if (!def) return { ok: false, newLevel: 1 };
    const current = this.upgrades[id];
    if (current >= def.maxLevel) return { ok: false, newLevel: current };
    const cost = getUpgradeCost(id, current);
    if (this.currency < cost) return { ok: false, newLevel: current };

    this.currency -= cost;
    this.upgrades[id] = current + 1;
    this.xp += 12;
    this.save();
    return { ok: true, newLevel: this.upgrades[id] };
  }

  public canAffordBuilding(type: BuildingTypeId): boolean {
    const def = BUILDING_DEFS.find((b) => b.id === type);
    return !!def && this.currency >= def.cost;
  }

  public recordBuilding(building: PlacedBuilding): boolean {
    const def = BUILDING_DEFS.find((b) => b.id === building.type);
    if (!def || this.currency < def.cost) return false;
    this.currency -= def.cost;
    this.placedBuildings.push(building);
    this.xp += 10;
    this.save();
    return true;
  }

  // Combine RPG upgrades + starter fish innate racial stats!
  public getSpeedMultiplier(skin: FishSkinConfig): number {
    const racial = 1 + (skin.stats.speed - 3) * 0.07;
    return racial * (1 + (this.upgrades.speed - 1) * 0.11);
  }

  public getStaminaDrainMultiplier(skin: FishSkinConfig): number {
    const racial = 1 - (skin.stats.stamina - 3) * 0.08;
    return Math.max(0.4, racial * (1 - (this.upgrades.stamina - 1) * 0.12));
  }

  public getStaminaRegenMultiplier(skin: FishSkinConfig): number {
    const racial = 1 + (skin.stats.stamina - 3) * 0.08;
    return racial * (1 + (this.upgrades.stamina - 1) * 0.2);
  }

  public getSonarRange(skin: FishSkinConfig): number {
    const racialBonus = (skin.stats.sonar - 3) * 18;
    return 75 + racialBonus + (this.upgrades.sonar - 1) * 35;
  }

  public getFlockCallRadius(): number {
    return 44 + (this.upgrades.flock - 1) * 16;
  }

  public getFishScaleMultiplier(): number {
    const auraScale = 1 + (this.upgrades.aura - 1) * 0.08;
    const growth = GROWTH_STAGES[this.growthStage]?.scaleMult ?? 1.0;
    return auraScale * growth;
  }

  public getArmorStats(): { bonusHp: number; damageReduction: number } {
    const def = ARMOR_DEFS.find((a) => a.id === this.armorId) ?? ARMOR_DEFS[0];
    const hullBonus = (this.upgrades.hull - 1) * 20;
    return {
      bonusHp: def.bonusHp + hullBonus,
      damageReduction: def.damageReduction,
    };
  }

  public getGrowthDamageBonus(): number {
    return (GROWTH_STAGES[this.growthStage]?.damageBonus ?? 0) + this.forgeWeaponLevel * 12;
  }

  public getMiningYieldBonus(): number {
    return (
      (this.upgrades.mining - 1) +
      this.forgeMiningLevel +
      (this.growthStage >= 3 ? 1 : 0)
    );
  }

  public getTradePriceMultiplier(): number {
    return 1 + (this.upgrades.trade - 1) * 0.16;
  }

  public getPearlMagnetRadius(): number {
    return 3.8 + (this.upgrades.aura - 1) * 1.6;
  }

  public evaluateQuests(
    sessionPearls: number,
    totalRelics: number,
    extra?: {
      homeBuilt: boolean;
      homeResTotal: number;
      furnitureCount: number;
      shellsStolen: number;
    }
  ): {
    quests: QuestState[];
    newlyCompleted: QuestState[];
  } {
    const homeProgress = extra?.homeBuilt
      ? 16
      : Math.min(15, extra?.homeResTotal ?? 0);
    const rawQuests: Omit<QuestState, "completed">[] = [
      {
        id: "q_build_home",
        title: "Построй свой Подводный Дом",
        description:
          "Собери ресурсы (6 кораллов, 5 ракушек, 4 кристалла) и построй дом на площадке у Деревушки",
        progress: homeProgress,
        target: 16,
        reward: 20,
      },
      {
        id: "q_steal_shell",
        title: "Угонщик ракушек",
        description:
          "Подплыви к Крабу-Отшельнику и угони его ракушку прямо со спины [T]",
        progress: Math.min(1, extra?.shellsStolen ?? 0),
        target: 1,
        reward: 8,
      },
      {
        id: "q_furnish_home",
        title: "Уют в своём доме",
        description:
          "Зайди внутрь построенного дома и обставь его 2 предметами мебели",
        progress: Math.min(2, extra?.furnitureCount ?? 0),
        target: 2,
        reward: 12,
      },
      {
        id: "q_build_2",
        title: "Архитектор рифа",
        description: "Построй 2 мини-постройки на дне океана (клавиша B)",
        progress: Math.min(2, this.placedBuildings.length),
        target: 2,
        reward: 8,
      },
      {
        id: "q_crabs_3",
        title: "Знаток крабов",
        description: "Найди 3 редких крабов на дне рифов, руин и расщелин",
        progress: Math.min(3, this.foundCrabIds.size),
        target: 3,
        reward: 10,
      },
      {
        id: "q_squid_trade",
        title: "Сделка с кальмаром",
        description: "Подплыви к Кальмару-торговцу и купи любой товар (T)",
        progress: Math.min(1, this.merchantTrades),
        target: 1,
        reward: 7,
      },
      {
        id: "q_abyss",
        title: "Погружение в Бездну",
        description: "Спустись в Бездонную Расщелину на севере (глубина > 80 м)",
        progress: this.foundLandmarks.has("abyssal_trench") ? 1 : 0,
        target: 1,
        reward: 12,
      },
      {
        id: "q_secrets_2",
        title: "Искатель секреток",
        description: "Найди 2 потайных секретных тайника в руинах и пещерах",
        progress: Math.min(2, this.foundSecretIds.size),
        target: 2,
        reward: 12,
      },
      {
        id: "q_shipwreck",
        title: "Тайна старого галеона",
        description: "Отыщи затонувший пиратский корабль на востоке океана",
        progress: this.foundLandmarks.has("shipwreck") ? 1 : 0,
        target: 1,
        reward: 10,
      },
      {
        id: "q_relics_3",
        title: "Охотник за реликвиями",
        description: "Найди 3 затонувших артефакта с помощью сонара (F)",
        progress: Math.min(3, this.foundRelicIds.size),
        target: 3,
        reward: 12,
      },
      {
        id: "q_hook_escape",
        title: "Сорваться с крючка",
        description: "Вырвись с крючка рыбацкой лодки, нажимая Пробел",
        progress: Math.min(1, this.hookEscapes),
        target: 1,
        reward: 9,
      },
      {
        id: "q_pearls_5",
        title: "Собиратель жемчуга",
        description: "Найди 5 светящихся жемчужин в раковинах",
        progress: Math.min(5, Math.max(sessionPearls, this.pearlsEver)),
        target: 5,
        reward: 8,
      },
      {
        id: "q_race_finish",
        title: "Участник Большой Гонки",
        description: "Поговори с Капитаном Вихрем в Лагуне и финишируй в гонке",
        progress: Math.min(1, this.racesFinished),
        target: 1,
        reward: 14,
      },
      {
        id: "q_all_relics",
        title: "Легенда океана",
        description: `Собери все ${totalRelics} затонувших реликвий мира`,
        progress: Math.min(totalRelics, this.foundRelicIds.size),
        target: totalRelics,
        reward: 25,
      },
      {
        id: "q_mine_ores",
        title: "Шахтёр Золотой Жилы",
        description: "Добудь 6 единиц руды и кристаллов в подводных шахтах",
        progress: Math.min(6, this.oresMinedEver),
        target: 6,
        reward: 18,
      },
      {
        id: "q_forest_herbs",
        title: "Травник Изумрудного Леса",
        description: "Собери 5 пучков лесных трав и янтаря в подводных лесах",
        progress: Math.min(5, this.herbsGatheredEver),
        target: 5,
        reward: 16,
      },
      {
        id: "q_forge_craft",
        title: "Подмастерье Кузнеца",
        description: "Выкуй любое снаряжение или кирку в городской Кузнице",
        progress: Math.min(1, this.forgeCraftsEver),
        target: 1,
        reward: 20,
      },
      {
        id: "q_real_estate",
        title: "Рыбий Магнат",
        description: "Купи 2 объекта рыбьей недвижимости для пассивного дохода",
        progress: Math.min(2, this.ownedRealEstate.size),
        target: 2,
        reward: 35,
      },
      {
        id: "q_hotel_rest",
        title: "Курортный Отдых",
        description: "Сними номер в подводном Отеле для восстановления сил",
        progress: Math.min(1, this.hotelStaysEver),
        target: 1,
        reward: 14,
      },
      {
        id: "q_depth_1000",
        title: "Покоритель 1000 метров",
        description: "Опустись в Обсидиановую Бездну глубже 750 метров",
        progress: Math.min(750, Math.floor(this.maxDepthReached)),
        target: 750,
        reward: 60,
      },
      {
        id: "q_evolve_3",
        title: "Большая Эволюция",
        description: "Вырасти рыбу до 3-й стадии эволюции (2.0× размер)",
        progress: Math.min(3, this.growthStage),
        target: 3,
        reward: 45,
      },
      {
        id: "q_clan_trials",
        title: "Чемпион Клановых Испытаний",
        description: "Выполни и забери награду за 3 клановых испытания",
        progress: Math.min(3, this.claimedClanChallenges.size),
        target: 3,
        reward: 50,
      },
    ];

    const newlyCompleted: QuestState[] = [];
    const quests: QuestState[] = rawQuests.map((q) => {
      const alreadyDone = this.completedQuestIds.has(q.id);
      const reached = q.progress >= q.target;
      if (reached && !alreadyDone) {
        this.completedQuestIds.add(q.id);
        this.currency += q.reward;
        this.xp += q.reward * 2;
        const completedState: QuestState = {
          ...q,
          progress: q.target,
          completed: true,
        };
        newlyCompleted.push(completedState);
        return completedState;
      }
      return {
        ...q,
        progress: alreadyDone ? q.target : q.progress,
        completed: alreadyDone,
      };
    });

    if (newlyCompleted.length > 0) this.save();
    return { quests, newlyCompleted };
  }

  public evaluateAchievements(homeBuiltNow: boolean): AchievementDef[] {
    const checks: Record<AchievementId, boolean> = {
      sky_leaper: this.breachJumpsEver >= 3,
      shell_bandit: this.shellsStolenCount >= 1,
      bottle_reader: this.bottlesFoundCount >= 3,
      reef_architect: this.placedBuildings.length >= 2,
      combo_master: this.maxComboEver >= 4,
      home_sweet_home: (homeBuiltNow || this.homeBuilt) && this.sleptInHome,
      dungeon_raider: this.dungeonChestsOpenedEver >= 1,
      ghost_plunderer: this.galleonTreasuresEver >= 1,
      kraken_slayer: this.krakenDefeatedCount >= 1,
      ocean_guardian: this.storyChapterIndex >= 5,
      master_escapist: this.escapedScenarios.size >= 3,
    };

    const newlyUnlocked: AchievementDef[] = [];
    for (const def of ACHIEVEMENT_DEFS) {
      if (checks[def.id] && !this.unlockedAchievements.has(def.id)) {
        this.unlockedAchievements.add(def.id);
        this.currency += def.reward;
        this.xp += def.reward * 2;
        newlyUnlocked.push(def);
      }
    }
    if (newlyUnlocked.length > 0) this.save();
    return newlyUnlocked;
  }
}
