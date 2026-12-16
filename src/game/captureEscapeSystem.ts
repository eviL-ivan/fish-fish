import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig, NPC_SPECIES } from "./fishMesh";
import {
  getAquariumGravelTextures,
  getAtacSupermarketBackdropTexture,
  getBackdropTexture,
  getRopeNetTexture,
  getRuinsTexture,
  getWoodPlankTextures,
} from "./textures";
import { EscapeHudState, EscapeScenarioId } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y } from "./worldBuilder";

export const ESCAPE_ARENA_Y = -640;

interface OceanTrap {
  id: string;
  kind: "net" | "aquarium";
  name: string;
  group: THREE.Group;
  decoy: THREE.Mesh;
  buoyBeacon?: THREE.Mesh;
  pos: THREE.Vector3;
  phase: number;
}

interface EscapeTarget {
  scenarioId: EscapeScenarioId;
  mesh: THREE.Group;
  worldPos: THREE.Vector3;
  label: string;
  done: boolean;
  phase: number;
}

interface TankBubble {
  mesh: THREE.Mesh;
  parentKind: EscapeScenarioId;
  baseX: number;
  baseY: number;
  baseZ: number;
  height: number;
  speed: number;
  phase: number;
}

interface ScenarioMeta {
  id: EscapeScenarioId;
  title: string;
  locationBadge: string;
  introText: string;
  objectiveHint: string;
  rewardPearls: number;
  rewardXp: number;
  escapeToast: string;
}

export const SCENARIO_META: Record<EscapeScenarioId, ScenarioMeta> = {
  atac_market: {
    id: "atac_market",
    title: "Супермаркет «АТАК» — Рыбный отдел",
    locationBadge: "Исход 1 из 3 • Супермаркет АТАК",
    introText:
      "Рыбаки сдали тебя оптом в рыбный отдел супермаркета «АТАК»! На стекле уже висит жёлтый ценник «АКЦИЯ 299₽», а продавец достаёт зелёный сачок. Сломай 3 защёлки фильтра и вырвись в водосток!",
    objectiveHint: "Сломай 3 защёлки фильтра (подплыви или [F / клик]) и уклоняйся от сачка!",
    rewardPearls: 20,
    rewardXp: 60,
    escapeToast:
      "Невероятно! Ты сбежал из рыбного отдела «АТАКа» прямо через ливнёвку в океан! (+20 ж.)",
  },
  pet_shop: {
    id: "pet_shop",
    title: "Зоомагазин «Мокрый Нос»",
    locationBadge: "Исход 2 из 3 • Зоомагазин",
    introText:
      "Тебя привезли на витрину зоомагазина «Мокрый Нос»! Соседи по аквариуму шепчут план побега: заткни фильтр, сдвинь розовый замок и открой задвижку крышки — тогда сможешь уплыть в окно!",
    objectiveHint: "Выполни 3 шага саботажа (подплыви к светящимся точкам или [F / клик])!",
    rewardPearls: 25,
    rewardXp: 75,
    escapeToast:
      "Побег из зоомагазина «Мокрый Нос» удался! Соседи машут плавниками вслед! (+25 ж.)",
  },
  human_home: {
    id: "human_home",
    title: "Квартира людей — Домашний аквариум",
    locationBadge: "Исход 3 из 3 • Квартира людей",
    introText:
      "В зоомагазине тебя купили люди и принесли в квартиру! Ты в панорамном аквариуме напротив телевизора, а огромный рыжий Кот уже облизывается и тянет лапу в воду. Сорви 4 зажима шланга и уплывай по сифону!",
    objectiveHint: "Сорви 4 зажима шланга сифона (подплыви или [F / клик]) и берегись лапы Кота!",
    rewardPearls: 30,
    rewardXp: 90,
    escapeToast:
      "Свобода! Ты обхитрил рыжего Кота и вылетел по сифону из квартиры прямо в океан! (+30 ж.)",
  },
};

const SCENARIO_ORDER: EscapeScenarioId[] = [
  "atac_market",
  "pet_shop",
  "human_home",
];

function makeCanvasSign(
  bgHex: string,
  borderHex: string,
  title: string,
  subtitle: string,
  textHex = "#ffffff"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = textHex;
  ctx.font = "900 48px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 74);

  ctx.fillStyle = borderHex;
  ctx.font = "800 28px sans-serif";
  ctx.fillText(subtitle, 256, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface EscapeUpdateResult {
  capturedByTrapName: string | null;
  targetCompletedLabel: string | null;
  exitUnlockedNow: boolean;
  hitByHazardToast: string | null;
  escapedScenario: EscapeScenarioId | null;
  rewardPearls: number;
  rewardXp: number;
  escapeToast: string | null;
}

export class CaptureEscapeManager {
  private trapsRoot = new THREE.Group();
  private arenaRoot = new THREE.Group();
  private atacGroup = new THREE.Group();
  private petShopGroup = new THREE.Group();
  private humanHomeGroup = new THREE.Group();

  private traps: OceanTrap[] = [];
  private targets: EscapeTarget[] = [];
  private exitPortals = new Map<EscapeScenarioId, { group: THREE.Group; worldPos: THREE.Vector3 }>();

  // Animated arena hazards & props
  private sellerNetGroup = new THREE.Group();
  private sellerNetWarnRing!: THREE.Mesh;
  private sellerNetState = { x: 0, z: 0, timer: 2.2, dipping: false, dipT: 0 };
  private atacClerkGroup = new THREE.Group();
  private atacTankFish: { rig: FishRig; phase: number; radius: number; y: number }[] = [];

  private petShopBuddyRigs: FishRig[] = [];
  private parrotGroup = new THREE.Group();

  private gingerCatGroup = new THREE.Group();
  private catPawGroup = new THREE.Group();
  private catPawWarnRing!: THREE.Mesh;
  private catPawState = { x: 0, z: 0, timer: 2.6, dipping: false, dipT: 0 };

  private swayPlants: { mesh: THREE.Object3D; phase: number }[] = [];
  private tankBubbles: TankBubble[] = [];

  // Runtime state
  public phase: "none" | "intro" | "escaping" = "none";
  public scenarioId: EscapeScenarioId = "atac_market";
  public trapNearbyName: string | null = null;
  public hazardWarning: string | null = null;
  public returnOceanPos = new THREE.Vector3(-92, 12, 48);
  private trapImmunityTimer = 0;
  private hazardHitCooldown = 0;
  private nextScenarioCycle = 0;

  constructor(scene: THREE.Scene) {
    this.buildOceanTraps();
    this.buildSharedTankAndArenas();
    this.arenaRoot.position.set(0, ESCAPE_ARENA_Y, 0);
    this.arenaRoot.visible = false;
    scene.add(this.trapsRoot, this.arenaRoot);
  }

  private buildOceanTraps(): void {
    const trapConfigs: {
      id: string;
      kind: "net" | "aquarium";
      name: string;
      x: number;
      z: number;
    }[] = [
      {
        id: "trap_lagoon_net",
        kind: "net",
        name: "Рыбацкая сеть-ловушка",
        x: -66,
        z: 24,
      },
      {
        id: "trap_village_aq",
        kind: "aquarium",
        name: "Стеклянный аквариум-ловушка",
        x: 68,
        z: 96,
      },
      {
        id: "trap_kelp_net",
        kind: "net",
        name: "Браконьерская клетка-сеть",
        x: -185,
        z: -72,
      },
      {
        id: "trap_sub_aq",
        kind: "aquarium",
        name: "Аквариум-ловушка с приманкой",
        x: 215,
        z: 168,
      },
    ];

    const ropeNetTex = getRopeNetTexture();
    const woodTex = getWoodPlankTextures();
    const gravelTex = getAquariumGravelTextures("petshop");

    const netMeshMat = new THREE.MeshStandardMaterial({
      map: ropeNetTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.85,
    });
    const woodRibMat = new THREE.MeshStandardMaterial({
      color: 0xb48a5a,
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.25,
      roughness: 0.72,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.36,
      metalness: 0.78,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.2,
      roughness: 0.24,
      metalness: 0.85,
    });
    const corkMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.65,
    });
    const stoneWeightMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.9,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbaf3fc,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    });
    const gravelPadMat = new THREE.MeshStandardMaterial({
      map: gravelTex.map,
      bumpMap: gravelTex.bumpMap,
      bumpScale: 0.18,
      roughness: 0.75,
    });
    const decoyMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.85,
      metalness: 0.75,
      roughness: 0.1,
    });
    const dangerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0xd6c08d,
      roughness: 0.9,
    });

    trapConfigs.forEach((cfg, idx) => {
      const gy = getTerrainHeight(cfg.x, cfg.z);
      const y = gy + 3.8;
      const grp = new THREE.Group();
      grp.position.set(cfg.x, y, cfg.z);

      let buoyBeacon: THREE.Mesh | undefined;

      if (cfg.kind === "net") {
        // Woven bamboo & iron-hooped fishing creel trap with tapered funnel entrance
        const netBody = new THREE.Mesh(
          new THREE.CylinderGeometry(3.45, 3.85, 5.4, 18, 1, true),
          netMeshMat
        );
        const topCap = new THREE.Mesh(new THREE.CircleGeometry(3.45, 18), netMeshMat);
        topCap.rotation.x = -Math.PI / 2;
        topCap.position.y = 2.7;

        const botBase = new THREE.Mesh(
          new THREE.CylinderGeometry(3.85, 4.0, 0.35, 18),
          woodRibMat
        );
        botBase.position.y = -2.75;
        grp.add(netBody, topCap, botBase);

        // 3 Iron hoops + 6 vertical weathered wooden creel ribs
        for (const hy of [-2.6, 0, 2.6]) {
          const hoop = new THREE.Mesh(
            new THREE.TorusGeometry(3.62 - hy * 0.06, 0.16, 8, 24),
            ironMat
          );
          hoop.rotation.x = Math.PI / 2;
          hoop.position.y = hy;
          grp.add(hoop);
        }
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2;
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.55, 7), woodRibMat);
          rib.position.set(Math.cos(ang) * 3.65, 0, Math.sin(ang) * 3.65);
          grp.add(rib);
        }

        // 8 Orange-tan cork floats along the upper rim + 4 seabed stone weights
        for (let f = 0; f < 8; f++) {
          const ang = (f / 8) * Math.PI * 2;
          const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.65, 8), corkMat);
          cork.rotation.z = Math.PI / 2;
          cork.rotation.y = -ang;
          cork.position.set(Math.cos(ang) * 3.55, 2.82, Math.sin(ang) * 3.55);
          grp.add(cork);
        }
        for (let w = 0; w < 4; w++) {
          const ang = (w / 4) * Math.PI * 2 + 0.4;
          const weight = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), stoneWeightMat);
          weight.scale.set(1.2, 0.75, 1.0);
          weight.position.set(Math.cos(ang) * 4.05, -2.8, Math.sin(ang) * 4.05);
          grp.add(weight);
        }

        // Inward tapered funnel entrance cone on front side
        const funnel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 2.05, 2.3, 14, 1, true),
          netMeshMat
        );
        funnel.rotation.x = Math.PI / 2;
        funnel.position.set(0, 0, 2.55);
        const funnelRim = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.12, 8, 18), brassMat);
        funnelRim.position.set(0, 0, 3.65);
        grp.add(funnel, funnelRim);

        // Hanging central mini brass bait-cage around the pearl decoy
        const baitCageRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 6, 16), brassMat);
        const baitCageRing2 = baitCageRing1.clone();
        baitCageRing2.rotation.y = Math.PI / 2;
        grp.add(baitCageRing1, baitCageRing2);
      } else {
        // Riveted Brass-Framed Glass Trap Aquarium with hinged slanted trapdoor & pebble pad!
        const w = 6.6;
        const h = 5.4;
        const d = 6.6;
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
        grp.add(box);

        // Gravel base pad inside trap aquarium
        const basePad = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.55, d - 0.3), gravelPadMat);
        basePad.position.y = -h * 0.5 + 0.3;
        grp.add(basePad);

        // 12 Solid brass edge beams + 8 corner bolts (NO wireframe!)
        const beamHGeo = new THREE.BoxGeometry(0.28, h + 0.28, 0.28);
        const beamXGeo = new THREE.BoxGeometry(w + 0.28, 0.26, 0.26);
        const beamZGeo = new THREE.BoxGeometry(0.26, 0.26, d + 0.28);
        const boltGeo = new THREE.SphereGeometry(0.24, 8, 8);

        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const vBeam = new THREE.Mesh(beamHGeo, brassMat);
            vBeam.position.set(sx * w * 0.5, 0, sz * d * 0.5);
            grp.add(vBeam);
            for (const sy of [-1, 1]) {
              const bolt = new THREE.Mesh(boltGeo, ironMat);
              bolt.position.set(sx * w * 0.5, sy * h * 0.5, sz * d * 0.5);
              grp.add(bolt);
            }
          }
        }
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const xBeam = new THREE.Mesh(beamXGeo, brassMat);
            xBeam.position.set(0, sy * h * 0.5, sz * d * 0.5);
            grp.add(xBeam);
          }
          for (const sx of [-1, 1]) {
            const zBeam = new THREE.Mesh(beamZGeo, brassMat);
            zBeam.position.set(sx * w * 0.5, sy * h * 0.5, 0);
            grp.add(zBeam);
          }
        }

        // Propped-open hinged glass trapdoor lid on top + glowing amber warning beacon
        const lidGroup = new THREE.Group();
        lidGroup.position.set(0, h * 0.5 + 0.1, -d * 0.5);
        lidGroup.rotation.x = -0.45;
        const lidGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.14, d - 0.3), glassMat);
        lidGlass.position.set(0, 0, d * 0.5);
        const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.26), brassMat);
        lidTrim.position.set(0, 0, d - 0.1);
        lidGroup.add(lidGlass, lidTrim);
        grp.add(lidGroup);

        const beaconDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 8),
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0xf43f5e,
            emissiveIntensity: 1.6,
          })
        );
        beaconDome.position.set(w * 0.38, h * 0.5 + 0.35, d * 0.38);
        grp.add(beaconDome);

        // Mini airstone & 3 static bubble pearls inside
        const airstone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.28, 8), ironMat);
        airstone.position.set(-1.6, -h * 0.5 + 0.65, -1.5);
        grp.add(airstone);
        for (let b = 0; b < 3; b++) {
          const bub = new THREE.Mesh(
            new THREE.SphereGeometry(0.18 + b * 0.04, 8, 8),
            glassMat
          );
          bub.position.set(-1.6, -h * 0.5 + 1.3 + b * 1.15, -1.5);
          grp.add(bub);
        }
      }

      // Irresistible glittering golden decoy pearl inside the trap!
      const decoy = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 1), decoyMat);
      grp.add(decoy);

      // Pulsing red danger halo at seabed
      const warnHalo = new THREE.Mesh(new THREE.RingGeometry(4.1, 4.75, 28), dangerRingMat);
      warnHalo.rotation.x = -Math.PI / 2;
      warnHalo.position.y = -2.85;
      grp.add(warnHalo);

      // Mooring rope + striped red & white nautical surface buoy with blinking lamp!
      const ropeH = Math.max(8, WATER_SURFACE_Y - y);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, ropeH, 6), ropeMat);
      rope.position.y = ropeH * 0.5 + 2.7;
      const buoyBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 1.05, 1.6, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
      );
      buoyBody.position.y = ropeH + 2.7;
      const buoyStripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.96, 0.5, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      buoyStripe.position.y = ropeH + 2.65;
      buoyBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.8,
        })
      );
      buoyBeacon.position.y = ropeH + 3.75;
      grp.add(rope, buoyBody, buoyStripe, buoyBeacon);

      this.trapsRoot.add(grp);
      this.traps.push({
        id: cfg.id,
        kind: cfg.kind,
        name: cfg.name,
        group: grp,
        decoy,
        buoyBeacon,
        pos: new THREE.Vector3(cfg.x, y, cfg.z),
        phase: idx * 1.6,
      });
    });
  }

  private buildSharedTankAndArenas(): void {
    // Shared glass tank bounds: X in [-18, 18], Y in [-10, 11], Z in [-12, 12]
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0.14,
      roughness: 0.05,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const tankBox = new THREE.Mesh(new THREE.BoxGeometry(36.4, 21.6, 24.4), glassMat);
    tankBox.position.set(0, 0.5, 0);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.32,
      metalness: 0.72,
    });
    // 4 vertical corner aquarium struts + 4 top & 4 bottom metallic perimeter rails
    for (const sx of [-18.2, 18.2]) {
      for (const sz of [-12.2, 12.2]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.65, 22.2, 0.65), frameMat);
        strut.position.set(sx, 0.5, sz);
        this.arenaRoot.add(strut);
      }
    }
    for (const sy of [-10.3, 11.3]) {
      for (const sz of [-12.2, 12.2]) {
        const railX = new THREE.Mesh(new THREE.BoxGeometry(37.0, 0.7, 0.7), frameMat);
        railX.position.set(0, sy, sz);
        this.arenaRoot.add(railX);
      }
      for (const sx of [-18.2, 18.2]) {
        const railZ = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 25.0), frameMat);
        railZ.position.set(sx, sy, 0);
        this.arenaRoot.add(railZ);
      }
    }
    this.arenaRoot.add(tankBox);

    this.buildAtacMarketArena();
    this.buildPetShopArena();
    this.buildHumanHomeArena();

    this.atacGroup.visible = false;
    this.petShopGroup.visible = false;
    this.humanHomeGroup.visible = false;
    this.arenaRoot.add(this.atacGroup, this.petShopGroup, this.humanHomeGroup);
  }

  private addBubbleColumn(
    scenarioId: EscapeScenarioId,
    parent: THREE.Group,
    x: number,
    baseY: number,
    z: number,
    count: number,
    height = 17
  ): void {
    const bubMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.68,
      roughness: 0.05,
      metalness: 0.1,
    });
    for (let i = 0; i < count; i++) {
      const r = 0.14 + (i % 4) * 0.07;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), bubMat);
      m.position.set(x, baseY, z);
      parent.add(m);
      this.tankBubbles.push({
        mesh: m,
        parentKind: scenarioId,
        baseX: x,
        baseY,
        baseZ: z,
        height,
        speed: 2.8 + (i % 3) * 0.9,
        phase: (i / count) * height + i * 0.6,
      });
    }
  }

  private addAquariumPlant(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    colorHex: number,
    bladeCount = 5,
    height = 5.5,
    phase = 0
  ): void {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    const leafMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.12,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const baseStone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    baseStone.scale.set(1.2, 0.55, 1.2);
    cluster.add(baseStone);

    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2;
      const h = height * (0.75 + (i % 3) * 0.18);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.38, h, 5), leafMat);
      blade.scale.set(1.0, 1.0, 0.25);
      blade.position.set(Math.cos(a) * 0.35, h * 0.5, Math.sin(a) * 0.35);
      blade.rotation.z = -Math.cos(a) * 0.22;
      blade.rotation.x = Math.sin(a) * 0.22;
      cluster.add(blade);
    }

    parent.add(cluster);
    this.swayPlants.push({ mesh: cluster, phase });
  }

  private createEscapeExitPipe(
    scenarioId: EscapeScenarioId,
    parent: THREE.Group,
    localPos: THREE.Vector3,
    labelColor: number
  ): void {
    const grp = new THREE.Group();
    grp.position.copy(localPos);

    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.25,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.2,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: labelColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.4, 20, 1, true), pipeMat);
    tube.rotation.x = Math.PI / 2;
    const flange = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.32, 10, 24), rimMat);
    flange.position.z = 2.0;
    const portal = new THREE.Mesh(new THREE.CircleGeometry(2.35, 22), ringMat);
    portal.position.z = 1.95;
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(2.9, 0.22, 10, 26),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    glow.position.z = 2.1;

    grp.add(tube, flange, portal, glow);
    grp.visible = false;
    parent.add(grp);

    this.exitPortals.set(scenarioId, {
      group: grp,
      worldPos: new THREE.Vector3(localPos.x, ESCAPE_ARENA_Y + localPos.y, localPos.z),
    });
  }

  private addEscapeTarget(
    scenarioId: EscapeScenarioId,
    parent: THREE.Group,
    localPos: THREE.Vector3,
    colorHex: number,
    label: string,
    phase: number,
    style: "latch" | "pet_sabotage" | "siphon_clamp" = "latch"
  ): void {
    const grp = new THREE.Group();
    grp.position.copy(localPos);

    const accentMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.45,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.22,
    });
    const dangerMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });

    if (style === "latch") {
      // Industrial yellow clamp housing + red release lever + steel hinge pin
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 1.15), accentMat);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.1, 10), metalMat);
      pin.rotation.z = Math.PI / 2;
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.8, 0.42), dangerMat);
      lever.position.set(0, 0.7, 0.65);
      lever.rotation.x = 0.45;
      grp.add(housing, pin, lever);
    } else if (style === "pet_sabotage") {
      // Brass-and-emerald 4-spoke valve wheel / sabotage switch
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 12), metalMat);
      hub.rotation.x = Math.PI / 2;
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.22, 8, 20), accentMat);
      const spoke1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8), accentMat);
      const spoke2 = spoke1.clone();
      spoke2.rotation.z = Math.PI / 2;
      grp.add(hub, wheel, spoke1, spoke2);
    } else {
      // Chrome & cyan hose clamp collar with red wing-nut knob
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.28, 10, 20), metalMat);
      const lockBlock = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), accentMat);
      lockBlock.position.set(1.1, 0, 0);
      const wingNut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 0.35), dangerMat);
      wingNut.position.set(1.65, 0, 0);
      grp.add(collar, lockBlock, wingNut);
    }

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.11, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 })
    );
    grp.add(halo);
    parent.add(grp);

    this.targets.push({
      scenarioId,
      mesh: grp,
      worldPos: new THREE.Vector3(localPos.x, ESCAPE_ARENA_Y + localPos.y, localPos.z),
      label,
      done: false,
      phase,
    });
  }

  // =========================================================================
  // ARENA 1: СУПЕРМАРКЕТ «АТАК» — РЫБНЫЙ ОТДЕЛ!
  // =========================================================================
  private buildAtacMarketArena(): void {
    const g = this.atacGroup;

    // Bright fluorescent supermarket ceiling lights
    const l1 = new THREE.PointLight(0xecfccb, 4.6, 115, 1.0);
    l1.position.set(0, 18, 0);
    const l2 = new THREE.PointLight(0xfef08a, 3.2, 100, 1.1);
    l2.position.set(0, 5, -20);
    g.add(l1, l2);

    // Textured river-pebble grocery tank floor + scattered 3D smooth river stones
    const atacGravel = getAquariumGravelTextures("atac");
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({
        map: atacGravel.map,
        bumpMap: atacGravel.bumpMap,
        bumpScale: 0.25,
        roughness: 0.72,
      })
    );
    floor.position.y = -10.5;
    g.add(floor);

    const riverStoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
    for (let i = 0; i < 14; i++) {
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.3, 1), riverStoneMat);
      stone.scale.set(1.3, 0.55, 1.1);
      stone.position.set(-14 + ((i * 5.7) % 28), -9.75, -8 + ((i * 3.9) % 16));
      stone.rotation.y = i * 0.9;
      g.add(stone);
    }

    // Illustrated panoramic Russian supermarket backdrop behind the glass!
    const backdropTex = getAtacSupermarketBackdropTexture();
    const roomBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 59),
      new THREE.MeshBasicMaterial({ map: backdropTex })
    );
    roomBackdrop.position.set(0, 8, -32);
    g.add(roomBackdrop);

    // Glowing overhead supermarket fluorescent tube fixtures
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 });
    for (const lx of [-10, 0, 10]) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.45, 1.6), housingMat);
      hood.position.set(lx, 14.3, -4);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 7.0, 8), tubeMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(lx, 14.0, -4);
      g.add(hood, tube);
    }

    // Hanging "АТАК • ЖИВАЯ РЫБА — АКЦИЯ 299 ₽" ceiling sign with chrome chains
    const atacTex = makeCanvasSign(
      "#15803d",
      "#facc15",
      "АТАК • ЖИВАЯ РЫБА",
      "АКЦИЯ! СВЕЖИЙ УЛОВ — 299 ₽",
      "#ffffff"
    );
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 10.5),
      new THREE.MeshBasicMaterial({ map: atacTex })
    );
    signBoard.position.set(0, 15.5, -23.5);
    g.add(signBoard);
    for (const cx of [-11, 11]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 14, 6), housingMat);
      chain.position.set(cx, 26, -23.5);
      g.add(chain);
    }

    // Open Metal Supermarket Shelving Racks (4 posts + 4 tiers + jars, bottles & yellow sale tags)
    const rackSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.35 });
    const shelfBoardMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    const prodCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf97316, 0xa855f7];
    const tagMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const sx of [-27, 27]) {
      const rackGrp = new THREE.Group();
      rackGrp.position.set(sx, 0, -14);
      for (const px of [-3.2, 3.2]) {
        for (const pz of [-6.5, 6.5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 22, 0.45), rackSteelMat);
          post.position.set(px, 0, pz);
          rackGrp.add(post);
        }
      }
      for (let tier = 0; tier < 4; tier++) {
        const ty = -8 + tier * 5.2;
        const board = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.38, 13.6), shelfBoardMat);
        board.position.set(0, ty, 0);
        rackGrp.add(board);

        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.75, 2.2), tagMat);
        tag.position.set(sx < 0 ? 3.45 : -3.45, ty - 0.1, 1.5);
        rackGrp.add(tag);

        for (let b = 0; b < 5; b++) {
          const isJar = (b + tier) % 2 === 0;
          const pMat = new THREE.MeshStandardMaterial({
            color: prodCols[(b + tier * 2) % prodCols.length],
            roughness: 0.32,
          });
          const item = new THREE.Mesh(
            isJar
              ? new THREE.CylinderGeometry(0.75, 0.75, 2.4, 10)
              : new THREE.BoxGeometry(1.7, 2.7, 1.5),
            pMat
          );
          item.position.set((b % 2 === 0 ? -1.1 : 1.1), ty + 1.45, -5.0 + b * 2.5);
          rackGrp.add(item);
        }
      }
      g.add(rackGrp);
    }

    // 3D Metal Supermarket Shopping Cart on left floor outside tank
    const cart = new THREE.Group();
    const cartMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const cartRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const basketBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.3, 6.8), cartMetal);
    const basketRimF = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.3, 0.3), cartRed);
    basketRimF.position.set(0, 3.0, 3.3);
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.8, 8), cartRed);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 3.6, -3.5);
    cart.add(basketBase, basketRimF, handleBar);
    for (const cx of [-2.2, 2.2]) {
      for (const cz of [-3.2, 3.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), cartMetal);
        leg.position.set(cx, 1.5, cz);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), rackSteelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(cx, -1.6, cz);
        const sideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.6, 8), cartMetal);
        sideRail.rotation.x = Math.PI / 2;
        sideRail.position.set(cx, 1.5 + (cz > 0 ? 1.4 : 0), 0);
        cart.add(leg, wheel, sideRail);
      }
    }
    cart.position.set(-16.5, -8.5, -18.5);
    cart.rotation.y = 0.48;
    g.add(cart);

    // Stainless-steel industrial filter box inside the left corner with dial gauge, louvers & bubble stream
    const filterGrp = new THREE.Group();
    filterGrp.position.set(-15, -2, -9.2);
    const steelBody = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 15.6, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 })
    );
    filterGrp.add(steelBody);
    for (let lv = 0; lv < 5; lv++) {
      const louver = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.38, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      louver.position.set(0, -5.5 + lv * 1.3, 2.15);
      filterGrp.add(louver);
    }
    const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.35, 16), housingMat);
    dialRim.rotation.x = Math.PI / 2;
    dialRim.position.set(0, 4.5, 2.15);
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    dialFace.position.set(0, 4.5, 2.35);
    const statusLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    statusLed.position.set(1.3, 6.4, 2.2);
    const outPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.2, 10), housingMat);
    outPipe.rotation.z = Math.PI / 2;
    outPipe.position.set(2.8, 6.8, 0);
    filterGrp.add(dialRim, dialFace, statusLed, outPipe);
    g.add(filterGrp);
    this.addBubbleColumn("atac_market", g, -11.8, -9.2, -9.0, 9, 18);

    // Upgraded 3D Supermarket "АТАК" Clerk with arms, badge, nose & gleaming eyes!
    const clerk = this.atacClerkGroup;
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.58 });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 11, 14), shirtMat);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.5, 1.4), apronMat);
    apron.position.set(0, -0.5, 2.4);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.25), tagMat);
    badge.position.set(-1.3, 2.4, 3.2);
    const head = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 14), skinMat);
    head.position.y = 7.8;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), skinMat);
    nose.scale.set(0.85, 0.95, 1.15);
    nose.position.set(0, 7.6, 2.85);
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.98, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      apronMat
    );
    capDome.position.y = 8.4;
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 3.0), shirtMat);
    capVisor.position.set(0, 8.6, 2.5);
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.6), hairMat);
    mustache.position.set(0, 6.8, 2.7);
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      sclera.position.set(side * 1.0, 8.0, 2.5);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      pupil.position.set(side * 1.0, 8.0, 2.92);
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(side * 1.0 + 0.12, 8.15, 3.12);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.35), hairMat);
      brow.position.set(side * 1.0, 8.7, 2.65);
      brow.rotation.z = side * -0.14;

      // Arms + Sleeves + Hands
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 3.2, 10), shirtMat);
      sleeve.position.set(side * 3.8, 2.6, 0.2);
      sleeve.rotation.z = side * -0.35;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 4.4, 10), skinMat);
      forearm.position.set(side * 4.5, -0.4, 1.1);
      forearm.rotation.x = -0.45;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), skinMat);
      hand.position.set(side * 4.5, -2.3, 2.2);
      clerk.add(sclera, pupil, glint, brow, sleeve, forearm, hand);
    }
    clerk.add(torso, apron, badge, head, nose, capDome, capVisor, mustache);
    clerk.position.set(11.5, -2.5, -19.5);
    clerk.rotation.y = -0.25;
    g.add(clerk);

    // 3 Live Swimming Companion Market Fish inside АТАК tank!
    for (let i = 0; i < 3; i++) {
      const sp = NPC_SPECIES[(i * 2 + 1) % NPC_SPECIES.length];
      const rig = createFishRig(sp, { scale: 0.72 });
      g.add(rig.root);
      this.atacTankFish.push({
        rig,
        phase: i * 2.1,
        radius: 6.5 + i * 2.2,
        y: -4.5 + i * 3.2,
      });
    }

    // 3 Yellow Industrial Filter/Lid Latches to break!
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(-12, 3, -7), 0xfacc15, "Защёлка фильтра #1", 0, "latch");
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(0, 7.5, -8.5), 0xfacc15, "Крышка аквариума #2", 2, "latch");
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(12.5, 2.5, -6), 0xfacc15, "Защёлка слива #3", 4, "latch");

    // Upper Drain Escape Pipe (opens when all 3 latches break!)
    this.createEscapeExitPipe("atac_market", g, new THREE.Vector3(0, 7.8, -10.5), 0x22d3ee);

    // Upgraded Woven-Mesh Green Seller's Scoop Net dipping from above (NO wireframe!)
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 22, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 })
    );
    pole.position.y = 11;
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 4.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 })
    );
    grip.position.y = 19;
    const netRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.22, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 })
    );
    netRing.rotation.x = Math.PI / 2;
    const netBag = new THREE.Mesh(
      new THREE.ConeGeometry(3.15, 4.6, 18, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x86efac,
        map: getRopeNetTexture(),
        transparent: true,
        alphaTest: 0.14,
        side: THREE.DoubleSide,
        roughness: 0.85,
      })
    );
    netBag.rotation.x = Math.PI;
    netBag.position.y = -2.25;
    this.sellerNetGroup.add(pole, grip, netRing, netBag);
    this.sellerNetGroup.position.set(0, 18, 0);
    g.add(this.sellerNetGroup);

    this.sellerNetWarnRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.4, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    this.sellerNetWarnRing.rotation.x = -Math.PI / 2;
    this.sellerNetWarnRing.position.y = -9.6;
    this.sellerNetWarnRing.visible = false;
    g.add(this.sellerNetWarnRing);
  }

  // =========================================================================
  // ARENA 2: ЗООМАГАЗИН «МОКРЫЙ НОС»!
  // =========================================================================
  private buildPetShopArena(): void {
    const g = this.petShopGroup;

    const l1 = new THREE.PointLight(0xf9a8d4, 4.2, 110, 1.0);
    l1.position.set(0, 16, 2);
    const l2 = new THREE.PointLight(0x38bdf8, 3.6, 95, 1.1);
    l2.position.set(-16, 4, -14);
    g.add(l1, l2);

    // Textured Pastel Rainbow Aquarium Gravel floor + oversized glossy marbles!
    const petGravel = getAquariumGravelTextures("petshop");
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({
        map: petGravel.map,
        bumpMap: petGravel.bumpMap,
        bumpScale: 0.25,
        roughness: 0.58,
      })
    );
    floor.position.y = -10.5;
    g.add(floor);

    const marbleCols = [0x22d3ee, 0xf472b6, 0xfacc15, 0xa855f7, 0x34d399];
    for (let m = 0; m < 16; m++) {
      const mb = new THREE.Mesh(
        new THREE.SphereGeometry(0.45 + (m % 3) * 0.14, 12, 10),
        new THREE.MeshPhysicalMaterial({
          color: marbleCols[m % marbleCols.length],
          roughness: 0.08,
          clearcoat: 1.0,
        })
      );
      mb.position.set(-15 + ((m * 6.3) % 30), -9.65, -9 + ((m * 4.7) % 18));
      g.add(mb);
    }

    // Pixar 3D Pet Shop Panoramic Backdrop + Suspended Sign!
    const petBackdrop = getBackdropTexture("/art/petshop-backdrop.jpg");
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 62),
      new THREE.MeshBasicMaterial({ map: petBackdrop })
    );
    wall.position.set(0, 8, -32);
    g.add(wall);

    const petTex = makeCanvasSign(
      "#7e22ce",
      "#f472b6",
      "ЗООМАГАЗИН «МОКРЫЙ НОС»",
      "РЫБКИ • ПОПУГАИ • КОРМ ДЛЯ КОТОВ",
      "#fef08a"
    );
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 10.5),
      new THREE.MeshBasicMaterial({ map: petTex })
    );
    sign.position.set(0, 16, -23);
    g.add(sign);

    // Neighboring Glowing Mini Display Aquariums outside the left & right glass!
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 });
    for (const sx of [-26, 26]) {
      const mini = new THREE.Group();
      mini.position.set(sx, -1, -16);
      const waterBox = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 6.4, 7.6),
        new THREE.MeshPhysicalMaterial({
          color: 0x22d3ee,
          emissive: 0x0891b2,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.62,
          roughness: 0.1,
        })
      );
      const hood = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.9, 8.2), rimMat);
      hood.position.y = 3.5;
      const base = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.9, 8.2), rimMat);
      base.position.y = -3.5;
      const miniStand = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 8.5, 8.4),
        new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.7 })
      );
      miniStand.position.y = -8.2;
      mini.add(waterBox, hood, base, miniStand);
      g.add(mini);
    }

    // 3D Hanging Golden Birdcage with Sculpted Tropical Parrot outside right glass!
    const birdCage = this.parrotGroup;
    birdCage.position.set(24, 9.5, -16);
    const cageGold = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.85,
      roughness: 0.2,
    });
    const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.0, 0.7, 14), cageGold);
    cageBase.position.y = -3.4;
    const cageTop = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.14, 8, 18), cageGold);
    cageTop.rotation.x = Math.PI / 2;
    cageTop.position.y = 1.6;
    const cageDome = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.1, 6, 16), cageGold);
    cageDome.rotation.x = Math.PI / 2;
    cageDome.position.y = 3.2;
    const chainTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 6), cageGold);
    chainTop.position.y = 8.2;
    birdCage.add(cageBase, cageTop, cageDome, chainTop);
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.2, 6), cageGold);
      bar.position.set(Math.cos(ba) * 3.05, -0.8, Math.sin(ba) * 3.05);
      birdCage.add(bar);
    }
    const parrotBody = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    parrotBody.scale.set(0.85, 1.35, 0.9);
    parrotBody.position.y = -0.8;
    const parrotBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.75, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15 })
    );
    parrotBeak.rotation.x = Math.PI / 2;
    parrotBeak.position.set(0, 0.1, 0.95);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), wingMat);
      wing.scale.set(0.4, 1.25, 0.85);
      wing.position.set(s * 0.85, -0.9, -0.1);
      birdCage.add(wing);
    }
    birdCage.add(parrotBody, parrotBeak);
    g.add(birdCage);

    // Richly Detailed Pink Fairy Castle (Stone texture, arched gate, glowing windows, flags & battlements)
    const ruinsTex = getRuinsTexture();
    const castleMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.25,
      emissive: 0x9d174d,
      emissiveIntensity: 0.16,
      roughness: 0.52,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.32 });
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const flagMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
    });

    const keep = new THREE.Mesh(new THREE.BoxGeometry(7.0, 7.6, 5.8), castleMat);
    keep.position.set(0, -6.2, -3);
    const gateDark = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 1.0, 12, 1, false, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    gateDark.rotation.z = Math.PI / 2;
    gateDark.rotation.y = Math.PI / 2;
    gateDark.position.set(0, -8.3, -0.05);
    const gateRect = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 2.2, 0.8),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    gateRect.position.set(0, -9.0, -0.05);
    g.add(keep, gateDark, gateRect);

    // Battlements along castle keep
    for (let bx = -2.7; bx <= 2.7; bx += 1.35) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), castleMat);
      merlon.position.set(bx, -2.0, -0.2);
      g.add(merlon);
    }

    // 4 Corner Towers with glowing stained-glass windows, lavender spires & pennant flags!
    for (const tx of [-3.5, 3.5]) {
      for (const tz of [-5.7, -0.3]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 10.2, 12), castleMat);
        tower.position.set(tx, -4.9, tz);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.6, 12), roofMat);
        spire.position.set(tx, 1.9, tz);
        const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), cageGold);
        flagPole.position.set(tx, 4.3, tz);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.75), flagMat);
        flag.position.set(tx + 0.65, 4.75, tz);
        const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 0.3), winGlowMat);
        tWin.position.set(tx, -3.5, tz + (tz > -3 ? 1.25 : -1.25));
        g.add(tower, spire, flagPole, flag, tWin);
      }
    }

    // Bubbling Sunken Treasure Chest at (-10.5, -8.8, 3.5)
    const chest = new THREE.Group();
    chest.position.set(-10.5, -8.9, 3.5);
    chest.rotation.y = 0.45;
    const woodPlanks = getWoodPlankTextures();
    const chestWoodMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      map: woodPlanks.map,
      bumpMap: woodPlanks.bumpMap,
      bumpScale: 0.25,
      roughness: 0.65,
    });
    const chestBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 2.2), chestWoodMat);
    const chestLid = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 10, 1, false, 0, Math.PI), chestWoodMat);
    chestLid.rotation.z = Math.PI / 2;
    chestLid.rotation.x = -0.75;
    chestLid.position.set(0, 1.25, -0.85);
    const goldPile = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.85,
      })
    );
    goldPile.scale.set(1.3, 0.6, 0.9);
    goldPile.position.y = 0.85;
    chest.add(chestBase, chestLid, goldPile);
    g.add(chest);
    this.addBubbleColumn("pet_shop", g, -10.5, -8.0, 3.5, 8, 17);

    // Miniature Classic Brass-Helmet Scuba Diver Ornament at (9.5, -8.6, 2.5)
    const diver = new THREE.Group();
    diver.position.set(9.5, -8.6, 2.5);
    diver.rotation.y = -0.5;
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
    const dTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 2.2, 10), suitMat);
    const dHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), cageGold);
    dHelmet.position.y = 1.85;
    const dVisor = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 12),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd })
    );
    dVisor.position.set(0, 1.85, 0.92);
    const dLead = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.2), rimMat);
    dLead.position.y = -1.2;
    diver.add(dTorso, dHelmet, dVisor, dLead);
    g.add(diver);
    this.addBubbleColumn("pet_shop", g, 9.5, -6.2, 3.0, 7, 15);

    // 10 Swaying Neon Pet-Shop Plastic Plants
    const plantCols = [0x10b981, 0xec4899, 0x8b5cf6, 0x06b6d4, 0x22c55e];
    for (let p = 0; p < 10; p++) {
      const px = -15.5 + p * 3.45;
      const pz = p % 2 === 0 ? -9.5 : 8.8;
      this.addAquariumPlant(
        g,
        px,
        -9.9,
        pz,
        plantCols[p % plantCols.length],
        5,
        4.2 + (p % 3) * 1.4,
        p * 0.9
      );
    }

    // 3 Real High-Detail Conspirator Tank-Mate Fish using createFishRig!
    for (let i = 0; i < 3; i++) {
      const sp = NPC_SPECIES[i % NPC_SPECIES.length];
      const rig = createFishRig(sp, { scale: 0.72 });
      g.add(rig.root);
      this.petShopBuddyRigs.push(rig);
    }

    // 3 Sabotage Objectives
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(-13, -3, -5), 0x34d399, "Заткнуть фильтр-камнем", 0.5, "pet_sabotage");
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(0, 3.8, -3), 0xf472b6, "Сдвинуть башню замка", 2.2, "pet_sabotage");
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(13, 6.5, -5), 0xfacc15, "Открыть задвижку крышки", 4.1, "pet_sabotage");

    this.createEscapeExitPipe("pet_shop", g, new THREE.Vector3(0, 8.2, -10.2), 0x34d399);
  }

  // =========================================================================
  // ARENA 3: КВАРТИРА ЛЮДЕЙ — ДОМАШНИЙ АКВАРИУМ И РЫЖИЙ КОТ!
  // =========================================================================
  private buildHumanHomeArena(): void {
    const g = this.humanHomeGroup;

    const l1 = new THREE.PointLight(0xfde68a, 4.5, 110, 1.0);
    l1.position.set(0, 16, 4);
    const l2 = new THREE.PointLight(0x60a5fa, 3.2, 95, 1.1);
    l2.position.set(22, 6, -18);
    g.add(l1, l2);

    // Warm golden aquarium sand + colorful smooth river gravel floor
    const homeGravel = getAquariumGravelTextures("home");
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({
        map: homeGravel.map,
        bumpMap: homeGravel.bumpMap,
        bumpScale: 0.25,
        roughness: 0.72,
      })
    );
    floor.position.y = -10.5;
    g.add(floor);

    // AI-Generated Pixar 3D Cozy Sunlit Living Room Panoramic Backdrop outside the glass!
    const aptBackdrop = getBackdropTexture("/art/apartment-backdrop.jpg");
    const roomWall = new THREE.Mesh(
      new THREE.PlaneGeometry(122, 64),
      new THREE.MeshBasicMaterial({ map: aptBackdrop })
    );
    roomWall.position.set(0, 8, -34);
    g.add(roomWall);

    // Compact Sleek "КВАРТИРА ЛЮДЕЙ" Window Header & Living Room "РЫБЬИ НОВОСТИ TV" Monitor
    const homeBadgeTex = makeCanvasSign(
      "#0284c7",
      "#fde047",
      "КВАРТИРА ЛЮДЕЙ",
      "БЕГИ ЧЕРЕЗ СИФОН К ОКНУ!",
      "#ffffff"
    );
    const homeBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 7.5),
      new THREE.MeshBasicMaterial({ map: homeBadgeTex })
    );
    homeBadge.position.set(-16, 17.5, -24);
    g.add(homeBadge);

    const tvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(19, 11.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    tvFrame.position.set(18, 12.5, -24);
    const tvTex = makeCanvasSign(
      "#0369a1",
      "#38bdf8",
      "РЫБЬИ НОВОСТИ TV",
      "СРОЧНО: БЕГЛЕЦ ИЗ ОКЕАНА!",
      "#fef08a"
    );
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(17.4, 9.6),
      new THREE.MeshBasicMaterial({ map: tvTex })
    );
    tvScreen.position.set(18, 12.5, -23.3);
    g.add(tvFrame, tvScreen);

    // Sculpted Curved Driftwood Arch + Ceramic Amphora + 8 Lush Green Amazon Sword Plants inside tank!
    const woodTex = getWoodPlankTextures();
    const driftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, -9.8, 3.0),
      new THREE.Vector3(-5.5, -3.5, 0.5),
      new THREE.Vector3(0.5, -1.8, -1.5),
      new THREE.Vector3(6.5, -4.8, 1.5),
      new THREE.Vector3(8.5, -9.8, 3.5),
    ]);
    const driftwood = new THREE.Mesh(
      new THREE.TubeGeometry(driftCurve, 24, 0.95, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.3,
        roughness: 0.85,
      })
    );
    g.add(driftwood);

    const amphoraMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
    const amphora = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.45, 3.4, 12), amphoraMat);
    amphora.position.set(11.5, -8.8, 6.2);
    amphora.rotation.z = 1.25;
    amphora.rotation.y = 0.5;
    g.add(amphora);
    this.addBubbleColumn("human_home", g, -11.5, -9.5, -8.5, 9, 18);

    for (let p = 0; p < 8; p++) {
      const px = -14.5 + p * 4.1;
      const pz = p % 2 === 0 ? -8.8 : 8.5;
      this.addAquariumPlant(g, px, -9.9, pz, p % 2 === 0 ? 0x16a34a : 0x22c55e, 6, 5.2 + (p % 3), p * 1.1);
    }

    // Real Curved Transparent 3D Siphon Hose snaking cleanly through all 4 Siphon Clamps -> Exit Pipe!
    const siphonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15, -9.8, 7),
      new THREE.Vector3(-13, -4, 4),
      new THREE.Vector3(-11, 5.5, -5),
      new THREE.Vector3(0, 2.5, -2),
      new THREE.Vector3(11, -3, -4),
      new THREE.Vector3(13, 6, 4),
      new THREE.Vector3(14.5, 7.5, -9.8),
    ]);
    const siphonTube = new THREE.Mesh(
      new THREE.TubeGeometry(siphonCurve, 44, 0.52, 10, false),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        clearcoat: 1.0,
      })
    );
    g.add(siphonTube);

    // EXPRESSIVE SCULPTED 3D GINGER TABBY HOUSE CAT stalking right outside the back glass!!
    const gingerMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.58 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
    const catBellyMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.6 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.55 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.18,
    });

    const catHead = new THREE.Mesh(new THREE.SphereGeometry(5.2, 18, 14), gingerMat);
    catHead.scale.set(1.08, 0.94, 0.96);
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(6.4, 16, 12), gingerMat);
    catBody.scale.set(1.15, 0.95, 1.0);
    catBody.position.set(0, -8.2, -1.8);
    const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(3.8, 12, 10), catBellyMat);
    chestFluff.scale.set(0.95, 1.1, 0.65);
    chestFluff.position.set(0, -6.5, 3.2);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.55, 8, 22), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -4.3, 0.2);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), bellMat);
    bell.position.set(0, -4.7, 4.5);

    for (let s = -1; s <= 1; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.5), stripeMat);
      st.position.set(s * 1.15, 3.6, 3.8 - Math.abs(s) * 0.25);
      st.rotation.z = -s * 0.15;
      this.gingerCatGroup.add(st);
    }

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 9.5, 10), stripeMat);
    tail.position.set(5.8, -5.5, -5.0);
    tail.rotation.z = -0.55;

    const whiskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(2.15, 4.4, 5), gingerMat);
      ear.position.set(side * 3.55, 4.65, 0.2);
      ear.rotation.z = -side * 0.26;
      const inEar = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.9, 5), innerEarMat);
      inEar.position.set(side * 3.55, 4.45, 0.85);
      inEar.rotation.z = -side * 0.26;

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x4ade80 })
      );
      eye.scale.set(1.05, 1.12, 0.65);
      eye.position.set(side * 2.15, 0.95, 4.45);
      const pupil = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 1.72, 0.35),
        new THREE.MeshBasicMaterial({ color: 0x090d16 })
      );
      pupil.position.set(side * 2.15, 0.95, 5.15);
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(side * 2.15 + 0.35, 1.38, 5.28);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), catBellyMat);
      cheek.position.set(side * 1.15, -1.25, 4.65);
      for (let w = -1; w <= 1; w++) {
        const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 4.4, 5), whiskMat);
        whisk.rotation.z = Math.PI / 2 + side * (w * 0.16);
        whisk.position.set(side * 3.45, -1.2 + w * 0.48, 4.95);
        this.gingerCatGroup.add(whisk);
      }

      this.gingerCatGroup.add(ear, inEar, eye, pupil, glint, cheek);
    }
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.72, 0.85, 4),
      new THREE.MeshStandardMaterial({ color: 0xfb7185 })
    );
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.48, 5.55);

    this.gingerCatGroup.add(catHead, catBody, chestFluff, collar, bell, tail, nose);
    this.gingerCatGroup.position.set(0, 1.2, -19.5);
    g.add(this.gingerCatGroup);

    // GIANT 3D GINGER CAT PAW with 4 cute pink toe-beans & 4 curved white claws!
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.85, 18, 12), gingerMat);
    arm.position.y = 9;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(2.45, 14, 12), catBellyMat);
    paw.scale.set(1.15, 0.72, 1.18);
    const beanMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.45 });
    const mainPad = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), beanMat);
    mainPad.scale.set(1.15, 0.45, 0.95);
    mainPad.position.set(0, -1.15, 0.15);
    this.catPawGroup.add(arm, paw, mainPad);

    const clawMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    for (let t = -1.5; t <= 1.5; t += 1) {
      const tx = t * 0.95;
      const tz = 1.65 - Math.abs(t) * 0.22;
      const bean = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beanMat);
      bean.scale.set(1, 0.6, 1.1);
      bean.position.set(tx, -1.05, tz * 0.78);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.95, 6), clawMat);
      claw.rotation.x = Math.PI * 0.65;
      claw.position.set(tx, -0.55, tz + 0.35);
      this.catPawGroup.add(bean, claw);
    }

    this.catPawGroup.position.set(0, 18, 0);
    g.add(this.catPawGroup);

    this.catPawWarnRing = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.6, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    this.catPawWarnRing.rotation.x = -Math.PI / 2;
    this.catPawWarnRing.position.y = -9.6;
    this.catPawWarnRing.visible = false;
    g.add(this.catPawWarnRing);

    // 4 Cyan Siphon Hose Clamps positioned along the 3D siphon hose!
    this.addEscapeTarget("human_home", g, new THREE.Vector3(-13, -4, 4), 0x38bdf8, "Зажим сифона #1", 0, "siphon_clamp");
    this.addEscapeTarget("human_home", g, new THREE.Vector3(-11, 5.5, -5), 0x38bdf8, "Зажим сифона #2", 1.5, "siphon_clamp");
    this.addEscapeTarget("human_home", g, new THREE.Vector3(11, -3, -4), 0x38bdf8, "Зажим сифона #3", 3.0, "siphon_clamp");
    this.addEscapeTarget("human_home", g, new THREE.Vector3(13, 6, 4), 0x38bdf8, "Клапан сифона #4", 4.5, "siphon_clamp");

    this.createEscapeExitPipe("human_home", g, new THREE.Vector3(14.5, 7.5, -9.8), 0x38bdf8);
  }

  public getTrapMapData(): { x: number; z: number; kind: "net" | "aquarium" }[] {
    return this.traps.map((t) => ({ x: t.pos.x, z: t.pos.z, kind: t.kind }));
  }

  public isActive(): boolean {
    return this.phase !== "none";
  }

  public triggerCaptureIntro(
    playerPos: THREE.Vector3,
    completedSet: Set<EscapeScenarioId>,
    forcedScenario?: EscapeScenarioId
  ): void {
    this.returnOceanPos.copy(playerPos).add(new THREE.Vector3(0, 4, 14));
    if (forcedScenario) {
      this.scenarioId = forcedScenario;
    } else {
      const uncompleted = SCENARIO_ORDER.find((id) => !completedSet.has(id));
      if (uncompleted) {
        this.scenarioId = uncompleted;
      } else {
        this.scenarioId = SCENARIO_ORDER[this.nextScenarioCycle % SCENARIO_ORDER.length];
        this.nextScenarioCycle++;
      }
    }
    this.phase = "intro";
  }

  public cycleIntroScenario(): void {
    if (this.phase !== "intro") return;
    const idx = SCENARIO_ORDER.indexOf(this.scenarioId);
    this.scenarioId = SCENARIO_ORDER[(idx + 1) % SCENARIO_ORDER.length];
  }

  public startEscapeGameplay(): THREE.Vector3 {
    this.phase = "escaping";
    this.arenaRoot.visible = true;
    this.atacGroup.visible = this.scenarioId === "atac_market";
    this.petShopGroup.visible = this.scenarioId === "pet_shop";
    this.humanHomeGroup.visible = this.scenarioId === "human_home";
    this.hazardWarning = null;
    this.hazardHitCooldown = 0;

    for (const t of this.targets) {
      if (t.scenarioId === this.scenarioId) {
        t.done = false;
        t.mesh.visible = true;
      }
    }
    this.exitPortals.forEach((p, id) => {
      p.group.visible = false;
      if (id !== this.scenarioId) p.group.visible = false;
    });

    this.sellerNetState = { x: 0, z: 0, timer: 2.2, dipping: false, dipT: 0 };
    this.catPawState = { x: 0, z: 0, timer: 2.4, dipping: false, dipT: 0 };
    this.sellerNetGroup.position.set(0, 18, 0);
    this.catPawGroup.position.set(0, 18, 0);

    return new THREE.Vector3(0, ESCAPE_ARENA_Y - 2, 7);
  }

  public abortEscapeToOcean(): THREE.Vector3 {
    this.phase = "none";
    this.arenaRoot.visible = false;
    this.atacGroup.visible = false;
    this.petShopGroup.visible = false;
    this.humanHomeGroup.visible = false;
    this.trapImmunityTimer = 18;
    this.hazardWarning = null;
    return this.returnOceanPos.clone();
  }

  public clampPlayerInTank(pos: THREE.Vector3): void {
    pos.x = THREE.MathUtils.clamp(pos.x, -16.4, 16.4);
    pos.y = THREE.MathUtils.clamp(pos.y, ESCAPE_ARENA_Y - 8.6, ESCAPE_ARENA_Y + 9.4);
    pos.z = THREE.MathUtils.clamp(pos.z, -10.6, 10.6);
  }

  /** Allows breaking nearby escape target instantly with [F / click] as well as ramming into it! */
  public hitNearestTarget(playerPos: THREE.Vector3): {
    hitLabel: string | null;
    exitUnlocked: boolean;
  } {
    if (this.phase !== "escaping") return { hitLabel: null, exitUnlocked: false };
    let hitLabel: string | null = null;
    for (const t of this.targets) {
      if (t.scenarioId !== this.scenarioId || t.done) continue;
      if (t.worldPos.distanceTo(playerPos) < 11.5) {
        t.done = true;
        t.mesh.visible = false;
        hitLabel = t.label;
        break;
      }
    }
    let exitUnlocked = false;
    if (hitLabel && this.areAllTargetsDone()) {
      const portal = this.exitPortals.get(this.scenarioId);
      if (portal && !portal.group.visible) {
        portal.group.visible = true;
        exitUnlocked = true;
      }
    }
    return { hitLabel, exitUnlocked };
  }

  private areAllTargetsDone(): boolean {
    const list = this.targets.filter((t) => t.scenarioId === this.scenarioId);
    return list.length > 0 && list.every((t) => t.done);
  }

  public getHudState(completedSet: Set<EscapeScenarioId>): EscapeHudState {
    const meta = SCENARIO_META[this.scenarioId];
    const list = this.targets.filter((t) => t.scenarioId === this.scenarioId);
    const doneCount = list.filter((t) => t.done).length;
    const exitOpen = list.length > 0 && doneCount >= list.length;

    return {
      phase: this.phase,
      scenarioId: this.scenarioId,
      title: meta.title,
      locationBadge: meta.locationBadge,
      introText: meta.introText,
      objectiveText: exitOpen
        ? "ВЫХОД ОТКРЫТ! Заплывай в светящуюся трубу побега наверху!"
        : meta.objectiveHint,
      hazardWarning: this.hazardWarning,
      progress: doneCount,
      target: list.length,
      exitOpen,
      escapesCompleted: Array.from(completedSet),
      trapNearbyName: this.trapNearbyName,
    };
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inMainOcean: boolean,
    started: boolean,
    completedSet: Set<EscapeScenarioId>
  ): EscapeUpdateResult {
    const res: EscapeUpdateResult = {
      capturedByTrapName: null,
      targetCompletedLabel: null,
      exitUnlockedNow: false,
      hitByHazardToast: null,
      escapedScenario: null,
      rewardPearls: 0,
      rewardXp: 0,
      escapeToast: null,
    };

    if (this.trapImmunityTimer > 0) this.trapImmunityTimer -= dt;
    if (this.hazardHitCooldown > 0) this.hazardHitCooldown -= dt;

    // 1. Animate & check 4 Ocean Traps in Main Ocean!
    this.trapsRoot.visible = inMainOcean;
    this.trapNearbyName = null;
    if (inMainOcean && started && this.phase === "none") {
      for (const tr of this.traps) {
        tr.decoy.rotation.y = time * 2.4 + tr.phase;
        tr.decoy.position.y = Math.sin(time * 2.6 + tr.phase) * 0.45;
        if (tr.buoyBeacon) {
          const blink = 0.7 + 0.6 * Math.sin(time * 4.5 + tr.phase);
          tr.buoyBeacon.scale.setScalar(blink);
        }
        const dist = tr.pos.distanceTo(playerPos);
        if (dist < 14 && this.trapImmunityTimer <= 0) {
          this.trapNearbyName = tr.name;
        }
        if (dist < 4.2 && this.trapImmunityTimer <= 0) {
          this.triggerCaptureIntro(playerPos, completedSet);
          res.capturedByTrapName = tr.name;
          return res;
        }
      }
      return res;
    }

    if (this.phase !== "escaping") return res;

    // 2. Animate Escape Targets & Ram-Collision Pickup
    for (const t of this.targets) {
      if (t.scenarioId !== this.scenarioId || t.done) continue;
      t.mesh.rotation.y = time * 1.9 + t.phase;
      t.mesh.rotation.x = Math.sin(time * 1.8 + t.phase) * 0.2;
      const pulse = 1 + Math.sin(time * 4.2 + t.phase) * 0.08;
      t.mesh.scale.setScalar(pulse);
      if (t.worldPos.distanceTo(playerPos) < 4.4) {
        t.done = true;
        t.mesh.visible = false;
        res.targetCompletedLabel = t.label;
        if (this.areAllTargetsDone()) {
          const portal = this.exitPortals.get(this.scenarioId);
          if (portal) {
            portal.group.visible = true;
            res.exitUnlockedNow = true;
          }
        }
      }
    }

    // Animate tank bubbles & swaying aquarium plants for current arena
    for (const b of this.tankBubbles) {
      if (b.parentKind !== this.scenarioId) continue;
      const prog = ((time * b.speed + b.phase) % b.height) / b.height;
      b.mesh.position.set(
        b.baseX + Math.sin(time * 3.5 + b.phase) * 0.35,
        b.baseY + prog * b.height,
        b.baseZ + Math.cos(time * 3.1 + b.phase) * 0.35
      );
    }
    for (const pl of this.swayPlants) {
      pl.mesh.rotation.z = Math.sin(time * 1.8 + pl.phase) * 0.12;
      pl.mesh.rotation.x = Math.cos(time * 1.4 + pl.phase) * 0.08;
    }

    // 3. Animate Exit Portal & Check Freedom!
    const portal = this.exitPortals.get(this.scenarioId);
    if (portal && portal.group.visible) {
      portal.group.rotation.z = time * 1.8;
      if (portal.worldPos.distanceTo(playerPos) < 4.8) {
        const meta = SCENARIO_META[this.scenarioId];
        res.escapedScenario = this.scenarioId;
        res.rewardPearls = meta.rewardPearls;
        res.rewardXp = meta.rewardXp;
        res.escapeToast = meta.escapeToast;
        this.abortEscapeToOcean();
        return res;
      }
    }

    // 4. Scenario-specific animated 3D Hazards & Friends!
    this.hazardWarning = null;

    if (this.scenarioId === "atac_market") {
      // Gentle clerk idle sway + swimming companion market fish
      this.atacClerkGroup.rotation.y = -0.25 + Math.sin(time * 0.9) * 0.18;
      this.atacClerkGroup.position.x = 11.5 + Math.sin(time * 0.65) * 1.8;
      for (const f of this.atacTankFish) {
        const a = time * 0.72 + f.phase;
        f.rig.root.position.set(Math.cos(a) * f.radius, f.y + Math.sin(time * 1.6 + f.phase) * 1.4, Math.sin(a) * 5.2);
        f.rig.root.rotation.y = Math.atan2(-Math.sin(a) * f.radius, Math.cos(a) * 5.2);
        animateFishRig(f.rig, dt, 0.52);
      }

      const s = this.sellerNetState;
      if (!s.dipping) {
        s.timer -= dt;
        this.sellerNetGroup.position.y = THREE.MathUtils.lerp(
          this.sellerNetGroup.position.y,
          17,
          dt * 4
        );
        if (s.timer < 1.1) {
          this.hazardWarning = "ОСТОРОЖНО! Сачок продавца АТАК опускается!";
          this.sellerNetWarnRing.visible = true;
          this.sellerNetWarnRing.position.set(s.x, -9.6, s.z);
        } else {
          s.x = THREE.MathUtils.clamp(playerPos.x, -12, 12);
          s.z = THREE.MathUtils.clamp(playerPos.z, -7, 7);
          this.sellerNetWarnRing.visible = false;
        }
        if (s.timer <= 0) {
          s.dipping = true;
          s.dipT = 0;
        }
      } else {
        s.dipT += dt * 1.35;
        this.hazardWarning = "САЧОК В ВОДЕ! Отплывай в сторону!";
        const depth = Math.sin(Math.min(Math.PI, s.dipT * Math.PI));
        this.sellerNetGroup.position.set(s.x, 16 - depth * 22, s.z);
        const netWorld = new THREE.Vector3(
          s.x,
          ESCAPE_ARENA_Y + this.sellerNetGroup.position.y - 1.5,
          s.z
        );
        if (
          depth > 0.45 &&
          this.hazardHitCooldown <= 0 &&
          netWorld.distanceTo(playerPos) < 4.5
        ) {
          this.hazardHitCooldown = 2.0;
          playerPos.set(0, ESCAPE_ARENA_Y - 3, 7);
          res.hitByHazardToast = "Ой! Сачок продавца чуть не зачерпнул тебя — вырвался в центр!";
        }
        if (s.dipT >= 1.0) {
          s.dipping = false;
          s.timer = 2.8;
          this.sellerNetWarnRing.visible = false;
        }
      }
    } else if (this.scenarioId === "pet_shop") {
      this.parrotGroup.rotation.z = Math.sin(time * 1.4) * 0.08;
      this.petShopBuddyRigs.forEach((rig, i) => {
        const a = time * 0.9 + i * 2.1;
        rig.root.position.set(Math.cos(a) * 9, -2 + Math.sin(time * 2 + i) * 3, Math.sin(a) * 6);
        rig.root.rotation.y = Math.atan2(-Math.sin(a) * 9, Math.cos(a) * 6);
        animateFishRig(rig, dt, 0.65);
      });
    } else if (this.scenarioId === "human_home") {
      this.gingerCatGroup.position.x = Math.sin(time * 0.7) * 9.5;
      this.gingerCatGroup.rotation.y = Math.sin(time * 0.7) * 0.25;

      const p = this.catPawState;
      if (!p.dipping) {
        p.timer -= dt;
        this.catPawGroup.position.y = THREE.MathUtils.lerp(
          this.catPawGroup.position.y,
          17,
          dt * 4
        );
        if (p.timer < 1.15) {
          this.hazardWarning = "МЯУ! Рыжий Кот замахнулся лапой по воде!";
          this.catPawWarnRing.visible = true;
          this.catPawWarnRing.position.set(p.x, -9.6, p.z);
        } else {
          p.x = THREE.MathUtils.clamp(playerPos.x, -12, 12);
          p.z = THREE.MathUtils.clamp(playerPos.z, -7, 7);
          this.catPawWarnRing.visible = false;
        }
        if (p.timer <= 0) {
          p.dipping = true;
          p.dipT = 0;
        }
      } else {
        p.dipT += dt * 1.5;
        this.hazardWarning = "ЛАПА КОТА В АКВАРИУМЕ! Уклоняйся!";
        const depth = Math.sin(Math.min(Math.PI, p.dipT * Math.PI));
        this.catPawGroup.position.set(p.x, 16 - depth * 21, p.z);
        const pawWorld = new THREE.Vector3(
          p.x,
          ESCAPE_ARENA_Y + this.catPawGroup.position.y,
          p.z
        );
        if (
          depth > 0.4 &&
          this.hazardHitCooldown <= 0 &&
          pawWorld.distanceTo(playerPos) < 4.8
        ) {
          this.hazardHitCooldown = 2.0;
          playerPos.set(0, ESCAPE_ARENA_Y - 5, 7);
          res.hitByHazardToast = "Шлёп! Лапа рыжего Кота отбросила тебя ко дну аквариума!";
        }
        if (p.dipT >= 1.0) {
          p.dipping = false;
          p.timer = 2.6;
          this.catPawWarnRing.visible = false;
        }
      }
    }

    return res;
  }
}
