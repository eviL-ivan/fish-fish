import * as THREE from "three";
import { UnderwaterAudio } from "./audio";
import { FishSchoolManager } from "./boids";
import { CaptureEscapeManager, ESCAPE_ARENA_Y } from "./captureEscapeSystem";
import { CollectiblesManager } from "./collectibles";
import { CompanionsManager } from "./companionsSystem";
import { DUNGEON_PORTAL_POS, DungeonManager } from "./dungeonSystem";
import {
  ExpeditionMapsManager,
  LEVIATHAN_CANYON_Y,
  SUNSET_ATOLL_Y,
} from "./expeditionMaps";
import {
  animateFishRig,
  applyFishArmorVisuals,
  applyFishEvolutionVisuals,
  createFishRig,
  FishRig,
} from "./fishMesh";
import {
  GrandWorldExpansionManager,
  KINGDOM_POS,
} from "./grandWorldExpansion";
import { evaluateStoryProgress, getSpeciesAbility } from "./storySystem";
import { VehiclesManager } from "./vehiclesSystem";
import { VisualEffectsManager } from "./visualEffects";
import { FishVillageManager } from "./fishVillage";
import { FishLifeWorldManager } from "./fishLifeWorld";
import { HOME_INTERIOR_Y, HOME_SITE_POS, HomeManager } from "./homeSystem";
import {
  detectRegion,
  MerchantsAndBuildingsManager,
} from "./merchantsAndBuildings";
import { OceanCreaturesManager } from "./oceanCreatures";
import { OceanEventsManager } from "./oceanEvents";
import { WorldDetailsManager } from "./worldDetails";
import { OceanLifeAndDangerManager } from "./oceanLifeAndDanger";
import { ProgressionManager } from "./progression";
import { RaceManager } from "./raceSystem";
import { SunkenWorldManager } from "./sunkenWorld";
import {
  ARMOR_DEFS,
  ArmorId,
  BUILDING_DEFS,
  BuildingTypeId,
  CameraMode,
  CLAN_CHALLENGES,
  COMPANION_DEFS,
  CompanionId,
  DEFAULT_CUSTOM_STYLE,
  EscapeScenarioId,
  ExpeditionMapId,
  FishCustomStyle,
  FishSkinConfig,
  FishSkinId,
  FloatingPopup,
  FORGE_RECIPES,
  ForgeRecipeId,
  GROCERY_ITEMS,
  GroceryItemId,
  GROWTH_STAGES,
  GUILD_DEFS,
  GuildId,
  HOME_BUILD_COST,
  HOME_FURNITURE_DEFS,
  HomeFurnitureId,
  HookCaptureState,
  HOTEL_PACKAGES,
  HotelPackageId,
  HudState,
  MerchantItemId,
  NOTICE_CONTRACTS,
  OCEAN_REGIONS,
  PLAYER_SKINS,
  QuestState,
  REAL_ESTATE_DEFS,
  RealEstateId,
  RegionId,
  RegionInfo,
  RESOURCE_META,
  SaveSlotId,
  StoryChapterHudState,
  TAVERN_DRINKS,
  TavernDrinkId,
  TimeMode,
  TournamentId,
  UpgradeId,
  VEHICLE_DEFS,
  VehicleId,
  WorldNpcInfo,
  WorldResourceId,
} from "./types";
import {
  buildUnderwaterWorld,
  getTerrainHeight,
  UnderwaterWorld,
  WATER_SURFACE_Y,
  WORLD_RADIUS,
  WorldCollider,
} from "./worldBuilder";

interface TrailBubble {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface FoodFlake {
  mesh: THREE.Mesh;
  velY: number;
  life: number;
}

interface SonarWave {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  age: number;
  active: boolean;
}

const NIGHT_FOG_COLOR = new THREE.Color("#030e22");
const ABYSS_FOG_COLOR = new THREE.Color("#020816");
const DAY_SKY_LIGHT = new THREE.Color("#88f5ff");
const SUNSET_SKY_LIGHT = new THREE.Color("#ffb578");
const NIGHT_SKY_LIGHT = new THREE.Color("#1d4ed8");
const DAY_GROUND_LIGHT = new THREE.Color("#c8a878");
const NIGHT_GROUND_LIGHT = new THREE.Color("#0c1f3a");
const DAY_SUN_COLOR = new THREE.Color("#fff6d6");
const SUNSET_SUN_COLOR = new THREE.Color("#ff8e53");
const NIGHT_SUN_COLOR = new THREE.Color("#5ec4ff");

export class UnderwaterEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: UnderwaterWorld;
  private sunken: SunkenWorldManager;
  private oceanLife: OceanLifeAndDangerManager;
  private merchantsAndBuildings: MerchantsAndBuildingsManager;
  private fishVillage: FishVillageManager;
  private fishLifeWorld: FishLifeWorldManager;
  private dungeon: DungeonManager;
  private home: HomeManager;
  private creatures: OceanCreaturesManager;
  private worldDetails: WorldDetailsManager;
  private expeditions: ExpeditionMapsManager;
  private oceanEvents: OceanEventsManager;
  private captureEscape: CaptureEscapeManager;
  private vehicles: VehiclesManager;
  private companions: CompanionsManager;
  private grandWorld: GrandWorldExpansionManager;
  private vfx: VisualEffectsManager;
  private schools: FishSchoolManager;
  private collectibles: CollectiblesManager;
  private race: RaceManager;
  private progression = new ProgressionManager();
  private audio = new UnderwaterAudio();

  // Lighting & Depth Atmosphere
  private fog: THREE.FogExp2;
  private currentDayFog = new THREE.Color(OCEAN_REGIONS[0].fogHex);
  private targetRegionFog = new THREE.Color(OCEAN_REGIONS[0].fogHex);
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private playerLight: THREE.PointLight;

  // Player Fish State & Fish Studio Customization
  private playerSkin: FishSkinId = "clownfish";
  private studioUnlocked = true;
  private customStyle: FishCustomStyle = { ...DEFAULT_CUSTOM_STYLE };
  private playerRig: FishRig;
  private nicknameSprite: THREE.Sprite | null = null;
  private nicknameBadgeKey = "";
  private playerPos = new THREE.Vector3(0, 12, 18);
  private playerVel = new THREE.Vector3(0, 0, -4);
  private yaw = Math.PI;
  private pitch = 0;
  private roll = 0;
  private speed = 6;
  private stamina = 100;
  private ringBoostTimer = 0;
  private turboElixirTimer = 0;
  private treasureMapTimer = 0;
  private hotelBuffTimer = 0;
  private groceryBuffTimer = 0;
  private realEstateTaxTimer = 15;
  private nearbyVenueLabel: string | null = null;
  private geyserUpwardVel = 0;
  private flipRollTimer = 0;
  private emoteCycleIdx = 0;
  private airVelY = 0;
  private aboveWater = false;
  private hoboBreachWashCount = 0;
  private pointerDownTime = 0;
  private pointerMoved = false;
  private inCurrentName: string | null = null;
  private ringsPassed = 0;
  private collisionFxCooldown = 0;
  private fishBumpFxCooldown = 0;
  private bumpShakeTimer = 0;
  private readonly tempFishPush = new THREE.Vector3();
  private readonly _camFwd = new THREE.Vector3();
  private readonly _camDesiredPos = new THREE.Vector3();
  private readonly _camDesiredLook = new THREE.Vector3();
  private readonly _colNormal = new THREE.Vector3();
  private readonly _hitNormal = new THREE.Vector3();
  private readonly _colOut = { hit: false, maxPenetration: 0, normal: new THREE.Vector3() };

  // Dynamic Resolution Scaling & Pooled Lighting
  private currentDpr = 1.25;
  private avgFrameDt = 1 / 60;
  private drsCheckTimer = 0;
  private sceneAccentLight: THREE.PointLight;

  // 2.0 Story, Signature Ability, Combo & Floating Popups
  private abilityCooldown = 0;
  private abilityActiveTimer = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private comboLastAction = "";
  private popups: (FloatingPopup & { ttl: number })[] = [];
  private nextPopupId = 1;
  private cachedStoryHud!: StoryChapterHudState;
  private currentBoosting = false;
  private eventSpeedBonus = 1.0;

  // Fishing Hook Capture State
  private hookCapture: HookCaptureState = {
    active: false,
    progress: 0,
    timeLeft: 0,
    boatName: "",
  };
  private hookAnchorPos = new THREE.Vector3();
  private hookImmuneTimer = 0;

  // Regions & NPCs
  private currentRegion: RegionInfo = OCEAN_REGIONS[0];
  private regionBanner: RegionInfo | null = null;
  private regionBannerTimer = 0;
  private nearbyNpc: WorldNpcInfo | null = null;
  private activeNpc: WorldNpcInfo | null = null;
  private blessedNpcIds = new Set<string>();

  // Camera
  private cameraMode: CameraMode = "third";
  private camPos = new THREE.Vector3(0, 14, 28);
  private camLook = new THREE.Vector3(0, 12, 6);
  private orbitYawOffset = 0;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Effects
  private trailBubbles: TrailBubble[] = [];
  private foodFlakes: FoodFlake[] = [];
  private bubbleSpawnAcc = 0;
  private sonarWave: SonarWave;

  // Automatic living Day -> Sunset -> Night -> Dawn cycle!
  private timeMode: TimeMode = "day";
  private dayClock = 0.14; // 0..1 continuous cycle (0.05..0.45 day, 0.45..0.58 sunset, 0.58..0.92 night, 0.92..1.05 dawn)
  private nightMix = 0;
  private sunsetMix = 0;
  private dayPhaseLabel = "День";
  private started = false;
  private showIntroStory = false;
  private paused = false;
  private cachedQuests: QuestState[] = [];
  private toastText: string | null = null;
  private toastTimer = 0;
  private keys = new Set<string>();
  private virtualInput = {
    moveForward: 0,
    turn: 0,
    pitch: 0,
    boost: false,
  };
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAcc = 0;
  private onHudUpdate: (state: HudState) => void;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (state: HudState) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.currentDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = null; // SkyDome handles full panoramic sky + ocean horizon!
    this.fog = new THREE.FogExp2(this.currentDayFog.getHex(), 0.0046);
    this.scene.fog = this.fog;

    // Vast view distance for 3.6km infinite-feel ocean & SkyDome!
    this.camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.15,
      3600
    );

    this.hemiLight = new THREE.HemisphereLight(
      DAY_SKY_LIGHT.getHex(),
      DAY_GROUND_LIGHT.getHex(),
      1.4
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(DAY_SUN_COLOR.getHex(), 1.95);
    this.sunLight.position.set(85, 160, 60);
    this.scene.add(this.sunLight);

    // Subtle underwater turquoise-aqua rim fill light for rich 3D fish silhouettes & wet-scale volume
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.68);
    rimLight.position.set(-90, -40, -110);
    this.scene.add(rimLight);

    this.playerLight = new THREE.PointLight(0x72efdd, 0.9, 42, 1.3);
    this.sceneAccentLight = new THREE.PointLight(0xffffff, 0, 140, 1.0);
    this.scene.add(this.playerLight, this.sceneAccentLight);

    // Build 10x Ocean World, Ruins/Relics, Boats/Crabs/Currents/Distant Fish, NPCs & Buildings
    this.world = buildUnderwaterWorld(this.scene);
    this.sunken = new SunkenWorldManager(
      this.scene,
      this.progression.foundRelicIds
    );
    this.oceanLife = new OceanLifeAndDangerManager(
      this.scene,
      this.progression.foundCrabIds,
      this.progression.foundSecretIds
    );
    this.merchantsAndBuildings = new MerchantsAndBuildingsManager(
      this.scene,
      this.progression.placedBuildings
    );
    this.fishVillage = new FishVillageManager(this.scene);
    this.fishLifeWorld = new FishLifeWorldManager(this.scene);
    this.dungeon = new DungeonManager(this.scene);
    this.home = new HomeManager(this.scene, this.progression.activeSlot);
    this.creatures = new OceanCreaturesManager(this.scene);
    this.worldDetails = new WorldDetailsManager(this.scene);
    this.expeditions = new ExpeditionMapsManager(this.scene);
    this.oceanEvents = new OceanEventsManager(this.scene);
    this.captureEscape = new CaptureEscapeManager(this.scene);
    this.vehicles = new VehiclesManager(this.scene);
    this.companions = new CompanionsManager(this.scene);
    this.grandWorld = new GrandWorldExpansionManager(this.scene);
    this.vfx = new VisualEffectsManager(this.scene);
    this.schools = new FishSchoolManager(this.scene, 112);
    this.collectibles = new CollectiblesManager(this.scene, this.world.arches);
    this.race = new RaceManager(this.scene);

    // Restore persistent counters & Fish Studio state before building player fish
    this.playerSkin = this.progression.savedSkin;
    this.creatures.shellsStolenCount = this.progression.shellsStolenCount;
    this.expeditions.krakenDefeatedCount = this.progression.krakenDefeatedCount;
    this.companions.setCompanion(this.progression.activeCompanion);
    this.loadStudioState();

    // Player Fish
    this.playerRig = this.buildPlayerFish(this.playerSkin);
    this.playerRig.root.position.copy(this.playerPos);
    this.scene.add(this.playerRig.root);
    this.refreshNicknameSprite();

    // Trail bubble pool
    const bGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xe6fbff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.65,
      roughness: 0.05,
    });
    for (let i = 0; i < 52; i++) {
      const mesh = new THREE.Mesh(bGeo, bMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.trailBubbles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }

    // Aquarium Food Flakes Pool (interactive main menu!)
    const flakeGeo = new THREE.OctahedronGeometry(0.18, 0);
    const flakeMat = new THREE.MeshStandardMaterial({
      color: 0xffbe0b,
      emissive: 0xfb8500,
      emissiveIntensity: 0.75,
    });
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(flakeGeo, flakeMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.foodFlakes.push({ mesh, velY: -0.9, life: 0 });
    }

    // Sonar expanding wave
    const sonarGeo = new THREE.TorusGeometry(1, 0.12, 10, 44);
    const sonarMat = new THREE.MeshBasicMaterial({
      color: 0x7ef9ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sonarMesh = new THREE.Mesh(sonarGeo, sonarMat);
    sonarMesh.visible = false;
    this.scene.add(sonarMesh);
    this.sonarWave = {
      mesh: sonarMesh,
      material: sonarMat,
      age: 0,
      active: false,
    };

    this.refreshQuests();
    this.refreshStoryProgress();
    this.bindEvents();
    this.emitHud();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private getCurrentSkinConfig(): FishSkinConfig {
    return (
      PLAYER_SKINS.find((s) => s.id === this.playerSkin) ?? PLAYER_SKINS[0]
    );
  }

  private loadStudioState(): void {
    this.studioUnlocked = true;
    this.customStyle = { ...DEFAULT_CUSTOM_STYLE };
    if (typeof window === "undefined") return;
    try {
      const slotKey = `fish_fish_live_studio_v1_slot_${this.progression.activeSlot}`;
      let raw = window.localStorage.getItem(slotKey);
      if (!raw && this.progression.activeSlot === 1) {
        raw = window.localStorage.getItem("fish_fish_live_studio_v1");
      }
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        unlocked?: boolean;
        style?: Partial<FishCustomStyle>;
      };
      if (parsed.style) {
        this.customStyle = { ...DEFAULT_CUSTOM_STYLE, ...parsed.style };
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveStudioState(): void {
    if (typeof window === "undefined") return;
    try {
      const slotKey = `fish_fish_live_studio_v1_slot_${this.progression.activeSlot}`;
      window.localStorage.setItem(
        slotKey,
        JSON.stringify({
          unlocked: true,
          style: this.customStyle,
        })
      );
    } catch {
      // Ignore
    }
  }

  private refreshNicknameSprite(): void {
    const lvl = this.progression.getLevelInfo().level;
    const isKing = this.progression.kingdomOwned && !this.progression.kingdomLost;
    const nick = this.progression.nickname || "Рыбка";
    const key = `${nick}|${lvl}|${isKing ? 1 : 0}`;
    if (this.nicknameSprite && this.nicknameBadgeKey === key) return;
    this.nicknameBadgeKey = key;

    if (this.nicknameSprite) {
      const mat = this.nicknameSprite.material as THREE.SpriteMaterial;
      mat.map?.dispose();
      mat.dispose();
      this.scene.remove(this.nicknameSprite);
      this.nicknameSprite = null;
    }

    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 512, 112);
      const label = isKing ? `★ ${nick} • Ур.${lvl}` : `${nick} • Ур.${lvl}`;
      ctx.font = "900 36px system-ui, -apple-system, sans-serif";
      const metrics = ctx.measureText(label);
      const pillW = Math.min(488, Math.max(190, metrics.width + 64));
      const pillH = 68;
      const px = (512 - pillW) / 2;
      const py = (112 - pillH) / 2;

      ctx.fillStyle = "rgba(4, 18, 36, 0.78)";
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 34);
      ctx.fill();

      ctx.strokeStyle = isKing ? "#facc15" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 34);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isKing ? "#fef08a" : "#ffffff";
      ctx.fillText(label, 256, 56);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 25;
    sprite.scale.set(4.8, 1.05, 1);
    sprite.visible = false;
    this.scene.add(sprite);
    this.nicknameSprite = sprite;
  }

  private buildPlayerFish(skinId: FishSkinId): FishRig {
    const skin = PLAYER_SKINS.find((s) => s.id === skinId) ?? PLAYER_SKINS[0];
    const scale = 1.08 * this.progression.getFishScaleMultiplier();
    const rig = createFishRig(skin, {
      scale,
      deformableBody: true,
      customStyle: this.customStyle,
    });
    const lvl = this.progression.getLevelInfo().level;
    applyFishEvolutionVisuals(
      rig,
      lvl,
      this.progression.upgrades.speed,
      this.progression.storyChapterIndex >= 5
    );
    applyFishArmorVisuals(rig, this.progression.armorId);
    return rig;
  }

  public unlockFishStudio(): boolean {
    this.studioUnlocked = true;
    this.saveStudioState();
    this.emitHud();
    return true;
  }

  public setCustomStyle(next: FishCustomStyle): void {
    this.studioUnlocked = true;
    this.customStyle = { ...next };
    this.progression.customStyle = { ...next };
    this.saveStudioState();
    this.progression.save();

    const oldPos = this.playerRig.root.position.clone();
    const oldQuat = this.playerRig.root.quaternion.clone();
    this.scene.remove(this.playerRig.root);

    this.playerRig = this.buildPlayerFish(this.playerSkin);
    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.quaternion.copy(oldQuat);
    this.playerRig.root.visible = this.cameraMode === "third";
    this.creatures.reattachShellIfWearing(this.playerRig.root);
    this.scene.add(this.playerRig.root);

    this.audio.resume();
    this.audio.playBubble(1.35);
    this.emitHud();
  }

  private refreshPlayerScaleAndAura(): void {
    const scale = 1.08 * this.progression.getFishScaleMultiplier();
    this.playerRig.root.scale.setScalar(scale);
    const lvl = this.progression.getLevelInfo().level;
    applyFishEvolutionVisuals(
      this.playerRig,
      lvl,
      this.progression.upgrades.speed,
      this.progression.storyChapterIndex >= 5
    );
    applyFishArmorVisuals(this.playerRig, this.progression.armorId);
  }

  private addPopup(
    text: string,
    color: string,
    kind: FloatingPopup["kind"]
  ): void {
    this.popups.push({
      id: this.nextPopupId++,
      text,
      color,
      kind,
      ttl: kind === "story" || kind === "level" ? 2.8 : 1.75,
    });
    if (this.popups.length > 5) {
      this.popups.shift();
    }
  }

  private registerCombo(actionLabel: string, bonusPearlBase = 0): void {
    this.comboCount = Math.min(20, this.comboCount + 1);
    this.comboTimer = 7.5;
    this.comboLastAction = actionLabel;
    const mult =
      this.comboCount >= 10
        ? 5
        : this.comboCount >= 6
          ? 4
          : this.comboCount >= 4
            ? 3
            : this.comboCount >= 2
              ? 2
              : 1;
    if (mult > this.progression.maxComboEver) {
      this.progression.maxComboEver = mult;
      this.checkAchievements();
    }
    if (mult >= 2) {
      const extraPearls = bonusPearlBase > 0 ? Math.min(4, mult - 1) : 0;
      const extraXp = mult * 3;
      const leveledUp = this.progression.addReward(extraPearls, extraXp);
      this.addPopup(
        `КОМБО ×${mult} • ${actionLabel}${extraPearls > 0 ? ` (+${extraPearls} ж.)` : ""}`,
        "#fbbf24",
        "combo"
      );
      if (leveledUp) {
        this.refreshPlayerScaleAndAura();
        this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 14);
        this.addPopup(
          `УРОВЕНЬ ${this.progression.getLevelInfo().level}!`,
          "#fef08a",
          "level"
        );
      }
    }
  }

  private refreshStoryProgress(): void {
    const evalRes = evaluateStoryProgress({
      chapterIndex: this.progression.storyChapterIndex,
      pearlsEver: this.progression.pearlsEver,
      talkedVillageNpc: this.progression.talkedVillageNpc,
      maxFlockEver: Math.max(this.schools.getFlockCount(), this.progression.maxFlockEver),
      visitedSubmarineBay: this.progression.visitedSubmarineBay,
      bottlesFound: Math.max(
        this.progression.bottlesFoundCount,
        this.worldDetails.getBottlesFoundCount()
      ),
      homeBuilt: this.home.built,
      sleptInHome: this.progression.sleptInHome,
      dungeonChestsOpenedEver: this.progression.dungeonChestsOpenedEver,
      leviathanCrystalsFound: this.progression.leviathanCrystalsFound,
      herbsGatheredEver: this.progression.herbsGatheredEver,
      oresMinedEver: this.progression.oresMinedEver,
      forgeCraftsEver: this.progression.forgeCraftsEver,
      rareSalesEver: this.progression.rareSalesEver,
      ownedRealEstateCount: this.progression.ownedRealEstate.size,
      hotelStaysEver: this.progression.hotelStaysEver,
      claimedClanChallengesCount: this.progression.claimedClanChallenges.size,
      growthStage: this.progression.growthStage,
      maxDepthReached: this.progression.maxDepthReached,
      ownedVehiclesCount: this.progression.ownedVehicles.size,
      tournamentOrGuildWins:
        this.progression.tournamentWins + this.progression.guildWins,
      kingdomOwned: this.progression.kingdomOwned,
      breachJumpsEver: this.progression.breachJumpsEver,
    });
    this.cachedStoryHud = evalRes.hud;

    if (evalRes.justCompletedChapterIndex !== null) {
      this.progression.storyChapterIndex = evalRes.justCompletedChapterIndex + 1;
      const leveledUp = this.progression.addReward(
        evalRes.rewardPearls,
        evalRes.rewardXp
      );
      this.progression.save();
      this.audio.playFinishFanfare(true);
      this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 18);
      this.addPopup(
        `ГЛАВА ПРОЙДЕНА! +${evalRes.rewardPearls} ж.`,
        "#fde047",
        "story"
      );
      this.showToast(
        `${evalRes.completionTitle} — завершена! Награда: +${evalRes.rewardPearls} ж., +${evalRes.rewardXp} XP`,
        5.2
      );
      if (leveledUp || this.progression.storyChapterIndex >= 5) {
        this.refreshPlayerScaleAndAura();
      }
      // Immediately evaluate the next chapter so HUD transitions smoothly
      this.refreshStoryProgress();
    }
    this.checkAchievements();
  }

  private checkAchievements(): void {
    const unlocked = this.progression.evaluateAchievements(this.home.built);
    if (unlocked.length === 0) return;
    const first = unlocked[0];
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, first.accent, 15);
    this.addPopup(
      `ДОСТИЖЕНИЕ: ${first.title} (+${first.reward} ж.)`,
      first.accent,
      "story"
    );
    this.showToast(
      `Открыто достижение «${first.title}» (+${first.reward} жемчуга)!`,
      4.5
    );
  }

  public triggerNextOceanEvent(): void {
    if (this.expeditions.activeMap !== "main_ocean" || this.dungeon.active || this.home.inside) {
      this.showToast("События океана доступны в открытом океане!", 2.5);
      this.emitHud();
      return;
    }
    const ev = this.oceanEvents.triggerNextEvent(this.playerPos);
    this.audio.resume();
    this.audio.playSonar();
    this.vfx.triggerAbilityBurst(this.playerPos, ev.accent, 14);
    this.showToast(`Событие океана: ${ev.title}! ${ev.subtitle}`, 4.4);
    this.emitHud();
  }

  private handleKrakenDefeated(): void {
    this.progression.krakenDefeatedCount++;
    const leveledUp = this.progression.addReward(50, 150);
    this.progression.save();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 22);
    this.addPopup("КРАКЕН ПОВЕРЖЕН! +50 ж.", "#fde047", "story");
    this.showToast(
      "Победа над Древним Кракеном Бездны! (+50 жемчуга, +150 XP!)",
      5.2
    );
    if (leveledUp) this.refreshPlayerScaleAndAura();
    this.checkAchievements();
    this.emitHud();
  }

  public triggerSpeciesAbility(): void {
    if (!this.started || this.showIntroStory || this.paused) return;
    if (this.abilityCooldown > 0) return;

    const ability = getSpeciesAbility(this.playerSkin);
    this.abilityCooldown = ability.cooldown;
    this.abilityActiveTimer = ability.duration;
    this.audio.resume();
    this.audio.playRing(1.38);
    this.vfx.triggerAbilityBurst(this.playerPos, ability.color, 16);
    this.addPopup(ability.name.toUpperCase() + "!", ability.color, "combo");

    if (ability.id === "puffer_puff") {
      // Instantly snaps fishing hook & blasts nearby dungeon foes!
      if (this.hookCapture.active) {
        this.hookCapture.active = false;
        this.hookImmuneTimer = 9;
        this.progression.hookEscapes++;
        this.progression.addReward(4, 15);
        this.showToast("Колючий Шар разорвал рыболовную леску! (+4 ж.)", 3.4);
      } else {
        this.showToast("Колючий Шар! Шипы выпущены на 4.5 сек!", 2.8);
      }
      if (this.dungeon.active) {
        const cosP = Math.cos(this.pitch);
        const fwd = new THREE.Vector3(
          Math.sin(this.yaw) * cosP,
          Math.sin(this.pitch),
          Math.cos(this.yaw) * cosP
        );
        this.dungeon.triggerPlayerAttack(this.playerPos, fwd);
      } else if (this.expeditions.activeMap === "leviathan_canyon") {
        if (this.expeditions.damageBossDirect(34)) this.handleKrakenDefeated();
      }
    } else if (ability.id === "abyss_flash") {
      this.triggerSonarCall();
      if (this.dungeon.active) {
        const cosP = Math.cos(this.pitch);
        const fwd = new THREE.Vector3(
          Math.sin(this.yaw) * cosP,
          Math.sin(this.pitch),
          Math.cos(this.yaw) * cosP
        );
        this.dungeon.triggerPlayerAttack(this.playerPos, fwd);
      } else if (this.expeditions.activeMap === "leviathan_canyon") {
        if (this.expeditions.damageBossDirect(32)) this.handleKrakenDefeated();
      }
      this.showToast("Вспышка Бездны озарила океан и подсветила тайны!", 3.0);
    } else if (ability.id === "hyper_torpedo") {
      this.ringBoostTimer = Math.max(this.ringBoostTimer, 3.5);
      this.stamina = 100;
      this.showToast("Гипер-Торпеда! Сверхзвуковой рывок без траты сил!", 2.8);
    } else if (ability.id === "deep_vortex") {
      this.showToast("Вихрь Глубин! Притяжение жемчуга усилено на 6 сек!", 3.0);
    } else if (ability.id === "reef_call") {
      this.stamina = 100;
      this.dungeon.healFull();
      this.expeditions.healPlayerBoss();
      this.schools.inviteNearbyFish(this.playerPos, 65);
      this.schools.acceptPendingFlock();
      this.showToast("Зов Рифа! Силы и здоровье восстановлены на 100%!", 3.0);
    }
    this.emitHud();
  }

  public navigateToStoryObjective(): void {
    const wp = this.cachedStoryHud?.waypoint;
    if (!wp) return;
    if (wp.targetMap !== "main_ocean") {
      this.travelToMap(wp.targetMap);
    } else if (wp.targetRegionId) {
      this.travelToRegion(wp.targetRegionId);
    }
  }

  private refreshQuests(): void {
    const resTotal =
      Math.min(HOME_BUILD_COST.coralWood, this.home.resources.coralWood) +
      Math.min(HOME_BUILD_COST.shellStone, this.home.resources.shellStone) +
      Math.min(HOME_BUILD_COST.glowCrystal, this.home.resources.glowCrystal);
    const { quests, newlyCompleted } = this.progression.evaluateQuests(
      this.collectibles.getCollectedCount(),
      this.sunken.getRelics().length,
      {
        homeBuilt: this.home.built,
        homeResTotal: resTotal,
        furnitureCount: this.home.ownedFurniture.size,
        shellsStolen: this.creatures.shellsStolenCount,
      }
    );
    this.cachedQuests = quests;
    if (newlyCompleted.length > 0) {
      const first = newlyCompleted[0];
      this.audio.playFinishFanfare(true);
      this.showToast(
        `Квест выполнен: «${first.title}» (+${first.reward} жемчуга)`,
        4.2
      );
    }
  }

  private bindEvents(): void {
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }
    const code = e.code;
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        code
      )
    ) {
      e.preventDefault();
    }

    // During intro story, Space/Enter starts swimming
    if (this.showIntroStory && (code === "Space" || code === "Enter")) {
      this.dismissIntroStory();
      return;
    }

    // Hook escape mash!
    if (this.hookCapture.active && code === "Space") {
      this.struggleHookEscape();
      return;
    }

    if (code === "Escape" && this.started) {
      if (this.dungeon.activeRiddle) {
        this.dungeon.activeRiddle = null;
        this.emitHud();
      } else if (this.activeNpc) {
        this.closeNpc();
      } else {
        this.setPaused(!this.paused);
      }
      return;
    }

    this.keys.add(code);
    if (
      !this.started ||
      this.showIntroStory ||
      this.paused ||
      this.activeNpc ||
      this.dungeon.activeRiddle
    )
      return;
    this.audio.resume();

    if (code === "KeyT") {
      this.handlePrimaryInteract();
    } else if (code === "KeyE") {
      this.triggerSpeciesAbility();
    } else if (code === "KeyG") {
      this.acceptFlockInvites();
    } else if (code === "KeyX") {
      this.releaseFlockToSolo();
    } else if (code === "KeyF") {
      if (
        this.dungeon.active ||
        this.expeditions.activeMap === "leviathan_canyon" ||
        this.captureEscape.phase === "escaping" ||
        this.grandWorld.activityKind !== "none" ||
        Boolean(this.vehicles.getActiveDef()?.hasWeapons)
      ) {
        this.triggerAttack();
      } else {
        this.triggerSonarCall();
      }
    } else if (code === "KeyN") {
      this.toggleTimeMode();
    } else if (code === "KeyV") {
      this.toggleCameraMode();
    } else if (code === "KeyQ") {
      const kinds: ("heart" | "flip" | "music" | "feed")[] = [
        "heart",
        "flip",
        "music",
        "feed",
      ];
      this.triggerFishEmote(kinds[this.emoteCycleIdx % kinds.length]);
      this.emoteCycleIdx++;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.started) {
      // Clicking aquarium glass drops food flakes!
      this.dropAquariumFood();
      return;
    }
    if (
      this.showIntroStory ||
      this.paused ||
      this.activeNpc ||
      this.dungeon.activeRiddle
    )
      return;
    this.audio.resume();
    this.isDragging = true;
    this.pointerDownTime = performance.now();
    this.pointerMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (
      !this.isDragging ||
      !this.started ||
      this.paused ||
      this.activeNpc ||
      this.dungeon.activeRiddle ||
      this.hookCapture.active
    ) {
      return;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.abs(dx) + Math.abs(dy) > 4) this.pointerMoved = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.race.status !== "countdown") {
      this.yaw -= dx * 0.0055;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * 0.0045,
        -1.05,
        1.05
      );
    }
  };

  private handlePointerUp = (): void => {
    const quickTap =
      this.isDragging &&
      !this.pointerMoved &&
      performance.now() - this.pointerDownTime < 220;
    this.isDragging = false;
    // Quick canvas click fires weapons in Dungeon, Kraken Arena, Escape Tank, Guild War/Siege, or Armed Vehicles!
    if (
      quickTap &&
      this.started &&
      (this.dungeon.active ||
        this.expeditions.activeMap === "leviathan_canyon" ||
        this.captureEscape.phase === "escaping" ||
        this.grandWorld.activityKind !== "none" ||
        Boolean(this.vehicles.getActiveDef()?.hasWeapons)) &&
      !this.paused &&
      !this.dungeon.activeRiddle
    ) {
      this.triggerAttack();
    }
  };

  // --- Public UI Controls ---

  public dropAquariumFood(): void {
    this.audio.resume();
    this.audio.playBubble(1.35);
    let dropped = 0;
    for (const f of this.foodFlakes) {
      if (f.life <= 0 && dropped < 5) {
        f.mesh.position.set(
          (Math.random() - 0.5) * 2.8,
          16.4 + Math.random() * 1.4,
          14.0 + (Math.random() - 0.5) * 1.6
        );
        f.mesh.visible = true;
        f.velY = -0.85 - Math.random() * 0.45;
        f.life = 5.5;
        dropped++;
      }
    }
  }

  public startGame(): void {
    const skin = this.getCurrentSkinConfig();
    const [sx, sy, sz] = skin.startPos;
    const ground = getTerrainHeight(sx, sz);
    this.playerPos.set(sx, Math.max(ground + 4.5, sy), sz);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.speed = 0;
    this.started = true;
    this.showIntroStory = true;
    this.paused = false;
    this.activeNpc = null;

    this.progression.savedSkin = this.playerSkin;
    this.progression.save();
    this.refreshNicknameSprite();

    this.currentRegion = detectRegion(sx, sz);
    this.camPos.set(sx, this.playerPos.y + 4, sz + 11);
    this.camLook.copy(this.playerPos);

    this.audio.resume();
    this.audio.playBubble(1.1);
    this.emitHud();
  }

  public selectSaveSlot(slot: SaveSlotId): void {
    this.progression.switchSlot(slot);
    this.home.reloadForSlot(slot);
    this.loadStudioState();
    this.playerSkin = this.progression.savedSkin;
    this.creatures.shellsStolenCount = this.progression.shellsStolenCount;
    this.expeditions.krakenDefeatedCount = this.progression.krakenDefeatedCount;
    this.companions.setCompanion(this.progression.activeCompanion);
    this.vehicles.setVehicle("none");

    const oldPos = this.playerRig.root.position.clone();
    const oldQuat = this.playerRig.root.quaternion.clone();
    this.scene.remove(this.playerRig.root);
    this.playerRig = this.buildPlayerFish(this.playerSkin);
    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.quaternion.copy(oldQuat);
    this.scene.add(this.playerRig.root);

    this.refreshNicknameSprite();
    this.refreshQuests();
    this.refreshStoryProgress();
    this.showToast(`Выбрана ячейка сохранения #${slot}`, 2.2);
    this.emitHud();
  }

  public clearSaveSlot(slot: SaveSlotId): void {
    this.progression.resetSlot(slot);
    this.home.resetForSlot(slot);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(`fish_fish_live_studio_v1_slot_${slot}`);
        if (slot === 1) {
          window.localStorage.removeItem("fish_fish_live_studio_v1");
        }
      } catch {
        // ignore
      }
    }
    if (slot === this.progression.activeSlot) {
      this.selectSaveSlot(slot);
    } else {
      this.emitHud();
    }
  }

  public returnToStartMenu(): void {
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.captureEscape.isActive()) this.captureEscape.abortEscapeToOcean();
    if (this.expeditions.activeMap !== "main_ocean") {
      this.expeditions.switchMap("main_ocean");
    }
    this.race.stopRace();
    this.activeNpc = null;
    this.paused = false;
    this.started = false;
    this.showIntroStory = false;
    this.speed = 0;
    this.keys.clear();
    this.playerPos.set(0, 12, 18);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.emitHud();
  }

  public restartGameFromScratch(): void {
    const slot = this.progression.activeSlot;
    this.clearSaveSlot(slot);
    this.returnToStartMenu();
    this.showToast(`Ячейка #${slot} сброшена — начинай новую жизнь рыбки!`, 3.5);
    this.emitHud();
  }

  public dismissIntroStory(): void {
    this.showIntroStory = false;
    this.regionBanner = this.currentRegion;
    this.regionBannerTimer = 3.5;
    this.audio.playBubble(1.25);
    this.emitHud();
  }

  public setVirtualInput(next: {
    moveForward: number;
    turn: number;
    pitch: number;
    boost: boolean;
  }): void {
    this.virtualInput.moveForward = next.moveForward;
    this.virtualInput.turn = next.turn;
    this.virtualInput.pitch = next.pitch;
    this.virtualInput.boost = next.boost;
    if (
      Math.abs(next.moveForward) > 0.05 ||
      Math.abs(next.turn) > 0.05 ||
      Math.abs(next.pitch) > 0.05 ||
      next.boost
    ) {
      this.audio.resume();
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.activeNpc = null;
    this.isDragging = false;
    this.keys.clear();
    this.emitHud();
  }

  public openNearbyNpc(): void {
    if (!this.nearbyNpc) return;
    this.activeNpc = this.nearbyNpc;
    this.isDragging = false;
    this.keys.clear();
    this.audio.resume();
    this.audio.playBubble(1.3);

    if (!this.progression.talkedVillageNpc) {
      this.progression.talkedVillageNpc = true;
      this.progression.save();
      this.refreshStoryProgress();
    }

    // Wise Sage NPCs grant a friendly one-time pearl blessing when you first talk to them!
    if (
      this.nearbyNpc.role === "sage" &&
      !this.blessedNpcIds.has(this.nearbyNpc.id)
    ) {
      this.blessedNpcIds.add(this.nearbyNpc.id);
      this.progression.addReward(5, 15);
      this.audio.playPearl();
      this.showToast(
        `${this.nearbyNpc.name} поделился мудростью и даром (+5 жемчуга)`,
        3.6
      );
    }
    this.emitHud();
  }

  public closeNpc(): void {
    this.activeNpc = null;
    this.emitHud();
  }

  public handlePrimaryInteract(): void {
    if (this.home.inside) {
      if (this.home.nearBed) {
        this.sleepInHome();
        return;
      }
      if (this.home.nearExit) {
        this.exitHome();
        return;
      }
      return;
    }
    if (this.dungeon.active) {
      if (this.dungeon.nearReturnPortal) {
        this.exitDungeon();
        return;
      }
      if (this.dungeon.nearRiddleGate !== null) {
        this.openNearbyRiddle();
        return;
      }
    } else {
      if (this.home.nearSite && this.home.canBuildHouse()) {
        this.buildPersonalHome();
        return;
      }
      if (this.home.nearDoor) {
        this.enterHome();
        return;
      }
      if (this.creatures.nearHermitCrab) {
        this.stealCrabShell();
        return;
      }
      if (this.dungeon.nearPortal) {
        this.enterDungeon();
        return;
      }
    }
    if (this.nearbyNpc) {
      this.openNearbyNpc();
    }
  }

  public buildPersonalHome(): boolean {
    if (!this.home.buildHouse()) {
      this.showToast(
        `Нужно: ${HOME_BUILD_COST.coralWood} кораллов, ${HOME_BUILD_COST.shellStone} ракушек и ${HOME_BUILD_COST.glowCrystal} кристаллов`,
        3.2
      );
      this.emitHud();
      return false;
    }
    this.progression.addReward(15, 60);
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#34d399", 16);
    this.addPopup("ДОМ ПОСТРОЕН! +15 ж.", "#34d399", "story");
    this.showToast(
      "Твой Подводный Дом построен! Подплыви ко входу, чтобы зайти, поспать и обставить его!",
      4.8
    );
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
    return true;
  }

  public enterHome(): void {
    if (!this.home.built || this.home.inside) return;
    this.activeNpc = null;
    const pos = this.home.enterHouse();
    this.playerPos.copy(pos);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.speed = 3;
    this.camPos.set(0, HOME_INTERIOR_Y - 1.2, 11.5);
    this.camLook.set(0, HOME_INTERIOR_Y - 3.5, -4);
    this.audio.resume();
    this.audio.playBubble(1.3);

    if (!this.progression.talkedVillageNpc) {
      this.progression.talkedVillageNpc = true;
      this.progression.save();
      this.refreshStoryProgress();
    }
    this.showToast(
      "Добро пожаловать домой! Подплыви к кровати, чтобы поспать, или нажми «Обставить»!",
      3.8
    );
    this.emitHud();
  }

  public exitHome(): void {
    if (!this.home.inside) return;
    const ret = this.home.exitHouse();
    this.playerPos.copy(ret);
    this.yaw = 0;
    this.pitch = 0;
    this.camPos.set(ret.x, ret.y + 4, ret.z - 8);
    this.audio.playBubble(1.1);
    this.showToast("Ты выплыл на крыльцо своего дома!", 2.4);
    this.emitHud();
  }

  public sleepInHome(): void {
    if (!this.home.inside || this.home.sleepingFade) return;
    this.home.triggerSleep();
    this.stamina = 100;
    this.dungeon.healFull();
    if (!this.progression.sleptInHome) {
      this.progression.sleptInHome = true;
      this.progression.save();
    }
    this.audio.resume();
    this.audio.playPearl();

    const wasNight = this.nightMix > 0.45;
    this.dayClock = wasNight ? 0.16 : 0.7;

    // Funny bonus: if Hobo Fish followed you home, he finally sleeps peacefully and stops stinking!
    const hoboSlept = this.fishVillage.washOffHobo();

    this.emitHud();
    window.setTimeout(() => {
      if (this.disposed) return;
      this.home.sleepingFade = false;
      this.showToast(
        hoboSlept
          ? "Ты сладко выспался! Бродяга тоже выспался в углу, перестал вонять и уплыл счастливым!"
          : wasNight
            ? "Доброе солнечное утро! Силы, HP и бодрость восстановлены!"
            : "Наступила волшебная биолюминесцентная ночь! Бодрость +20% на 60 сек!",
        4.4
      );
      this.refreshStoryProgress();
      this.emitHud();
    }, 1500);
  }

  public buyHomeFurniture(id: HomeFurnitureId): boolean {
    const def = HOME_FURNITURE_DEFS.find((f) => f.id === id);
    if (!def || this.home.ownedFurniture.has(id)) return false;
    if (!this.progression.spendCurrency(def.cost)) {
      this.showToast("Недостаточно жемчужин для этой мебели", 2.2);
      this.emitHud();
      return false;
    }
    this.home.buyFurniture(id);
    this.progression.addReward(0, 15);
    this.audio.playFinishFanfare(true);
    this.showToast(`Установлено в доме: «${def.name}»!`, 3.2);
    this.refreshQuests();
    this.emitHud();
    return true;
  }

  public travelToMap(mapId: ExpeditionMapId): void {
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    this.activeNpc = null;
    this.regionBanner = null;
    this.regionBannerTimer = 0;
    const spawn = this.expeditions.switchMap(mapId);
    this.playerPos.copy(spawn);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.speed = 6;
    this.camPos.set(spawn.x, spawn.y + 4, spawn.z + 11);
    this.camLook.copy(spawn);
    this.audio.resume();
    this.audio.playSonar();
    this.vfx.triggerAbilityBurst(this.playerPos, "#38bdf8", 14);
    this.showToast(
      mapId === "sunset_atoll"
        ? "Добро пожаловать на Коралловый Атолл Заката!"
        : mapId === "leviathan_canyon"
          ? "Ты в Каньоне Древнего Левиафана — проплыви сквозь гигантский скелет!"
          : "Возвращение в Великий Коралловый Океан!",
      4.0
    );
    this.emitHud();
  }

  public travelToRegion(regionId: RegionId): void {
    const reg = OCEAN_REGIONS.find((r) => r.id === regionId);
    if (!reg) return;
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.expeditions.activeMap !== "main_ocean") {
      this.expeditions.switchMap("main_ocean");
    }
    this.activeNpc = null;
    const tx = reg.x;
    const tz = reg.z + Math.min(26, reg.radius * 0.35);
    const ground = getTerrainHeight(tx, tz);
    this.playerPos.set(tx, Math.min(WATER_SURFACE_Y - 6, ground + 12), tz);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.currentRegion = reg;
    this.regionBanner = reg;
    this.regionBannerTimer = 3.5;
    this.camPos.set(tx, this.playerPos.y + 4, tz + 11);
    this.camLook.copy(this.playerPos);
    this.audio.resume();
    this.audio.playBubble(1.25);
    this.showToast(`Перемещение: ${reg.name}`, 2.6);
    this.emitHud();
  }

  public stealCrabShell(): void {
    const stolen = this.creatures.stealNearbyShell(
      this.playerRig.root,
      this.playerPos
    );
    if (!stolen) return;
    this.home.addResource("shellStone", 1);
    this.progression.shellsStolenCount = this.creatures.shellsStolenCount;
    this.progression.addReward(3, 18);
    this.registerCombo("Угон ракушки!", 1);
    this.audio.playRing(1.45);
    this.showToast(
      `Ты угнал ракушку у «${stolen.crabName}»! +1 Ракушка для дома, +3 ж. (Краб в панике!)`,
      4.4
    );
    this.refreshQuests();
    this.emitHud();
  }

  public acceptHoboSleepover(): void {
    this.fishVillage.acceptHoboSleepover();
    this.hoboBreachWashCount = 0;
    this.activeNpc = null;
    this.audio.playBubble(0.75);
    this.showToast(
      "Бродяга счастлив! Теперь он преследует тебя со шлейфом вони — купи мыло у Булька!",
      4.8
    );
    this.emitHud();
  }

  public declineHoboSleepover(): void {
    this.fishVillage.declineHoboSleepover();
    this.activeNpc = null;
    this.audio.playBubble(1.0);
    this.showToast("Бродяга вздохнул и остался греться у старой бочки", 3.0);
    this.emitHud();
  }

  public enterDungeon(): void {
    if (this.dungeon.active) return;
    this.activeNpc = null;
    const spawnPos = this.dungeon.enterDungeon(this.playerPos);
    this.playerPos.copy(spawnPos);
    this.yaw = Math.PI; // Facing straight down the -Z dungeon corridor!
    this.pitch = 0;
    this.speed = 6;
    this.camPos.set(spawnPos.x, spawnPos.y + 3.2, spawnPos.z + 9);
    this.camLook.set(spawnPos.x, spawnPos.y, spawnPos.z - 12);
    this.audio.resume();
    this.audio.playSonar();
    this.showToast(
      "Ты вошёл в Затонувшее Подземелье! Сражайся [F / клик], решай загадки и найди сокровища!",
      4.5
    );
    this.emitHud();
  }

  public exitDungeon(): void {
    if (!this.dungeon.active) return;
    const ret = this.dungeon.exitDungeon();
    this.playerPos.copy(ret);
    this.yaw = Math.PI * 0.75;
    this.pitch = 0;
    this.camPos.set(ret.x, ret.y + 4, ret.z + 10);
    this.audio.playBubble(1.3);
    this.showToast("Ты вернулся к Рыбьей Деревушке!", 3.0);
    this.emitHud();
  }

  public openNearbyRiddle(): void {
    if (!this.dungeon.active || this.dungeon.nearRiddleGate === null) return;
    const opened = this.dungeon.openNearbyRiddle();
    if (!opened) {
      this.audio.playCountdownBeep(false);
      this.showToast(
        "Сначала победи Короля-Жабу и Вожака Птиц в этом зале!",
        3.2
      );
    } else {
      this.isDragging = false;
      this.keys.clear();
      this.audio.playBubble(1.25);
    }
    this.emitHud();
  }

  public answerDungeonRiddle(optionIndex: number): void {
    const res = this.dungeon.answerRiddle(optionIndex);
    if (res.correct) {
      if (res.reward > 0) this.progression.addReward(res.reward, 25);
      this.audio.playFinishFanfare(true);
    } else {
      this.audio.playCountdownBeep(false);
    }
    if (res.message) this.showToast(res.message, 4.0);
    this.emitHud();
  }

  public closeDungeonRiddle(): void {
    this.dungeon.activeRiddle = null;
    this.emitHud();
  }

  public triggerAttack(): void {
    this.audio.resume();
    const cosP = Math.cos(this.pitch);
    const forward = new THREE.Vector3(
      Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * cosP
    );
    const fired = this.dungeon.active
      ? this.dungeon.triggerPlayerAttack(this.playerPos, forward)
      : this.captureEscape.phase === "escaping"
        ? (() => {
            const hit = this.captureEscape.hitNearestTarget(this.playerPos);
            if (hit.hitLabel) {
              this.vfx.triggerAbilityBurst(this.playerPos, "#facc15", 10);
              this.addPopup(`Сломано: ${hit.hitLabel}!`, "#facc15", "combo");
              if (hit.exitUnlocked) {
                this.audio.playFinishFanfare(true);
                this.showToast(
                  "Труба побега ОТКРЫТА! Плыви в светящийся выход наверху!",
                  4.2
                );
              }
              this.emitHud();
              return true;
            }
            return false;
          })()
        : this.expeditions.activeMap === "leviathan_canyon"
          ? this.expeditions.firePlayerBlast(this.playerPos, forward)
          : this.grandWorld.fireWeaponBolt(
              this.playerPos,
              forward,
              Boolean(this.vehicles.getActiveDef()?.hasWeapons)
            );
    if (fired) {
      this.audio.playRing(1.35);
    }
  }

  public startEscapeFromIntro(): void {
    if (this.captureEscape.phase !== "intro") return;
    const spawn = this.captureEscape.startEscapeGameplay();
    this.playerPos.copy(spawn);
    this.yaw = Math.PI;
    this.pitch = 0.05;
    this.speed = 4;
    this.camPos.set(spawn.x, spawn.y + 2.5, spawn.z + 9);
    this.camLook.set(0, ESCAPE_ARENA_Y + 2, -16);
    this.audio.resume();
    this.audio.playSonar();
    this.emitHud();
  }

  public cycleEscapeIntroScenario(): void {
    this.captureEscape.cycleIntroScenario();
    this.audio.playBubble(1.2);
    this.emitHud();
  }

  public abortEscapeToOcean(): void {
    const ret = this.captureEscape.abortEscapeToOcean();
    this.playerPos.copy(ret);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.camPos.set(ret.x, ret.y + 4, ret.z + 11);
    this.audio.playBubble(1.1);
    this.showToast("Ты вернулся в открытый океан!", 2.4);
    this.emitHud();
  }

  // =========================================================================
  // 3.0 EMPIRE, NICKNAME, ARMOR, GROWTH, GUILDS, KINGDOM, TAVERN & VEHICLES
  // =========================================================================

  public setNickname(nick: string): void {
    const clean = nick.slice(0, 20);
    this.progression.nickname = clean.trim() || `Рыбка #${this.progression.activeSlot}`;
    this.progression.save();
    this.refreshNicknameSprite();
    this.emitHud();
  }

  public buyOrEquipArmor(id: ArmorId): void {
    const def = ARMOR_DEFS.find((a) => a.id === id);
    if (!def) return;
    if (!this.progression.ownedArmors.has(id)) {
      if (!this.progression.spendCurrency(def.cost)) {
        this.showToast(`Нужно ${def.cost} ж. для покупки «${def.name}»`, 2.4);
        this.emitHud();
        return;
      }
      this.progression.ownedArmors.add(id);
      this.audio.playFinishFanfare(true);
      this.vfx.triggerAbilityBurst(this.playerPos, def.color, 15);
      this.addPopup(`БРОНЯ: ${def.name}!`, def.color, "story");
    } else {
      this.audio.playBubble(1.25);
    }
    this.progression.armorId = id;
    this.progression.save();
    this.refreshPlayerScaleAndAura();
    this.showToast(`Экипировано: «${def.name}» (${def.desc})`, 3.0);
    this.emitHud();
  }

  public evolveGrowthStage(): void {
    const nextIdx = this.progression.growthStage + 1;
    const nextDef = GROWTH_STAGES[nextIdx];
    if (!nextDef) {
      this.showToast("Ты уже достиг максимальной стадии — Колосс-Левиафан (4.5×)!", 2.8);
      return;
    }
    if (!this.progression.spendCurrency(nextDef.cost)) {
      this.showToast(`Нужно ${nextDef.cost} ж. для эволюции «${nextDef.name}»`, 2.6);
      this.emitHud();
      return;
    }
    this.progression.growthStage = nextIdx;
    this.progression.save();
    this.refreshPlayerScaleAndAura();
    this.refreshStoryProgress();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 20);
    this.addPopup(`ЭВОЛЮЦИЯ РОСТА: ${nextDef.name} (${nextDef.scaleMult}×)!`, "#fde047", "story");
    this.showToast(`Ты вырос до «${nextDef.name}» (${nextDef.scaleMult}× размер)!`, 4.0);
    this.emitHud();
  }

  public joinGuild(id: Exclude<GuildId, "none">): void {
    const def = GUILD_DEFS.find((g) => g.id === id);
    if (!def) return;
    this.progression.guildId = id;
    this.progression.save();
    this.audio.playPearl();
    this.vfx.triggerAbilityBurst(this.playerPos, def.color, 14);
    this.showToast(`Ты вступил в гильдию «${def.name}»! (${def.bonusText})`, 3.6);
    this.emitHud();
  }

  public startGuildWar(): void {
    if (this.progression.guildId === "none") {
      this.progression.guildId = "abyss_sharks";
      this.progression.save();
    }
    if (this.expeditions.activeMap !== "main_ocean") this.travelToMap("main_ocean");
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.captureEscape.isActive()) this.captureEscape.abortEscapeToOcean();
    const maxHp = 100 + this.progression.getArmorStats().bonusHp;
    this.grandWorld.startGuildWar(this.playerPos, maxHp);
    this.audio.playSonar();
    this.showToast("БИТВА ГИЛЬДИЙ НАЧАЛАСЬ! Бей соперников [F / клик] или транспортом!", 4.2);
    this.emitHud();
  }

  public startTournament(id: TournamentId): void {
    if (this.expeditions.activeMap !== "main_ocean") this.travelToMap("main_ocean");
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.captureEscape.isActive()) this.captureEscape.abortEscapeToOcean();
    const maxHp = 100 + this.progression.getArmorStats().bonusHp;
    this.grandWorld.startTournament(id, this.playerPos, maxHp);
    this.audio.playSonar();
    this.showToast(`Старт турнира: ${this.grandWorld.activityTitle}!`, 3.8);
    this.emitHud();
  }

  public buyTavernDrink(id: TavernDrinkId): void {
    const def = TAVERN_DRINKS.find((d) => d.id === id);
    if (!def) return;
    if (!this.progression.spendCurrency(def.cost)) {
      this.showToast(`Нужно ${def.cost} ж. для заказа «${def.name}»`, 2.4);
      this.emitHud();
      return;
    }
    this.audio.playPearl();
    if (id === "kelp_ale") {
      this.turboElixirTimer = Math.max(this.turboElixirTimer, 90);
      this.stamina = 100;
    } else if (id === "crab_soup") {
      const maxHp = 100 + this.progression.getArmorStats().bonusHp;
      this.grandWorld.playerMaxHp = maxHp;
      this.grandWorld.playerHp = maxHp;
      this.dungeon.healFull();
      this.expeditions.healPlayerBoss();
    } else {
      this.treasureMapTimer = Math.max(this.treasureMapTimer, 90);
      this.progression.addReward(16, 20);
    }
    this.showToast(`Таверна: заказано «${def.name}»! ${def.desc}`, 3.6);
    this.emitHud();
  }

  public claimNoticeContract(id: string): void {
    const def = NOTICE_CONTRACTS.find((c) => c.id === id);
    if (!def || this.progression.claimedContracts.has(id)) return;
    const progress =
      id === "bounty_geese"
        ? this.progression.geeseEggsFound
        : id === "bounty_guild"
          ? this.progression.guildWins
          : id === "bounty_tourney"
            ? this.progression.tournamentWins
            : this.progression.siegesDefended;
    if (progress < def.target) {
      this.showToast(`Контракт ещё не выполнен (${progress}/${def.target})`, 2.4);
      this.emitHud();
      return;
    }
    this.progression.claimedContracts.add(id);
    const bonus = this.progression.guildId === "golden_coral" ? Math.round(def.reward * 1.2) : def.reward;
    this.progression.addReward(bonus, 45);
    this.progression.save();
    this.audio.playFinishFanfare(true);
    this.addPopup(`КОНТРАКТ: +${bonus} ж.`, "#fde047", "story");
    this.showToast(`Награда с Доски Объявлений получена: +${bonus} ж.!`, 3.6);
    this.emitHud();
  }

  public claimKingdom(): void {
    if (this.progression.kingdomOwned) {
      this.travelToRegion("royal_kingdom");
      return;
    }
    if (!this.progression.spendCurrency(80)) {
      this.showToast("Для основания своего 3D-Королевства нужно 80 жемчужин!", 3.0);
      this.emitHud();
      return;
    }
    this.progression.kingdomOwned = true;
    this.progression.kingdomLost = false;
    this.progression.save();
    this.refreshStoryProgress();
    this.travelToRegion("royal_kingdom");
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 24);
    this.addPopup(`КОРОЛЬ ${this.progression.nickname.toUpperCase()}!`, "#fde047", "story");
    this.showToast(
      `Да здравствует Король ${this.progression.nickname}! Золотой Замок твой — береги его от осад!`,
      5.0
    );
    this.emitHud();
  }

  public collectKingdomTaxes(): void {
    const raw = this.grandWorld.collectTreasury();
    if (raw <= 0) {
      this.showToast("Казна пока пополняется (+4 ж. каждые 25 сек)!", 2.4);
      this.emitHud();
      return;
    }
    const amt = this.progression.guildId === "golden_coral" ? Math.round(raw * 1.2) : raw;
    this.progression.addReward(amt, 15);
    this.audio.playPearl();
    this.addPopup(`НАЛОГИ КОРОЛЕВСТВА +${amt} ж.`, "#fde047", "pearl");
    this.showToast(`Собрано из королевской казны: +${amt} жемчуга!`, 3.0);
    this.emitHud();
  }

  public launchKingdomSiegeOrReconquest(): void {
    if (!this.progression.kingdomOwned) {
      this.showToast("Сначала оснуй Королевство (80 ж.)!", 2.6);
      this.emitHud();
      return;
    }
    if (this.expeditions.activeMap !== "main_ocean") this.travelToMap("main_ocean");
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.captureEscape.isActive()) this.captureEscape.abortEscapeToOcean();

    const maxHp = 100 + this.progression.getArmorStats().bonusHp;
    const spawn = this.grandWorld.startKingdomSiege(
      this.progression.kingdomLost,
      maxHp
    );
    this.playerPos.copy(spawn);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.camPos.set(spawn.x, spawn.y + 6, spawn.z + 14);
    this.audio.playSonar();
    this.showToast(
      this.progression.kingdomLost
        ? "ШТУРМ ЗАМКА! Отбей своё Королевство у захватчиков!"
        : "ОСАДА КОРОЛЕВСТВА! Защити Золотой Замок от пиратов!",
      4.5
    );
    this.emitHud();
  }

  public buyOrToggleVehicle(id: Exclude<VehicleId, "none">): void {
    const def = VEHICLE_DEFS.find((v) => v.id === id);
    if (!def) return;
    if (!this.progression.ownedVehicles.has(id)) {
      if (!this.progression.spendCurrency(def.cost)) {
        this.showToast(`Нужно ${def.cost} ж. для покупки «${def.name}»`, 2.6);
        this.emitHud();
        return;
      }
      this.progression.ownedVehicles.add(id);
      this.progression.save();
      this.audio.playFinishFanfare(true);
      this.addPopup(`АВТОПАРК: ${def.name}!`, def.color, "story");
      this.refreshStoryProgress();
    }
    if (this.vehicles.activeVehicle === id) {
      this.vehicles.setVehicle("none");
      this.showToast("Ты вышел из транспорта", 2.0);
    } else {
      this.vehicles.setVehicle(id);
      this.vfx.triggerAbilityBurst(this.playerPos, def.color, 14);
      this.audio.playRing(1.3);
      this.showToast(
        def.canFlySky
          ? `Ты за штурвалом «${def.name}»! Вырывайся над водой и ЛЕТАЙ выше облаков! [F — огонь]`
          : `Ты за рулём «${def.name}»! Полный газ! ${def.hasWeapons ? "[F — пушка]" : ""}`,
        4.2
      );
    }
    this.emitHud();
  }

  public exitVehicle(): void {
    if (this.vehicles.activeVehicle === "none") return;
    this.vehicles.setVehicle("none");
    this.audio.playBubble(0.95);
    this.showToast("Ты вышел из транспорта", 2.0);
    this.emitHud();
  }

  // ===== Fish Fish Live v6.0: Groceries, Rare Buyer, Forge, Hotels, Real Estate & Clan Trials =====
  public buyGroceryItem(id: GroceryItemId): void {
    const def = GROCERY_ITEMS.find((g) => g.id === id);
    if (!def) return;
    if (!this.progression.spendCurrency(def.cost)) {
      this.showToast(`Нужно ${def.cost} ж. для покупки «${def.name}»`, 2.4);
      this.emitHud();
      return;
    }
    this.audio.resume();
    this.audio.playPearl();
    this.stamina = 100;
    const maxHp = 100 + this.progression.getArmorStats().bonusHp;
    this.grandWorld.playerMaxHp = maxHp;
    this.grandWorld.playerHp = maxHp;
    this.dungeon.healFull();
    this.expeditions.healPlayerBoss();
    this.groceryBuffTimer = Math.max(this.groceryBuffTimer, id === "kelp_smoothie" ? 90 : 120);
    if (id === "caviar_feast") {
      this.progression.addReward(0, 40);
      this.schools.forceRecruitNearPlayer(this.playerPos, 95);
    }
    this.addPopup(`ПРОДУКТОВЫЙ: ${def.name}!`, "#34d399", "pearl");
    this.showToast(`Куплено в продуктовом: «${def.name}» (${def.desc})`, 3.4);
    this.emitHud();
  }

  public sellRareResource(id: WorldResourceId): void {
    const count = this.progression.resources[id] ?? 0;
    if (count <= 0) {
      this.showToast("У тебя пока нет этого ресурса на продажу", 2.2);
      this.emitHud();
      return;
    }
    const meta = RESOURCE_META.find((r) => r.id === id);
    if (!meta) return;
    const mult = this.progression.getTradePriceMultiplier();
    const earned = Math.max(1, Math.round(count * meta.sellPrice * mult));
    this.progression.resources[id] = 0;
    this.progression.rareSalesEver += count;
    const leveled = this.progression.addReward(earned, count * 6);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.audio.resume();
    this.audio.playPearl();
    this.addPopup(`СКУПЩИК +${earned} ж.!`, "#fde047", "pearl");
    this.showToast(`Скупщик купил ${count}× «${meta.name}» за +${earned} ж.!`, 3.4);
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public sellAllRareResources(): void {
    const mult = this.progression.getTradePriceMultiplier();
    let totalItems = 0;
    let totalEarned = 0;
    for (const meta of RESOURCE_META) {
      const cnt = this.progression.resources[meta.id] ?? 0;
      if (cnt > 0) {
        totalItems += cnt;
        totalEarned += Math.round(cnt * meta.sellPrice * mult);
        this.progression.resources[meta.id] = 0;
      }
    }
    if (totalItems === 0) {
      this.showToast("Инвентарь ресурсов пуст — загляни в Подводный Лес или Шахты!", 2.8);
      this.emitHud();
      return;
    }
    this.progression.rareSalesEver += totalItems;
    const leveled = this.progression.addReward(totalEarned, totalItems * 8);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.audio.resume();
    this.audio.playFinishFanfare(true);
    this.addPopup(`ПРОДАНО ВСЁ: +${totalEarned} ж.!`, "#fde047", "story");
    this.showToast(`Скупщик выкупил ${totalItems} редких вещей за +${totalEarned} ж.!`, 3.8);
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public craftForgeRecipe(id: ForgeRecipeId): void {
    const def = FORGE_RECIPES.find((r) => r.id === id);
    if (!def) return;
    if (this.progression.currency < def.pearlCost) {
      this.showToast(`Нужно ${def.pearlCost} ж. для ковки «${def.name}»`, 2.6);
      this.emitHud();
      return;
    }
    for (const [resId, req] of Object.entries(def.resCost) as [WorldResourceId, number][]) {
      if ((this.progression.resources[resId] ?? 0) < req) {
        const resName = RESOURCE_META.find((r) => r.id === resId)?.name ?? resId;
        this.showToast(`Не хватает ресурса «${resName}» (нужно ${req})`, 2.8);
        this.emitHud();
        return;
      }
    }
    this.progression.currency -= def.pearlCost;
    for (const [resId, req] of Object.entries(def.resCost) as [WorldResourceId, number][]) {
      this.progression.resources[resId] = Math.max(0, (this.progression.resources[resId] ?? 0) - req);
    }
    this.progression.forgeCraftsEver++;
    let bonusPearls = 0;
    let bonusXp = 55;
    if (id === "pick_upgrade") {
      this.progression.forgeMiningLevel += 1;
    } else if (id === "blade_temper") {
      this.progression.forgeWeaponLevel += 1;
    } else if (id === "gold_ingot") {
      bonusPearls = 65;
    } else if (id === "mithril_plate") {
      this.progression.forgeWeaponLevel += 2;
      this.progression.forgeMiningLevel += 1;
      bonusXp = 80;
    }
    const leveled = this.progression.addReward(bonusPearls, bonusXp);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.progression.save();
    this.audio.resume();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#f59e0b", 18);
    this.addPopup(`КУЗНИЦА: ${def.name}!`, "#f59e0b", "story");
    this.showToast(`Выковано в Кузнице: «${def.name}»! ${def.desc}`, 4.0);
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public bookHotelPackage(id: HotelPackageId): void {
    const def = HOTEL_PACKAGES.find((h) => h.id === id);
    if (!def) return;
    if (!this.progression.spendCurrency(def.cost)) {
      this.showToast(`Нужно ${def.cost} ж. для номера «${def.name}»`, 2.6);
      this.emitHud();
      return;
    }
    this.progression.hotelStaysEver++;
    const buffSec = id === "cozy_room" ? 120 : id === "luxury_suite" ? 180 : 240;
    const xpBonus = id === "cozy_room" ? 15 : id === "luxury_suite" ? 35 : 80;
    this.hotelBuffTimer = Math.max(this.hotelBuffTimer, buffSec);
    if (id === "abyss_penthouse") {
      this.schools.forceRecruitNearPlayer(this.playerPos, 110);
      this.dayClock = (this.dayClock + 0.5) % 1;
    }
    this.stamina = 100;
    const maxHp = 100 + this.progression.getArmorStats().bonusHp;
    this.grandWorld.playerMaxHp = maxHp;
    this.grandWorld.playerHp = maxHp;
    this.dungeon.healFull();
    this.expeditions.healPlayerBoss();
    const leveled = this.progression.addReward(0, xpBonus);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.progression.save();
    this.audio.resume();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#f472b6", 14);
    this.addPopup(`ОТЕЛЬ: ${def.name}!`, "#f472b6", "story");
    this.showToast(`Ты отлично отдохнул в «${def.name}»! ${def.desc}`, 3.8);
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public buyRealEstate(id: RealEstateId): void {
    const def = REAL_ESTATE_DEFS.find((p) => p.id === id);
    if (!def) return;
    if (this.progression.ownedRealEstate.has(id)) {
      this.teleportToRealEstate(id);
      return;
    }
    if (!this.progression.spendCurrency(def.cost)) {
      this.showToast(`Нужно ${def.cost} ж. для покупки «${def.name}»`, 2.8);
      this.emitHud();
      return;
    }
    this.progression.ownedRealEstate.add(id);
    const leveled = this.progression.addReward(0, 60);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.progression.save();
    this.audio.resume();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, def.color, 20);
    this.addPopup(`КУПЛЕНО: ${def.name}!`, def.color, "story");
    this.showToast(
      `Поздравляем с покупкой «${def.name}»! Пассивный доход +${def.incomePerCycle} ж. каждые 15 сек!`,
      4.4
    );
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public collectRealEstateIncome(): void {
    const amt = Math.floor(this.progression.realEstateIncomeVault);
    if (amt <= 0) {
      this.showToast("Аренда ещё копится — владей недвижимостью, и доход придёт каждые 15 сек!", 2.8);
      this.emitHud();
      return;
    }
    this.progression.realEstateIncomeVault = 0;
    const leveled = this.progression.addReward(amt, Math.min(80, amt));
    if (leveled) this.refreshPlayerScaleAndAura();
    this.progression.save();
    this.audio.resume();
    this.audio.playPearl();
    this.addPopup(`АРЕНДА НЕДВИЖИМОСТИ +${amt} ж.!`, "#34d399", "pearl");
    this.showToast(`Получен доход с рыбьей недвижимости: +${amt} жемчуга!`, 3.4);
    this.emitHud();
  }

  public teleportToRealEstate(id: RealEstateId): void {
    const def = REAL_ESTATE_DEFS.find((p) => p.id === id);
    if (!def) return;
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.expeditions.activeMap !== "main_ocean") {
      this.expeditions.switchMap("main_ocean");
    }
    this.activeNpc = null;
    const ground = getTerrainHeight(def.x, def.z);
    this.playerPos.set(def.x, Math.min(WATER_SURFACE_Y - 6, ground + 12), def.z + 18);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.camPos.set(def.x, this.playerPos.y + 4, def.z + 28);
    this.audio.resume();
    this.audio.playBubble(1.3);
    this.showToast(`Телепорт к объекту «${def.name}»`, 2.6);
    this.emitHud();
  }

  private getClanChallengeProgress(metric: string): number {
    switch (metric) {
      case "ores":
        return this.progression.oresMinedEver;
      case "herbs":
        return this.progression.herbsGatheredEver;
      case "depth":
        return Math.floor(this.progression.maxDepthReached);
      case "rareSales":
        return this.progression.rareSalesEver;
      case "forge":
        return this.progression.forgeCraftsEver;
      case "flock":
        return Math.max(this.schools.getFlockCount(), this.progression.maxFlockEver);
      case "realEstate":
        return this.progression.ownedRealEstate.size;
      case "guildWins":
        return this.progression.guildWins;
      default:
        return 0;
    }
  }

  public claimClanChallenge(id: string): void {
    const def = CLAN_CHALLENGES.find((c) => c.id === id);
    if (!def || this.progression.claimedClanChallenges.has(id)) return;
    const progress = this.getClanChallengeProgress(def.metric);
    if (progress < def.target) {
      this.showToast(`Испытание ещё не завершено (${progress}/${def.target})`, 2.4);
      this.emitHud();
      return;
    }
    this.progression.claimedClanChallenges.add(id);
    this.progression.guildRating += def.rewardRating;
    const leveled = this.progression.addReward(def.rewardPearls, def.rewardRating);
    if (leveled) this.refreshPlayerScaleAndAura();
    this.progression.save();
    this.audio.resume();
    this.audio.playFinishFanfare(true);
    this.vfx.triggerAbilityBurst(this.playerPos, "#fb923c", 20);
    this.addPopup(`КЛАНОВОЕ ИСПЫТАНИЕ +${def.rewardPearls} ж.!`, "#fb923c", "story");
    this.showToast(
      `Испытание «${def.title}» пройдено! +${def.rewardPearls} ж., +${def.rewardRating} славы клана!`,
      4.2
    );
    this.refreshQuests();
    this.refreshStoryProgress();
    this.emitHud();
  }

  public triggerFishEmote(kind: "heart" | "flip" | "music" | "feed"): void {
    if (!this.started || this.showIntroStory) return;
    this.audio.resume();
    if (kind === "heart") {
      this.vfx.triggerEmoteBurst(this.playerPos, "heart");
      this.schools.inviteNearbyFish(this.playerPos, 35);
      this.audio.playPearl();
      this.showToast(
        "Ты послал сердечки — ближайшие рыбки улыбаются и подплывают ближе!",
        2.8
      );
    } else if (kind === "flip") {
      this.flipRollTimer = 0.75;
      this.vfx.triggerEmoteBurst(this.playerPos, "sparkle");
      this.vfx.triggerAbilityBurst(this.playerPos, "#f472b6", 7);
      this.registerCombo("Сальто-кувырок!", 1);
      this.audio.playRing(1.45);
    } else if (kind === "music") {
      this.vfx.triggerEmoteBurst(this.playerPos, "music");
      this.audio.playPearl();
      this.audio.playRing(1.25);
      this.stamina = Math.min(100, this.stamina + 20);
      this.showToast(
        "Весёлые музыкальные пузырьки! Стая и питомцы танцуют!",
        2.8
      );
    } else {
      const cosP = Math.cos(this.pitch);
      const fwd = new THREE.Vector3(
        Math.sin(this.yaw) * cosP,
        Math.sin(this.pitch),
        Math.cos(this.yaw) * cosP
      );
      let spawned = 0;
      for (const f of this.foodFlakes) {
        if (f.life <= 0 && spawned < 6) {
          f.mesh.position
            .copy(this.playerPos)
            .addScaledVector(fwd, 3.2)
            .add(
              new THREE.Vector3(
                (Math.random() - 0.5) * 2.5,
                Math.random() * 1.6,
                (Math.random() - 0.5) * 2.5
              )
            );
          f.mesh.visible = true;
          f.velY = -0.35 - Math.random() * 0.25;
          f.life = 4.2;
          spawned++;
        }
      }
      this.audio.playBubble(1.4);
      this.stamina = Math.min(100, this.stamina + 25);
      this.showToast("Ты угостил друзей и питомца золотым кормом!", 2.8);
    }
    this.emitHud();
  }

  public buyOrEquipCompanion(id: Exclude<CompanionId, "none">): void {
    const def = COMPANION_DEFS.find((c) => c.id === id);
    if (!def) return;
    if (!this.progression.ownedCompanions.has(id)) {
      if (!this.progression.spendCurrency(def.cost)) {
        this.showToast(`Нужно ${def.cost} ж., чтобы приручить «${def.name}»`, 2.6);
        this.emitHud();
        return;
      }
      this.progression.ownedCompanions.add(id);
      this.audio.playFinishFanfare(true);
      this.vfx.triggerAbilityBurst(this.playerPos, def.color, 15);
      this.addPopup(`ПИТОМЕЦ: ${def.name}!`, def.color, "story");
    } else {
      this.audio.playBubble(1.3);
    }
    const next: CompanionId =
      this.progression.activeCompanion === id ? "none" : id;
    this.progression.activeCompanion = next;
    this.progression.save();
    this.companions.setCompanion(next);
    this.showToast(
      next === "none"
        ? "Питомец отдыхает в лагуне"
        : `С тобой плывёт ${def.name} (${def.perk})!`,
      3.4
    );
    this.emitHud();
  }

  public spinTavernBarrel(): void {
    if (!this.progression.spendCurrency(10)) {
      this.showToast("Нужно 10 ж., чтобы крутануть Бочку Удачи Таверны!", 2.4);
      this.emitHud();
      return;
    }
    this.audio.resume();
    const r = Math.random();
    if (r < 0.2) {
      this.progression.addReward(50, 40);
      this.audio.playFinishFanfare(true);
      this.addPopup("ДЖЕКПОТ ТАВЕРНЫ +50 ж.!", "#fde047", "story");
      this.showToast("ДЖЕКПОТ Бочки Удачи! Пиратский клад +50 жемчуга!", 4.2);
    } else if (r < 0.45) {
      this.progression.addReward(24, 25);
      this.audio.playPearl();
      this.addPopup("Бочка Удачи +24 ж.!", "#34d399", "pearl");
      this.showToast("Удача! Из бочки высыпалось +24 жемчуга!", 3.4);
    } else if (r < 0.72) {
      this.turboElixirTimer = Math.max(this.turboElixirTimer, 120);
      this.stamina = 100;
      this.progression.addReward(12, 35);
      this.audio.playRing(1.4);
      this.showToast("Турбо-Ром Ламинарии! Супер-скорость на 120 сек + 12 ж.!", 3.8);
    } else {
      this.progression.geeseEggsFound++;
      this.progression.addReward(15, 65);
      this.progression.save();
      this.audio.playBubble(1.7);
      this.showToast("ГА-ГА! В бочке сидел Гусёк — подарил Золотое Яйцо (+15 ж., +65 XP)!", 4.0);
    }
    this.emitHud();
  }

  public triggerQuickTrapEscape(scenario?: EscapeScenarioId): void {
    if (this.dungeon.active) this.dungeon.exitDungeon();
    if (this.home.inside) this.home.exitHouse();
    if (this.expeditions.activeMap !== "main_ocean") {
      this.expeditions.switchMap("main_ocean");
    }
    this.activeNpc = null;
    this.captureEscape.triggerCaptureIntro(
      this.playerPos,
      this.progression.escapedScenarios,
      scenario
    );
    this.audio.resume();
    this.audio.playCountdownBeep(false);
    this.emitHud();
  }

  public acceptFlockInvites(): void {
    const joined = this.schools.acceptPendingFlock();
    if (joined > 0) {
      this.audio.playBubble(1.3);
      this.showToast(`+${joined} рыбок приняли приглашение в твою стаю`, 2.6);
      this.emitHud();
    }
  }

  public releaseFlockToSolo(): void {
    const released = this.schools.releaseFlock();
    if (released > 0) {
      this.audio.playBubble(0.85);
      this.showToast("Стая отпущена — ты снова плывёшь соло", 2.4);
      this.emitHud();
    }
  }

  public struggleHookEscape(): void {
    if (!this.hookCapture.active) return;
    this.hookCapture.progress = Math.min(100, this.hookCapture.progress + 18);
    this.audio.playBubble(1.4 + this.hookCapture.progress * 0.005);

    if (this.hookCapture.progress >= 100) {
      this.hookCapture.active = false;
      this.hookImmuneTimer = 8;
      this.stamina = 100;
      this.ringBoostTimer = 1.6;
      this.progression.hookEscapes++;
      this.progression.addReward(4, 15);
      this.audio.playRing(1.35);
      this.showToast("Леска порвалась! Ты сорвался с крючка (+4 жемчуга)", 3.8);
      this.refreshQuests();
    }
    this.emitHud();
  }

  public buyMerchantItem(item: MerchantItemId): boolean {
    this.audio.resume();
    if (item === "treasure_map") {
      if (!this.progression.spendCurrency(5)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.treasureMapTimer = 45;
      const revealed = this.sunken.revealAllRelics(45);
      this.audio.playPearl();
      this.showToast(
        revealed > 0
          ? `Карта сокровищ подсветила ${revealed} реликвий на мини-карте и лучами`
          : "Все реликвии океана уже найдены!",
        4.2
      );
      this.refreshQuests();
      this.emitHud();
      return true;
    }

    if (item === "turbo_elixir") {
      if (!this.progression.spendCurrency(4)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.turboElixirTimer = 30;
      this.stamina = 100;
      this.audio.playRing(1.25);
      this.showToast(
        "Эликсир течений активен: 30 сек бесконечного рывка и суперскорости",
        3.8
      );
      this.refreshQuests();
      this.emitHud();
      return true;
    }

    if (item === "flock_horn") {
      if (!this.progression.spendCurrency(3)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      const added = this.schools.forceRecruitNearPlayer(this.playerPos, 95);
      this.audio.playSonar();
      this.showToast(
        `Горн океана созвал ${Math.max(added, this.schools.getFlockCount())} рыбок в стаю`,
        3.5
      );
      this.refreshQuests();
      this.emitHud();
      return true;
    }

    if (item === "soap_breeze") {
      if (!this.progression.spendCurrency(3)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      const washed = this.fishVillage.washOffHobo();
      this.audio.playPearl();
      this.showToast(
        washed
          ? "Мыльная Жемчужина смыла вонь! Бродяга получил чистое одеяло и уплыл к своей бочке!"
          : "Ты сверкаешь свежестью морского бриза!",
        4.2
      );
      this.emitHud();
      return true;
    }

    if (item === "heal_shell") {
      if (!this.progression.spendCurrency(3)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.dungeon.healFull();
      this.audio.playPearl();
      this.showToast("Здоровье полностью восстановлено! Готов к Подземелью!", 3.0);
      this.emitHud();
      return true;
    }

    if (item === "weapon_upgrade") {
      const cost = 4 + this.dungeon.weaponLevel * 3;
      if (this.dungeon.weaponLevel >= 4 || !this.progression.spendCurrency(cost))
        return false;
      this.dungeon.upgradeWeapon();
      this.progression.merchantTrades++;
      this.progression.save();
      this.audio.playFinishFanfare(true);
      this.showToast(
        `Фугу-Кузнец выковал Гидро-Волну Ур.${this.dungeon.weaponLevel}!`,
        3.6
      );
      this.emitHud();
      return true;
    }

    if (item === "armor_upgrade") {
      const cost = 4 + this.dungeon.armorLevel * 4;
      if (this.dungeon.armorLevel >= 3 || !this.progression.spendCurrency(cost))
        return false;
      this.dungeon.upgradeArmor();
      this.progression.merchantTrades++;
      this.progression.save();
      this.audio.playFinishFanfare(true);
      this.showToast(
        `Коралловый Щит Ур.${this.dungeon.armorLevel}! Макс. здоровье: ${this.dungeon.playerMaxHp}`,
        3.6
      );
      this.emitHud();
      return true;
    }

    if (item === "fair_pie") {
      if (!this.progression.spendCurrency(2)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.turboElixirTimer = 45;
      this.stamina = 100;
      this.dungeon.healFull();
      this.audio.playPearl();
      this.showToast(
        "Вкуснейший Ярмарочный пирожок! 45 сек супер-скорости + 100% HP!",
        3.8
      );
      this.emitHud();
      return true;
    }

    if (item === "builder_pack") {
      if (!this.progression.spendCurrency(5)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.home.addResource("coralWood", 2);
      this.home.addResource("shellStone", 2);
      this.home.addResource("glowCrystal", 1);
      this.audio.playFinishFanfare(true);
      this.showToast(
        "Набор Строителя получен! +2 Коралла, +2 Ракушки, +1 Кристалл!",
        3.8
      );
      this.refreshQuests();
      this.emitHud();
      return true;
    }

    if (item === "fair_spin") {
      if (!this.progression.spendCurrency(3)) return false;
      this.progression.merchantTrades++;
      const roll = Math.random();
      if (roll < 0.22) {
        this.progression.addReward(12, 35);
        this.audio.playFinishFanfare(true);
        this.showToast("ДЖЕКПОТ ЯРМАРКИ! Колесо Фортуны принесло +12 жемчужин!", 4.5);
      } else if (roll < 0.5) {
        this.progression.addReward(6, 20);
        this.audio.playPearl();
        this.showToast("Удачный спин! Колесо Фортуны принесло +6 жемчужин!", 3.6);
      } else if (roll < 0.78) {
        this.home.addResource("coralWood", 2);
        this.home.addResource("glowCrystal", 2);
        this.audio.playPearl();
        this.showToast("Приз Ярмарки: +2 Коралла и +2 Кристалла для твоего дома!", 3.8);
      } else {
        this.turboElixirTimer = 40;
        this.stamina = 100;
        this.audio.playRing(1.4);
        this.showToast("Приз Ярмарки: 40 сек бесконечного Турбо-рывка!", 3.6);
      }
      this.progression.save();
      this.refreshQuests();
      this.emitHud();
      return true;
    }

    if (item === "fortune_reveal") {
      if (!this.progression.spendCurrency(3)) return false;
      this.progression.merchantTrades++;
      this.progression.save();
      this.treasureMapTimer = 60;
      const revealed = this.sunken.revealAllRelics(60);
      const fortunes = [
        "Фонарь шепчет: сегодня тебя ждёт золотой сундук в Подземелье!",
        "Звёзды глубин сулят удачу на Колесе Фортуны и новую ракушку!",
        "Берегись хитрого Бродяги — но добрые дела вернутся жемчугом!",
      ];
      const msg = fortunes[Math.floor(Math.random() * fortunes.length)];
      this.audio.playSonar();
      this.showToast(
        revealed > 0
          ? `${msg} (Подсвечено ${revealed} реликвий на 60с)`
          : msg,
        4.6
      );
      this.emitHud();
      return true;
    }

    return false;
  }

  public placeBuilding(type: BuildingTypeId): boolean {
    this.audio.resume();
    const def = BUILDING_DEFS.find((b) => b.id === type);
    if (!def || !this.progression.canAffordBuilding(type)) {
      this.showToast("Недостаточно жемчуга для этой постройки", 2.2);
      this.emitHud();
      return false;
    }

    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    let bx = this.playerPos.x + fx * 7.5;
    let bz = this.playerPos.z + fz * 7.5;
    const dist = Math.hypot(bx, bz);
    if (dist > WORLD_RADIUS - 18) {
      bx = (bx / dist) * (WORLD_RADIUS - 18);
      bz = (bz / dist) * (WORLD_RADIUS - 18);
    }

    const placed = this.merchantsAndBuildings.addStructure(
      type,
      bx,
      bz,
      this.yaw + Math.PI
    );
    this.progression.recordBuilding(placed);
    this.audio.playPearl();
    this.showToast(`Построено на дне: «${def.name}»`, 3.0);
    this.refreshQuests();
    this.emitHud();
    return true;
  }

  public buyUpgrade(id: UpgradeId): boolean {
    this.audio.resume();
    const res = this.progression.buyUpgrade(id);
    if (res.ok) {
      this.audio.playPearl();
      this.refreshPlayerScaleAndAura();
      this.showToast(`Улучшение повышено до уровня ${res.newLevel}`, 2.6);
      this.emitHud();
      return true;
    }
    return false;
  }

  public setSkin(skinId: FishSkinId): void {
    if (skinId === this.playerSkin) return;
    this.playerSkin = skinId;
    this.progression.savedSkin = skinId;
    if (this.started) {
      this.progression.save();
    }
    const oldPos = this.playerRig.root.position.clone();
    const oldQuat = this.playerRig.root.quaternion.clone();
    this.scene.remove(this.playerRig.root);

    this.playerRig = this.buildPlayerFish(skinId);
    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.quaternion.copy(oldQuat);
    this.playerRig.root.visible = this.cameraMode === "third";
    this.creatures.reattachShellIfWearing(this.playerRig.root);
    this.scene.add(this.playerRig.root);

    if (this.started) {
      this.audio.playBubble(1.25);
    }
    this.emitHud();
  }

  public toggleTimeMode(): void {
    // Smoothly advance natural clock to Day or Night while keeping automatic cycle alive!
    const wantNight = this.nightMix < 0.5;
    this.dayClock = wantNight ? 0.72 : 0.18;
    this.timeMode = wantNight ? "night" : "day";
    this.audio.resume();
    this.audio.playBubble(wantNight ? 0.75 : 1.25);
    this.showToast(
      wantNight
        ? "Переход к биолюминесцентной ночи"
        : "Переход к солнечному дню",
      2.4
    );
    this.emitHud();
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === "third" ? "first" : "third";
    this.playerRig.root.visible = this.cameraMode === "third";
    this.showToast(
      this.cameraMode === "first" ? "Вид глазами рыбки" : "Вид от третьего лица",
      2.2
    );
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.resume();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public triggerSonarCall(): void {
    this.audio.resume();
    this.audio.playSonar();

    const skin = this.getCurrentSkinConfig();
    this.sonarWave.active = true;
    this.sonarWave.age = 0;
    this.sonarWave.mesh.visible = true;
    this.sonarWave.mesh.position.copy(this.playerPos);
    this.sonarWave.mesh.lookAt(this.camera.position);
    this.sonarWave.mesh.scale.setScalar(0.5);

    const callRadius = this.progression.getFlockCallRadius();
    const asking = this.schools.inviteNearbyFish(this.playerPos, callRadius);

    const sonarRange = this.progression.getSonarRange(skin);
    const relicPing = this.sunken.pingSonar(this.playerPos, sonarRange);

    if (relicPing) {
      this.showToast(
        `Сонар уловил «${relicPing.name}» в ${relicPing.distance} м — луч подсвечен`,
        3.6
      );
    } else if (asking > 0) {
      this.showToast(
        `Рядом ${asking} любопытных рыбок — нажми [G], чтобы принять их в стаю`,
        3.0
      );
    } else {
      this.showToast("Эхо сонара ушло в глубину океана", 2.2);
    }
    this.emitHud();
  }

  public startRace(): void {
    if (!this.started) this.started = true;
    this.showIntroStory = false;
    this.paused = false;
    this.activeNpc = null;
    this.hookCapture.active = false;
    this.audio.resume();

    const pose = this.race.startRace();
    this.playerPos.copy(pose.position);
    this.yaw = pose.yaw;
    this.pitch = pose.pitch;
    this.roll = 0;
    this.speed = 0;
    this.stamina = 100;
    this.ringBoostTimer = 0;
    this.geyserUpwardVel = 0;
    this.airVelY = 0;
    this.playerVel.set(0, 0, 0);
    this.collectibles.setFreeRingsVisible(false);

    const forward = new THREE.Vector3(
      Math.sin(this.yaw),
      0,
      Math.cos(this.yaw)
    );
    this.camPos
      .copy(this.playerPos)
      .addScaledVector(forward, -9.5)
      .add(new THREE.Vector3(0, 3.2, 0));

    this.showToast("Большая Гонка рифа! Проплывай через золотые кольца", 3.0);
    this.emitHud();
  }

  public exitRace(): void {
    this.race.stopRace();
    this.collectibles.setFreeRingsVisible(true);
    this.showToast("Возвращение в открытый океан", 2.2);
    this.emitHud();
  }

  private showToast(msg: string, duration = 2.8): void {
    this.toastText = msg;
    this.toastTimer = duration;
  }

  private spawnTrailBubble(boosted: boolean): void {
    if (this.aboveWater) return;
    const slot = this.trailBubbles.find((b) => b.life <= 0);
    if (!slot) return;

    const back = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    );
    slot.mesh.position
      .copy(this.playerPos)
      .addScaledVector(back, 1.45)
      .add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.45
        )
      );
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(
      boosted ? 0.8 + Math.random() * 1.15 : 0.45 + Math.random() * 0.6
    );
    slot.vel.set(
      (Math.random() - 0.5) * 1.1,
      1.8 + Math.random() * 1.6,
      (Math.random() - 0.5) * 1.1
    );
    slot.maxLife = 1.1 + Math.random() * 0.8;
    slot.life = slot.maxLife;
  }

  private updateAtmosphere(dt: number): void {
    const skin = this.getCurrentSkinConfig();
    this.targetRegionFog.set(this.currentRegion.fogHex);
    this.currentDayFog.lerp(this.targetRegionFog, Math.min(1, dt * 1.4));

    // Automatic continuous Day -> Golden Sunset -> Bioluminescent Night -> Dawn cycle (~150s per full cycle)
    this.dayClock = (this.dayClock + dt / 150) % 1;
    // Sinusoidal daylight wave: 0 = bright noon, 1 = deep midnight
    const targetNight = THREE.MathUtils.clamp(
      0.5 - 0.5 * Math.cos((this.dayClock - 0.22) * Math.PI * 2),
      0,
      1
    );
    const targetSunset = Math.pow(
      Math.max(0, 1 - Math.abs(targetNight - 0.5) * 2.5),
      1.6
    );

    this.nightMix = THREE.MathUtils.lerp(
      this.nightMix,
      targetNight,
      Math.min(1, dt * 2.4)
    );
    this.sunsetMix = THREE.MathUtils.lerp(
      this.sunsetMix,
      targetSunset,
      Math.min(1, dt * 2.4)
    );
    this.timeMode = this.nightMix > 0.55 ? "night" : "day";

    if (this.dayClock >= 0.44 && this.dayClock < 0.56) {
      this.dayPhaseLabel = "Закат";
    } else if (this.dayClock >= 0.56 && this.dayClock < 0.88) {
      this.dayPhaseLabel = "Ночь";
    } else if (this.dayClock >= 0.88 || this.dayClock < 0.04) {
      this.dayPhaseLabel = "Рассвет";
    } else {
      this.dayPhaseLabel = "День";
    }

    // Crystal-clear bright interior lighting for all 3 Escape Tank Arenas!
    if (this.captureEscape.phase === "escaping") {
      this.fog.color.setHex(
        this.captureEscape.scenarioId === "atac_market"
          ? 0x164e63
          : this.captureEscape.scenarioId === "pet_shop"
            ? 0x3b0764
            : 0x1e293b
      );
      this.fog.density = 0.0022;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0x94a3b8);
      this.hemiLight.intensity = 1.65;
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.35;
      this.playerLight.intensity = 1.8;
      this.playerLight.position.copy(this.playerPos);
      this.sceneAccentLight.position.set(0, ESCAPE_ARENA_Y + 15, 2);
      this.sceneAccentLight.intensity = 4.6;
      this.sceneAccentLight.color.setHex(
        this.captureEscape.scenarioId === "atac_market"
          ? 0xecfccb
          : this.captureEscape.scenarioId === "pet_shop"
            ? 0xf9a8d4
            : 0xfde68a
      );
      return;
    }

    // Dedicated atmospheric lighting for Separate Expedition Maps!
    if (this.expeditions.activeMap === "sunset_atoll") {
      this.fog.color.setHex(0xc96b4b);
      this.fog.density = 0.0042;
      this.hemiLight.color.setHex(0xffd6a5);
      this.hemiLight.groundColor.setHex(0x8d5524);
      this.hemiLight.intensity = 1.45;
      this.sunLight.color.setHex(0xffb703);
      this.sunLight.intensity = 1.65;
      this.playerLight.intensity = 1.4;
      this.playerLight.position.copy(this.playerPos);
      this.sceneAccentLight.position.set(
        this.playerPos.x,
        this.playerPos.y + 22,
        this.playerPos.z
      );
      this.sceneAccentLight.intensity = 4.2;
      this.sceneAccentLight.color.setHex(0xffb703);
      return;
    }
    if (this.expeditions.activeMap === "leviathan_canyon") {
      this.fog.color.setHex(0x130b29);
      this.fog.density = 0.0068;
      this.hemiLight.color.setHex(0xc084fc);
      this.hemiLight.groundColor.setHex(0x3b1d0c);
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.setHex(0xf97316);
      this.sunLight.intensity = 0.85;
      this.playerLight.intensity = 2.6;
      this.playerLight.position.copy(this.playerPos);
      this.sceneAccentLight.position.set(
        this.playerPos.x,
        this.playerPos.y + 22,
        this.playerPos.z
      );
      this.sceneAccentLight.intensity = 4.2;
      this.sceneAccentLight.color.setHex(0xa855f7);
      return;
    }

    // Warm cozy lighting inside Personal Underwater Home!
    if (this.home.inside) {
      this.fog.color.setHex(0x1f2a44);
      this.fog.density = 0.004;
      this.hemiLight.color.setHex(0xfff1d6);
      this.hemiLight.groundColor.setHex(0x8d6e63);
      this.hemiLight.intensity = 1.35;
      this.sunLight.color.setHex(0xffdf9e);
      this.sunLight.intensity = 0.85;
      this.playerLight.intensity = 1.6;
      this.playerLight.position.copy(this.playerPos);
      this.sceneAccentLight.position.set(0, HOME_INTERIOR_Y + 9, 0);
      this.sceneAccentLight.intensity = 3.6;
      this.sceneAccentLight.color.setHex(0xffdf9e);
      return;
    }

    // Dedicated atmospheric lighting & crisp fog when inside the 3D Dungeon!
    if (this.dungeon.active) {
      this.fog.color.setHex(0x0d1026);
      this.fog.density = 0.0082;
      this.hemiLight.color.setHex(0x7c8cf8);
      this.hemiLight.groundColor.setHex(0x1f243d);
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.setHex(0xc4b5fd);
      this.sunLight.intensity = 0.68;
      this.playerLight.intensity = 2.4;
      this.playerLight.position.copy(this.playerPos);
      this.sceneAccentLight.position.set(
        this.playerPos.x,
        this.playerPos.y + 8,
        this.playerPos.z - 6
      );
      this.sceneAccentLight.intensity = 3.4;
      this.sceneAccentLight.color.setHex(0x38bdf8);
      return;
    }

    // Dynamic Abyssal Depth Darkening as you dive below y = -15 into the deep trenches!
    const depthDarkness = THREE.MathUtils.clamp(
      (-12 - this.playerPos.y) / 48,
      0,
      1
    );
    const camAbove = this.camera.position.y > WATER_SURFACE_Y + 0.3;

    const bgColor = this.currentDayFog
      .clone()
      .lerp(NIGHT_FOG_COLOR, this.nightMix)
      .lerp(ABYSS_FOG_COLOR, depthDarkness * 0.85);

    this.fog.color.copy(bgColor);

    const targetFogDensity = camAbove
      ? 0.00055
      : THREE.MathUtils.lerp(0.0045, 0.0068, this.nightMix) +
        depthDarkness * 0.0062;
    this.fog.density = THREE.MathUtils.lerp(
      this.fog.density,
      targetFogDensity,
      Math.min(1, dt * 4)
    );

    this.hemiLight.color
      .copy(DAY_SKY_LIGHT)
      .lerp(SUNSET_SKY_LIGHT, this.sunsetMix * 0.75)
      .lerp(NIGHT_SKY_LIGHT, this.nightMix);
    this.hemiLight.groundColor
      .copy(DAY_GROUND_LIGHT)
      .lerp(NIGHT_GROUND_LIGHT, this.nightMix);
    this.hemiLight.intensity =
      THREE.MathUtils.lerp(1.42, 0.72, this.nightMix) *
      (1 - depthDarkness * 0.62);

    this.sunLight.color
      .copy(DAY_SUN_COLOR)
      .lerp(SUNSET_SUN_COLOR, this.sunsetMix * 0.85)
      .lerp(NIGHT_SUN_COLOR, this.nightMix);
    this.sunLight.intensity =
      THREE.MathUtils.lerp(1.95, 0.58, this.nightMix) *
      (1 - depthDarkness * 0.75);

    // Move directional sun slowly across the sky as time passes!
    const sunAngle = (this.dayClock - 0.22) * Math.PI * 2;
    this.sunLight.position.set(
      Math.sin(sunAngle) * 140,
      Math.max(45, Math.cos(sunAngle) * 165),
      65
    );

    // Player bioluminescent lantern grows brighter in deep dark trenches, for Angler/Jelly companion & Glow stat!
    const auraBonus =
      (this.progression.upgrades.aura - 1) * 0.55 +
      (skin.stats.glow - 2) * 0.5 +
      (this.playerSkin === "angler" ? 0.9 : 0) +
      (this.companions.activeCompanion === "pet_jelly" ? 1.4 : 0);
    this.playerLight.color.setHex(
      this.companions.activeCompanion === "pet_jelly" ? 0x38bdf8 : 0x72efdd
    );
    this.playerLight.intensity =
      THREE.MathUtils.lerp(0.75, 2.4, Math.max(this.nightMix, depthDarkness)) +
      Math.max(0, auraBonus);
    this.playerLight.position.copy(this.playerPos);
    this.sceneAccentLight.intensity = 0;

    this.schools.setNightGlow(Math.max(this.nightMix, depthDarkness * 0.9));
  }

  private updatePlayer(dt: number): void {
    const skin = this.getCurrentSkinConfig();
    if (this.hookImmuneTimer > 0) this.hookImmuneTimer -= dt;

    // Hook capture state — boat reels player slowly toward water surface!
    if (this.hookCapture.active) {
      this.hookCapture.timeLeft -= dt;
      this.hookCapture.progress = Math.max(
        0,
        this.hookCapture.progress - 14 * dt
      );
      this.hookAnchorPos.y = Math.min(
        WATER_SURFACE_Y - 1,
        this.hookAnchorPos.y + 4.8 * dt
      );
      this.playerPos.lerp(this.hookAnchorPos, Math.min(1, dt * 8));
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.set(
        -0.85,
        this.yaw + Math.sin(this.elapsed * 20) * 0.4,
        Math.sin(this.elapsed * 24) * 0.5
      );
      animateFishRig(this.playerRig, dt, 1.8, 0);

      if (this.hookCapture.timeLeft <= 0) {
        // Pulled to boat -> comical splash-back escape with small pearl drop
        this.hookCapture.active = false;
        this.hookImmuneTimer = 9;
        const lost = Math.min(2, this.progression.currency);
        if (lost > 0) this.progression.spendCurrency(lost);
        this.playerPos.set(0, 14, 18);
        this.showToast(
          lost > 0
            ? `Рыбак вытянул тебя, но ты выпрыгнул обратно в лагуну (-${lost} жемчуга)`
            : "Рыбак почти поймал тебя, но ты ловко выскользнул обратно в лагуну!",
          4.2
        );
        this.emitHud();
      }
      return;
    }

    const isCountdown = this.race.status === "countdown";
    let turnInput = 0;
    let pitchInput = 0;
    let forwardInput = 0;
    let wantBoost = false;

    if (this.started && !this.showIntroStory && !isCountdown) {
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) turnInput += 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) turnInput -= 1;

      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) forwardInput += 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) forwardInput -= 1;

      if (this.keys.has("Space") || this.keys.has("KeyE")) pitchInput += 1;
      if (
        this.keys.has("KeyC") ||
        this.keys.has("ControlLeft") ||
        this.keys.has("ControlRight") ||
        this.keys.has("KeyQ")
      ) {
        pitchInput -= 1;
      }

      // Blend analog mobile touch joystick & buttons seamlessly!
      if (Math.abs(this.virtualInput.turn) > 0.02) {
        turnInput = THREE.MathUtils.clamp(
          turnInput + this.virtualInput.turn,
          -1,
          1
        );
      }
      if (Math.abs(this.virtualInput.moveForward) > 0.02) {
        forwardInput = THREE.MathUtils.clamp(
          forwardInput + this.virtualInput.moveForward,
          -1,
          1
        );
      }
      if (Math.abs(this.virtualInput.pitch) > 0.02) {
        pitchInput = THREE.MathUtils.clamp(
          pitchInput + this.virtualInput.pitch,
          -1,
          1
        );
      }

      wantBoost =
        (this.keys.has("ShiftLeft") ||
          this.keys.has("ShiftRight") ||
          this.virtualInput.boost) &&
        (this.stamina > 4 || this.turboElixirTimer > 0);
    }

    if (isCountdown || this.showIntroStory) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, dt * 8);
      this.roll = THREE.MathUtils.lerp(this.roll, 0, dt * 6);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.order = "YXZ";
      this.playerRig.root.rotation.set(-this.pitch, this.yaw, this.roll);
      animateFishRig(this.playerRig, dt, 0.38, 0);
      return;
    }

    if (!this.started) {
      // Centered Hero 3D Fish Preview right in the middle of the Aquarium!
      const activeFlake = this.foodFlakes.find((f) => f.life > 0);
      if (activeFlake) {
        const dir = activeFlake.mesh.position.clone().sub(this.playerPos);
        const dist = dir.length();
        if (dist < 1.1) {
          activeFlake.life = 0;
          activeFlake.mesh.visible = false;
          this.audio.playBubble(1.5);
        } else {
          dir.normalize();
          this.playerPos.addScaledVector(dir, 6.2 * dt);
          this.yaw = Math.atan2(dir.x, dir.z);
          this.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.4, 0.4));
        }
      } else {
        // Gentle centered turntable showcase so you clearly admire every fin, whisker & texture!
        const cx = Math.sin(this.elapsed * 0.55) * 0.45;
        const cy = 14.5 + Math.sin(this.elapsed * 1.15) * 0.35;
        const cz = 14.0 + Math.cos(this.elapsed * 0.55) * 0.25;
        this.playerPos.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 4));
        // Slowly present crisp 3/4 side profile turning smoothly left & right
        this.yaw = Math.PI * 0.52 + Math.sin(this.elapsed * 0.48) * 0.62;
        this.pitch = Math.sin(this.elapsed * 0.9) * 0.06;
      }

      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.order = "YXZ";
      this.playerRig.root.rotation.set(-this.pitch, this.yaw, 0);
      // Gentle rhythmic puff demonstration for Fugu species right in the aquarium preview!
      const previewPuff =
        Math.sin(this.elapsed * 1.6) > 0.35 ? 0.85 : 0;
      animateFishRig(this.playerRig, dt, 0.5, 0, previewPuff);
      return;
    }

    const turnSpeed = wantBoost ? 2.15 : 2.55;
    this.yaw += turnInput * turnSpeed * dt;

    if (pitchInput !== 0 && !this.aboveWater) {
      this.pitch = THREE.MathUtils.clamp(
        this.pitch + pitchInput * 1.8 * dt,
        -1.05,
        1.05
      );
    } else if (!this.isDragging && !this.aboveWater) {
      this.pitch = THREE.MathUtils.lerp(this.pitch, 0, dt * 0.55);
    }

    if (this.ringBoostTimer > 0) this.ringBoostTimer -= dt;
    if (this.turboElixirTimer > 0) this.turboElixirTimer -= dt;
    if (this.treasureMapTimer > 0) this.treasureMapTimer -= dt;
    if (this.hotelBuffTimer > 0) this.hotelBuffTimer = Math.max(0, this.hotelBuffTimer - dt);
    if (this.groceryBuffTimer > 0) this.groceryBuffTimer = Math.max(0, this.groceryBuffTimer - dt);

    const vehicleDef = this.vehicles.getActiveDef();
    const guildSpeedBonus = this.progression.guildId === "neon_racers" ? 1.15 : 1.0;
    const elixirMult =
      (this.turboElixirTimer > 0 ? 1.3 : 1.0) *
      (this.hotelBuffTimer > 0 ? 1.22 : 1.0) *
      (this.groceryBuffTimer > 0 ? 1.2 : 1.0) *
      (this.home.wellRestedTimer > 0 ? 1.2 : 1.0) *
      this.eventSpeedBonus *
      guildSpeedBonus *
      (vehicleDef ? vehicleDef.speedMult : 1.0);
    const speedMult = this.progression.getSpeedMultiplier(skin) * elixirMult;
    const inRace = this.race.status === "racing";
    const baseCruise = (inRace ? 20.5 : 19.5) * speedMult;
    const boostMax = (inRace ? 34.0 : 33.5) * speedMult;

    // MANUAL-ONLY SWIMMING: Fish hovers in place unless player pushes joystick or WASD/Arrows!
    let targetSpeed = 0;
    if (forwardInput > 0.04) {
      const mag = Math.min(1, forwardInput);
      targetSpeed = mag * (wantBoost ? boostMax : baseCruise);
    } else if (forwardInput < -0.04) {
      targetSpeed = Math.max(-1, forwardInput) * 7.8;
    }

    if (this.ringBoostTimer > 0) {
      targetSpeed = Math.max(targetSpeed, 36.0 * speedMult);
    }

    const isBoosting =
      (wantBoost && forwardInput > 0.04) || this.ringBoostTimer > 0;
    this.currentBoosting = isBoosting;
    if (wantBoost && forwardInput > 0.04 && this.ringBoostTimer <= 0 && this.turboElixirTimer <= 0) {
      this.stamina = Math.max(
        0,
        this.stamina -
          28 * this.progression.getStaminaDrainMultiplier(skin) * dt
      );
      if (Math.random() < dt * 9) {
        this.schools.scatterNearPlayer(this.playerPos, 12);
      }
    } else {
      this.stamina = Math.min(
        100,
        this.stamina +
          22 * this.progression.getStaminaRegenMultiplier(skin) * dt
      );
    }

    const lerpRate = targetSpeed === 0 ? 5.8 : isBoosting ? 5.2 : 3.8;
    this.speed = THREE.MathUtils.lerp(
      this.speed,
      targetSpeed,
      Math.min(1, dt * lerpRate)
    );
    if (Math.abs(targetSpeed) < 0.01 && Math.abs(this.speed) < 0.08) {
      this.speed = 0;
    }

    this.bubbleSpawnAcc +=
      dt * (isBoosting ? 28 : Math.abs(this.speed) > 10 ? 7 : 1.5);
    while (this.bubbleSpawnAcc >= 1) {
      this.bubbleSpawnAcc -= 1;
      this.spawnTrailBubble(isBoosting);
    }

    const cosP = Math.cos(this.pitch);
    const fx = Math.sin(this.yaw) * cosP;
    const fy = Math.sin(this.pitch);
    const fz = Math.cos(this.yaw) * cosP;

    if (this.geyserUpwardVel > 0.1) {
      this.geyserUpwardVel = THREE.MathUtils.lerp(
        this.geyserUpwardVel,
        0,
        dt * 2.2
      );
    }

    // BREACHING / LEAPING ABOVE WATER — OR SKY-FLIGHT WITH FISH-PLANE / HOVER-BIKE!
    const canFlySky = Boolean(vehicleDef?.canFlySky);
    const wasAbove = this.aboveWater;
    if (
      !this.dungeon.active &&
      !this.home.inside &&
      this.expeditions.activeMap === "main_ocean" &&
      this.captureEscape.phase === "none" &&
      this.playerPos.y >= WATER_SURFACE_Y
    ) {
      if (!wasAbove) {
        this.audio.playBubble(1.55);
        this.vfx.triggerWaterSplash(this.playerPos.x, this.playerPos.z, 1.25);
        this.progression.breachJumpsEver++;
        this.progression.save();
        this.registerCombo(canFlySky ? "Взлёт в небо!" : "Прыжок над волнами!", 1);
        this.checkAchievements();
        if (!canFlySky) {
          this.airVelY = Math.max(10.5, fy * this.speed + this.geyserUpwardVel);
        }
        // 3 fresh-air leaps out of water also wash off the Hobo Fish stink!
        if (this.fishVillage.hoboFollowing) {
          this.hoboBreachWashCount += 1;
          if (this.hoboBreachWashCount >= 3) {
            this.fishVillage.washOffHobo();
            this.showToast(
              "Свежий морской ветер смыл вонь! Бродяга отстал и уплыл в деревню!",
              4.0
            );
          } else {
            this.showToast(
              `Прыжок на воздух (${this.hoboBreachWashCount}/3), чтобы сбить запах Бродяги!`,
              2.2
            );
          }
        }
      }
      this.aboveWater = true;
      if (canFlySky) {
        // FULL SKY FLIGHT ABOVE CLOUDS!
        this.playerVel.set(fx * this.speed, fy * this.speed, fz * this.speed);
      } else {
        this.airVelY -= 24 * dt; // Gravity pulling gracefully back down
        this.playerVel.set(fx * this.speed, this.airVelY, fz * this.speed);
        this.pitch = THREE.MathUtils.clamp(this.airVelY * 0.055, -0.95, 0.95);
      }
    } else {
      if (wasAbove) {
        // Re-entered ocean with a splash!
        this.aboveWater = false;
        this.airVelY = 0;
        this.audio.playBubble(0.8);
        this.vfx.triggerWaterSplash(this.playerPos.x, this.playerPos.z, 1.0);
      }
      this.playerVel.set(
        fx * this.speed,
        fy * this.speed + (this.dungeon.active ? 0 : this.geyserUpwardVel),
        fz * this.speed
      );
    }

    this.playerPos.addScaledVector(this.playerVel, dt);

    const dynPlayerRad = Math.min(
      3.4,
      1.15 +
        this.progression.getFishScaleMultiplier() * 0.42 +
        (this.vehicles.activeVehicle !== "none" ? 0.65 : 0)
    );

    if (this.captureEscape.phase === "escaping") {
      this.captureEscape.clampPlayerInTank(this.playerPos);
    } else if (this.home.inside) {
      this.home.clampPlayerInsideHome(this.playerPos);
    } else if (this.expeditions.activeMap !== "main_ocean") {
      this.expeditions.clampPlayerInExpedition(this.playerPos);
    } else if (this.dungeon.active) {
      // Strictly keep player inside stone dungeon corridors, pillars & locked riddle barriers!
      this.dungeon.clampPlayerInDungeon(this.playerPos);
      this.resolveSolidCollisions(
        this.playerPos,
        this.dungeon.dungeonColliders,
        Math.min(1.65, dynPlayerRad)
      );
    } else {
      // Keep inside massive 10x ocean bounds & above seabed
      const horizDist = Math.hypot(this.playerPos.x, this.playerPos.z);
      if (horizDist > WORLD_RADIUS - 14) {
        const clamped = WORLD_RADIUS - 14;
        this.playerPos.x = (this.playerPos.x / horizDist) * clamped;
        this.playerPos.z = (this.playerPos.z / horizDist) * clamped;
      }

      // SOLID 3D COLLISIONS: Prevent swimming through rocks, boulders, arch legs, village houses, ruins, castle, boats, whales & player buildings!
      let maxPen = 0;
      const hitNormal = this._hitNormal.set(0, 0, 0);
      const applyColSet = (cols: WorldCollider[]) => {
        const res = this.resolveSolidCollisions(this.playerPos, cols, dynPlayerRad);
        if (res.hit && res.maxPenetration > maxPen) {
          maxPen = res.maxPenetration;
          hitNormal.copy(res.normal);
        }
      };

      applyColSet(this.world.colliders);
      applyColSet(this.fishVillage.colliders);
      applyColSet(this.fishLifeWorld.colliders);
      applyColSet(this.worldDetails.colliders);
      applyColSet(this.sunken.colliders);
      applyColSet(this.grandWorld.colliders);
      applyColSet(this.merchantsAndBuildings.colliders);
      applyColSet(this.creatures.getCreatureColliders());
      applyColSet(this.oceanLife.getWildColliders());
      if (this.home.built) {
        applyColSet(this.home.exteriorColliders);
      }

      if (maxPen > 0) {
        const vn = this.playerVel.dot(hitNormal);
        if (vn < 0) {
          this.playerVel.addScaledVector(hitNormal, -vn * 1.15);
        }
        if (maxPen > 0.08 && this.collisionFxCooldown <= 0) {
          this.collisionFxCooldown = 0.32;
          this.bumpShakeTimer = 0.14;
          this.speed *= 0.68;
          this.audio.playBubble(0.75);
          this.vfx.triggerAbilityBurst(this.playerPos, "#bae6fd", 6);
        }
      }

      const groundY =
        getTerrainHeight(this.playerPos.x, this.playerPos.z) + 1.6;
      if (this.playerPos.y < groundY) {
        this.playerPos.y = groundY;
        if (this.pitch < 0)
          this.pitch = THREE.MathUtils.lerp(this.pitch, 0, dt * 6);
      }
      const skyCeiling = canFlySky ? WATER_SURFACE_Y + 195 : WATER_SURFACE_Y + 26;
      if (this.playerPos.y > skyCeiling) {
        this.playerPos.y = skyCeiling;
        this.airVelY = Math.min(this.airVelY, 0);
      }
    }

    const targetRoll = -turnInput * 0.42;
    this.roll = THREE.MathUtils.lerp(
      this.roll,
      targetRoll,
      Math.min(1, dt * 6.5)
    );

    if (this.flipRollTimer > 0) {
      this.flipRollTimer = Math.max(0, this.flipRollTimer - dt);
    }
    const flipRollOffset =
      this.flipRollTimer > 0
        ? ((0.75 - this.flipRollTimer) / 0.75) * Math.PI * 2
        : 0;

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.order = "YXZ";
    this.playerRig.root.rotation.set(
      -this.pitch,
      this.yaw,
      this.roll + flipRollOffset
    );

    // Position live 3D nickname tag right over the player's fish!
    if (this.nicknameSprite) {
      const showTag =
        this.started &&
        !this.showIntroStory &&
        this.cameraMode === "third";
      this.nicknameSprite.visible = showTag;
      if (showTag) {
        this.refreshNicknameSprite();
        const fishScale = this.progression.getFishScaleMultiplier();
        const yOff = 1.45 + fishScale * 0.78;
        this.nicknameSprite.position.set(
          this.playerPos.x,
          this.playerPos.y + yOff,
          this.playerPos.z
        );
        const s = Math.min(2.2, 0.85 + fishScale * 0.25);
        this.nicknameSprite.scale.set(4.8 * s, 1.05 * s, 1);
      }
    }

    const speedRatio = THREE.MathUtils.clamp(
      Math.abs(this.speed) / 22,
      0.15,
      1.6
    );
    const activeAbilityId =
      this.abilityActiveTimer > 0 ? getSpeciesAbility(this.playerSkin).id : null;
    const forcePuff = activeAbilityId === "puffer_puff" ? 1.45 : 0;
    animateFishRig(this.playerRig, dt, speedRatio, turnInput, forcePuff);
    this.vehicles.update(
      dt,
      this.playerPos,
      this.yaw,
      this.pitch,
      this.roll,
      this.speed,
      isBoosting,
      this.progression.getFishScaleMultiplier(),
      this.cameraMode === "first"
    );
  }

  private resolveSolidCollisions(
    pos: THREE.Vector3,
    colliders: WorldCollider[],
    playerRad = 1.45
  ): { hit: boolean; maxPenetration: number; normal: THREE.Vector3 } {
    let hit = false;
    let maxPenetration = 0;
    const normal = this._colNormal.set(0, 0, 0);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const dx = pos.x - c.x;
        const dy = pos.y - c.y;
        const dz = pos.z - c.z;
        const rx = c.rx + playerRad;
        const ry = c.ry + playerRad;
        const rz = c.rz + playerRad;
        if (Math.abs(dx) > rx || Math.abs(dy) > ry || Math.abs(dz) > rz)
          continue;
        const nx = dx / rx;
        const ny = dy / ry;
        const nz = dz / rz;
        const distSq = nx * nx + ny * ny + nz * nz;
        if (distSq < 1.0 && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = 1.005 / dist;
          pos.x = c.x + dx * push;
          pos.y = c.y + dy * push;
          pos.z = c.z + dz * push;
          hit = true;
          const pen = 1.0 - dist;
          if (pen > maxPenetration) {
            maxPenetration = pen;
            normal.set(nx / rx, ny / ry, nz / rz).normalize();
          }
        } else if (distSq <= 1e-6) {
          pos.y = c.y + ry;
          hit = true;
          maxPenetration = Math.max(maxPenetration, 0.5);
          normal.set(0, 1, 0);
        }
      }
    }
    this._colOut.hit = hit;
    this._colOut.maxPenetration = maxPenetration;
    this._colOut.normal.copy(normal);
    return this._colOut;
  }

  private updateCamera(dt: number): void {
    const isBoost =
      this.ringBoostTimer > 0 ||
      this.turboElixirTimer > 0 ||
      this.inCurrentName !== null ||
      ((this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight") ||
        this.virtualInput.boost) &&
        this.stamina > 5 &&
        this.started);

    const targetFov = isBoost ? 72 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 5);
      this.camera.updateProjectionMatrix();
    }

    if (!this.started) {
      // Responsive Centered Hero Fish Framing:
      // Portrait mobile -> pull back slightly & shift target downward so fish sits dead-center in upper aquarium window above bottom card!
      // Desktop -> close crisp hero framing right in the visual center of the viewport!
      this.orbitYawOffset += dt * 0.18;
      const isPortrait = this.camera.aspect < 0.85;
      const camDist = isPortrait ? 6.9 : 5.3;
      const yOffset = isPortrait ? -0.85 : 0.05;
      const xOffset = isPortrait ? 0 : -0.45; // Subtle shift on desktop so left dossier never touches hero fish!

      const targetPos = this._camDesiredPos.set(
        xOffset + Math.sin(this.orbitYawOffset) * 0.65,
        14.6 + Math.sin(this.orbitYawOffset * 0.7) * 0.25,
        14.0 + camDist
      );
      const targetLook = this._camDesiredLook.set(
        this.playerPos.x + xOffset * 0.6,
        this.playerPos.y + yOffset,
        this.playerPos.z
      );
      this.camPos.lerp(targetPos, Math.min(1, dt * 5.0));
      this.camLook.lerp(targetLook, Math.min(1, dt * 6.0));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    const cosP = Math.cos(this.pitch);
    const forward = this._camFwd.set(
      Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * cosP
    );

    if (this.cameraMode === "first") {
      const eyePos = this._camDesiredPos
        .copy(this.playerPos)
        .addScaledVector(forward, 0.9);
      eyePos.y += 0.25;
      this.camera.position.copy(eyePos);
      this._camDesiredLook.copy(eyePos).addScaledVector(forward, 14);
      this.camera.lookAt(this._camDesiredLook);
      return;
    }

    const scaleCamMult =
      Math.max(1, this.progression.getFishScaleMultiplier() * 0.52) *
      (this.vehicles.activeVehicle !== "none" ? 1.32 : 1.0);
    const dist = (isBoost ? 9.5 : 8.2) * scaleCamMult;
    const desiredCamPos = this._camDesiredPos
      .copy(this.playerPos)
      .addScaledVector(forward, -dist);
    desiredCamPos.y += 2.5 * Math.sqrt(scaleCamMult);

    if (this.captureEscape.phase === "escaping") {
      desiredCamPos.x = THREE.MathUtils.clamp(desiredCamPos.x, -17.2, 17.2);
      desiredCamPos.y = THREE.MathUtils.clamp(
        desiredCamPos.y,
        ESCAPE_ARENA_Y - 8.5,
        ESCAPE_ARENA_Y + 9.5
      );
      desiredCamPos.z = THREE.MathUtils.clamp(desiredCamPos.z, -10.5, 11.4);
    } else if (this.home.inside) {
      desiredCamPos.y = THREE.MathUtils.clamp(
        desiredCamPos.y,
        HOME_INTERIOR_Y - 5.2,
        HOME_INTERIOR_Y + 6.5
      );
      const cr = Math.hypot(desiredCamPos.x, desiredCamPos.z);
      if (cr > 12.2) {
        desiredCamPos.x = (desiredCamPos.x / cr) * 12.2;
        desiredCamPos.z = (desiredCamPos.z / cr) * 12.2;
      }
    } else if (this.expeditions.activeMap !== "main_ocean") {
      const oy =
        this.expeditions.activeMap === "sunset_atoll"
          ? SUNSET_ATOLL_Y
          : LEVIATHAN_CANYON_Y;
      desiredCamPos.y = THREE.MathUtils.clamp(desiredCamPos.y, oy - 19, oy + 22);
    } else if (this.dungeon.active) {
      desiredCamPos.x = THREE.MathUtils.clamp(desiredCamPos.x, -18.5, 18.5);
      desiredCamPos.y = THREE.MathUtils.clamp(
        desiredCamPos.y,
        -248.5,
        -224.5
      );
      desiredCamPos.z = THREE.MathUtils.clamp(desiredCamPos.z, -164, 13.5);
    } else {
      const camFloor =
        getTerrainHeight(desiredCamPos.x, desiredCamPos.z) + 1.4;
      if (desiredCamPos.y < camFloor) desiredCamPos.y = camFloor;
    }

    this.camPos.lerp(desiredCamPos, Math.min(1, dt * 6.8));
    const desiredLook = this._camDesiredLook
      .copy(this.playerPos)
      .addScaledVector(forward, 7.0);
    desiredLook.y += 0.5;
    this.camLook.lerp(desiredLook, Math.min(1, dt * 8.5));

    this.camera.position.copy(this.camPos);
    if (this.bumpShakeTimer > 0) {
      this.bumpShakeTimer = Math.max(0, this.bumpShakeTimer - dt);
      const amp = (this.bumpShakeTimer / 0.14) * 0.16;
      this.camera.position.x += Math.sin(this.elapsed * 55) * amp;
      this.camera.position.y += Math.cos(this.elapsed * 48) * amp * 0.7;
    }
    this.camera.lookAt(this.camLook);
  }

  private updateEffects(dt: number): void {
    for (const b of this.trailBubbles) {
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.visible = false;
        continue;
      }
      b.mesh.position.addScaledVector(b.vel, dt);
      const frac = b.life / b.maxLife;
      b.mesh.scale.setScalar(0.35 + frac * 0.75);
    }

    for (const f of this.foodFlakes) {
      if (f.life <= 0) continue;
      f.life -= dt;
      f.mesh.position.y += f.velY * dt;
      f.mesh.rotation.y += dt * 2.5;
      if (f.life <= 0) f.mesh.visible = false;
    }

    if (this.sonarWave.active) {
      this.sonarWave.age += dt;
      const t = this.sonarWave.age / 1.4;
      if (t >= 1) {
        this.sonarWave.active = false;
        this.sonarWave.mesh.visible = false;
      } else {
        const radius =
          0.8 + t * (this.progression.getSonarRange(this.getCurrentSkinConfig()) * 0.55);
        this.sonarWave.mesh.scale.setScalar(radius);
        this.sonarWave.mesh.lookAt(this.camera.position);
        this.sonarWave.material.opacity = (1 - t) * 0.78;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    if (this.regionBannerTimer > 0) {
      this.regionBannerTimer -= dt;
      if (this.regionBannerTimer <= 0) this.regionBanner = null;
    }
  }

  private emitHud(): void {
    const skin = this.getCurrentSkinConfig();
    const depth = Math.max(0, Math.round(WATER_SURFACE_Y - this.playerPos.y));
    const levelInfo = this.progression.getLevelInfo();
    const relics = this.sunken.getRelics();
    const crabs = this.oceanLife.getCrabs();
    const secrets = this.oceanLife.getSecrets();
    const activeQuest = this.cachedQuests.find((q) => !q.completed) ?? null;
    const nearestRelicHint = this.sunken.getNearestUndiscoveredRelic(
      this.playerPos,
      this.progression.getSonarRange(skin) * 0.85
    );

    this.onHudUpdate({
      started: this.started,
      showIntroStory: this.showIntroStory,
      paused: this.paused,
      activeSaveSlot: this.progression.activeSlot,
      saveSlots: this.progression.getSaveSlotSummaries(),
      currency: this.progression.currency,
      fishLevel: levelInfo.level,
      fishXp: levelInfo.currentXp,
      fishXpNext: levelInfo.nextXp,
      upgrades: { ...this.progression.upgrades },
      currentRegion: this.currentRegion,
      regionBanner: this.regionBanner,
      nearbyNpc: this.nearbyNpc,
      activeNpc: this.activeNpc,
      buildings: [...this.progression.placedBuildings],
      crabs,
      crabsFound: crabs.filter((c) => c.found).length,
      totalCrabs: crabs.length,
      secrets,
      secretsFound: secrets.filter((s) => s.found).length,
      totalSecrets: secrets.length,
      hookCapture: { ...this.hookCapture },
      inCurrentName: this.inCurrentName,
      aboveWater: this.aboveWater,
      pendingFlockCount: this.schools.getPendingJoinCount(),
      turboElixirTimer: Math.ceil(this.turboElixirTimer),
      treasureMapTimer: Math.ceil(this.treasureMapTimer),
      hoboFollowing: this.fishVillage.hoboFollowing,
      hoboAsked: this.fishVillage.hoboAsked,
      dungeon: this.dungeon.getHudState(this.playerPos),
      home: this.home.getHudState(),
      nearHermitCrabName: this.creatures.nearHermitCrab?.name ?? null,
      wearingShellColor: this.creatures.wearingShellColor,
      shellsStolenCount: this.creatures.shellsStolenCount,
      studioUnlocked: this.studioUnlocked,
      customStyle: { ...this.customStyle },
      activeMap: this.expeditions.activeMap,
      bottlesFound: Math.max(
        this.progression.bottlesFoundCount,
        this.worldDetails.getBottlesFoundCount()
      ),
      totalBottles: this.worldDetails.getTotalBottles(),
      story: this.cachedStoryHud,
      ability: {
        def: getSpeciesAbility(this.playerSkin),
        cooldownLeft: Math.ceil(this.abilityCooldown),
        activeLeft: Math.ceil(this.abilityActiveTimer),
        ready: this.abilityCooldown <= 0,
      },
      combo: {
        count: this.comboCount,
        multiplier:
          this.comboCount >= 10
            ? 5
            : this.comboCount >= 6
              ? 4
              : this.comboCount >= 4
                ? 3
                : this.comboCount >= 2
                  ? 2
                  : 1,
        timerRatio: Math.max(0, Math.min(1, this.comboTimer / 7.5)),
        lastAction: this.comboLastAction,
      },
      popups: this.popups.map(({ id, text, color, kind }) => ({
        id,
        text,
        color,
        kind,
      })),
      boosting: this.currentBoosting,
      oceanEvent: this.oceanEvents.getHudState(),
      boss: this.expeditions.getBossHudState(),
      escape: this.captureEscape.getHudState(this.progression.escapedScenarios),
      empire: {
        nickname: this.progression.nickname,
        depthZoneLabel: this.aboveWater
          ? "Небо над облаками"
          : depth < 42
            ? "Солнечная зона"
            : depth < 130
              ? "Сумеречная зона"
              : depth < 320
                ? "Полуночная зона"
                : depth < 620
                  ? "Абиссальная зона (500м+)"
                  : "Ультра-Бездна (1000м)",
        armorId: this.progression.armorId,
        ownedArmors: Array.from(this.progression.ownedArmors),
        growthStage: this.progression.growthStage,
        guildId: this.progression.guildId,
        guildRating: this.progression.guildRating,
        guildWins: this.progression.guildWins,
        tournamentWins: this.progression.tournamentWins,
        kingdomOwned: this.progression.kingdomOwned,
        kingdomUnderSiege: this.grandWorld.kingdomUnderSiege,
        kingdomLost: this.progression.kingdomLost,
        kingdomTreasury: this.grandWorld.kingdomTreasury,
        siegesDefended: this.progression.siegesDefended,
        ownedVehicles: Array.from(this.progression.ownedVehicles),
        activeVehicle: this.vehicles.activeVehicle,
        ownedCompanions: Array.from(this.progression.ownedCompanions),
        activeCompanion: this.progression.activeCompanion,
        geeseEggsFound: this.progression.geeseEggsFound,
        claimedContracts: Array.from(this.progression.claimedContracts),
        resources: { ...this.progression.resources },
        ownedRealEstate: Array.from(this.progression.ownedRealEstate),
        realEstateIncomeVault: Math.floor(this.progression.realEstateIncomeVault),
        forgeMiningLevel: this.progression.forgeMiningLevel,
        forgeWeaponLevel: this.progression.forgeWeaponLevel,
        hotelBuffTimer: Math.ceil(this.hotelBuffTimer),
        groceryBuffTimer: Math.ceil(this.groceryBuffTimer),
        claimedClanChallenges: Array.from(this.progression.claimedClanChallenges),
        nearbyVenueLabel: this.nearbyVenueLabel,
        maxDepthReached: Math.floor(this.progression.maxDepthReached),
        oresMinedEver: this.progression.oresMinedEver,
        herbsGatheredEver: this.progression.herbsGatheredEver,
        rareSalesEver: this.progression.rareSalesEver,
        hotelStaysEver: this.progression.hotelStaysEver,
        forgeCraftsEver: this.progression.forgeCraftsEver,
        activeActivity: {
          kind: this.grandWorld.activityKind,
          title: this.grandWorld.activityTitle,
          subtitle: this.grandWorld.activitySubtitle,
          progress: this.grandWorld.activityProgress,
          target: this.grandWorld.activityTarget,
          timeLeft: Math.max(0, Math.ceil(this.grandWorld.activityTimeLeft)),
          playerHp: Math.round(this.grandWorld.playerHp),
          playerMaxHp: Math.round(this.grandWorld.playerMaxHp),
        },
      },
      unlockedAchievements: Array.from(this.progression.unlockedAchievements),
      minimap: {
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.yaw,
        npcs: [
          ...this.merchantsAndBuildings.getNpcList(),
          ...this.fishVillage.getNpcList(),
        ].map((n) => ({
          x: n.x,
          z: n.z,
          name: n.name,
          color: n.color,
          role: n.role,
        })),
        relics: this.sunken.getRelicMapData(),
        crabs: this.oceanLife.getCrabMapData(),
        boats: this.oceanLife.getBoatMapData(),
        buildings: this.progression.placedBuildings.map((b) => ({
          x: b.x,
          z: b.z,
          type: b.type,
        })),
        landmarks: this.sunken.getLandmarkMapData(),
        activeGate: this.race.getActiveGateCoords(),
        dungeonPortal: DUNGEON_PORTAL_POS,
        homeSite: {
          x: HOME_SITE_POS.x,
          z: HOME_SITE_POS.z,
          built: this.home.built,
        },
        traps: this.captureEscape.getTrapMapData(),
      },
      pearls: this.collectibles.getCollectedCount(),
      totalPearls: this.collectibles.getTotalPearls(),
      relics,
      relicsFound: relics.filter((r) => r.found).length,
      totalRelics: relics.length,
      landmarksFound: Array.from(this.progression.foundLandmarks),
      quests: this.cachedQuests,
      activeQuest,
      nearestRelicHint,
      flockCount: this.schools.getFlockCount(),
      maxFlockEver: this.progression.maxFlockEver,
      depth,
      stamina: Math.round(this.stamina),
      speed: Math.round(Math.max(0, this.speed) * 1.4),
      ringsPassed: this.ringsPassed,
      timeMode: this.timeMode,
      dayPhaseLabel: this.dayPhaseLabel,
      cameraMode: this.cameraMode,
      muted: this.audio.isMuted(),
      skin: this.playerSkin,
      toast: this.toastText,
      raceStatus: this.race.status,
      raceCountdown: Math.max(0, Math.ceil(this.race.countdown)),
      raceGate: Math.min(this.race.currentGateIndex, this.race.getTotalGates()),
      raceTotalGates: this.race.getTotalGates(),
      racePosition: this.race.getPlayerPositionPlace(),
      raceTotalRacers: 6,
      raceTime: this.race.elapsedTime,
      bestRaceTime: this.race.bestTime,
      raceStandings: this.race.standings,
    });
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = THREE.MathUtils.clamp((now - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = now;

    if (
      this.paused ||
      this.activeNpc ||
      this.dungeon.activeRiddle ||
      this.captureEscape.phase === "intro"
    ) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;
    this.elapsed += dt;

    // Adaptive Dynamic Resolution Scaling (DRS) to guarantee silky-smooth 60 FPS!
    this.avgFrameDt = this.avgFrameDt * 0.94 + rawDt * 0.06;
    this.drsCheckTimer += rawDt;
    if (this.drsCheckTimer >= 1.6) {
      this.drsCheckTimer = 0;
      const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (this.avgFrameDt > 0.025 && this.currentDpr > 0.85) {
        this.currentDpr = Math.max(0.85, Number((this.currentDpr - 0.2).toFixed(2)));
        this.renderer.setPixelRatio(this.currentDpr);
      } else if (this.avgFrameDt < 0.0175 && this.currentDpr < maxDpr) {
        this.currentDpr = Math.min(maxDpr, Number((this.currentDpr + 0.15).toFixed(2)));
        this.renderer.setPixelRatio(this.currentDpr);
      }
    }

    if (this.collisionFxCooldown > 0) {
      this.collisionFxCooldown = Math.max(0, this.collisionFxCooldown - dt);
    }
    if (this.fishBumpFxCooldown > 0) {
      this.fishBumpFxCooldown = Math.max(0, this.fishBumpFxCooldown - dt);
    }
    // Tick ability cooldown, combo timer & floating reward popups
    if (this.abilityCooldown > 0) {
      this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    }
    if (this.abilityActiveTimer > 0) {
      this.abilityActiveTimer = Math.max(0, this.abilityActiveTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.comboLastAction = "";
      }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].ttl -= dt;
      if (this.popups[i].ttl <= 0) this.popups.splice(i, 1);
    }

    if (
      this.started &&
      !this.showIntroStory &&
      this.expeditions.activeMap === "main_ocean" &&
      !this.dungeon.active &&
      !this.home.inside
    ) {
      const reg = detectRegion(this.playerPos.x, this.playerPos.z);
      if (reg.id !== this.currentRegion.id) {
        this.currentRegion = reg;
        this.regionBanner = reg;
        this.regionBannerTimer = 3.2;
        if (reg.id === "submarine_bay" && !this.progression.visitedSubmarineBay) {
          this.progression.visitedSubmarineBay = true;
          this.progression.save();
          this.refreshStoryProgress();
        }
        this.emitHud();
      }
    }

    this.updateAtmosphere(dt);
    this.updatePlayer(dt);
    this.updateCamera(dt);
    this.updateEffects(dt);

    const inMainOcean =
      !this.dungeon.active &&
      !this.home.inside &&
      this.expeditions.activeMap === "main_ocean" &&
      this.captureEscape.phase === "none";

    // Update ocean reef, sunken ruins, boats/crabs/currents/distant schools, NPCs & structures (skip heavy ocean work when inside interiors/arenas!)
    if (inMainOcean) {
      this.world.update(this.elapsed, dt, this.nightMix, this.playerPos);
    }
    this.vfx.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.nightMix,
      this.expeditions.activeMap,
      this.dungeon.active || this.home.inside
    );
    const sunkenEvents = inMainOcean
      ? this.sunken.update(
          this.elapsed,
          dt,
          this.playerPos,
          this.progression.foundLandmarks,
          this.nightMix
        )
      : { relicFound: null, landmarkDiscovered: null, geyserBoost: false };

    const canBeCaught =
      this.started &&
      !this.showIntroStory &&
      !this.hookCapture.active &&
      this.hookImmuneTimer <= 0 &&
      this.race.status === "idle";

    const lifeEvents = inMainOcean
      ? this.oceanLife.update(
          this.elapsed,
          dt,
          this.playerPos,
          canBeCaught
        )
      : {
          caughtByBoat: null,
          crabFound: null,
          secretFound: null,
          currentPush: null,
          pufferBounce: null,
        };

    if (lifeEvents.caughtByBoat) {
      this.hookCapture = {
        active: true,
        progress: 12,
        timeLeft: 4.8,
        boatName: lifeEvents.caughtByBoat.boatName,
      };
      this.hookAnchorPos.copy(lifeEvents.caughtByBoat.hookPos);
      this.audio.playCountdownBeep(false);
      this.emitHud();
    }

    if (lifeEvents.crabFound) {
      const c = lifeEvents.crabFound;
      this.progression.foundCrabIds.add(c.id);
      this.progression.addReward(c.reward, 18);
      this.audio.playPearl();
      this.showToast(
        `Найден краб (${c.rarity}): ${c.name} (+${c.reward} жемчуга)`,
        3.8
      );
      this.refreshQuests();
      this.emitHud();
    }

    if (lifeEvents.secretFound) {
      const s = lifeEvents.secretFound;
      this.progression.foundSecretIds.add(s.id);
      this.progression.addReward(s.reward, 25);
      this.audio.playFinishFanfare(true);
      this.showToast(
        `Секретный тайник открыт: «${s.name}» (+${s.reward} жемчуга)`,
        4.4
      );
      this.refreshQuests();
      this.emitHud();
    }

    if (lifeEvents.pufferBounce && this.started && !this.dungeon.active) {
      this.playerPos.addScaledVector(lifeEvents.pufferBounce, 0.22);
      this.audio.playBubble(1.6);
      this.showToast("Пых! Дикая рыба-фугу надулась и оттолкнула тебя шипами!", 2.4);
      this.emitHud();
    }

    if (lifeEvents.currentPush && !this.hookCapture.active && this.started) {
      this.inCurrentName = lifeEvents.currentPush.name;
      this.playerPos.addScaledVector(lifeEvents.currentPush.force, dt);
      this.stamina = Math.min(100, this.stamina + 30 * dt);
    } else {
      this.inCurrentName = null;
    }

    const mbEvents = inMainOcean
      ? this.merchantsAndBuildings.update(this.elapsed, dt, this.playerPos)
      : { nearbyNpc: null, customArchBoost: false, farmPearlsHarvested: 0 };

    this.fishVillage.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.yaw,
      !inMainOcean
    );

    // Fish Fish Live v6.0: Villages, Mines, Forests, Resource Nodes & Passive Real Estate Income!
    if (this.started && !this.showIntroStory && this.progression.ownedRealEstate.size > 0) {
      this.realEstateTaxTimer -= dt;
      if (this.realEstateTaxTimer <= 0) {
        this.realEstateTaxTimer = 15;
        let tickIncome = 0;
        for (const propId of this.progression.ownedRealEstate) {
          const pDef = REAL_ESTATE_DEFS.find((p) => p.id === propId);
          if (pDef) tickIncome += pDef.incomePerCycle;
        }
        if (tickIncome > 0) {
          const scaled = Math.round(tickIncome * this.progression.getTradePriceMultiplier());
          this.progression.realEstateIncomeVault = Math.min(
            9999,
            this.progression.realEstateIncomeVault + scaled
          );
        }
      }
    }

    if (inMainOcean && this.started && !this.showIntroStory) {
      const curDepth = Math.max(0, WATER_SURFACE_Y - this.playerPos.y);
      if (curDepth > this.progression.maxDepthReached + 5) {
        this.progression.maxDepthReached = curDepth;
        this.refreshQuests();
        this.refreshStoryProgress();
      }
    }

    const vehicleMiningBonus = this.vehicles.getActiveDef()?.miningBonus ?? 0;
    const lifeWorldRes = this.fishLifeWorld.update(
      dt,
      this.elapsed,
      this.playerPos,
      inMainOcean,
      this.progression.getMiningYieldBonus() + vehicleMiningBonus
    );
    this.nearbyVenueLabel = lifeWorldRes.nearbyVenueLabel;
    if (lifeWorldRes.harvested) {
      const h = lifeWorldRes.harvested;
      this.progression.resources[h.id] = (this.progression.resources[h.id] ?? 0) + h.amount;
      if (h.isOre) this.progression.oresMinedEver += h.amount;
      if (h.isHerb) this.progression.herbsGatheredEver += h.amount;
      const leveled = this.progression.addReward(0, 8 * h.amount);
      if (leveled) this.refreshPlayerScaleAndAura();
      this.progression.save();
      this.audio.playPearl();
      this.vfx.triggerAbilityBurst(this.playerPos, h.color, 8);
      this.addPopup(`+${h.amount} ${h.name}`, h.color, "pearl");
      this.showToast(`Добыто: +${h.amount} «${h.name}»! Продай Скупщику или куй в Кузнице`, 3.2);
      this.refreshQuests();
      this.refreshStoryProgress();
      this.emitHud();
    }
    this.creatures.update(dt, this.elapsed, this.playerPos, !inMainOcean);
    const detailsRes = this.worldDetails.update(
      dt,
      this.elapsed,
      this.playerPos,
      inMainOcean
    );
    if (detailsRes.bottleNote) {
      this.progression.bottlesFoundCount = Math.max(
        this.progression.bottlesFoundCount + 1,
        this.worldDetails.getBottlesFoundCount()
      );
      this.progression.addReward(3, 14);
      this.addPopup("Бутылка с запиской +3 ж.", "#38bdf8", "pearl");
      this.registerCombo("Письмо в бутылке!", 1);
      this.audio.playPearl();
      this.showToast(`${detailsRes.bottleNote} (+3 ж.)`, 5.0);
      this.refreshStoryProgress();
      this.emitHud();
    }
    const escapeRes = this.captureEscape.update(
      dt,
      this.elapsed,
      this.playerPos,
      inMainOcean && this.race.status === "idle",
      this.started && !this.showIntroStory,
      this.progression.escapedScenarios
    );
    if (escapeRes.capturedByTrapName) {
      this.isDragging = false;
      this.keys.clear();
      this.audio.playCountdownBeep(false);
      this.emitHud();
    }
    if (escapeRes.targetCompletedLabel) {
      this.audio.playRing(1.4);
      this.vfx.triggerAbilityBurst(this.playerPos, "#facc15", 10);
      this.addPopup(`Сломано: ${escapeRes.targetCompletedLabel}!`, "#facc15", "combo");
      this.emitHud();
    }
    if (escapeRes.exitUnlockedNow) {
      this.audio.playFinishFanfare(true);
      this.showToast(
        "Труба побега ОТКРЫТА! Плыви в светящийся выход наверху!",
        4.2
      );
      this.emitHud();
    }
    if (escapeRes.hitByHazardToast) {
      this.audio.playCountdownBeep(false);
      this.showToast(escapeRes.hitByHazardToast, 3.0);
      this.emitHud();
    }
    if (escapeRes.escapedScenario) {
      this.progression.escapedScenarios.add(escapeRes.escapedScenario);
      const leveledUp = this.progression.addReward(
        escapeRes.rewardPearls,
        escapeRes.rewardXp
      );
      this.progression.save();
      this.playerPos.copy(this.captureEscape.returnOceanPos);
      this.yaw = Math.PI;
      this.pitch = 0;
      this.camPos.set(
        this.playerPos.x,
        this.playerPos.y + 4,
        this.playerPos.z + 11
      );
      this.audio.playFinishFanfare(true);
      this.vfx.triggerAbilityBurst(this.playerPos, "#34d399", 20);
      this.addPopup(
        `ПОБЕГ УДАЛСЯ! +${escapeRes.rewardPearls} ж.`,
        "#34d399",
        "story"
      );
      if (escapeRes.escapeToast) this.showToast(escapeRes.escapeToast, 5.2);
      if (leveledUp) this.refreshPlayerScaleAndAura();
      this.checkAchievements();
      this.emitHud();
    }

    const armorStats = this.progression.getArmorStats();
    const vehicleShield = this.vehicles.getActiveDef()?.armorBonus ?? 0;
    const turtlePetShield = this.companions.activeCompanion === "pet_turtle" ? 0.15 : 0;
    const totalDR = Math.min(0.88, armorStats.damageReduction + vehicleShield + turtlePetShield);
    const guildDmgBonus = this.progression.guildId === "abyss_sharks" ? 10 : 0;

    // Update 3D Companion Pet following the player!
    const inAnyCombat =
      this.dungeon.active ||
      (this.expeditions.activeMap === "leviathan_canyon" &&
        !this.expeditions.getBossHudState().defeated) ||
      this.grandWorld.activityKind !== "none";
    const petRes = this.companions.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.yaw,
      this.progression.getFishScaleMultiplier(),
      inAnyCombat,
      this.started && !this.showIntroStory
    );
    if (petRes.bonusPearls > 0) {
      this.progression.addReward(petRes.bonusPearls, 10);
      this.audio.playBubble(1.8);
      this.addPopup(`Гусёк Гоша +${petRes.bonusPearls} ж.!`, "#fb923c", "pearl");
      if (petRes.toast) this.showToast(petRes.toast, 3.0);
    }
    if (petRes.autoFireShot) {
      this.triggerAttack();
    }
    const gwRes = this.grandWorld.update(
      dt,
      this.elapsed,
      this.playerPos,
      inMainOcean && this.race.status === "idle",
      this.started && !this.showIntroStory,
      this.progression.kingdomOwned,
      this.progression.kingdomLost,
      totalDR,
      this.progression.getGrowthDamageBonus() + guildDmgBonus,
      this.progression.getFishScaleMultiplier()
    );
    if (gwRes.pearlsGained > 0 || gwRes.xpGained > 0) {
      const leveled = this.progression.addReward(gwRes.pearlsGained, gwRes.xpGained);
      if (leveled) this.refreshPlayerScaleAndAura();
    }
    if (gwRes.gooseEggFound) {
      this.progression.geeseEggsFound++;
      this.progression.save();
    }
    if (gwRes.skyRingPassed) {
      this.ringBoostTimer = 2.6;
      this.stamina = 100;
      this.registerCombo("Пилотаж в небе!", 2);
    }
    if (gwRes.jellyBounce) {
      this.geyserUpwardVel = 34;
      this.stamina = 100;
      this.registerCombo("Батут-прыжок!", 1);
      this.vfx.triggerAbilityBurst(this.playerPos, "#f472b6", 12);
    }
    if (gwRes.activityWonKind === "guild_war") {
      this.progression.guildWins++;
      this.progression.guildRating += 25;
      this.progression.save();
    } else if (gwRes.activityWonKind === "kingdom_siege") {
      this.progression.siegesDefended++;
      this.progression.save();
    } else if (gwRes.activityWonKind === "kingdom_reconquest") {
      this.progression.kingdomLost = false;
      this.progression.siegesDefended++;
      this.progression.save();
    } else if (gwRes.activityWonKind === "tournament") {
      this.progression.tournamentWins++;
      this.progression.save();
    }
    if (gwRes.kingdomSeizedByInvaders) {
      this.progression.kingdomLost = true;
      this.progression.save();
    }
    if (gwRes.playedSound === "fanfare") this.audio.playFinishFanfare(true);
    else if (gwRes.playedSound === "pearl") this.audio.playPearl();
    else if (gwRes.playedSound === "ring") this.audio.playRing(1.3);
    else if (gwRes.playedSound === "goose") this.audio.playBubble(1.8);
    else if (gwRes.playedSound === "hit") this.audio.playCountdownBeep(false);
    if (gwRes.popupText) this.addPopup(gwRes.popupText, "#fde047", "combo");
    if (gwRes.toast) {
      this.showToast(gwRes.toast, 4.6);
      this.emitHud();
    }

    const evRes = this.oceanEvents.update(
      dt,
      this.elapsed,
      this.playerPos,
      inMainOcean,
      this.started && !this.showIntroStory
    );
    this.eventSpeedBonus = evRes.speedBonus;
    if (evRes.pearlsGained > 0 || evRes.xpGained > 0) {
      const leveledUp = this.progression.addReward(evRes.pearlsGained, evRes.xpGained);
      if (leveledUp) this.refreshPlayerScaleAndAura();
    }
    if (evRes.treasureOpened) {
      this.progression.galleonTreasuresEver++;
      this.progression.save();
      this.vfx.triggerAbilityBurst(this.playerPos, "#34d399", 16);
      this.registerCombo("Клад события!", 2);
      this.checkAchievements();
    }
    if (evRes.playedSound === "chest") this.audio.playFinishFanfare(true);
    else if (evRes.playedSound === "pearl") this.audio.playPearl();
    if (evRes.popupText) this.addPopup(evRes.popupText, "#fde047", "pearl");
    if (evRes.toast) {
      this.showToast(evRes.toast, 4.4);
      this.emitHud();
    }

    const expRes = this.expeditions.update(dt, this.elapsed, this.playerPos);
    if (expRes.pearlsGained > 0) {
      this.progression.addReward(expRes.pearlsGained, 20);
      if (this.expeditions.activeMap === "leviathan_canyon") {
        this.progression.leviathanCrystalsFound++;
        this.progression.save();
        this.refreshStoryProgress();
      }
      this.addPopup(`+${expRes.pearlsGained} ж.`, "#c084fc", "pearl");
      this.registerCombo("Кристалл экспедиции!", 1);
      this.audio.playPearl();
      if (expRes.collectedLabel) {
        this.showToast(`Найдено: ${expRes.collectedLabel}`, 3.0);
      }
      this.emitHud();
    }
    if (expRes.bossHit) {
      this.audio.playBubble(1.5);
    }
    if (expRes.bossDefeatedNow) {
      this.handleKrakenDefeated();
    }
    if (expRes.playerHitByBoss) {
      this.audio.playCountdownBeep(false);
    }
    if (expRes.playerDefeatedByBoss) {
      this.showToast(
        "Кракен отбросил тебя ко входу Каньона! Используй [E] и уклоняйся от фиолетовых сфер!",
        4.2
      );
      this.playerPos.set(0, LEVIATHAN_CANYON_Y - 6, 72);
      this.emitHud();
    }
    if (expRes.ringBoost) {
      this.ringBoostTimer = 2.4;
      this.stamina = 100;
      this.audio.playRing(1.3);
      this.registerCombo("Золотое кольцо Атолла!", 1);
      this.showToast("Золотое кольцо Атолла! Супер-рывок!", 2.2);
    }
    const homeRes = this.home.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.dungeon.active
    );
    if (homeRes.collectedLabel) {
      if (homeRes.playedCollectSound) this.audio.playPearl();
      this.showToast(
        this.home.canBuildHouse()
          ? `Собрано: ${homeRes.collectedLabel} — ВСЕ РЕСУРСЫ ГОТОВЫ! Плыви строить Дом!`
          : `Собран ресурс: ${homeRes.collectedLabel}`,
        3.2
      );
      this.refreshQuests();
      this.emitHud();
    }
    const villageNearbyNpc =
      this.dungeon.active || this.home.inside
        ? null
        : this.fishVillage.findNearbyNpc(this.playerPos);
    this.nearbyNpc =
      this.dungeon.active || this.home.inside
        ? null
        : (villageNearbyNpc ?? mbEvents.nearbyNpc);

    const dungeonRes = this.dungeon.update(
      dt,
      this.elapsed,
      this.playerPos,
      this.camera.position
    );
    if (dungeonRes.pearlsGained > 0 || dungeonRes.xpGained > 0) {
      this.progression.addReward(dungeonRes.pearlsGained, dungeonRes.xpGained);
      this.refreshQuests();
    }
    if (dungeonRes.playedChestSound) {
      this.progression.dungeonChestsOpenedEver++;
      this.progression.save();
      this.addPopup("СУНДУК ПОДЗЕМЕЛЬЯ!", "#fbbf24", "story");
      this.audio.playFinishFanfare(true);
      this.refreshStoryProgress();
    } else if (dungeonRes.playedHitSound) {
      this.audio.playBubble(0.8);
    }
    if (dungeonRes.toast) {
      this.showToast(dungeonRes.toast, 3.6);
      this.emitHud();
    }
    if (dungeonRes.playerDefeated) {
      const ret = this.dungeon.exitDungeon();
      this.playerPos.copy(ret);
      this.dungeon.healFull();
      this.audio.playCountdownBeep(false);
      this.showToast(
        "Ты потерял силы в Подземелье и очнулся у Рыбьей Деревушки! Загляни к Фугу-Кузнецу за щитом!",
        4.6
      );
      this.emitHud();
    }

    if (mbEvents.customArchBoost) {
      this.audio.playRing(1.18);
      this.ringBoostTimer = 2.0;
      this.stamina = 100;
      this.showToast("Турбо-поток твоей Арки-ускорителя!", 1.8);
      this.emitHud();
    }

    if (mbEvents.farmPearlsHarvested > 0) {
      this.progression.addReward(mbEvents.farmPearlsHarvested, 3);
      this.audio.playBubble(1.4);
      this.showToast(
        `Жемчужная ферма принесла +${mbEvents.farmPearlsHarvested} жемчуга`,
        2.4
      );
      this.emitHud();
    }

    if (sunkenEvents.relicFound) {
      const r = sunkenEvents.relicFound;
      this.progression.foundRelicIds.add(r.id);
      const leveledUp = this.progression.addReward(r.reward, 22);
      this.audio.playFinishFanfare(true);
      this.stamina = 100;
      this.showToast(
        leveledUp
          ? `Найдена реликвия «${r.name}» (+${r.reward} жемчуга) — Новый уровень!`
          : `Найдена реликвия: «${r.name}» (+${r.reward} жемчуга)`,
        4.4
      );
      this.refreshQuests();
      this.emitHud();
    }

    if (sunkenEvents.landmarkDiscovered) {
      const lm = sunkenEvents.landmarkDiscovered;
      this.progression.foundLandmarks.add(lm.id);
      this.progression.addReward(5, 16);
      this.audio.playPearl();
      this.showToast(`Открыта локация: ${lm.name} (+5 жемчуга)`, 4.0);
      this.refreshQuests();
      this.emitHud();
    }

    if (sunkenEvents.geyserBoost) {
      this.geyserUpwardVel = 26;
      this.stamina = 100;
      this.audio.playRing(1.25);
      this.progression.geysersRidden++;
      this.progression.save();
      this.showToast("Поток термального гейзера подбросил к поверхности!", 2.2);
      this.refreshQuests();
      this.emitHud();
    }

    const isBoosting =
      (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight")) &&
      this.stamina > 5;
    const bumpedFish = inMainOcean
      ? this.schools.update(
          dt,
          this.playerPos,
          this.playerVel,
          isBoosting,
          this.started && !this.showIntroStory,
          this.progression.getFishScaleMultiplier(),
          this.world.colliders,
          this.tempFishPush
        )
      : 0;
    if (bumpedFish > 0 && inMainOcean && this.started && !this.showIntroStory) {
      this.playerPos.addScaledVector(this.tempFishPush, 0.35);
      this.playerRig.root.position.copy(this.playerPos);
      if (this.fishBumpFxCooldown <= 0) {
        this.fishBumpFxCooldown = 0.25;
        this.bumpShakeTimer = Math.max(this.bumpShakeTimer, 0.08);
        this.audio.playBubble(1.25);
        this.vfx.triggerAbilityBurst(this.playerPos, "#e0f2fe", 4);
      }
    }

    const curFlock = this.schools.getFlockCount();
    if (curFlock > this.progression.maxFlockEver) {
      this.progression.maxFlockEver = curFlock;
      this.refreshQuests();
    }

    const freeRingsActive = this.race.status === "idle";
    const vortexBonus =
      this.abilityActiveTimer > 0 &&
      getSpeciesAbility(this.playerSkin).id === "deep_vortex"
        ? 22
        : 0;
    const jellyMagnetBonus =
      this.companions.activeCompanion === "pet_jelly" ? 12 : 0;
    const colEvents = this.collectibles.update(
      this.elapsed,
      dt,
      this.playerPos,
      this.camera.position,
      freeRingsActive,
      this.progression.getPearlMagnetRadius() + vortexBonus + jellyMagnetBonus
    );
    if (colEvents.pearlCollected) {
      this.audio.playPearl();
      this.stamina = 100;
      this.progression.pearlsEver++;
      const leveledUp = this.progression.addReward(2, 8);
      this.addPopup("+2 ж. • +8 XP", "#fcd34d", "pearl");
      this.registerCombo("Жемчужина!", 1);
      if (leveledUp) {
        this.refreshPlayerScaleAndAura();
        this.vfx.triggerAbilityBurst(this.playerPos, "#fde047", 14);
        this.addPopup(
          `УРОВЕНЬ ${this.progression.getLevelInfo().level}!`,
          "#fef08a",
          "level"
        );
      }
      this.showToast(
        leveledUp
          ? "Новый уровень рыбки! Жемчужина (+2)"
          : "Жемчужина найдена (+2)",
        2.5
      );
      this.refreshQuests();
      this.refreshStoryProgress();
      this.emitHud();
    }
    if (colEvents.ringPassed) {
      this.audio.playRing(1.0);
      this.ringBoostTimer = 1.8;
      this.stamina = Math.min(100, this.stamina + 45);
      this.ringsPassed++;
      this.progression.ringsTotal++;
      this.progression.addReward(1, 5);
      this.registerCombo("Кольцо течений!", 1);
      this.showToast("Ускорение в кольце течений (+1)", 1.8);
      this.refreshQuests();
      this.emitHud();
    }

    if (this.race.status !== "idle") {
      const raceEvents = this.race.update(this.elapsed, dt, this.playerPos);
      if (raceEvents.countdownTick !== null) {
        this.audio.playCountdownBeep(raceEvents.countdownTick === 0);
        this.emitHud();
      }
      if (raceEvents.gatePassed) {
        const pitchBoost = 0.92 + (this.race.currentGateIndex / 12) * 0.45;
        this.audio.playRing(pitchBoost);
        this.ringBoostTimer = 1.35;
        this.stamina = Math.min(100, this.stamina + 45);
        this.emitHud();
      }
      if (raceEvents.raceFinished) {
        this.audio.playFinishFanfare(raceEvents.playerWon);
        const place = this.race.getPlayerPositionPlace();
        this.progression.racesFinished++;
        const raceReward = place === 1 ? 14 : place <= 3 ? 8 : 4;
        if (place === 1) this.progression.racesWon++;
        this.progression.addReward(raceReward, place === 1 ? 30 : 15);
        this.showToast(
          place === 1
            ? `Победа в Большой Гонке! (+${raceReward} жемчуга)`
            : `Финиш: ${place}-е место (+${raceReward} жемчуга)`,
          4.5
        );
        this.refreshQuests();
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.2) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    this.renderer.domElement.removeEventListener(
      "pointerdown",
      this.handlePointerDown
    );
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
