import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig } from "./fishMesh";
import { getWoodPlankTextures } from "./textures";
import { PLAYER_SKINS, RareCrabInfo, SecretSpotInfo } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y, WorldCollider } from "./worldBuilder";

interface FishingBoatEntity {
  name: string;
  group: THREE.Group;
  orbitCenter: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  hookGroup: THREE.Group;
  lineMesh: THREE.Line;
  hookWorldPos: THREE.Vector3;
  hookDepth: number;
  phase: number;
  cooldown: number;
}

interface CrabEntity {
  info: RareCrabInfo;
  group: THREE.Group;
  leftClaw: THREE.Mesh;
  rightClaw: THREE.Mesh;
  legs: THREE.Mesh[];
  homePos: THREE.Vector3;
  position: THREE.Vector3;
  phase: number;
  halo: THREE.Mesh;
}

interface CurrentStream {
  name: string;
  curve: THREE.CatmullRomCurve3;
  samples: { pos: THREE.Vector3; dir: THREE.Vector3 }[];
  particles: THREE.Points;
  particlePositions: Float32Array;
  particleCount: number;
}

interface SecretEntity {
  info: SecretSpotInfo;
  position: THREE.Vector3;
  orb: THREE.Mesh;
  ring: THREE.Mesh;
  phase: number;
}

interface DistantSchoolGroup {
  center: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  startIndex: number;
  count: number;
}

interface WildAnglerEntity {
  rig: FishRig;
  center: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface WildPufferEntity {
  rig: FishRig;
  center: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  phase: number;
  bounceCooldown: number;
  wasPuffed: boolean;
}

export interface OceanDangerAndLifeEvents {
  caughtByBoat: { boatName: string; hookPos: THREE.Vector3 } | null;
  crabFound: RareCrabInfo | null;
  secretFound: SecretSpotInfo | null;
  currentPush: { name: string; force: THREE.Vector3 } | null;
  pufferBounce: THREE.Vector3 | null;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class OceanLifeAndDangerManager {
  private boats: FishingBoatEntity[] = [];
  private crabs: CrabEntity[] = [];
  private currents: CurrentStream[] = [];
  private secrets: SecretEntity[] = [];
  private wildAnglers: WildAnglerEntity[] = [];
  private wildPuffers: WildPufferEntity[] = [];
  private distantFishMesh: THREE.InstancedMesh;
  private distantSchools: DistantSchoolGroup[] = [];
  private distantOffsets: THREE.Vector3[] = [];
  private distantTick = 0;
  private liveColliders: WorldCollider[] = [];
  private dummy = new THREE.Object3D();

  constructor(
    scene: THREE.Scene,
    foundCrabIds: Set<string>,
    foundSecretIds: Set<string>
  ) {
    const rand = mulberry32(991122);

    this.buildFishingBoats(scene);
    this.buildRareCrabs(scene, foundCrabIds);
    this.buildJetstreamCurrents(scene);
    this.buildSecrets(scene, foundSecretIds);
    this.buildWildAnglers(scene);
    this.buildWildPuffers(scene);
    this.distantFishMesh = this.buildDistantFishSchools(scene, rand);
  }

  private buildWildPuffers(scene: THREE.Scene): void {
    const goldPuffer = PLAYER_SKINS.find((s) => s.id === "puffer")!;
    const royalPuffer = PLAYER_SKINS.find((s) => s.id === "royal_puffer")!;
    const spots = [
      // Coral Lagoon & around spawn so player spots them right away!
      { cx: -88, cz: 58, r: 12, yOff: 6, speed: 0.24, scale: 1.15, royal: false },
      { cx: -122, cz: 32, r: 15, yOff: 7, speed: -0.21, scale: 1.05, royal: false },
      { cx: -65, cz: 78, r: 14, yOff: 8, speed: 0.26, scale: 1.2, royal: true },
      { cx: -30, cz: 62, r: 16, yOff: 7, speed: -0.22, scale: 1.1, royal: false },
      // Fish Village & Dungeon approaches
      { cx: 18, cz: 96, r: 11, yOff: 6, speed: 0.25, scale: 1.15, royal: true },
      { cx: 52, cz: 128, r: 14, yOff: 8, speed: -0.2, scale: 1.25, royal: true },
      { cx: 64, cz: 102, r: 13, yOff: 7, speed: 0.23, scale: 1.05, royal: false },
      // Kelp Forest, Shipwreck Bay & Colosseum Ruins
      { cx: -265, cz: 215, r: 18, yOff: 9, speed: 0.2, scale: 1.3, royal: false },
      { cx: -305, cz: 255, r: 16, yOff: 8, speed: -0.22, scale: 1.15, royal: true },
      { cx: 145, cz: -38, r: 20, yOff: 10, speed: 0.19, scale: 1.25, royal: false },
      { cx: 185, cz: -55, r: 17, yOff: 9, speed: -0.24, scale: 1.1, royal: true },
      { cx: 342, cz: -195, r: 18, yOff: 9, speed: 0.21, scale: 1.3, royal: true },
      { cx: 268, cz: 278, r: 16, yOff: 8, speed: -0.23, scale: 1.2, royal: false },
      { cx: -375, cz: -165, r: 18, yOff: 10, speed: 0.18, scale: 1.25, royal: true },
    ];

    spots.forEach((s, idx) => {
      const rig = createFishRig(s.royal ? royalPuffer : goldPuffer, {
        scale: s.scale,
      });
      const ground = getTerrainHeight(s.cx, s.cz);
      const baseY = Math.min(WATER_SURFACE_Y - 5, ground + s.yOff);
      rig.root.position.set(s.cx + s.r, baseY, s.cz);
      scene.add(rig.root);
      this.wildPuffers.push({
        rig,
        center: new THREE.Vector3(s.cx, 0, s.cz),
        orbitRadius: s.r,
        orbitSpeed: s.speed,
        angle: idx * 0.9,
        baseY,
        phase: idx * 1.4,
        bounceCooldown: 0,
        wasPuffed: false,
      });
    });
  }

  private buildWildAnglers(scene: THREE.Scene): void {
    const anglerSkin = PLAYER_SKINS.find((s) => s.id === "angler")!;
    const patrolSpecs = [
      { cx: -40, cz: -395, r: 46, yOff: 12, speed: 0.16, scale: 2.15 },
      { cx: -105, cz: -390, r: 36, yOff: 15, speed: -0.19, scale: 1.9 },
      { cx: 28, cz: -392, r: 38, yOff: 10, speed: 0.15, scale: 2.35 },
      { cx: -360, cz: 35, r: 40, yOff: 12, speed: 0.17, scale: 2.0 },
      { cx: -385, cz: -175, r: 44, yOff: 9, speed: -0.13, scale: 1.8 },
    ];

    patrolSpecs.forEach((sp, i) => {
      const rig = createFishRig(anglerSkin, { scale: sp.scale });
      const ground = getTerrainHeight(sp.cx, sp.cz);
      const y = ground + sp.yOff;
      rig.root.position.set(sp.cx, y, sp.cz);
      scene.add(rig.root);

      this.wildAnglers.push({
        rig,
        center: new THREE.Vector3(sp.cx, y, sp.cz),
        orbitRadius: sp.r,
        orbitSpeed: sp.speed,
        angle: i * 1.4,
        baseY: y,
        phase: i * 1.7,
      });
    });
  }

  private buildFishingBoats(scene: THREE.Scene): void {
    const boatSpecs = [
      {
        name: "Шхуна «Морской Волк»",
        center: new THREE.Vector3(215, 0, -95),
        radius: 95,
        speed: 0.065,
        depth: 22,
      },
      {
        name: "Баркас «Удачливый Крюк»",
        center: new THREE.Vector3(-210, 0, 120),
        radius: 105,
        speed: -0.06,
        depth: 24,
      },
      {
        name: "Лодка «Старый Рыбак»",
        center: new THREE.Vector3(35, 0, 175),
        radius: 85,
        speed: 0.075,
        depth: 20,
      },
      {
        name: "Катер «Северный Ветер»",
        center: new THREE.Vector3(-185, 0, -210),
        radius: 95,
        speed: 0.06,
        depth: 26,
      },
      {
        name: "Траулер «Волна»",
        center: new THREE.Vector3(245, 0, 200),
        radius: 90,
        speed: -0.07,
        depth: 25,
      },
    ];

    const woodTex = getWoodPlankTextures();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xa47148,
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.28,
      roughness: 0.72,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
    });
    const glassWinMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.14,
      metalness: 0.48,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.55,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.22,
    });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const hatMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
    });
    const baitMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2a55,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const wormMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    });
    const hookMetalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.15,
    });
    const warnRingMat = new THREE.MeshBasicMaterial({
      color: 0xff4d6d,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    boatSpecs.forEach((sp, idx) => {
      const group = new THREE.Group();

      // Textured wooden plank hull + keel + bow + raised gunwale rails + deck benches
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 11.5), hullMat);
      hull.position.y = 0.2;
      const keel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 10.2), redMat);
      keel.position.y = -0.9;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.4, 4), hullMat);
      bow.rotation.y = Math.PI / 4;
      bow.rotation.x = Math.PI / 2;
      bow.position.set(0, 0.2, 7.6);
      const stern = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.5, 0.55), hullMat);
      stern.position.set(0, 0.45, -5.85);
      for (const sx of [-2.48, 2.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 11.6), hullMat);
        rail.position.set(sx, 1.45, 0);
        group.add(rail);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.25, 1.2), hullMat);
      bench.position.set(0, 1.28, 2.2);

      // Detailed White Wheelhouse Cabin with windshield, portholes, lantern, chimney & lifebuoy
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.6), trimMat);
      cabin.position.set(0, 2.25, -1.6);
      const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 4.0), redMat);
      cabinRoof.position.set(0, 3.5, -1.6);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.2), glassWinMat);
      windshield.position.set(0, 2.55, 0.22);
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.4, 8), glassWinMat);
      chimney.position.set(-0.9, 4.2, -2.4);
      const cabGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      cabGlow.position.set(0, 2.6, 0.3);
      const lifebuoy = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 8, 14), redMat);
      lifebuoy.rotation.y = Math.PI / 2;
      lifebuoy.position.set(1.78, 2.35, -1.6);

      // Tall Wooden Mast with billowing triangular sail & red pennant flag
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 8.2, 8), hullMat);
      mast.position.set(0, 5.2, 1.2);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 6), hullMat);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(0, 4.3, -0.7);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.4, 3), sailMat);
      sail.scale.set(0.15, 1, 1.1);
      sail.rotation.y = Math.PI / 2;
      sail.position.set(0, 6.4, 0.2);
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.65), redMat);
      pennant.position.set(0, 9.0, 0.45);
      pennant.rotation.y = Math.PI / 2;

      // Underwater Bronze Stern Rudder & 3-Blade Propeller (visible from below!)
      const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.25), brassMat);
      rudder.position.set(0, -1.35, -5.65);
      const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.6, 8), brassMat);
      propHub.rotation.x = Math.PI / 2;
      propHub.position.set(0, -1.25, -4.85);
      for (let pb = 0; pb < 3; pb++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.35), brassMat);
        blade.position.set(0, -1.25, -4.95);
        blade.rotation.z = (pb / 3) * Math.PI * 2;
        group.add(blade);
      }

      // Upgraded Fisherman with oilskin coat, sou'wester brim hat, face & reeled fishing rod!
      const fisherBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.8, 10), hatMat);
      fisherBody.position.set(1.2, 2.2, 2.8);
      const fisherHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xf1c27d })
      );
      fisherHead.position.set(1.2, 3.35, 2.8);
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 12), hatMat);
      hatBrim.position.set(1.2, 3.65, 2.8);
      const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
      hatDome.position.set(1.2, 3.68, 2.8);
      const rodArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 6), hatMat);
      rodArm.position.set(1.65, 2.6, 3.0);
      rodArm.rotation.z = -1.05;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 6.4, 7), hullMat);
      rod.position.set(3.2, 4.3, 3.5);
      rod.rotation.z = -0.95;
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 10), hookMetalMat);
      reel.rotation.x = Math.PI / 2;
      reel.position.set(2.05, 3.2, 3.3);

      group.add(
        hull,
        keel,
        bow,
        stern,
        bench,
        cabin,
        cabinRoof,
        windshield,
        chimney,
        cabGlow,
        lifebuoy,
        mast,
        boom,
        sail,
        pennant,
        rudder,
        propHub,
        fisherBody,
        fisherHead,
        hatBrim,
        hatDome,
        rodArm,
        rod,
        reel
      );
      scene.add(group);

      // Hanging fishing line + two-tone bobber, curved metallic J-hook, glowing bait worm & warning halo
      const hookGroup = new THREE.Group();
      const bobberTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        baitMat
      );
      const bobberBot = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        trimMat
      );
      const hookCurve = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.11, 8, 16, Math.PI * 1.35),
        hookMetalMat
      );
      hookCurve.position.y = -0.78;
      hookCurve.rotation.z = Math.PI * 0.85;
      for (let w = 0; w < 3; w++) {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), wormMat);
        seg.position.set(0.28 + w * 0.15, -1.05 - w * 0.16, (w % 2 === 0 ? 1 : -1) * 0.1);
        hookGroup.add(seg);
      }
      const warnRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.85, 22), warnRingMat);
      warnRing.rotation.x = Math.PI / 2;
      hookGroup.add(bobberTop, bobberBot, hookCurve, warnRing);
      scene.add(hookGroup);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, -sp.depth, 0),
      ]);
      const lineMesh = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.72,
        })
      );
      scene.add(lineMesh);

      this.boats.push({
        name: sp.name,
        group,
        orbitCenter: sp.center,
        orbitRadius: sp.radius,
        orbitSpeed: sp.speed,
        angle: idx * 1.3,
        hookGroup,
        lineMesh,
        hookWorldPos: new THREE.Vector3(),
        hookDepth: sp.depth,
        phase: idx * 1.7,
        cooldown: 0,
      });
    });
  }

  private buildRareCrabs(
    scene: THREE.Scene,
    foundCrabIds: Set<string>
  ): void {
    const specs: {
      id: string;
      name: string;
      rarity: RareCrabInfo["rarity"];
      color: string;
      reward: number;
      zone: string;
      x: number;
      z: number;
    }[] = [
      {
        id: "crab_coral",
        name: "Коралловый краб",
        rarity: "обычный",
        color: "#ff595e",
        reward: 4,
        zone: "Коралловая Лагуна",
        x: 24,
        z: 22,
      },
      {
        id: "crab_sand",
        name: "Песчаный бегун",
        rarity: "обычный",
        color: "#f4a261",
        reward: 4,
        zone: "Коралловая Лагуна",
        x: -38,
        z: 28,
      },
      {
        id: "crab_emerald",
        name: "Изумрудный отшельник",
        rarity: "редкий",
        color: "#10b981",
        reward: 6,
        zone: "Гигантский Лес Водорослей",
        x: -292,
        z: 248,
      },
      {
        id: "crab_kelp",
        name: "Моховой краб-паук",
        rarity: "редкий",
        color: "#34d399",
        reward: 6,
        zone: "Гигантский Лес Водорослей",
        x: -245,
        z: 198,
      },
      {
        id: "crab_pirate",
        name: "Пиратский золотой краб",
        rarity: "эпический",
        color: "#fbbf24",
        reward: 10,
        zone: "Бухта Затонувших Кораблей",
        x: 158,
        z: -34,
      },
      {
        id: "crab_sapphire",
        name: "Сапфировый храмовый краб",
        rarity: "эпический",
        color: "#38bdf8",
        reward: 10,
        zone: "Цитадель Посейдона",
        x: -388,
        z: -178,
      },
      {
        id: "crab_marble",
        name: "Мраморный краб-страж",
        rarity: "редкий",
        color: "#fb7185",
        reward: 7,
        zone: "Руины Затонувшего Города",
        x: 358,
        z: -202,
      },
      {
        id: "crab_lava",
        name: "Термальный рубиновый краб",
        rarity: "эпический",
        color: "#f43f5e",
        reward: 10,
        zone: "Долина Термальных Гейзеров",
        x: 292,
        z: 288,
      },
      {
        id: "crab_abyss_crystal",
        name: "Кристальный краб Бездны",
        rarity: "легендарный",
        color: "#c084fc",
        reward: 16,
        zone: "Бездонная Расщелина",
        x: -38,
        z: -395,
      },
      {
        id: "crab_abyss_king",
        name: "Король Глубокой Расщелины",
        rarity: "легендарный",
        color: "#00f5d4",
        reward: 18,
        zone: "Бездонная Расщелина",
        x: -358,
        z: 42,
      },
    ];

    const bodyGeo = new THREE.SphereGeometry(0.9, 14, 10);
    bodyGeo.scale(1.25, 0.52, 0.95);
    const clawGeo = new THREE.SphereGeometry(0.42, 10, 8);
    clawGeo.scale(1.35, 0.72, 0.78);
    const legGeo = new THREE.CylinderGeometry(0.07, 0.04, 1.05, 6);
    legGeo.translate(0, -0.5, 0);
    const haloGeo = new THREE.RingGeometry(1.3, 1.6, 22);

    specs.forEach((s, idx) => {
      const ground = getTerrainHeight(s.x, s.z);
      const found = foundCrabIds.has(s.id);
      const group = new THREE.Group();
      group.position.set(s.x, ground + 0.55, s.z);
      const scale =
        s.rarity === "легендарный" ? 1.55 : s.rarity === "эпический" ? 1.3 : 1.05;
      group.scale.setScalar(scale);

      const mat = new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity:
          s.rarity === "легендарный" ? 0.85 : s.rarity === "эпический" ? 0.4 : 0.15,
        roughness: 0.22,
        metalness: s.rarity === "эпический" ? 0.45 : 0.15,
      });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

      const body = new THREE.Mesh(bodyGeo, mat);
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8), mat);
      ridge.scale.set(1.15, 0.35, 0.85);
      ridge.position.y = 0.28;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8), bellyMat);
      belly.scale.set(1.12, 0.28, 0.85);
      belly.position.y = -0.24;
      group.add(body, ridge, belly);

      // Glowing Crystal Crown Spikes on Epic & Legendary Crabs!
      if (s.rarity === "эпический" || s.rarity === "легендарный") {
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: s.rarity === "легендарный" ? 0xfacc15 : s.color,
          emissiveIntensity: 1.4,
          roughness: 0.15,
        });
        for (let k = -1; k <= 1; k++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48 - Math.abs(k) * 0.1, 5), crownMat);
          spike.position.set(k * 0.34, 0.56, -0.05);
          spike.rotation.z = -k * 0.25;
          group.add(spike);
        }
      }

      // Expressive Eyestalks with white sclera, dark pupil & glint
      const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 6), mat);
        stalk.position.set(side * 0.36, 0.42, 0.65);
        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), scleraMat);
        sclera.position.set(side * 0.36, 0.64, 0.68);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
        pupil.position.set(side * 0.36, 0.65, 0.78);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 5), scleraMat);
        glint.position.set(side * 0.36 + 0.03, 0.69, 0.83);
        group.add(stalk, sclera, pupil, glint);
      }

      // Articulated Waving Pincers with forearm + upper/lower curved claw tips
      const leftClaw = new THREE.Mesh(clawGeo, mat);
      leftClaw.position.set(1.15, 0.15, 0.85);
      const rightClaw = new THREE.Mesh(clawGeo, mat);
      rightClaw.position.set(-1.15, 0.15, 0.85);
      for (const [side, claw] of [
        [1, leftClaw],
        [-1, rightClaw],
      ] as [number, THREE.Mesh][]) {
        const tipUp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 6), mat);
        tipUp.rotation.z = side * 0.95;
        tipUp.position.set(side * -0.2, 0.22, 0.28);
        const tipLow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 6), mat);
        tipLow.rotation.z = side * 1.35;
        tipLow.position.set(side * -0.18, -0.05, 0.3);
        claw.add(tipUp, tipLow);
      }
      group.add(leftClaw, rightClaw);

      // 6 skittering legs
      const legs: THREE.Mesh[] = [];
      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(legGeo, mat);
          leg.position.set(side * 0.85, 0.0, -0.35 + l * 0.35);
          leg.rotation.z = side * -0.78;
          group.add(leg);
          legs.push(leg);
        }
      }

      const halo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({
          color: s.color,
          transparent: true,
          opacity: found ? 0 : 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.3;
      halo.visible = !found;
      group.add(halo);

      scene.add(group);
      this.crabs.push({
        info: {
          id: s.id,
          name: s.name,
          rarity: s.rarity,
          color: s.color,
          reward: s.reward,
          zone: s.zone,
          found,
        },
        group,
        leftClaw,
        rightClaw,
        legs,
        homePos: new THREE.Vector3(s.x, ground + 0.55, s.z),
        position: group.position,
        phase: idx * 1.15,
        halo,
      });
    });
  }

  private buildJetstreamCurrents(scene: THREE.Scene): void {
    // 4 sweeping natural currents connecting the non-star archipelago!
    const defs: { name: string; pts: [number, number, number][] }[] = [
      {
        name: "Восточный поток через Галеон",
        pts: [
          [-55, 18, 22],
          [55, 22, -12],
          [165, 20, -45],
          [275, 18, -135],
          [348, 16, -198],
        ],
      },
      {
        name: "Западный поток к Цитадели",
        pts: [
          [-155, 18, 12],
          [-235, 22, -58],
          [-315, 20, -125],
          [-378, 14, -175],
        ],
      },
      {
        name: "Северный поток к Расщелине",
        pts: [
          [-95, 20, -25],
          [-78, 18, -148],
          [-55, 8, -268],
          [-42, -16, -372],
        ],
      },
      {
        name: "Южный океанский дрифт",
        pts: [
          [-270, 16, 228],
          [-85, 20, 295],
          [115, 22, 315],
          [268, 16, 285],
        ],
      },
    ];

    defs.forEach((def) => {
      const curve = new THREE.CatmullRomCurve3(
        def.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      );

      // Pre-sample 28 segments for fast O(1) jetstream collision
      const samples: { pos: THREE.Vector3; dir: THREE.Vector3 }[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        samples.push({
          pos: curve.getPointAt(u),
          dir: curve.getTangentAt(u).normalize(),
        });
      }

      // Translucent flowing ribbon tube + sparkling rushing particles
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 4.2, 10, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));

      const particleCount = 120;
      const particlePositions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const p = curve.getPointAt(i / particleCount);
        particlePositions[i * 3] = p.x;
        particlePositions[i * 3 + 1] = p.y;
        particlePositions[i * 3 + 2] = p.z;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(particlePositions, 3)
      );
      const particles = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({
          color: 0xb8fbff,
          size: 0.65,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      scene.add(particles);

      this.currents.push({
        name: def.name,
        curve,
        samples,
        particles,
        particlePositions,
        particleCount,
      });
    });
  }

  private buildSecrets(
    scene: THREE.Scene,
    foundSecretIds: Set<string>
  ): void {
    const specs: {
      id: string;
      name: string;
      lore: string;
      zone: string;
      reward: number;
      x: number;
      z: number;
      yOffset: number;
    }[] = [
      {
        id: "sec_trench_heart",
        name: "Тайник Фиолетовой Бездны",
        lore: "Спрятанная кристаллическая каверна на самом дне расщелины на глубине более 100 м.",
        zone: "Бездонная Расщелина",
        reward: 15,
        x: -36,
        z: -392,
        yOffset: 2.5,
      },
      {
        id: "sec_ship_hold",
        name: "Тайный трюм капитана",
        lore: "Потайная ниша под кормой затонувшего пиратского галеона с мешочком жемчуга.",
        zone: "Бухта Затонувших Кораблей",
        reward: 10,
        x: 174,
        z: -48,
        yOffset: 2.2,
      },
      {
        id: "sec_temple_vault",
        name: "Алтарь Шёпота",
        lore: "Забытая ниша за колоннами Цитадели Посейдона.",
        zone: "Цитадель Посейдона",
        reward: 10,
        x: -408,
        z: -192,
        yOffset: 2.5,
      },
      {
        id: "sec_kelp_grotto",
        name: "Грот Старых Сомов",
        lore: "Уютное убежище в самой гуще гигантских водорослей.",
        zone: "Гигантский Лес Водорослей",
        reward: 9,
        x: -318,
        z: 262,
        yOffset: 2.4,
      },
      {
        id: "sec_colosseum_arch",
        name: "Ложа Императора",
        lore: "Секретный тайник под обрушенной аркой Затонувшего Амфитеатра.",
        zone: "Руины Затонувшего Города",
        reward: 11,
        x: 378,
        z: -218,
        yOffset: 2.8,
      },
    ];

    const orbGeo = new THREE.OctahedronGeometry(0.95, 1);
    const ringGeo = new THREE.TorusGeometry(1.55, 0.08, 8, 28);

    specs.forEach((s, idx) => {
      const ground = getTerrainHeight(s.x, s.z);
      const found = foundSecretIds.has(s.id);
      const pos = new THREE.Vector3(s.x, ground + s.yOffset, s.z);

      const orb = new THREE.Mesh(
        orbGeo,
        new THREE.MeshStandardMaterial({
          color: 0xe879f9,
          emissive: 0xc026d3,
          emissiveIntensity: 1.4,
          roughness: 0.1,
          transparent: true,
          opacity: found ? 0.25 : 0.92,
        })
      );
      orb.position.copy(pos);

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf5d0fe,
          transparent: true,
          opacity: found ? 0 : 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.position.copy(pos);
      ring.visible = !found;

      scene.add(orb, ring);
      this.secrets.push({
        info: {
          id: s.id,
          name: s.name,
          lore: s.lore,
          zone: s.zone,
          reward: s.reward,
          found,
        },
        position: pos,
        orb,
        ring,
        phase: idx * 1.4,
      });
    });
  }

  private buildDistantFishSchools(
    scene: THREE.Scene,
    rand: () => number
  ): THREE.InstancedMesh {
    // 520 sleek fish silhouettes (with pinched tail & streamlined body) gliding in the mid-to-far distance!
    const schoolCount = 14;
    const perSchool = 38;
    const totalCount = schoolCount * perSchool;

    // Sculpted fish silhouette with tapered nose (+Z), thin lateral profile, pinched peduncle & flaring tail (-Z)!
    const geo = new THREE.SphereGeometry(0.42, 10, 7);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const zNorm = (z / 0.42 + 1) * 0.5; // 0 at tail, 1 at nose
      // Flared tail fin near zNorm < 0.22, narrow waist at 0.28, sleek body at 0.65
      const heightMult =
        zNorm < 0.22
          ? 1.55 * (1 - zNorm * 2.5) + 0.35
          : 1.15 * Math.sin(Math.pow(zNorm, 0.7) * Math.PI) + 0.15;
      const widthMult =
        zNorm < 0.25 ? 0.14 : 0.38 * Math.sin(Math.pow(zNorm, 0.75) * Math.PI);
      pos.setXYZ(i, x * widthMult * 1.4, y * heightMult * 1.35, z * 3.1);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x0e4f6b,
      emissiveIntensity: 0.42,
      roughness: 0.26,
      metalness: 0.35,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, totalCount);
    const schoolPalette = [
      new THREE.Color("#7ef9ff"),
      new THREE.Color("#fde047"),
      new THREE.Color("#fb7185"),
      new THREE.Color("#38bdf8"),
      new THREE.Color("#34d399"),
      new THREE.Color("#c084fc"),
      new THREE.Color("#fb923c"),
    ];

    for (let s = 0; s < schoolCount; s++) {
      const a = (s / schoolCount) * Math.PI * 2 + 0.35;
      // Place schools cleanly out in the mid-and-far ocean (85..245m) so they shimmer in the distance!
      const ringDist = s < 6 ? 115 + s * 22 : 245 + (s - 6) * 28;
      const cx = Math.cos(a) * ringDist;
      const cz = Math.sin(a) * ringDist;
      const color = schoolPalette[s % schoolPalette.length];

      this.distantSchools.push({
        center: new THREE.Vector3(cx, 0, cz),
        orbitRadius: 28 + (s % 4) * 12,
        orbitSpeed: (s % 2 === 0 ? 1 : -1) * (0.14 + (s % 4) * 0.03),
        angle: a,
        baseY: 14 + (s % 4) * 6.5,
        startIndex: s * perSchool,
        count: perSchool,
      });

      for (let k = 0; k < perSchool; k++) {
        const idx = s * perSchool + k;
        mesh.setColorAt(idx, color);
        this.distantOffsets.push(
          new THREE.Vector3(
            (rand() - 0.5) * 20,
            (rand() - 0.5) * 7.0,
            (rand() - 0.5) * 24
          )
        );
      }
    }

    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    return mesh;
  }

  public getCrabs(): RareCrabInfo[] {
    return this.crabs.map((c) => ({ ...c.info }));
  }

  public getSecrets(): SecretSpotInfo[] {
    return this.secrets.map((s) => ({ ...s.info }));
  }

  public getCrabMapData(): {
    x: number;
    z: number;
    found: boolean;
    rare: boolean;
  }[] {
    return this.crabs.map((c) => ({
      x: c.position.x,
      z: c.position.z,
      found: c.info.found,
      rare: c.info.rarity !== "обычный",
    }));
  }

  public getBoatMapData(): { x: number; z: number }[] {
    return this.boats.map((b) => ({
      x: b.group.position.x,
      z: b.group.position.z,
    }));
  }

  public getWildColliders(): WorldCollider[] {
    return this.liveColliders;
  }

  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    canBeCaught: boolean
  ): OceanDangerAndLifeEvents {
    let caughtByBoat: { boatName: string; hookPos: THREE.Vector3 } | null =
      null;
    let crabFound: RareCrabInfo | null = null;
    let secretFound: SecretSpotInfo | null = null;
    let currentPush: { name: string; force: THREE.Vector3 } | null = null;
    let pufferBounce: THREE.Vector3 | null = null;

    // 1. Update Fishing Boats & Dangling Baited Hooks (plus live hull colliders!)
    this.liveColliders.length = 0;
    for (const b of this.boats) {
      if (b.cooldown > 0) b.cooldown -= dt;
      b.angle += dt * b.orbitSpeed;
      const bx = b.orbitCenter.x + Math.cos(b.angle) * b.orbitRadius;
      const bz = b.orbitCenter.z + Math.sin(b.angle) * b.orbitRadius;
      const waveY = WATER_SURFACE_Y + Math.sin(time * 1.6 + b.phase) * 0.45;
      b.group.position.set(bx, waveY, bz);

      const dir = Math.sign(b.orbitSpeed);
      const tx = -Math.sin(b.angle) * dir;
      const tz = Math.cos(b.angle) * dir;
      b.group.rotation.y = Math.atan2(tx, tz);
      b.group.rotation.z = Math.sin(time * 1.4 + b.phase) * 0.05;

      const sinY = Math.abs(Math.sin(b.group.rotation.y));
      const cosY = Math.abs(Math.cos(b.group.rotation.y));
      this.liveColliders.push({
        x: bx,
        y: waveY,
        z: bz,
        rx: 3.2 * cosY + 6.2 * sinY,
        ry: 1.8,
        rz: 6.2 * cosY + 3.2 * sinY,
      });

      // Dangling hook gently bobbing below the fishing rod
      const hx = bx + Math.cos(b.group.rotation.y) * 4.5 + Math.sin(time + b.phase) * 1.1;
      const hz = bz - Math.sin(b.group.rotation.y) * 4.5 + Math.cos(time + b.phase) * 1.1;
      const hy =
        WATER_SURFACE_Y -
        b.hookDepth +
        Math.sin(time * 1.2 + b.phase) * 2.8;
      b.hookWorldPos.set(hx, hy, hz);
      b.hookGroup.position.copy(b.hookWorldPos);
      b.hookGroup.rotation.y = time * 1.8;

      // Update fishing line from rod tip down to hook IN PLACE (zero allocations!)
      const linePos = b.lineMesh.geometry.attributes.position as THREE.BufferAttribute;
      linePos.setXYZ(0, bx, waveY + 4.8, bz);
      linePos.setXYZ(1, hx, hy, hz);
      linePos.needsUpdate = true;

      // Check if player fish swims right onto the baited hook!
      if (
        canBeCaught &&
        b.cooldown <= 0 &&
        playerPos.distanceTo(b.hookWorldPos) < 3.4
      ) {
        b.cooldown = 14;
        caughtByBoat = {
          boatName: b.name,
          hookPos: b.hookWorldPos.clone(),
        };
      }
    }

    // 2. Scuttling Rare Crabs
    for (const c of this.crabs) {
      const scuttle = Math.sin(time * 1.3 + c.phase) * 2.8;
      c.position.x = c.homePos.x + scuttle;
      c.position.y = getTerrainHeight(c.position.x, c.position.z) + 0.55;
      c.leftClaw.rotation.z = Math.sin(time * 4.2 + c.phase) * 0.35;
      c.rightClaw.rotation.z = -Math.sin(time * 4.2 + c.phase + 0.6) * 0.35;

      for (let i = 0; i < c.legs.length; i++) {
        c.legs[i].rotation.x = Math.sin(time * 8 + i + c.phase) * 0.25;
      }

      if (!c.info.found) {
        c.halo.scale.setScalar(0.95 + Math.sin(time * 3.5 + c.phase) * 0.14);
        if (playerPos.distanceTo(c.position) < 4.5) {
          c.info.found = true;
          c.halo.visible = false;
          crabFound = { ...c.info };
        }
      }
    }

    // 3. Underwater Jetstream Currents (Потоки)
    for (const cur of this.currents) {
      const flow = ((time * 0.18) % 1 + 1) % 1;
      for (let i = 0; i < cur.particleCount; i++) {
        const u = THREE.MathUtils.clamp(
          ((i / cur.particleCount + flow) % 1 + 1) % 1,
          0,
          0.9999
        );
        const pt = cur.curve.getPointAt(u);
        const angle = i * 1.7 + time * 3.0;
        cur.particlePositions[i * 3] = pt.x + Math.cos(angle) * 2.2;
        cur.particlePositions[i * 3 + 1] = pt.y + Math.sin(angle) * 2.2;
        cur.particlePositions[i * 3 + 2] = pt.z + Math.sin(angle * 0.7) * 2.2;
      }
      cur.particles.geometry.attributes.position.needsUpdate = true;

      if (!currentPush) {
        for (const s of cur.samples) {
          if (playerPos.distanceToSquared(s.pos) < 64) {
            // Inside 8m current tunnel!
            currentPush = {
              name: cur.name,
              force: s.dir.clone().multiplyScalar(28),
            };
            break;
          }
        }
      }
    }

    // 4. Hidden Secret Caches (Секретки)
    for (const sec of this.secrets) {
      sec.orb.rotation.y = time * 1.2 + sec.phase;
      sec.orb.position.y =
        sec.position.y + Math.sin(time * 2.2 + sec.phase) * 0.35;
      if (!sec.info.found) {
        sec.ring.rotation.x = time * 0.9 + sec.phase;
        sec.ring.rotation.y = time * 1.1;
        if (playerPos.distanceTo(sec.position) < 4.8) {
          sec.info.found = true;
          sec.ring.visible = false;
          (sec.orb.material as THREE.MeshStandardMaterial).opacity = 0.22;
          secretFound = { ...sec.info };
        }
      }
    }

    // 5. Patrol Wild Deep-Sea Anglerfish in the dark Abyssal Trenches!
    for (const a of this.wildAnglers) {
      a.angle += dt * a.orbitSpeed;
      const ax = a.center.x + Math.cos(a.angle) * a.orbitRadius;
      const az = a.center.z + Math.sin(a.angle) * a.orbitRadius;
      const ay =
        Math.max(getTerrainHeight(ax, az) + 4, a.baseY) +
        Math.sin(time * 0.7 + a.phase) * 2.5;
      a.rig.root.position.set(ax, ay, az);
      const dir = Math.sign(a.orbitSpeed);
      a.rig.root.rotation.y = Math.atan2(
        -Math.sin(a.angle) * dir,
        Math.cos(a.angle) * dir
      );
      animateFishRig(a.rig, dt, 0.52);
      this.liveColliders.push({
        x: ax,
        y: ay,
        z: az,
        rx: 2.2,
        ry: 2.0,
        rz: 2.8,
      });
    }

    // 5b. Wild Interactive Inflating Pufferfish (Дикие Фугу)!
    // They puff up HUGE with defensive spines whenever you swim near, and playfully bounce you if touched!
    for (const pf of this.wildPuffers) {
      if (pf.bounceCooldown > 0) pf.bounceCooldown -= dt;
      pf.angle += dt * pf.orbitSpeed;
      const px = pf.center.x + Math.cos(pf.angle) * pf.orbitRadius;
      const pz = pf.center.z + Math.sin(pf.angle) * pf.orbitRadius;
      const py =
        Math.max(getTerrainHeight(px, pz) + 3.2, pf.baseY) +
        Math.sin(time * 1.4 + pf.phase) * 1.4;
      pf.rig.root.position.set(px, py, pz);
      const dir = Math.sign(pf.orbitSpeed);
      pf.rig.root.rotation.y = Math.atan2(
        -Math.sin(pf.angle) * dir,
        Math.cos(pf.angle) * dir
      );

      const dist = pf.rig.root.position.distanceTo(playerPos);
      const scared = dist < 13.5 ? 1 : 0;
      animateFishRig(pf.rig, dt, scared ? 0.85 : 0.35, 0, scared);

      if (dist < 3.6 && pf.bounceCooldown <= 0) {
        pf.bounceCooldown = 1.6;
        pufferBounce = playerPos
          .clone()
          .sub(pf.rig.root.position)
          .normalize()
          .multiplyScalar(22);
      }
    }

    // 6. Animate 520+ Clearly Visible Distant Fish Schools (matrix upload throttled to every 2nd frame!)
    const updateDistantMatrices = (this.distantTick++ & 1) === 0;
    for (const sch of this.distantSchools) {
      sch.angle += dt * sch.orbitSpeed;
      if (!updateDistantMatrices) continue;
      const cx = sch.center.x + Math.cos(sch.angle) * sch.orbitRadius;
      const cz = sch.center.z + Math.sin(sch.angle) * sch.orbitRadius;
      const dir = Math.sign(sch.orbitSpeed);
      const heading = Math.atan2(
        -Math.sin(sch.angle) * dir,
        Math.cos(sch.angle) * dir
      );

      for (let k = 0; k < sch.count; k++) {
        const idx = sch.startIndex + k;
        const off = this.distantOffsets[idx];
        this.dummy.position.set(
          cx + off.x + Math.sin(time * 1.8 + idx) * 1.2,
          sch.baseY + off.y + Math.cos(time * 1.4 + idx) * 0.9,
          cz + off.z + Math.cos(time * 1.6 + idx) * 1.2
        );
        this.dummy.rotation.set(
          0,
          heading + Math.sin(time * 3.2 + idx) * 0.16,
          0
        );
        this.dummy.scale.setScalar(0.95 + (idx % 4) * 0.25);
        this.dummy.updateMatrix();
        this.distantFishMesh.setMatrixAt(idx, this.dummy.matrix);
      }
    }
    if (updateDistantMatrices) {
      this.distantFishMesh.instanceMatrix.needsUpdate = true;
    }

    return { caughtByBoat, crabFound, secretFound, currentPush, pufferBounce };
  }
}
