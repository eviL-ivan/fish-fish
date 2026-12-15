import * as THREE from "three";
import { DungeonHudState, DungeonRiddle } from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

export const DUNGEON_PORTAL_POS = { x: 74, z: 152 };
export const DUNGEON_ORIGIN_Y = -240;

interface RiddleSpec {
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
}

const RIDDLE_BANK: RiddleSpec[] = [
  {
    question: "Без крыльев летит, без ног бежит, без паруса плывёт, в океане дом свой вьёт. Что это?",
    options: ["Подводное течение", "Спящий краб", "Морской камень"],
    correctIndex: 0,
    hint: "Оно ускоряет рыб и переносит их через весь океан.",
  },
  {
    question: "В тёмной раковине спит, но дороже всех блестит. Ищут рыбки и купцы, что хранят в ней мудрецы?",
    options: ["Коралловый песок", "Жемчужина", "Старый якорь"],
    correctIndex: 1,
    hint: "За это торговцы продают улучшения и карты.",
  },
  {
    question: "Восемь рук, а пальцев нет, в чернилах прячется от бед. Кто держит лавку на рифе?",
    options: ["Морская черепаха", "Кальмар-торговец", "Рыба-ёж Фугу"],
    correctIndex: 1,
    hint: "Его сородич сидит у причала Коралловой Лагуны.",
  },
  {
    question: "Ношу я фонарик прямо на лбу, во мраке расщелины свет я несу. Кто я?",
    options: ["Глубинный Удильщик", "Голубой хирург", "Рыбка-клоун"],
    correctIndex: 0,
    hint: "Эта хищная рыба живёт глубже всех в Бездонной Расщелине.",
  },
  {
    question: "Когда я спокоен — я круглый малыш, но тронешь меня — превращусь в колючий шар! Кто я?",
    options: ["Парусник-меч", "Рыба-ёж Фугу", "Глубинный Сом"],
    correctIndex: 1,
    hint: "Ещё он работает весёлым кузнецом в Рыбьей Деревушке.",
  },
  {
    question: "На суше квакает в траве, в болоте скачет по воде, а в подземелье на тебя прыгает с клыками. Кто это?",
    options: ["Боевая Жаба", "Морская звезда", "Медуза"],
    correctIndex: 0,
    hint: "Зелёная, лупоглазая и очень прыгучая!",
  },
  {
    question: "Два крыла и острый клюв — с небес ныряет прямо вглубь, чтоб рыбку в клюве унести. Кто это?",
    options: ["Скат-манта", "Птица-ныряльщик", "Морской конёк"],
    correctIndex: 1,
    hint: "Пернатый хищник, пикирующий сквозь воду.",
  },
  {
    question: "Чего не удержать в плавниках, но без чего не бывает ни одной волны в океане?",
    options: ["Воды", "Камня", "Сундука"],
    correctIndex: 0,
    hint: "Ты прямо сейчас плывёшь сквозь неё!",
  },
];

type EnemyKind = "frog" | "bird" | "frog_boss" | "bird_boss";

interface DungeonEnemy {
  id: string;
  kind: EnemyKind;
  chamber: number; // 1, 2, 3
  group: THREE.Group;
  hpBarFill: THREE.Mesh;
  hpBarMat: THREE.MeshBasicMaterial;
  animParts: THREE.Object3D[];
  bodyMats: THREE.MeshStandardMaterial[];
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  attackCooldown: number;
  phase: number;
  radius: number;
}

interface PlayerProjectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
}

interface EnemyProjectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
}

interface HealOrb {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  active: boolean;
  phase: number;
}

interface RiddleGate {
  index: number; // 0, 1, 2
  z: number;
  barrierMesh: THREE.Mesh;
  statueGroup: THREE.Group;
  unlocked: boolean;
  riddle: DungeonRiddle;
  requiresChamberClear: number;
}

interface TreasureChest {
  index: number;
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowLight: THREE.PointLight;
  pos: THREE.Vector3;
  reward: number;
  xp: number;
  opened: boolean;
}

export interface DungeonStepResult {
  pearlsGained: number;
  xpGained: number;
  toast: string | null;
  playerDefeated: boolean;
  playedHitSound: boolean;
  playedChestSound: boolean;
}

export class DungeonManager {
  private scene: THREE.Scene;
  public readonly dungeonColliders: WorldCollider[] = [];
  private dungeonRoot = new THREE.Group();

  // Overworld Portal visuals
  private portalGroup = new THREE.Group();
  private portalVortex!: THREE.Mesh;
  private portalRing!: THREE.Mesh;
  private portalPos = new THREE.Vector3();

  // Return Portal inside Vault
  private returnPortalVortex!: THREE.Mesh;
  private returnPortalPos = new THREE.Vector3(0, DUNGEON_ORIGIN_Y + 1, -158);

  // Runtime state
  public active = false;
  public activeRiddle: DungeonRiddle | null = null;
  public nearPortal = false;
  public nearReturnPortal = false;
  public nearChest = false;
  public nearRiddleGate: number | null = null;
  public dungeonClearedCount = 0;

  // Player Combat Stats
  public playerHp = 100;
  public playerMaxHp = 100;
  public weaponLevel = 1;
  public armorLevel = 1;
  private playerInvulnTimer = 0;
  private attackCooldown = 0;

  // Entities
  private enemies: DungeonEnemy[] = [];
  private playerShots: PlayerProjectile[] = [];
  private enemyShots: EnemyProjectile[] = [];
  private healOrbs: HealOrb[] = [];
  private gates: RiddleGate[] = [];
  private chests: TreasureChest[] = [];
  private shockwaveRing!: THREE.Mesh;
  private shockwaveMat!: THREE.MeshBasicMaterial;
  private shockwaveAge = 99;

  // Saved overworld return coordinates
  public returnWorldPos = new THREE.Vector3(
    DUNGEON_PORTAL_POS.x - 10,
    getTerrainHeight(DUNGEON_PORTAL_POS.x - 10, DUNGEON_PORTAL_POS.z - 10) + 6,
    DUNGEON_PORTAL_POS.z - 10
  );

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.buildOverworldPortal();
    this.buildDungeonArena();
    this.buildShockwaveEffect();
    this.dungeonRoot.visible = false;
    this.scene.add(this.dungeonRoot);
  }

  private buildOverworldPortal(): void {
    const px = DUNGEON_PORTAL_POS.x;
    const pz = DUNGEON_PORTAL_POS.z;
    const py = getTerrainHeight(px, pz);
    this.portalPos.set(px, py + 5.5, pz);

    this.portalGroup.position.set(px, py - 0.5, pz);
    this.portalGroup.rotation.y = -0.65;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x3b3355,
      roughness: 0.72,
      metalness: 0.15,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    // Monumental Runic Portal Archway
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 1.15, 10, 26),
      stoneMat
    );
    arch.position.y = 6.4;
    this.portalGroup.add(arch);

    // Pedestal base
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(15, 2.2, 4.4),
      stoneMat
    );
    base.position.y = 1.0;
    this.portalGroup.add(base);

    // Spinning outer runic energy halo
    this.portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.1, 0.26, 8, 32),
      runeMat
    );
    this.portalRing.position.y = 6.4;
    this.portalGroup.add(this.portalRing);

    // Swirling violet-cyan dimensional vortex disc
    this.portalVortex = new THREE.Mesh(
      new THREE.CircleGeometry(4.9, 28),
      new THREE.MeshBasicMaterial({
        color: 0x7c3aed,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.portalVortex.position.y = 6.4;
    this.portalGroup.add(this.portalVortex);

    // Tall vertical guiding beacon beam so player easily spots the Dungeon Portal!
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 2.6, 52, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beacon.position.y = 30;
    this.portalGroup.add(beacon);

    const pLight = new THREE.PointLight(0xa855f7, 3.2, 46, 1.3);
    pLight.position.set(0, 7.0, 2.5);
    this.portalGroup.add(pLight);

    this.scene.add(this.portalGroup);
  }

  private buildShockwaveEffect(): void {
    this.shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.25, 28),
      this.shockwaveMat
    );
    this.shockwaveRing.visible = false;
    this.scene.add(this.shockwaveRing);
  }

  private buildDungeonArena(): void {
    const oy = DUNGEON_ORIGIN_Y;
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e2238,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x171b2d,
      roughness: 0.9,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x2d3250,
      roughness: 0.72,
    });
    const torchMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9f1c,
      emissiveIntensity: 2.0,
    });

    // Enclosed Stone Cavern Corridor: x in [-20, 20], y in [oy-10, oy+16], z in [-166, 14]
    const floor = new THREE.Mesh(new THREE.BoxGeometry(44, 2, 184), floorMat);
    floor.position.set(0, oy - 11, -76);
    this.dungeonRoot.add(floor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(44, 2, 184), wallMat);
    ceiling.position.set(0, oy + 17, -76);
    this.dungeonRoot.add(ceiling);

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 30, 184), wallMat);
      wall.position.set(side * 21, oy + 3, -76);
      this.dungeonRoot.add(wall);
    }

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 30, 2), wallMat);
    backWall.position.set(0, oy + 3, 15);
    const vaultBackWall = new THREE.Mesh(
      new THREE.BoxGeometry(44, 30, 2),
      wallMat
    );
    vaultBackWall.position.set(0, oy + 3, -166);
    this.dungeonRoot.add(backWall, vaultBackWall);

    // Carved Overhead Stone Ribs, Solid Pillars & Glowing Torch Braziers every 22m!
    for (let z = 4; z >= -156; z -= 22) {
      const archRib = new THREE.Mesh(
        new THREE.TorusGeometry(20, 1.4, 8, 20, Math.PI),
        pillarMat
      );
      archRib.position.set(0, oy - 2, z);
      this.dungeonRoot.add(archRib);

      for (const side of [-1, 1]) {
        const px = side * 14.5;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.85, 26, 10),
          pillarMat
        );
        pillar.position.set(px, oy + 3, z);
        this.dungeonRoot.add(pillar);

        this.dungeonColliders.push({
          x: px,
          y: oy + 3,
          z,
          rx: 2.0,
          ry: 13.5,
          rz: 2.0,
        });

        // Glowing brazier torch on each pillar
        const flame = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.8, 0),
          torchMat
        );
        flame.position.set(side * 12.2, oy + 4.5, z);
        this.dungeonRoot.add(flame);
      }

      // Atmospheric Dungeon PointLights illuminating each chamber!
      const isVault = z < -136;
      const light = new THREE.PointLight(
        isVault ? 0xffd166 : z < -94 ? 0xf43f5e : z < -46 ? 0x38bdf8 : 0x34d399,
        isVault ? 3.5 : 2.6,
        42,
        1.25
      );
      light.position.set(0, oy + 7, z);
      this.dungeonRoot.add(light);
    }

    // Golden Vault Floor Carpet & Coin Piles in Chamber IV (z: -140 to -162)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.18,
    });
    for (let i = 0; i < 14; i++) {
      const pile = new THREE.Mesh(
        new THREE.ConeGeometry(1.6 + (i % 3) * 0.9, 1.5 + (i % 4) * 0.6, 10),
        goldMat
      );
      pile.position.set(
        (i % 2 === 0 ? 1 : -1) * (4.5 + (i % 5) * 2.2),
        oy - 9.2,
        -143 - (i % 7) * 2.8
      );
      this.dungeonRoot.add(pile);
    }

    // Return Portal at the back of the Treasure Vault
    const retGroup = new THREE.Group();
    retGroup.position.copy(this.returnPortalPos);
    const retRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.55, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.5,
      })
    );
    this.returnPortalVortex = new THREE.Mesh(
      new THREE.CircleGeometry(4.0, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    retGroup.add(retRing, this.returnPortalVortex);
    this.dungeonRoot.add(retGroup);

    // Create 3 Interactive Golden Treasure Chests inside Vault
    this.buildTreasureChests();
  }

  private buildTreasureChests(): void {
    const oy = DUNGEON_ORIGIN_Y;
    const chestSpecs = [
      { pos: new THREE.Vector3(-8.5, oy - 8.5, -148), reward: 15, xp: 60 },
      { pos: new THREE.Vector3(8.5, oy - 8.5, -148), reward: 15, xp: 60 },
      { pos: new THREE.Vector3(0, oy - 8.2, -151), reward: 35, xp: 140 }, // Grand Crown Chest!
    ];

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x6b3e26,
      roughness: 0.65,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.2,
    });

    chestSpecs.forEach((spec, idx) => {
      const group = new THREE.Group();
      group.position.copy(spec.pos);
      const scale = idx === 2 ? 1.45 : 1.05;
      group.scale.setScalar(scale);

      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.2), woodMat);
      base.position.y = 0.9;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, 0.3, 2.35),
        goldTrimMat
      );
      trim.position.y = 1.65;

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 1.8, -1.1);
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 3.2, 12, 1, false, 0, Math.PI),
        goldTrimMat
      );
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0, 1.1);
      lidPivot.add(lid);

      const glowLight = new THREE.PointLight(0xffd700, 2.4, 20, 1.4);
      glowLight.position.set(0, 2.6, 0);

      group.add(base, trim, lidPivot, glowLight);
      this.dungeonRoot.add(group);

      this.chests.push({
        index: idx,
        group,
        lidPivot,
        glowLight,
        pos: spec.pos,
        reward: spec.reward,
        xp: spec.xp,
        opened: false,
      });
    });
  }

  private clearRunEntities(): void {
    for (const e of this.enemies) this.dungeonRoot.remove(e.group);
    this.enemies = [];

    for (const g of this.gates) {
      this.dungeonRoot.remove(g.barrierMesh);
      this.dungeonRoot.remove(g.statueGroup);
    }
    this.gates = [];

    for (const s of this.playerShots) this.dungeonRoot.remove(s.mesh);
    this.playerShots = [];
    for (const s of this.enemyShots) this.dungeonRoot.remove(s.mesh);
    this.enemyShots = [];
    for (const o of this.healOrbs) this.dungeonRoot.remove(o.mesh);
    this.healOrbs = [];

    for (const c of this.chests) {
      c.opened = false;
      c.lidPivot.rotation.x = 0;
      c.glowLight.intensity = 2.4;
    }
  }

  private buildRiddleGates(): void {
    const oy = DUNGEON_ORIGIN_Y;
    // Shuffle riddles and pick 3 fresh ones!
    const pool = [...RIDDLE_BANK].sort(() => Math.random() - 0.5).slice(0, 3);
    const gateConfigs = [
      { z: -46, reqChamber: 1, color: 0xa855f7 },
      { z: -96, reqChamber: 2, color: 0x38bdf8 },
      { z: -138, reqChamber: 3, color: 0xf59e0b },
    ];

    gateConfigs.forEach((cfg, idx) => {
      const barrierMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(39, 26),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      barrierMesh.position.set(0, oy + 3, cfg.z);
      this.dungeonRoot.add(barrierMesh);

      // Glowing Ancient Riddle Totem right in front of the magic barrier!
      const statueGroup = new THREE.Group();
      statueGroup.position.set(0, oy - 3.5, cfg.z + 3.8);
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.9, 6.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
      );
      const crystalHead = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.5, 0),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 1.8,
          roughness: 0.15,
        })
      );
      crystalHead.position.y = 4.4;
      statueGroup.add(pedestal, crystalHead);
      this.dungeonRoot.add(statueGroup);

      const chosen = pool[idx];
      this.gates.push({
        index: idx,
        z: cfg.z,
        barrierMesh,
        statueGroup,
        unlocked: false,
        requiresChamberClear: cfg.reqChamber,
        riddle: {
          gateIndex: idx,
          question: chosen.question,
          options: chosen.options,
          correctIndex: chosen.correctIndex,
          hint: chosen.hint,
        },
      });
    });
  }

  private spawnEnemy(
    kind: EnemyKind,
    chamber: number,
    x: number,
    y: number,
    z: number
  ): void {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const animParts: THREE.Object3D[] = [];
    const bodyMats: THREE.MeshStandardMaterial[] = [];

    const isFrog = kind === "frog" || kind === "frog_boss";
    const isBoss = kind === "frog_boss" || kind === "bird_boss";
    const scale = isBoss ? 1.85 : 1.15;

    if (isFrog) {
      // Sculpted 3D Mutant Battle Frog ("Боевая Жаба Бездны")!
      const skinMat = new THREE.MeshStandardMaterial({
        color: isBoss ? 0x15803d : 0x22c55e,
        emissive: isBoss ? 0x14532d : 0x052e16,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });
      const bellyMat = new THREE.MeshStandardMaterial({
        color: 0xbef264,
        roughness: 0.5,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.85,
      });
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      bodyMats.push(skinMat, bellyMat);

      const torso = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 14, 12),
        skinMat
      );
      torso.scale.set(1.15, 0.78, 1.25);
      group.add(torso);

      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 12, 10),
        bellyMat
      );
      belly.scale.set(1.0, 0.55, 1.05);
      belly.position.set(0, -0.35, 0.25);
      group.add(belly);

      // Wide menacing frog mouth
      const mouth = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.14, 7, 14, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x450a0a })
      );
      mouth.position.set(0, -0.1, 1.12);
      mouth.rotation.x = Math.PI / 2 + 0.15;
      group.add(mouth);

      // Huge bulging frog eyes on top of head!
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 10, 10),
          eyeMat
        );
        eye.position.set(side * 0.58, 0.75, 0.68);
        const pupil = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 8),
          pupilMat
        );
        pupil.position.set(side * 0.62, 0.78, 0.98);
        group.add(eye, pupil);

        // Muscular bent hind jumping legs!
        const leg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.28, 1.0, 6, 8),
          skinMat
        );
        leg.position.set(side * 1.1, -0.25, -0.55);
        leg.rotation.set(0.65, side * 0.35, side * -0.4);
        group.add(leg);
        animParts.push(leg);
      }

      if (isBoss) {
        // Golden Frog King Crown!
        const crown = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6, 0.45, 0.55, 6),
          new THREE.MeshStandardMaterial({
            color: 0xffd700,
            emissive: 0xd97706,
            emissiveIntensity: 0.7,
            metalness: 0.85,
          })
        );
        crown.position.set(0, 1.25, 0.4);
        group.add(crown);
      }
    } else {
      // Sculpted 3D Underwater Diving Predator Bird ("Птица-Ныряльщик")!
      const featherMat = new THREE.MeshStandardMaterial({
        color: isBoss ? 0x312e81 : 0x1e293b,
        emissive: isBoss ? 0x4338ca : 0x0f172a,
        emissiveIntensity: 0.35,
        roughness: 0.42,
      });
      const beakMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xff2a55,
        emissive: 0xff0033,
        emissiveIntensity: 1.3,
      });
      bodyMats.push(featherMat);

      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 14, 12),
        featherMat
      );
      body.scale.set(0.8, 0.75, 1.85);
      group.add(body);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 12, 10),
        featherMat
      );
      head.position.set(0, 0.28, 1.35);
      group.add(head);

      // Sharp golden diving beak!
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.15, 7),
        beakMat
      );
      beak.rotation.x = Math.PI / 2 + 0.12;
      beak.position.set(0, 0.2, 2.25);
      group.add(beak);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          eyeMat
        );
        eye.position.set(side * 0.36, 0.42, 1.65);
        group.add(eye);

        // Sweeping flapping predator wings!
        const wingPivot = new THREE.Group();
        wingPivot.position.set(side * 0.55, 0.15, 0.2);
        const wing = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.14, 1.1),
          featherMat
        );
        wing.position.set(side * 1.3, 0, -0.15);
        wingPivot.add(wing);
        group.add(wingPivot);
        animParts.push(wingPivot);
      }

      if (isBoss) {
        const crest = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.95, 5),
          beakMat
        );
        crest.position.set(0, 0.95, 1.25);
        crest.rotation.x = -0.5;
        group.add(crest);
      }
    }

    // Floating 3D Health Bar right above every enemy!
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBg.position.set(0, 2.0, 0);
    const hpBarMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
    });
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.2),
      hpBarMat
    );
    hpBarFill.position.set(0, 2.0, 0.02);
    group.add(hpBg, hpBarFill);

    group.scale.setScalar(scale);
    this.dungeonRoot.add(group);

    const maxHp = isBoss ? 120 : isFrog ? 52 : 44;
    this.enemies.push({
      id: `enemy_${Date.now()}_${Math.random()}`,
      kind,
      chamber,
      group,
      hpBarFill,
      hpBarMat,
      animParts,
      bodyMats,
      pos: new THREE.Vector3(x, y, z),
      homePos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      hp: maxHp,
      maxHp,
      alive: true,
      hitFlash: 0,
      attackCooldown: 1.2 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      radius: isBoss ? 3.2 : 2.1,
    });
  }

  public enterDungeon(currentPlayerPos: THREE.Vector3): THREE.Vector3 {
    this.returnWorldPos.copy(currentPlayerPos);
    // Keep return spot a tiny step in front of the portal so player doesn't immediately re-trigger
    this.returnWorldPos.x = DUNGEON_PORTAL_POS.x - 12;
    this.returnWorldPos.z = DUNGEON_PORTAL_POS.z - 12;
    this.returnWorldPos.y =
      getTerrainHeight(this.returnWorldPos.x, this.returnWorldPos.z) + 6;

    this.active = true;
    this.activeRiddle = null;
    this.dungeonRoot.visible = true;
    this.playerMaxHp = 100 + (this.armorLevel - 1) * 35;
    this.playerHp = this.playerMaxHp;
    this.playerInvulnTimer = 1.0;

    this.clearRunEntities();
    this.buildRiddleGates();

    const oy = DUNGEON_ORIGIN_Y;
    // Chamber 1: Hall of Frogs
    this.spawnEnemy("frog", 1, -8, oy - 3, -18);
    this.spawnEnemy("frog", 1, 9, oy - 2, -26);
    this.spawnEnemy("frog", 1, 0, oy - 1, -36);

    // Chamber 2: Gallery of Diving Birds (+ 1 Ambush Frog)
    this.spawnEnemy("bird", 2, -9, oy + 6, -62);
    this.spawnEnemy("bird", 2, 10, oy + 7, -72);
    this.spawnEnemy("bird", 2, 0, oy + 8, -82);
    this.spawnEnemy("frog", 2, -6, oy - 4, -84);

    // Chamber 3: Guardian Boss Lair (Frog King + Diving Bird Leader + Minions!)
    this.spawnEnemy("frog_boss", 3, -6, oy - 3, -118);
    this.spawnEnemy("bird_boss", 3, 7, oy + 6, -122);
    this.spawnEnemy("frog", 3, 9, oy - 4, -108);
    this.spawnEnemy("bird", 3, -8, oy + 6, -110);

    // Spawn player at the Dungeon Entrance looking straight down the corridor (-Z)!
    return new THREE.Vector3(0, oy, 4);
  }

  public exitDungeon(): THREE.Vector3 {
    this.active = false;
    this.activeRiddle = null;
    this.dungeonRoot.visible = false;
    this.clearRunEntities();
    return this.returnWorldPos.clone();
  }

  public healFull(): void {
    this.playerMaxHp = 100 + (this.armorLevel - 1) * 35;
    this.playerHp = this.playerMaxHp;
  }

  public upgradeWeapon(): boolean {
    if (this.weaponLevel >= 4) return false;
    this.weaponLevel += 1;
    return true;
  }

  public upgradeArmor(): boolean {
    if (this.armorLevel >= 3) return false;
    this.armorLevel += 1;
    this.playerMaxHp = 100 + (this.armorLevel - 1) * 35;
    this.playerHp = this.playerMaxHp;
    return true;
  }

  public openNearbyRiddle(): boolean {
    if (!this.active || this.nearRiddleGate === null) return false;
    const gate = this.gates[this.nearRiddleGate];
    if (!gate || gate.unlocked) return false;

    // Require clearing enemies in Chamber 3 before unlocking the Final Treasure Vault riddle!
    if (gate.index === 2) {
      const ch3Alive = this.enemies.some((e) => e.alive && e.chamber === 3);
      if (ch3Alive) return false;
    }

    this.activeRiddle = gate.riddle;
    return true;
  }

  public answerRiddle(optionIndex: number): {
    correct: boolean;
    message: string;
    reward: number;
  } {
    if (!this.activeRiddle) {
      return { correct: false, message: "", reward: 0 };
    }
    const gate = this.gates[this.activeRiddle.gateIndex];
    const isCorrect = optionIndex === this.activeRiddle.correctIndex;
    this.activeRiddle = null;

    if (isCorrect && gate) {
      gate.unlocked = true;
      gate.barrierMesh.visible = false;
      gate.statueGroup.visible = false;
      return {
        correct: true,
        message:
          gate.index === 2
            ? "Верно! Врата Сокровищницы открылись — забирай золото и корону!"
            : "Верно! Магический барьер разрушен! +6 жемчужин!",
        reward: 6,
      };
    }

    // Wrong answer -> Ambush Frog + Diving Bird spawn!
    if (gate) {
      const oy = DUNGEON_ORIGIN_Y;
      this.spawnEnemy("frog", gate.requiresChamberClear, -5, oy - 2, gate.z + 10);
      this.spawnEnemy("bird", gate.requiresChamberClear, 5, oy + 5, gate.z + 10);
    }
    return {
      correct: false,
      message: "Неверно! Статуя призвала в засаду Жабу и Птицу-ныряльщика!",
      reward: 0,
    };
  }

  /** Fires a Hydro-Blast Torpedo + Close-Range Radial Shockwave! */
  public triggerPlayerAttack(
    playerPos: THREE.Vector3,
    forwardDir: THREE.Vector3
  ): boolean {
    if (this.attackCooldown > 0) return false;
    this.attackCooldown = 0.36;

    const damage = 24 + (this.weaponLevel - 1) * 14;

    // 1. Visual radial hydro shockwave ring around player fish
    this.shockwaveAge = 0;
    this.shockwaveRing.position.copy(playerPos);
    this.shockwaveRing.scale.setScalar(1.0);
    this.shockwaveRing.visible = true;

    // 2. Fast forward-flying glowing Hydro-Blast orb
    const projMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.55 + this.weaponLevel * 0.12, 10, 10),
      new THREE.MeshBasicMaterial({
        color: this.weaponLevel >= 3 ? 0xfacc15 : 0x38bdf8,
        transparent: true,
        opacity: 0.92,
      })
    );
    projMesh.position.copy(playerPos).addScaledVector(forwardDir, 1.8);
    if (this.active) {
      this.dungeonRoot.add(projMesh);
    } else {
      this.scene.add(projMesh);
    }
    this.playerShots.push({
      mesh: projMesh,
      vel: forwardDir.clone().normalize().multiplyScalar(52),
      life: 1.15,
      damage,
      radius: 1.6 + this.weaponLevel * 0.3,
    });

    // 3. Immediate close-range tail-slam hit against nearby dungeon enemies!
    if (this.active) {
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.pos.distanceTo(playerPos) < 7.2 + this.weaponLevel * 0.6) {
          this.damageEnemy(e, damage * 0.85, playerPos);
        }
      }
    }

    return true;
  }

  private damageEnemy(
    e: DungeonEnemy,
    amount: number,
    sourcePos: THREE.Vector3
  ): void {
    e.hp -= amount;
    e.hitFlash = 0.22;
    const knock = e.pos.clone().sub(sourcePos).normalize();
    e.vel.addScaledVector(knock, 14);
  }

  private spawnHealOrb(pos: THREE.Vector3): void {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.7, 0),
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 1.6,
      })
    );
    mesh.position.copy(pos);
    this.dungeonRoot.add(mesh);
    this.healOrbs.push({
      mesh,
      pos: pos.clone(),
      active: true,
      phase: Math.random() * Math.PI * 2,
    });
  }

  /** Keeps player strictly inside the stone dungeon walls & blocks passing locked magic barriers! */
  public clampPlayerInDungeon(playerPos: THREE.Vector3): void {
    if (!this.active) return;
    const oy = DUNGEON_ORIGIN_Y;
    playerPos.x = THREE.MathUtils.clamp(playerPos.x, -17.5, 17.5);
    playerPos.y = THREE.MathUtils.clamp(playerPos.y, oy - 8.2, oy + 14.0);
    playerPos.z = THREE.MathUtils.clamp(playerPos.z, -162.5, 11.5);

    // Block swimming through any still-locked magic riddle barrier!
    for (const g of this.gates) {
      if (!g.unlocked && playerPos.z < g.z + 2.6) {
        playerPos.z = g.z + 2.6;
      }
    }
  }

  public getHudState(playerPos: THREE.Vector3): DungeonHudState {
    let stage = 1;
    let stageLabel = "Зал I • Болотные Жабы";
    if (playerPos.z < -138) {
      stage = 4;
      stageLabel = "Сокровищница Древних";
    } else if (playerPos.z < -96) {
      stage = 3;
      stageLabel = "Зал III • Логово Хранителей";
    } else if (playerPos.z < -46) {
      stage = 2;
      stageLabel = "Зал II • Птицы-Ныряльщики";
    }

    return {
      active: this.active,
      nearPortal: this.nearPortal,
      nearReturnPortal: this.nearReturnPortal,
      nearChest: this.nearChest,
      nearRiddleGate: this.nearRiddleGate,
      activeRiddle: this.activeRiddle,
      stage,
      stageLabel,
      enemiesAlive: this.enemies.filter((e) => e.alive).length,
      chestsOpened: this.chests.filter((c) => c.opened).length,
      totalChests: this.chests.length,
      dungeonClearedCount: this.dungeonClearedCount,
      playerHp: Math.max(0, Math.round(this.playerHp)),
      playerMaxHp: this.playerMaxHp,
      weaponLevel: this.weaponLevel,
      armorLevel: this.armorLevel,
    };
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3
  ): DungeonStepResult {
    const res: DungeonStepResult = {
      pearlsGained: 0,
      xpGained: 0,
      toast: null,
      playerDefeated: false,
      playedHitSound: false,
      playedChestSound: false,
    };

    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.playerInvulnTimer > 0) this.playerInvulnTimer -= dt;

    // Animate shockwave ring
    if (this.shockwaveAge < 0.35) {
      this.shockwaveAge += dt;
      const t = this.shockwaveAge / 0.35;
      this.shockwaveRing.scale.setScalar(1 + t * 5.8);
      this.shockwaveRing.lookAt(cameraPos);
      this.shockwaveMat.opacity = (1 - t) * 0.8;
      if (this.shockwaveAge >= 0.35) this.shockwaveRing.visible = false;
    }

    // Animate Overworld Portal
    this.portalRing.rotation.z = time * 1.2;
    this.portalVortex.rotation.z = -time * 1.8;
    const portalScale = 0.96 + Math.sin(time * 3.2) * 0.06;
    this.portalVortex.scale.setScalar(portalScale);

    // Update Player Hydro-Blast Projectiles (works both in dungeon & open water!)
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const s = this.playerShots[i];
      s.life -= dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      let hit = false;

      if (this.active) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (e.pos.distanceTo(s.mesh.position) < e.radius + s.radius) {
            this.damageEnemy(e, s.damage, s.mesh.position);
            res.playedHitSound = true;
            hit = true;
            break;
          }
        }
      }

      if (hit || s.life <= 0) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        this.playerShots.splice(i, 1);
      }
    }

    if (!this.active) {
      this.nearPortal = playerPos.distanceTo(this.portalPos) < 12.5;
      this.nearReturnPortal = false;
      this.nearRiddleGate = null;
      this.nearChest = false;
      return res;
    }

    // INSIDE THE 3D DUNGEON!
    this.nearPortal = false;
    this.returnPortalVortex.rotation.z = time * 2.2;
    this.nearReturnPortal = playerPos.distanceTo(this.returnPortalPos) < 9.5;

    // Check Riddle Gates proximity
    this.nearRiddleGate = null;
    for (const g of this.gates) {
      if (g.unlocked) continue;
      g.statueGroup.children[1].rotation.y = time * 1.8;
      const distToGate = Math.abs(playerPos.z - (g.z + 3.8));
      if (distToGate < 8.5) {
        this.nearRiddleGate = g.index;
      }
    }

    // Update Enemies (Frogs & Diving Birds!)
    for (const e of this.enemies) {
      if (!e.alive) continue;

      if (e.hp <= 0) {
        e.alive = false;
        e.group.visible = false;
        const isBoss = e.kind === "frog_boss" || e.kind === "bird_boss";
        res.pearlsGained += isBoss ? 10 : 3;
        res.xpGained += isBoss ? 55 : 18;
        res.playedHitSound = true;
        res.toast = isBoss
          ? `Хранитель повержен! +10 жемчужин!`
          : e.kind === "frog"
            ? "Боевая Жаба побеждена! +3 ж."
            : "Птица-ныряльщик повержена! +3 ж.";
        this.spawnHealOrb(e.pos);
        continue;
      }

      // Hit flash feedback
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        for (const m of e.bodyMats) {
          m.emissiveIntensity = e.hitFlash > 0 ? 2.4 : 0.35;
        }
      }

      // Update floating 3D HP bar
      const hpRatio = THREE.MathUtils.clamp(e.hp / e.maxHp, 0, 1);
      e.hpBarFill.scale.x = Math.max(0.01, hpRatio);
      e.hpBarMat.color.setHex(
        hpRatio > 0.5 ? 0x22c55e : hpRatio > 0.25 ? 0xfacc15 : 0xef4444
      );
      e.hpBarFill.lookAt(cameraPos);

      // Only aggro when player is in the same chamber (within 38m)!
      const dist = e.pos.distanceTo(playerPos);
      const isFrog = e.kind === "frog" || e.kind === "frog_boss";

      if (dist < 38) {
        const toPlayer = playerPos.clone().sub(e.pos);
        const dir = toPlayer.clone().normalize();
        e.group.rotation.y = Math.atan2(dir.x, dir.z);

        e.attackCooldown -= dt;

        if (isFrog) {
          // Battle Frog AI: hops/lunges & spits toxic green bubbles!
          const hopSpeed = e.kind === "frog_boss" ? 9.5 : 7.5;
          e.vel.lerp(dir.multiplyScalar(hopSpeed), dt * 2.4);
          e.vel.y += Math.sin(time * 5.2 + e.phase) * 4.5 * dt;

          // Kick hind legs
          e.animParts.forEach((leg, idx) => {
            leg.rotation.x = 0.65 + Math.sin(time * 7 + e.phase + idx) * 0.45;
          });

          // Spit toxic green bubble orb at player!
          if (e.attackCooldown <= 0 && dist > 6) {
            e.attackCooldown = e.kind === "frog_boss" ? 2.2 : 3.0;
            const spit = new THREE.Mesh(
              new THREE.SphereGeometry(0.52, 8, 8),
              new THREE.MeshBasicMaterial({ color: 0xa3e635 })
            );
            spit.position.copy(e.pos).add(new THREE.Vector3(0, 0.3, 0));
            this.dungeonRoot.add(spit);
            this.enemyShots.push({
              mesh: spit,
              vel: toPlayer.normalize().multiplyScalar(22),
              life: 2.6,
              damage: e.kind === "frog_boss" ? 16 : 11,
            });
          }
        } else {
          // Diving Bird AI: circles high, flaps wings, then SWOOPS fast at player!
          const swoopSpeed = e.kind === "bird_boss" ? 15.5 : 12.5;
          const swoopCycle = Math.sin(time * 2.1 + e.phase);
          if (swoopCycle > 0.1) {
            // Diving attack straight toward player!
            e.vel.lerp(dir.multiplyScalar(swoopSpeed), dt * 3.4);
          } else {
            // Circle overhead before next dive!
            const orbitTarget = new THREE.Vector3(
              playerPos.x + Math.cos(time * 2.2 + e.phase) * 11,
              DUNGEON_ORIGIN_Y + 9,
              playerPos.z + Math.sin(time * 2.2 + e.phase) * 11
            );
            const toOrbit = orbitTarget.sub(e.pos).normalize();
            e.vel.lerp(toOrbit.multiplyScalar(11), dt * 3.0);
          }
          // Flap predator wings dramatically!
          if (e.animParts.length >= 2) {
            const flap = Math.sin(time * 11 + e.phase) * 0.72;
            e.animParts[0].rotation.z = flap;
            e.animParts[1].rotation.z = -flap;
          }
        }

        // Melee contact damage to player
        if (dist < e.radius + 1.55 && this.playerInvulnTimer <= 0) {
          const dmgReduction = 1 - (this.armorLevel - 1) * 0.22;
          const dmg = Math.round(
            (e.kind === "frog_boss" || e.kind === "bird_boss" ? 18 : 12) *
              dmgReduction
          );
          this.playerHp -= dmg;
          this.playerInvulnTimer = 1.05;
          res.playedHitSound = true;
          res.toast = isFrog
            ? `Жаба укусила! -${dmg} HP`
            : `Птица спикировала! -${dmg} HP`;
          e.vel.addScaledVector(dir, -12);
        }
      } else {
        // Patrol lazily around home spot
        e.vel.multiplyScalar(0.92);
        e.pos.y = e.homePos.y + Math.sin(time * 2.2 + e.phase) * 1.1;
      }

      e.pos.addScaledVector(e.vel, dt);
      e.pos.x = THREE.MathUtils.clamp(e.pos.x, -16, 16);
      e.pos.y = THREE.MathUtils.clamp(
        e.pos.y,
        DUNGEON_ORIGIN_Y - 7.5,
        DUNGEON_ORIGIN_Y + 12.5
      );
      e.group.position.copy(e.pos);
    }

    // Update Enemy Projectiles
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const s = this.enemyShots[i];
      s.life -= dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      let hit = false;
      if (
        s.mesh.position.distanceTo(playerPos) < 2.2 &&
        this.playerInvulnTimer <= 0
      ) {
        const dmgReduction = 1 - (this.armorLevel - 1) * 0.22;
        const dmg = Math.round(s.damage * dmgReduction);
        this.playerHp -= dmg;
        this.playerInvulnTimer = 0.9;
        res.playedHitSound = true;
        res.toast = `Токсичный плевок жабы! -${dmg} HP`;
        hit = true;
      }
      if (hit || s.life <= 0) {
        this.dungeonRoot.remove(s.mesh);
        this.enemyShots.splice(i, 1);
      }
    }

    // Collect Healing Orbs dropped by defeated enemies
    for (const orb of this.healOrbs) {
      if (!orb.active) continue;
      orb.mesh.rotation.y = time * 2.4;
      orb.mesh.position.y = orb.pos.y + Math.sin(time * 3 + orb.phase) * 0.4;
      if (orb.mesh.position.distanceTo(playerPos) < 3.4) {
        orb.active = false;
        orb.mesh.visible = false;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 24);
        res.toast = "Сфера исцеления! +24 HP";
      }
    }

    // Check Treasure Vault Chests (auto-open on close swim-by so looting feels effortless & joyful!)
    this.nearChest = false;
    for (const c of this.chests) {
      if (c.opened) {
        c.lidPivot.rotation.x = THREE.MathUtils.lerp(
          c.lidPivot.rotation.x,
          -1.45,
          dt * 5
        );
        continue;
      }
      const d = c.pos.distanceTo(playerPos);
      if (d < 6.0) {
        this.nearChest = true;
        if (d < 4.5) {
          c.opened = true;
          c.glowLight.intensity = 4.2;
          res.pearlsGained += c.reward;
          res.xpGained += c.xp;
          res.playedChestSound = true;
          const allOpened = this.chests.every((ch) => ch.opened);
          if (allOpened) {
            this.dungeonClearedCount += 1;
            res.toast = `СОКРОВИЩНИЦА ПОКОРЕНА! +${c.reward} жемчужин!`;
          } else {
            res.toast = `Золотой сундук открыт! +${c.reward} жемчужин!`;
          }
        }
      }
    }

    // Check player defeat
    if (this.playerHp <= 0) {
      res.playerDefeated = true;
    }

    return res;
  }
}
