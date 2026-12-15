import * as THREE from "three";
import { getSoftBokehTexture } from "./visualEffects";
import { getTerrainHeight, WATER_SURFACE_Y, WorldCollider } from "./worldBuilder";

interface AnimatedClam {
  topShell: THREE.Group;
  pearl: THREE.Mesh;
  phase: number;
}

interface MessageBottle {
  id: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  note: string;
  found: boolean;
  phase: number;
}

interface FloatingDuck {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  phase: number;
}

interface LivingAnemone {
  tentacles: THREE.Mesh[];
  phase: number;
}

const BOTTLE_NOTES: string[] = [
  "Записка в бутылке: «День 42 — Краб-Отшельник угнал мой компас. Теперь плыву по звёздам!»",
  "Записка в бутылке: «Говорят, в Каньоне Левиафана спрятаны кристаллы дороже короны!»",
  "Записка в бутылке: «Не пускай Бродягу-Рваный Плавник ночевать... или сначала купи мыло!»",
  "Записка в бутылке: «На жёлтой субмарине на востоке до сих пор крутится винт!»",
  "Записка в бутылке: «В Ледяной Лагуне вода такая чистая, что видно дно сквозь айсберги!»",
  "Записка в бутылке: «В Грибном Гроте ночью грибы светятся ярче ярмарочного маяка!»",
  "Записка в бутылке: «Король-Жаба в Подземелье обожает загадки, но терпеть не может Гидро-Волну!»",
  "Записка в бутылке: «Кто найдёт все 10 бутылок — тот настоящий Капитан Семи Морей!»",
  "Записка в бутылке: «Фугу-Кузнец Пых секретно мечтает стать певцом на Колесе Обозрения!»",
  "Записка в бутылке: «Если прыгнуть выше волн, можно поздороваться с жёлтыми уточками на поверхности!»",
];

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

export class WorldDetailsManager {
  public readonly colliders: WorldCollider[] = [];
  private subPropeller?: THREE.Group;
  private clams: AnimatedClam[] = [];
  private bottles: MessageBottle[] = [];
  private ducks: FloatingDuck[] = [];
  private anemones: LivingAnemone[] = [];
  private sporePoints?: THREE.Points;

  constructor(scene: THREE.Scene) {
    const rand = mulberry32(777333);
    this.buildIceLagoonBiome(scene, rand);
    this.buildSubmarineBayBiome(scene, rand);
    this.buildMushroomGrottoBiome(scene, rand);
    this.buildQuirkyMicroDetails(scene, rand);
    this.buildInteractiveBottles(scene);
  }

  private buildIceLagoonBiome(scene: THREE.Scene, rand: () => number): void {
    // NEW BIOME 1: Ледяная Лагуна Айсбергов (-310, -340)
    const cx = -310;
    const cz = -340;
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbaf3ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.84,
      roughness: 0.12,
      metalness: 0.2,
    });
    const deepIceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.25,
    });

    // 10 Towering Translucent Underwater Icebergs plunging down from the surface!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rand() * 0.4;
      const dist = 16 + rand() * 58;
      const ix = cx + Math.cos(a) * dist;
      const iz = cz + Math.sin(a) * dist;

      const berg = new THREE.Group();
      const topR = 7 + rand() * 7;
      const height = 28 + rand() * 24;
      // Inverted faceted underwater iceberg keel hanging down from surface!
      const keel = new THREE.Mesh(
        new THREE.ConeGeometry(topR, height, 7),
        iceMat
      );
      keel.rotation.x = Math.PI;
      keel.position.y = WATER_SURFACE_Y - height * 0.42;

      // Snow-capped iceberg peak sticking ABOVE the water surface!
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(topR * 0.85, 11 + rand() * 8, 7),
        new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.45 })
      );
      peak.position.y = WATER_SURFACE_Y + 4;

      berg.position.set(ix, 0, iz);
      berg.rotation.y = rand() * Math.PI * 2;
      berg.add(keel, peak);
      scene.add(berg);

      this.colliders.push({
        x: ix,
        y: WATER_SURFACE_Y - height * 0.35,
        z: iz,
        rx: topR * 0.72,
        ry: height * 0.48,
        rz: topR * 0.72,
      });
    }

    // 14 Glowing Frost Crystal Spires on the Ice Lagoon floor
    for (let i = 0; i < 14; i++) {
      const x = cx + (rand() - 0.5) * 125;
      const z = cz + (rand() - 0.5) * 125;
      const y = getTerrainHeight(x, z);
      const spire = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.2 + rand() * 2.5, 0),
        deepIceMat
      );
      spire.scale.set(0.65, 2.5, 0.65);
      spire.position.set(x, y + 3.2, z);
      spire.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4);
      scene.add(spire);
    }

    const iceLight = new THREE.PointLight(0x7dd3fc, 2.8, 95, 1.2);
    iceLight.position.set(cx, 12, cz);
    scene.add(iceLight);
  }

  private buildSubmarineBayBiome(scene: THREE.Scene, rand: () => number): void {
    // NEW BIOME 2: Бухта Затонувшей Субмарины (340, 115)
    const cx = 340;
    const cz = 115;
    const gy = getTerrainHeight(cx, cz);

    // MASSIVE DETAILED 3D VINTAGE YELLOW SUBMARINE!
    const sub = new THREE.Group();
    sub.position.set(cx, gy + 5.5, cz);
    sub.rotation.set(0.08, -0.75, 0.14);

    const yellowHull = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x422006,
      emissiveIntensity: 0.25,
      roughness: 0.38,
      metalness: 0.48,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.25,
      metalness: 0.8,
    });
    const rustMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.85,
      metalness: 0.35,
    });
    const glowWin = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
    });

    // Main cylindrical pressure hull + rounded bow & stern domes
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(5.4, 5.4, 24, 22),
      yellowHull
    );
    hull.rotation.z = Math.PI / 2;
    const bow = new THREE.Mesh(new THREE.SphereGeometry(5.4, 20, 14), yellowHull);
    bow.position.x = 12;
    const stern = new THREE.Mesh(new THREE.ConeGeometry(5.4, 9.5, 18), yellowHull);
    stern.rotation.z = Math.PI / 2;
    stern.position.x = -16.5;

    // Conning tower + brass periscope!
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.2, 7.2, 16),
      yellowHull
    );
    tower.position.set(2.5, 7.2, 0);
    const periStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 6.2, 10),
      brassMat
    );
    periStem.position.set(2.5, 12.8, 0);
    const periHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.8, 10),
      brassMat
    );
    periHead.rotation.z = Math.PI / 2;
    periHead.position.set(3.2, 15.6, 0);
    sub.add(hull, bow, stern, tower, periStem, periHead);

    // 8 Glowing Round Portholes along both sides of the Submarine!
    for (const side of [-1, 1]) {
      for (let w = -8; w <= 8; w += 5.2) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.15, 0.22, 8, 16),
          brassMat
        );
        ring.position.set(w, 0.8, side * 5.35);
        const glass = new THREE.Mesh(new THREE.CircleGeometry(1.05, 14), glowWin);
        glass.position.set(w, 0.8, side * 5.4);
        sub.add(ring, glass);
      }
      // Diving hydroplane fins
      const fin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 4.4), rustMat);
      fin.position.set(8.5, -0.5, side * 5.8);
      sub.add(fin);
    }

    // Spinning 4-Blade Brass Propeller at the Stern!
    this.subPropeller = new THREE.Group();
    this.subPropeller.position.set(-21.6, 0, 0);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), brassMat);
    this.subPropeller.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 5.2, 1.4),
        brassMat
      );
      blade.rotation.x = (b / 4) * Math.PI * 2;
      this.subPropeller.add(blade);
    }
    sub.add(this.subPropeller);

    // Glowing yellow headlamp spotlight illuminating the bay floor
    const subLight = new THREE.PointLight(0x38bdf8, 3.2, 65, 1.25);
    subLight.position.set(17.5, 0, 0);
    sub.add(subLight);
    scene.add(sub);

    this.colliders.push({
      x: cx,
      y: gy + 6.0,
      z: cz,
      rx: 13.5,
      ry: 7.2,
      rz: 13.5,
    });

    // Anchor Graveyard & Sunken Cannons surrounding the Submarine Bay!
    for (let i = 0; i < 8; i++) {
      const ax = cx + (rand() - 0.5) * 115;
      const az = cz + (rand() - 0.5) * 115;
      if (Math.hypot(ax - cx, az - cz) < 22) continue;
      const ay = getTerrainHeight(ax, az);
      const anchor = this.createAnchorMesh(rustMat);
      anchor.position.set(ax, ay + 2.2, az);
      anchor.rotation.set(0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.6);
      anchor.scale.setScalar(1.3 + rand() * 0.9);
      scene.add(anchor);
    }
  }

  private buildMushroomGrottoBiome(scene: THREE.Scene, rand: () => number): void {
    // NEW BIOME 3: Грибной Грот Биолюминесценции (115, -325)
    const cx = 115;
    const cz = -325;
    const capColors = [0xe879f9, 0x22d3ee, 0xa855f7, 0xf472b6, 0x34d399];
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x334155,
      emissiveIntensity: 0.35,
      roughness: 0.55,
    });

    // 18 Giant Glowing Spotted Bioluminescent Mushrooms!
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rand() * 0.3;
      const d = 10 + rand() * 62;
      const mx = cx + Math.cos(a) * d;
      const mz = cz + Math.sin(a) * d;
      const my = getTerrainHeight(mx, mz);

      const col = capColors[i % capColors.length];
      const h = 7 + rand() * 14;
      const capR = 3.2 + rand() * 5.2;

      const mGrp = new THREE.Group();
      mGrp.position.set(mx, my - 0.5, mz);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(capR * 0.22, capR * 0.36, h, 10),
        stemMat
      );
      stem.position.y = h * 0.5;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(capR, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.92,
          roughness: 0.25,
          side: THREE.DoubleSide,
        })
      );
      cap.scale.set(1, 0.58, 1);
      cap.position.y = h;
      // Glowing white-gold dots on mushroom cap!
      const spotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (let sp = 0; sp < 6; sp++) {
        const sa = (sp / 6) * Math.PI * 2;
        const spot = new THREE.Mesh(
          new THREE.SphereGeometry(capR * 0.13, 6, 6),
          spotMat
        );
        spot.position.set(
          Math.cos(sa) * capR * 0.65,
          h + capR * 0.36,
          Math.sin(sa) * capR * 0.65
        );
        mGrp.add(spot);
      }
      mGrp.add(stem, cap);
      scene.add(mGrp);

      if (capR > 5.0) {
        this.colliders.push({
          x: mx,
          y: my + h * 0.5,
          z: mz,
          rx: capR * 0.38,
          ry: h * 0.52,
          rz: capR * 0.38,
        });
      }
    }

    // Floating Neon Bioluminescent Spores Cloud!
    const sporeCount = 260;
    const sporePos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      sporePos[i * 3] = cx + (rand() - 0.5) * 140;
      sporePos[i * 3 + 1] = getTerrainHeight(cx, cz) + 4 + rand() * 34;
      sporePos[i * 3 + 2] = cz + (rand() - 0.5) * 140;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.BufferAttribute(sporePos, 3));
    this.sporePoints = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({
        color: 0xf0abfc,
        map: getSoftBokehTexture(),
        size: 1.25,
        transparent: true,
        opacity: 0.9,
        alphaTest: 0.01,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(this.sporePoints);

    const gLight = new THREE.PointLight(0xe879f9, 3.2, 95, 1.2);
    gLight.position.set(cx, getTerrainHeight(cx, cz) + 18, cz);
    scene.add(gLight);
  }

  private createAnchorMesh(mat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8), mat);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 7), mat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.4;
    const curve = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.2, 7, 14, Math.PI),
      mat
    );
    curve.rotation.z = Math.PI;
    curve.position.y = -0.8;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 12), mat);
    ring.position.y = 2.4;
    g.add(shaft, bar, curve, ring);
    return g;
  }

  private buildQuirkyMicroDetails(scene: THREE.Scene, rand: () => number): void {
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.78,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.55,
    });

    // 1. 12 Giant Animated Opening/Closing Pearl Clams!
    const clamMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0x831843,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x67e8f9,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const dist = 35 + rand() * 240;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const y = getTerrainHeight(x, z);

      const clam = new THREE.Group();
      clam.position.set(x, y + 0.4, z);
      clam.rotation.y = rand() * Math.PI * 2;
      const bot = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        clamMat
      );
      bot.scale.set(1.15, 0.55, 1.0);
      const topPivot = new THREE.Group();
      topPivot.position.set(0, 0.1, -1.8);
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        clamMat
      );
      top.scale.set(1.15, 0.55, 1.0);
      top.position.set(0, 0, 1.8);
      topPivot.add(top);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 12), pearlMat);
      pearl.position.set(0, 0.35, 0);
      clam.add(bot, topPivot, pearl);
      scene.add(clam);
      this.clams.push({ topShell: topPivot, pearl, phase: i * 1.3 });
    }

    // 2. 10 Sunken Vintage Brass Diving Helmets + 8 Pirate Cannons + 6 Moai Stone Statues!
    for (let i = 0; i < 10; i++) {
      const x = (rand() - 0.5) * 440;
      const z = (rand() - 0.5) * 440;
      const y = getTerrainHeight(x, z);
      const helm = new THREE.Group();
      helm.position.set(x, y + 0.9, z);
      helm.rotation.set(0.25, rand() * Math.PI * 2, -0.2);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), brassMat);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.45, 12), brassMat);
      collar.position.y = -0.7;
      const port = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.35, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      port.rotation.x = Math.PI / 2;
      port.position.set(0, 0.1, 0.85);
      helm.add(dome, collar, port);
      scene.add(helm);
    }

    // 6 Ancient Easter-Island / Poseidon Moai Stone Heads peering from the seabed!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const x = Math.cos(a) * (135 + rand() * 140);
      const z = Math.sin(a) * (135 + rand() * 140);
      const y = getTerrainHeight(x, z);
      const moai = new THREE.Group();
      moai.position.set(x, y + 3.2, z);
      moai.rotation.y = Math.atan2(-x, -z);
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.6, 2.8), stoneMat);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.4), stoneMat);
      nose.position.set(0, 0.2, 1.7);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.1, 1.5), stoneMat);
      brow.position.set(0, 2.4, 1.2);
      moai.add(head, nose, brow);
      scene.add(moai);
      this.colliders.push({ x, y: y + 3.4, z, rx: 2.3, ry: 4.2, rz: 2.3 });
    }

    // 5 Quirky Sunken Bicycles & 8 Pirate Cannons!
    const bikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6, roughness: 0.4 });
    for (let i = 0; i < 5; i++) {
      const x = -60 + rand() * 180;
      const z = 10 + rand() * 180;
      const y = getTerrainHeight(x, z);
      const bike = new THREE.Group();
      bike.position.set(x, y + 0.8, z);
      bike.rotation.set(Math.PI * 0.42, rand() * Math.PI * 2, 0.2);
      const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 6, 16), ironMat);
      w1.position.x = -1.2;
      const w2 = w1.clone();
      w2.position.x = 1.2;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.14), bikeMat);
      frame.position.y = 0.5;
      bike.add(w1, w2, frame);
      scene.add(bike);
    }

    for (let i = 0; i < 8; i++) {
      const x = 60 + rand() * 240;
      const z = -120 + rand() * 220;
      const y = getTerrainHeight(x, z);
      const cannon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.72, 4.2, 10),
        ironMat
      );
      cannon.position.set(x, y + 0.9, z);
      cannon.rotation.set(0.3, rand() * Math.PI * 2, Math.PI / 2 - 0.18);
      scene.add(cannon);
    }

    // 32 Colorful Starfish resting on the sand & rocks!
    const starCols = [0xf43f5e, 0xf97316, 0xfacc15, 0xa855f7, 0x38bdf8];
    for (let i = 0; i < 32; i++) {
      const x = (rand() - 0.5) * 420;
      const z = (rand() - 0.5) * 420;
      const y = getTerrainHeight(x, z);
      const star = new THREE.Group();
      star.position.set(x, y + 0.18, z);
      star.rotation.y = rand() * Math.PI * 2;
      const sm = new THREE.MeshStandardMaterial({
        color: starCols[i % starCols.length],
        emissive: starCols[i % starCols.length],
        emissiveIntensity: 0.28,
      });
      for (let arm = 0; arm < 5; arm++) {
        const a = (arm / 5) * Math.PI * 2;
        const limb = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 5), sm);
        limb.rotation.z = Math.PI / 2;
        limb.rotation.y = a;
        limb.position.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
        star.add(limb);
      }
      scene.add(star);
    }

    // 6 Hilarious Giant Yellow Rubber Ducks bobbing right on the Ocean Surface!
    const duckMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.22,
    });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    for (let i = 0; i < 6; i++) {
      const dx = -120 + i * 55;
      const dz = -40 + (i % 3) * 85;
      const duck = new THREE.Group();
      duck.scale.setScalar(1.85);
      const body = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), duckMat);
      body.scale.set(0.95, 0.72, 1.25);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), duckMat);
      head.position.set(0, 0.85, 0.65);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 8), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.78, 1.32);
      duck.add(body, head, beak);
      duck.position.set(dx, WATER_SURFACE_Y - 0.1, dz);
      scene.add(duck);
      this.ducks.push({ group: duck, baseX: dx, baseZ: dz, phase: i * 1.4 });
    }

    // 24 Living Swaying Bioluminescent Coral Anemones on shallow reefs & village!
    const anemCols = [0xf472b6, 0x22d3ee, 0xfbbf24, 0xc084fc, 0x34d399];
    const stalkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.85, 6);
    stalkGeo.translate(0, 0.92, 0);
    const tipGeo = new THREE.SphereGeometry(0.2, 6, 6);
    for (let i = 0; i < 24; i++) {
      const ax = (rand() - 0.5) * 320;
      const az = (rand() - 0.5) * 320;
      const ay = getTerrainHeight(ax, az);
      const col = anemCols[i % anemCols.length];
      const baseMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      });
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const grp = new THREE.Group();
      grp.position.set(ax, ay + 0.1, az);
      const cushion = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        baseMat
      );
      grp.add(cushion);
      const tentacles: THREE.Mesh[] = [];
      for (let t = 0; t < 7; t++) {
        const ta = (t / 7) * Math.PI * 2;
        const r = t === 0 ? 0 : 0.42;
        const stalk = new THREE.Mesh(stalkGeo, baseMat);
        stalk.position.set(Math.cos(ta) * r, 0.3, Math.sin(ta) * r);
        const tip = new THREE.Mesh(tipGeo, tipMat);
        tip.position.y = 1.88;
        stalk.add(tip);
        grp.add(stalk);
        tentacles.push(stalk);
      }
      scene.add(grp);
      this.anemones.push({ tentacles, phase: i * 1.15 });
    }
  }

  private buildInteractiveBottles(scene: THREE.Scene): void {
    // 10 Glowing Interactive Messages in Bottles scattered across the world!
    const coords: [number, number][] = [
      [-65, 32],
      [12, 74],
      [84, 118],
      [-145, -45],
      [175, -18],
      [-285, -310],
      [325, 102],
      [105, -295],
      [-255, 205],
      [255, 265],
    ];
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
    });
    const scrollMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const corkMat = new THREE.MeshStandardMaterial({ color: 0x92400e });

    coords.forEach(([bx, bz], idx) => {
      const gy = getTerrainHeight(bx, bz);
      const pos = new THREE.Vector3(bx, gy + 5.5, bz);
      const grp = new THREE.Group();
      grp.position.copy(pos);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 1.5, 10), glassMat);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 0.65, 8), glassMat);
      neck.position.y = 1.0;
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.3, 8), corkMat);
      cork.position.y = 1.42;
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 8), scrollMat);
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.35, 20),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.rotation.x = Math.PI / 2;
      grp.add(body, neck, cork, scroll, halo);
      grp.rotation.z = 0.38;
      scene.add(grp);

      this.bottles.push({
        id: `bottle-${idx}`,
        mesh: grp,
        pos,
        note: BOTTLE_NOTES[idx % BOTTLE_NOTES.length],
        found: false,
        phase: idx * 1.1,
      });
    });
  }

  public getBottlesFoundCount(): number {
    return this.bottles.filter((b) => b.found).length;
  }

  public getTotalBottles(): number {
    return this.bottles.length;
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inMainOcean: boolean
  ): { bottleNote: string | null } {
    if (this.subPropeller) {
      this.subPropeller.rotation.x += dt * 2.4;
    }
    if (this.sporePoints) {
      this.sporePoints.rotation.y = time * 0.04;
    }

    for (const c of this.clams) {
      const open = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * 0.85 + c.phase));
      c.topShell.rotation.x = -open;
      c.pearl.scale.setScalar(0.9 + Math.sin(time * 3.0 + c.phase) * 0.12);
    }

    for (const d of this.ducks) {
      d.group.position.y = WATER_SURFACE_Y - 0.05 + Math.sin(time * 2.2 + d.phase) * 0.45;
      d.group.rotation.y = time * 0.35 + d.phase;
      d.group.rotation.z = Math.sin(time * 1.8 + d.phase) * 0.15;
    }

    for (const an of this.anemones) {
      an.tentacles.forEach((t, idx) => {
        t.rotation.z = Math.sin(time * 2.1 + an.phase + idx * 0.7) * 0.28;
        t.rotation.x = Math.cos(time * 1.8 + an.phase + idx * 0.5) * 0.22;
      });
    }

    let bottleNote: string | null = null;
    if (inMainOcean) {
      for (const b of this.bottles) {
        if (b.found) continue;
        b.mesh.position.y = b.pos.y + Math.sin(time * 2.0 + b.phase) * 0.55;
        b.mesh.rotation.y = time * 1.1 + b.phase;
        if (playerPos.distanceTo(b.mesh.position) < 4.5) {
          b.found = true;
          b.mesh.visible = false;
          bottleNote = b.note;
        }
      }
    }

    return { bottleNote };
  }
}
