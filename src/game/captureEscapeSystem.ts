import * as THREE from "three";
import { EscapeHudState, EscapeScenarioId } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y } from "./worldBuilder";

export const ESCAPE_ARENA_Y = -640;

interface OceanTrap {
  id: string;
  kind: "net" | "aquarium";
  name: string;
  group: THREE.Group;
  decoy: THREE.Mesh;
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
  ctx.font = "900 52px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = borderHex;
  ctx.font = "800 30px sans-serif";
  ctx.fillText(subtitle, 256, 138);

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

  private gingerCatGroup = new THREE.Group();
  private catPawGroup = new THREE.Group();
  private catPawWarnRing!: THREE.Mesh;
  private catPawState = { x: 0, z: 0, timer: 2.6, dipping: false, dipT: 0 };

  private petShopBuddies: THREE.Group[] = [];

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

    const cageMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.45,
      metalness: 0.6,
      wireframe: true,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.72,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.1,
    });
    const decoyMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      metalness: 0.7,
      roughness: 0.12,
    });
    const dangerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    trapConfigs.forEach((cfg, idx) => {
      const gy = getTerrainHeight(cfg.x, cfg.z);
      const y = gy + 3.6;
      const grp = new THREE.Group();
      grp.position.set(cfg.x, y, cfg.z);

      if (cfg.kind === "net") {
        // Woven fishing net cage + wooden beams + buoy rope
        const netBody = new THREE.Mesh(
          new THREE.CylinderGeometry(3.4, 3.8, 5.2, 12, 5, false),
          cageMat
        );
        const topRing = new THREE.Mesh(
          new THREE.TorusGeometry(3.5, 0.2, 8, 18),
          frameMat
        );
        topRing.rotation.x = Math.PI / 2;
        topRing.position.y = 2.6;
        const botRing = topRing.clone();
        botRing.position.y = -2.6;
        grp.add(netBody, topRing, botRing);
      } else {
        // Glass trap aquarium box with glowing metal trim & open trap funnel!
        const box = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 6.4), glassMat);
        const wire = new THREE.Mesh(
          new THREE.BoxGeometry(6.48, 5.28, 6.48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
        );
        grp.add(box, wire);
      }

      // Irresistible glittering golden decoy pearl inside the trap!
      const decoy = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), decoyMat);
      grp.add(decoy);

      // Pulsing red danger halo at base + rope leading up to orange buoy
      const warnHalo = new THREE.Mesh(
        new THREE.RingGeometry(3.8, 4.4, 24),
        dangerRingMat
      );
      warnHalo.rotation.x = -Math.PI / 2;
      warnHalo.position.y = -2.7;
      grp.add(warnHalo);

      const ropeH = Math.max(8, WATER_SURFACE_Y - y);
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, ropeH, 5),
        ropeMat
      );
      rope.position.y = ropeH * 0.5 + 2.5;
      const buoy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 10, 8),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xbe123c,
          emissiveIntensity: 0.65,
        })
      );
      buoy.position.y = ropeH + 2.5;
      grp.add(rope, buoy);

      this.trapsRoot.add(grp);
      this.traps.push({
        id: cfg.id,
        kind: cfg.kind,
        name: cfg.name,
        group: grp,
        decoy,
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
      opacity: 0.16,
      roughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const tankBox = new THREE.Mesh(new THREE.BoxGeometry(36.4, 21.6, 24.4), glassMat);
    tankBox.position.set(0, 0.5, 0);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.5,
    });
    // 4 vertical corner aquarium silicone/metal struts
    for (const sx of [-18.2, 18.2]) {
      for (const sz of [-12.2, 12.2]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 22, 0.55), frameMat);
        strut.position.set(sx, 0.5, sz);
        this.arenaRoot.add(strut);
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
      metalness: 0.72,
      roughness: 0.28,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: labelColor,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.2, 16, 1, true), pipeMat);
    tube.rotation.x = Math.PI / 2;
    const portal = new THREE.Mesh(new THREE.CircleGeometry(2.35, 20), ringMat);
    portal.position.z = 1.9;
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.25, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    glow.position.z = 2.0;

    grp.add(tube, portal, glow);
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
    phase: number
  ): void {
    const grp = new THREE.Group();
    grp.position.copy(localPos);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.45, 0),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.14, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    grp.add(core, halo);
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

    // Bright fluorescent supermarket ceiling lights!
    const l1 = new THREE.PointLight(0xecfccb, 4.5, 110, 1.0);
    l1.position.set(0, 18, 0);
    const l2 = new THREE.PointLight(0xfef08a, 3.2, 95, 1.1);
    l2.position.set(0, 4, -22);
    g.add(l1, l2);

    // Tank gravel floor (sterile white-grey grocery pebbles)
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    floor.position.y = -10.5;
    g.add(floor);

    // Supermarket exterior tiled floor & back wall visible right outside the glass!
    const roomWall = new THREE.Mesh(
      new THREE.BoxGeometry(105, 58, 2),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 })
    );
    roomWall.position.set(0, 8, -32);
    g.add(roomWall);

    // Iconic giant green/red "АТАК • ЖИВАЯ РЫБА" banner sign!
    const atacTex = makeCanvasSign(
      "#15803d",
      "#facc15",
      "АТАК • ЖИВАЯ РЫБА",
      "АКЦИЯ! СВЕЖИЙ УЛОВ — 299 ₽",
      "#ffffff"
    );
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 12),
      new THREE.MeshBasicMaterial({ map: atacTex })
    );
    signBoard.position.set(0, 14, -24);
    g.add(signBoard);

    // Supermarket grocery shelves with colorful boxes & yellow promo tags outside glass
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    const boxCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf97316];
    for (const sx of [-28, 28]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 16), shelfMat);
      rack.position.set(sx, 1, -10);
      g.add(rack);
      for (let b = 0; b < 6; b++) {
        const prod = new THREE.Mesh(
          new THREE.BoxGeometry(3, 2.5, 3),
          new THREE.MeshStandardMaterial({ color: boxCols[b % boxCols.length] })
        );
        prod.position.set(sx + (sx < 0 ? 3.2 : -3.2), -5 + (b % 3) * 6, -15 + Math.floor(b / 3) * 8);
        g.add(prod);
      }
    }

    // Green humming industrial filter box inside the left corner
    const filterBox = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 16, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    filterBox.position.set(-15, -2, -9.2);
    g.add(filterBox);

    // 3D Supermarket "АТАК" Clerk in green apron & yellow-trimmed cap standing outside the glass!
    const clerk = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.6 });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 11, 12), shirtMat);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.5, 1.4), apronMat);
    apron.position.set(0, -0.5, 2.4);
    const head = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 12), skinMat);
    head.position.y = 7.8;
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      apronMat
    );
    capDome.position.y = 8.4;
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 3.0), shirtMat);
    capVisor.position.set(0, 8.6, 2.5);
    const mustache = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.55, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x451a03 })
    );
    mustache.position.set(0, 6.8, 2.65);
    for (const side of [-1, 1]) {
      const cEye = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      cEye.position.set(side * 1.0, 7.9, 2.55);
      clerk.add(cEye);
    }
    clerk.add(torso, apron, head, capDome, capVisor, mustache);
    clerk.position.set(11.5, -2.5, -19.5);
    clerk.rotation.y = -0.25;
    g.add(clerk);

    // 3 Yellow Plastic Filter/Lid Latches to break!
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(-12, 3, -7), 0xfacc15, "Защёлка фильтра #1", 0);
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(0, 7.5, -8.5), 0xfacc15, "Крышка аквариума #2", 2);
    this.addEscapeTarget("atac_market", g, new THREE.Vector3(12.5, 2.5, -6), 0xfacc15, "Защёлка слива #3", 4);

    // Upper Drain Escape Pipe (opens when all 3 latches break!)
    this.createEscapeExitPipe("atac_market", g, new THREE.Vector3(0, 7.8, -10.5), 0x22d3ee);

    // Animated 3D Green Seller's Scoop Net dipping from above!
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 22, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
    );
    pole.position.y = 11;
    const netRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.2, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x22c55e })
    );
    netRing.rotation.x = Math.PI / 2;
    const netBag = new THREE.Mesh(
      new THREE.ConeGeometry(3.1, 4.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true })
    );
    netBag.rotation.x = Math.PI;
    netBag.position.y = -2.2;
    this.sellerNetGroup.add(pole, netRing, netBag);
    this.sellerNetGroup.position.set(0, 18, 0);
    g.add(this.sellerNetGroup);

    this.sellerNetWarnRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.4, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.7,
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

    const l1 = new THREE.PointLight(0xf9a8d4, 4.2, 105, 1.0);
    l1.position.set(0, 16, 2);
    const l2 = new THREE.PointLight(0x38bdf8, 3.5, 95, 1.1);
    l2.position.set(-16, 4, -14);
    g.add(l1, l2);

    // Colorful rainbow aquarium gravel floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.78 })
    );
    floor.position.y = -10.5;
    g.add(floor);

    // Warm violet-teal pet shop backdrop wall + neon sign!
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(105, 58, 2),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.7 })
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
      new THREE.PlaneGeometry(36, 12),
      new THREE.MeshBasicMaterial({ map: petTex })
    );
    sign.position.set(0, 14, -24);
    g.add(sign);

    // Neighboring glowing mini-tanks & Parrot Cage outside the glass!
    for (const sx of [-26, 26]) {
      const miniTank = new THREE.Mesh(
        new THREE.BoxGeometry(10, 7, 8),
        new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.75,
        })
      );
      miniTank.position.set(sx, 2, -16);
      g.add(miniTank);
    }

    // Sculpted Pink Decorative Fairy Castle inside the aquarium!
    const castleMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0x9d174d,
      emissiveIntensity: 0.25,
      roughness: 0.42,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(6.5, 7.5, 5.5), castleMat);
    keep.position.set(0, -6.2, -3);
    g.add(keep);
    for (const tx of [-3.4, 3.4]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 10, 10), castleMat);
      tower.position.set(tx, -5, -3);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.6, 10), roofMat);
      spire.position.set(tx, 1.8, -3);
      g.add(tower, spire);
    }

    // 3 Friendly Conspirator Tank-Mate Fish cheering you on!
    const buddyCols = [0xfacc15, 0x34d399, 0xfb7185];
    for (let i = 0; i < 3; i++) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 10, 8),
        new THREE.MeshStandardMaterial({ color: buddyCols[i] })
      );
      body.scale.set(0.55, 0.85, 1.35);
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.1, 4),
        new THREE.MeshStandardMaterial({ color: buddyCols[i] })
      );
      tail.rotation.x = Math.PI / 2;
      tail.position.z = -1.35;
      bg.add(body, tail);
      g.add(bg);
      this.petShopBuddies.push(bg);
    }

    // 3 Sabotage Objectives
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(-13, -3, -5), 0x34d399, "Заткнуть фильтр-камнем", 0.5);
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(0, 3.8, -3), 0xf472b6, "Сдвинуть башню замка", 2.2);
    this.addEscapeTarget("pet_shop", g, new THREE.Vector3(13, 6.5, -5), 0xfacc15, "Открыть задвижку крышки", 4.1);

    this.createEscapeExitPipe("pet_shop", g, new THREE.Vector3(0, 8.2, -10.2), 0x34d399);
  }

  // =========================================================================
  // ARENA 3: КВАРТИРА ЛЮДЕЙ — ДОМАШНИЙ АКВАРИУМ И РЫЖИЙ КОТ!
  // =========================================================================
  private buildHumanHomeArena(): void {
    const g = this.humanHomeGroup;

    const l1 = new THREE.PointLight(0xfde68a, 4.4, 110, 1.0);
    l1.position.set(0, 16, 4);
    const l2 = new THREE.PointLight(0x60a5fa, 3.2, 95, 1.1);
    l2.position.set(22, 6, -18);
    g.add(l1, l2);

    // Warm golden aquarium sand floor with decorative driftwood & shells
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 24),
      new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.85 })
    );
    floor.position.y = -10.5;
    g.add(floor);

    // Cozy Living Room Backdrop outside the glass!
    const roomWall = new THREE.Mesh(
      new THREE.BoxGeometry(110, 60, 2),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    roomWall.position.set(0, 8, -36);
    g.add(roomWall);

    // Glowing Blue Window looking out to Freedom & the Ocean!
    const windowSign = makeCanvasSign(
      "#0284c7",
      "#fde047",
      "КВАРТИРА ЛЮДЕЙ",
      "СНАРУЖИ МОРЕ — БЕГИ ЧЕРЕЗ СИФОН!",
      "#ffffff"
    );
    const windowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 13),
      new THREE.MeshBasicMaterial({ map: windowSign })
    );
    windowMesh.position.set(-16, 13, -34);
    g.add(windowMesh);

    // Glowing Living Room TV with colorful "РЫБЬИ НОВОСТИ" Cartoon Channel + Cozy Sofa with Cushions!
    const tvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(22, 13, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    tvFrame.position.set(17, 9, -34);
    const tvTex = makeCanvasSign(
      "#0369a1",
      "#38bdf8",
      "РЫБЬИ НОВОСТИ TV",
      "СРОЧНО: БЕГЛЕЦ ИЗ ОКЕАНА!",
      "#fef08a"
    );
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 11),
      new THREE.MeshBasicMaterial({ map: tvTex })
    );
    tvScreen.position.set(17, 9, -33.2);
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(28, 8, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 })
    );
    sofa.position.set(-15, -6, -28);
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.7 });
    for (const cx of [-22, -8]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.2, 2.2), cushionMat);
      pil.position.set(cx, -1.5, -24.5);
      pil.rotation.z = cx < -15 ? 0.15 : -0.15;
      g.add(pil);
    }
    g.add(tvFrame, tvScreen, sofa);

    // EXPRESSIVE SCULPTED 3D GINGER TABBY HOUSE CAT stalking right outside the back glass!!
    const gingerMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.58,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.65,
    });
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

    // Red Collar + Shiny Golden Bell!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.55, 8, 22), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -4.3, 0.2);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), bellMat);
    bell.position.set(0, -4.7, 4.5);

    // 3 Cute Tabby Tiger Forehead Stripes!
    for (let s = -1; s <= 1; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.5), stripeMat);
      st.position.set(s * 1.15, 3.6, 3.8 - Math.abs(s) * 0.25);
      st.rotation.z = -s * 0.15;
      this.gingerCatGroup.add(st);
    }

    // Swishing Striped Tail curling behind the cat
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 9.5, 10), stripeMat);
    tail.position.set(5.8, -5.5, -5.0);
    tail.rotation.z = -0.55;

    const whiskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const side of [-1, 1]) {
      // Pointy outer ear + pink inner triangle
      const ear = new THREE.Mesh(new THREE.ConeGeometry(2.15, 4.4, 5), gingerMat);
      ear.position.set(side * 3.55, 4.65, 0.2);
      ear.rotation.z = -side * 0.26;
      const inEar = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.9, 5), innerEarMat);
      inEar.position.set(side * 3.55, 4.45, 0.85);
      inEar.rotation.z = -side * 0.26;

      // Expressive Emerald Cat Eyes with Vertical Slit Pupil & White Starlight Glint!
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

      // Plump Twin Cream Whisker Cheeks + 3 Crisp White Whiskers per side!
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

    // GIANT 3D GINGER CAT PAW dipping down from the top surface into the water!
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 18, 10), gingerMat);
    arm.position.y = 9;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 10), catBellyMat);
    paw.scale.set(1.15, 0.72, 1.15);
    this.catPawGroup.add(arm, paw);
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

    // 4 Cyan Siphon Hose Clamps to break!
    this.addEscapeTarget("human_home", g, new THREE.Vector3(-13, -4, 4), 0x38bdf8, "Зажим сифона #1", 0);
    this.addEscapeTarget("human_home", g, new THREE.Vector3(-11, 5.5, -5), 0x38bdf8, "Зажим сифона #2", 1.5);
    this.addEscapeTarget("human_home", g, new THREE.Vector3(11, -3, -4), 0x38bdf8, "Зажим сифона #3", 3.0);
    this.addEscapeTarget("human_home", g, new THREE.Vector3(13, 6, 4), 0x38bdf8, "Клапан сифона #4", 4.5);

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
    // Prefer an uncompleted scenario so the player naturally experiences all 3 outcomes!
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

    // Reset targets & exit portal for this scenario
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
      t.mesh.rotation.y = time * 2.2 + t.phase;
      t.mesh.rotation.x = Math.sin(time * 1.8 + t.phase) * 0.25;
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
      this.petShopBuddies.forEach((b, i) => {
        const a = time * 0.9 + i * 2.1;
        b.position.set(Math.cos(a) * 9, -2 + Math.sin(time * 2 + i) * 3, Math.sin(a) * 6);
        b.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
      });
    } else if (this.scenarioId === "human_home") {
      // Giant Ginger Cat stalks behind glass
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
