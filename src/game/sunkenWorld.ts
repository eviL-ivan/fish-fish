import * as THREE from "three";
import {
  getRuinsTexture,
  getSeagrassTexture,
  getWhaleTexture,
  getWoodPlankTextures,
} from "./textures";
import { RelicInfo } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y, WorldCollider } from "./worldBuilder";

interface RelicEntity {
  info: RelicInfo;
  position: THREE.Vector3;
  group: THREE.Group;
  beacon: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  halo: THREE.Mesh;
  phase: number;
  beaconTimer: number;
}

interface LandmarkZone {
  id: string;
  name: string;
  label: string;
  color: string;
  position: THREE.Vector3;
  radius: number;
}

interface GeyserEntity {
  position: THREE.Vector3;
  column: THREE.Mesh;
  bubbles: THREE.Mesh[];
  cooldown: number;
}

interface SeaTurtleEntity {
  group: THREE.Group;
  frontLeft: THREE.Mesh;
  frontRight: THREE.Mesh;
  orbitCenter: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface WhaleEntity {
  group: THREE.Group;
  tail: THREE.Group;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface SeagrassPatch {
  mesh: THREE.InstancedMesh;
  positions: THREE.Vector3[];
  rotYs: number[];
  scales: THREE.Vector3[];
  phases: number[];
}

export interface SunkenWorldEvents {
  relicFound: RelicInfo | null;
  landmarkDiscovered: { id: string; name: string } | null;
  geyserBoost: boolean;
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

export class SunkenWorldManager {
  public readonly colliders: WorldCollider[] = [];
  private relics: RelicEntity[] = [];
  private landmarks: LandmarkZone[] = [];
  private geysers: GeyserEntity[] = [];
  private turtles: SeaTurtleEntity[] = [];
  private whales: WhaleEntity[] = [];
  private templeCrystal: THREE.Mesh | null = null;
  private templeRings: THREE.Mesh[] = [];
  private seagrass: SeagrassPatch;
  private seagrassTick = 0;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene, alreadyFoundRelicIds: Set<string>) {
    const rand = mulberry32(889911);

    this.buildShipwreck(scene, 165, -40, "shipwreck", "Затонувший галеон «Морская Звезда»");
    this.buildSunkenTemple(scene, -395, -185);
    this.buildColosseumRuins(scene, 365, -210);
    this.buildAncientAqueduct(scene, 65, 125);
    this.buildGeysers(scene);
    this.buildRelics(scene, alreadyFoundRelicIds);
    this.seagrass = this.buildSeagrassMeadows(scene, rand);
    this.buildGiantWhales(scene);
    this.buildSeaTurtles(scene);

    // Abyssal Trench deep landmark
    this.landmarks.push({
      id: "abyssal_trench",
      name: "Бездонная Расщелина",
      label: "Б",
      color: "#a855f7",
      position: new THREE.Vector3(-40, getTerrainHeight(-40, -395) + 12, -395),
      radius: 58,
    });
  }

  private buildShipwreck(
    scene: THREE.Scene,
    x: number,
    z: number,
    id: string,
    name: string
  ): void {
    const y = getTerrainHeight(x, z);
    const wood = getWoodPlankTextures();
    const woodMat = new THREE.MeshStandardMaterial({
      map: wood.map,
      bumpMap: wood.bumpMap,
      bumpScale: 0.42,
      roughness: 0.85,
      metalness: 0.05,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2616,
      roughness: 0.9,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a017,
      roughness: 0.35,
      metalness: 0.75,
    });

    const ship = new THREE.Group();
    ship.position.set(x, y + 1.8, z);
    ship.rotation.set(0.14, -0.75, -0.22);
    ship.scale.setScalar(1.45);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 16.5), woodMat);
    ship.add(hull);

    const bowGeo = new THREE.ConeGeometry(3.4, 6.2, 4);
    bowGeo.rotateY(Math.PI / 4);
    bowGeo.rotateX(Math.PI / 2);
    const bow = new THREE.Mesh(bowGeo, woodMat);
    bow.position.set(0, 0.2, 10.6);
    ship.add(bow);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 5.2), woodMat);
    cabin.position.set(0, 2.6, -5.6);
    ship.add(cabin);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffaa00,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    for (let w = -1; w <= 1; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.2), winMat);
      win.position.set(w * 1.8, 2.7, -8.25);
      ship.add(win);
    }

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.45, 16, 10),
      darkWoodMat
    );
    mast.position.set(0, 8.5, 1.5);
    mast.rotation.z = 0.09;
    ship.add(mast);

    const yard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 11, 8),
      darkWoodMat
    );
    yard.position.set(0.4, 12.2, 1.5);
    yard.rotation.z = Math.PI / 2 + 0.18;
    ship.add(yard);

    const ribGeo = new THREE.BoxGeometry(0.28, 1.8, 0.35);
    for (let i = -3; i <= 5; i += 1.6) {
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(ribGeo, darkWoodMat);
        rib.position.set(side * 3.1, 2.2, i);
        ship.add(rib);
      }
    }

    const cannon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 2.6, 10),
      brassMat
    );
    cannon.rotation.z = Math.PI / 2 - 0.15;
    cannon.position.set(-3.4, 2.1, 2.2);
    ship.add(cannon);

    const bowsprit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 8.2, 8),
      darkWoodMat
    );
    bowsprit.rotation.x = Math.PI / 2 - 0.35;
    bowsprit.position.set(0, 2.8, 14.0);
    ship.add(bowsprit);

    scene.add(ship);

    // Solid colliders along rotated galleon hull, stern cabin & mast (fish cannot swim through solid wood hull!)
    const shipYaw = -0.75;
    for (const localZ of [-6.0, 0, 7.0]) {
      const wx = x + Math.sin(shipYaw) * localZ * 1.45;
      const wz = z + Math.cos(shipYaw) * localZ * 1.45;
      this.colliders.push({ x: wx, y: y + 2.4, z: wz, rx: 5.5, ry: 3.4, rz: 5.5 });
    }
    this.colliders.push({
      x: x + Math.sin(shipYaw) * 1.5 * 1.45,
      y: y + 12.0,
      z: z + Math.cos(shipYaw) * 1.5 * 1.45,
      rx: 1.0,
      ry: 11.5,
      rz: 1.0,
    });

    this.landmarks.push({
      id,
      name,
      label: "Г",
      color: "#f59e0b",
      position: new THREE.Vector3(x, y + 8, z),
      radius: 34,
    });
  }

  private buildSunkenTemple(scene: THREE.Scene, x: number, z: number): void {
    const y = getTerrainHeight(x, z);
    const ruinsTex = getRuinsTexture();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.45,
      roughness: 0.78,
    });

    const temple = new THREE.Group();
    temple.position.set(x, y, z);
    temple.scale.setScalar(1.45);

    const base1 = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 13.5, 1.5, 24),
      stoneMat
    );
    base1.position.y = 0.5;
    const base2 = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.8, 1.2, 24),
      stoneMat
    );
    base2.position.y = 1.6;
    temple.add(base1, base2);

    const pillarGeo = new THREE.CylinderGeometry(0.75, 0.9, 11.5, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const heightFactor = i % 3 === 1 ? 0.58 : 1.0;
      const col = new THREE.Mesh(pillarGeo, stoneMat);
      col.scale.y = heightFactor;
      col.position.set(
        Math.cos(a) * 9.8,
        1.2 + (11.5 * heightFactor) / 2,
        Math.sin(a) * 9.8
      );
      if (i === 5) col.rotation.z = 0.14;
      temple.add(col);
    }

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00e5ff,
      emissiveIntensity: 1.4,
      roughness: 0.08,
      metalness: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.3, 0),
      crystalMat
    );
    crystal.scale.set(0.85, 1.65, 0.85);
    crystal.position.y = 7.4;
    temple.add(crystal);
    this.templeCrystal = crystal;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7ef9ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let r = 0; r < 2; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.5 + r * 1.2, 0.09, 8, 36),
        ringMat
      );
      ring.position.y = 7.4;
      ring.rotation.x = r === 0 ? 0.7 : -0.8;
      temple.add(ring);
      this.templeRings.push(ring);
    }

    scene.add(temple);

    // Solid colliders for Temple altar dais & 10 outer columns (archways & gaps remain open!)
    this.colliders.push({ x, y: y + 1.2, z, rx: 14.5, ry: 2.2, rz: 14.5 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const hf = i % 3 === 1 ? 0.58 : 1.0;
      const px = x + Math.cos(a) * 9.8 * 1.45;
      const pz = z + Math.sin(a) * 9.8 * 1.45;
      this.colliders.push({
        x: px,
        y: y + 1.8 + (11.5 * hf * 1.45) / 2,
        z: pz,
        rx: 1.55,
        ry: (11.5 * hf * 1.45) / 2,
        rz: 1.55,
      });
    }

    this.landmarks.push({
      id: "temple",
      name: "Цитадель Посейдона",
      label: "Х",
      color: "#818cf8",
      position: new THREE.Vector3(x, y + 9, z),
      radius: 34,
    });
  }

  private buildColosseumRuins(scene: THREE.Scene, x: number, z: number): void {
    const y = getTerrainHeight(x, z);
    const ruinsTex = getRuinsTexture();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.45,
      roughness: 0.8,
    });

    const grp = new THREE.Group();
    grp.position.set(x, y - 0.5, z);

    // Semicircular sunken amphitheater wall with arched colonnade
    const archGeo = new THREE.TorusGeometry(4.2, 0.9, 8, 16, Math.PI);
    const colGeo = new THREE.CylinderGeometry(0.95, 1.15, 12, 10);
    const radius = 22;

    for (let i = 0; i < 11; i++) {
      const a = (i / 12) * Math.PI * 1.65 - 0.4;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const col = new THREE.Mesh(colGeo, stoneMat);
      const hFac = i % 4 === 2 ? 0.6 : 1.0;
      col.scale.y = hFac;
      col.position.set(cx, 6 * hFac, cz);
      grp.add(col);

      if (i < 10 && i % 4 !== 2) {
        const nextA = ((i + 1) / 12) * Math.PI * 1.65 - 0.4;
        const midA = (a + nextA) * 0.5;
        const arch = new THREE.Mesh(archGeo, stoneMat);
        arch.position.set(
          Math.cos(midA) * radius,
          10.5,
          Math.sin(midA) * radius
        );
        arch.rotation.y = -midA;
        grp.add(arch);
      }
    }

    // Central carved stone medallion floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 15, 1.2, 24),
      stoneMat
    );
    floor.position.y = 0.5;
    grp.add(floor);

    scene.add(grp);

    // Solid colliders for Colosseum arena floor medallion & perimeter columns
    this.colliders.push({ x, y: y + 0.2, z, rx: 14.5, ry: 1.2, rz: 14.5 });
    for (let i = 0; i < 11; i++) {
      const a = (i / 12) * Math.PI * 1.65 - 0.4;
      const hFac = i % 4 === 2 ? 0.6 : 1.0;
      this.colliders.push({
        x: x + Math.cos(a) * radius,
        y: y - 0.5 + 6 * hFac,
        z: z + Math.sin(a) * radius,
        rx: 1.35,
        ry: 6.2 * hFac,
        rz: 1.35,
      });
    }

    this.landmarks.push({
      id: "colosseum",
      name: "Руины Затонувшего Амфитеатра",
      label: "Р",
      color: "#fb7185",
      position: new THREE.Vector3(x, y + 8, z),
      radius: 36,
    });
  }

  private buildAncientAqueduct(scene: THREE.Scene, x: number, z: number): void {
    const ruinsTex = getRuinsTexture();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.45,
      roughness: 0.82,
    });

    const grp = new THREE.Group();
    const y = getTerrainHeight(x, z);
    grp.position.set(x, y - 1, z);
    grp.rotation.y = 0.65;

    const pillarGeo = new THREE.BoxGeometry(2.6, 14, 3.2);
    const archGeo = new THREE.TorusGeometry(5.5, 1.25, 8, 18, Math.PI);

    for (let i = -2; i <= 2; i++) {
      const px = i * 11;
      const p = new THREE.Mesh(pillarGeo, stoneMat);
      p.position.set(px, 7, 0);
      grp.add(p);

      if (i < 2) {
        const a = new THREE.Mesh(archGeo, stoneMat);
        a.position.set(px + 5.5, 11.5, 0);
        grp.add(a);
      }
    }

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(48, 1.8, 3.6),
      stoneMat
    );
    deck.position.set(0, 17.2, 0);
    grp.add(deck);

    scene.add(grp);

    // Solid colliders for the 5 Aqueduct stone piers (leaving the 4 archways wide open to swim through!)
    const aqYaw = 0.65;
    for (let i = -2; i <= 2; i++) {
      const px = i * 11;
      const wx = x + Math.cos(aqYaw) * px;
      const wz = z - Math.sin(aqYaw) * px;
      this.colliders.push({ x: wx, y: y + 6, z: wz, rx: 2.1, ry: 7.2, rz: 2.1 });
    }
  }

  private buildGeysers(scene: THREE.Scene): void {
    const coords: [number, number][] = [
      [265, 290],
      [308, 305],
      [280, 265],
      [318, 275],
      [-235, 215],
      [135, -75],
    ];

    const ventMat = new THREE.MeshStandardMaterial({
      color: 0x2a3b47,
      roughness: 0.9,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x56f0ff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xdffbff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.75,
      roughness: 0.08,
    });

    const ventGeo = new THREE.CylinderGeometry(1.6, 3.2, 3.4, 12);
    const colGeo = new THREE.CylinderGeometry(1.3, 1.8, 34, 14, 1, true);
    const bubGeo = new THREE.SphereGeometry(0.36, 8, 8);

    coords.forEach(([x, z]) => {
      const y = getTerrainHeight(x, z);
      const vent = new THREE.Mesh(ventGeo, ventMat);
      vent.position.set(x, y + 1.2, z);
      scene.add(vent);

      const column = new THREE.Mesh(colGeo, glowMat);
      column.position.set(x, y + 18, z);
      scene.add(column);

      const bubbles: THREE.Mesh[] = [];
      for (let i = 0; i < 12; i++) {
        const b = new THREE.Mesh(bubGeo, bubbleMat);
        b.scale.setScalar(0.65 + (i % 4) * 0.35);
        b.position.set(
          x + (Math.random() - 0.5) * 1.6,
          y + 2 + i * 2.6,
          z + (Math.random() - 0.5) * 1.6
        );
        scene.add(b);
        bubbles.push(b);
      }

      this.geysers.push({
        position: new THREE.Vector3(x, y + 1.8, z),
        column,
        bubbles,
        cooldown: 0,
      });
    });

    this.landmarks.push({
      id: "geyser_valley",
      name: "Долина Термальных Гейзеров",
      label: "В",
      color: "#f472b6",
      position: new THREE.Vector3(285, getTerrainHeight(285, 295) + 8, 295),
      radius: 50,
    });
  }

  private buildRelicMesh(id: string): THREE.Group {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0x805300,
      emissiveIntensity: 0.5,
      roughness: 0.22,
      metalness: 0.82,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x4b5d67,
      roughness: 0.55,
      metalness: 0.72,
    });
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xd97a54,
      roughness: 0.75,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.0,
      roughness: 0.1,
    });

    if (id === "chest") {
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x6b3e26,
        roughness: 0.7,
      });
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.05, 1.25),
        woodMat
      );
      box.position.y = 0.55;
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 0.48, 1.25),
        woodMat
      );
      lid.position.set(0, 1.25, -0.44);
      lid.rotation.x = -0.65;
      const coins = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 12, 8),
        goldMat
      );
      coins.scale.set(1.15, 0.5, 0.75);
      coins.position.y = 0.98;
      g.add(box, lid, coins);
    } else if (id === "anchor") {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 2.7, 8),
        ironMat
      );
      shaft.position.y = 1.35;
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.5, 8),
        ironMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 2.15;
      const curve = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.14, 8, 16, Math.PI),
        ironMat
      );
      curve.rotation.z = Math.PI;
      curve.position.y = 1.0;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.09, 8, 14),
        goldMat
      );
      ring.position.y = 2.85;
      g.add(shaft, bar, curve, ring);
    } else if (id === "amphora") {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 14, 12),
        clayMat
      );
      body.scale.set(0.85, 1.35, 0.85);
      body.position.y = 1.0;
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, 0.75, 12),
        clayMat
      );
      neck.position.y = 1.95;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.08, 8, 16),
        goldMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 2.3;
      g.add(body, neck, rim);
    } else if (id === "wheel") {
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x7c4a28,
        roughness: 0.7,
      });
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(1.2, 0.12, 8, 20),
        woodMat
      );
      outer.position.y = 1.3;
      g.add(outer);
      for (let i = 0; i < 8; i++) {
        const spoke = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 3.0, 6),
          woodMat
        );
        spoke.position.y = 1.3;
        spoke.rotation.z = (i / 8) * Math.PI;
        g.add(spoke);
      }
    } else if (id === "compass") {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 0.28, 20),
        goldMat
      );
      disc.position.y = 1.0;
      disc.rotation.x = 0.45;
      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 0.82, 0.3, 20),
        gemMat
      );
      face.position.y = 1.0;
      face.rotation.x = 0.45;
      g.add(disc, face);
    } else if (id === "crown") {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.8, 0.18, 10, 22),
        goldMat
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.9;
      g.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 0.8, 5),
          goldMat
        );
        spike.position.set(Math.cos(a) * 0.8, 1.35, Math.sin(a) * 0.8);
        g.add(spike);
      }
    } else if (id === "trident") {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 3.5, 8),
        goldMat
      );
      shaft.position.y = 1.75;
      const cross = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8),
        goldMat
      );
      cross.rotation.z = Math.PI / 2;
      cross.position.y = 3.0;
      g.add(shaft, cross);
      for (const sx of [-0.7, 0, 0.7]) {
        const prong = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, sx === 0 ? 1.25 : 0.95, 6),
          goldMat
        );
        prong.position.set(sx, sx === 0 ? 3.8 : 3.55, 0);
        g.add(prong);
      }
    } else {
      const meteorMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 1.3,
        roughness: 0.15,
        metalness: 0.4,
      });
      const core = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.05, 0),
        meteorMat
      );
      core.position.y = 1.25;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.08, 8, 24),
        gemMat
      );
      ring.position.y = 1.25;
      ring.rotation.x = 0.8;
      g.add(core, ring);
    }

    return g;
  }

  private buildRelics(
    scene: THREE.Scene,
    alreadyFoundRelicIds: Set<string>
  ): void {
    const specs: {
      id: string;
      name: string;
      lore: string;
      reward: number;
      zone: string;
      x: number;
      z: number;
    }[] = [
      {
        id: "chest",
        name: "Сундук с золотом",
        lore: "Пиратский сундук из трюма затонувшего галеона, доверху набитый дублонами.",
        reward: 9,
        zone: "Бухта Затонувших Кораблей",
        x: 152,
        z: -32,
      },
      {
        id: "wheel",
        name: "Штурвал капитана",
        lore: "Резной дубовый штурвал, переживший шторм столетней давности.",
        reward: 7,
        zone: "Бухта Затонувших Кораблей",
        x: 185,
        z: -56,
      },
      {
        id: "crown",
        name: "Хрустальная корона",
        lore: "Сияющая диадема правителей затонувшей Цитадели Посейдона.",
        reward: 10,
        zone: "Цитадель Посейдона",
        x: -385,
        z: -178,
      },
      {
        id: "trident",
        name: "Трезубец глубин",
        lore: "Золотой символ власти над морскими течениями на дне расщелины.",
        reward: 12,
        zone: "Бездонная Расщелина",
        x: -55,
        z: -392,
      },
      {
        id: "amphora",
        name: "Античная амфора",
        lore: "Глиняный сосуд древних мореплавателей, покрытый перламутром.",
        reward: 7,
        zone: "Руины Затонувшего Города",
        x: 356,
        z: -202,
      },
      {
        id: "anchor",
        name: "Старинный якорь",
        lore: "Тяжёлый кованый якорь с золотым кольцом под древним акведуком.",
        reward: 7,
        zone: "Коралловая Лагуна",
        x: 62,
        z: 122,
      },
      {
        id: "compass",
        name: "Золотой компас",
        lore: "Компас, чья стрелка всегда тянется к тайнам океана.",
        reward: 8,
        zone: "Долина Термальных Гейзеров",
        x: 278,
        z: 288,
      },
      {
        id: "meteor",
        name: "Звёздный метеорит",
        lore: "Загадочный светящийся кристалл, упавший в гущу гигантских водорослей.",
        reward: 11,
        zone: "Гигантский Лес Водорослей",
        x: -308,
        z: 252,
      },
    ];

    const haloGeo = new THREE.RingGeometry(1.4, 1.85, 28);
    const haloMatBase = new THREE.MeshBasicMaterial({
      color: 0xffd60a,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beaconGeo = new THREE.CylinderGeometry(0.55, 1.5, 40, 12, 1, true);

    specs.forEach((s, idx) => {
      const y = getTerrainHeight(s.x, s.z);
      const found = alreadyFoundRelicIds.has(s.id);
      const group = this.buildRelicMesh(s.id);
      group.position.set(s.x, y + 0.45, s.z);

      const halo = new THREE.Mesh(haloGeo, haloMatBase.clone());
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.25;
      group.add(halo);

      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xffe66d,
        transparent: true,
        opacity: found ? 0 : 0.14,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = 20;
      group.add(beacon);

      if (found) {
        halo.visible = false;
        beacon.visible = false;
      }

      scene.add(group);

      this.relics.push({
        info: {
          id: s.id,
          name: s.name,
          lore: s.lore,
          reward: s.reward,
          found,
          zone: s.zone,
        },
        position: new THREE.Vector3(s.x, y + 1.6, s.z),
        group,
        beacon,
        beaconMat,
        halo,
        phase: idx * 0.9,
        beaconTimer: 0,
      });
    });
  }

  private buildSeagrassMeadows(
    scene: THREE.Scene,
    rand: () => number
  ): SeagrassPatch {
    const count = 820;
    const tex = getSeagrassTexture();
    const geo = new THREE.PlaneGeometry(1.1, 4.2, 1, 4);
    geo.translate(0, 2.1, 0);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      roughness: 0.65,
      emissive: new THREE.Color("#064e3b"),
      emissiveIntensity: 0.2,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const positions: THREE.Vector3[] = [];
    const rotYs: number[] = [];
    const scales: THREE.Vector3[] = [];
    const phases: number[] = [];

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 8 + Math.sqrt(rand()) * 440;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainHeight(x, z) - 0.15;

      const pos = new THREE.Vector3(x, y, z);
      const rotY = rand() * Math.PI * 2;
      const sc = new THREE.Vector3(
        0.75 + rand() * 1.1,
        0.7 + rand() * 1.6,
        1
      );

      dummy.position.copy(pos);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.copy(sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      positions.push(pos);
      rotYs.push(rotY);
      scales.push(sc);
      phases.push(rand() * Math.PI * 2);
    }
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);

    return { mesh, positions, rotYs, scales, phases };
  }

  private buildGiantWhales(scene: THREE.Scene): void {
    const tex = getWhaleTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.45,
      metalness: 0.1,
    });

    const bodyGeo = new THREE.SphereGeometry(1, 20, 14);
    const pos = bodyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const zNorm = (z + 1) * 0.5;
      const taper = 0.25 + 0.75 * Math.sin(Math.pow(zNorm, 0.7) * Math.PI);
      pos.setXYZ(i, x * 2.8 * taper, y * 2.3 * taper, z * 10.5);
    }
    bodyGeo.computeVertexNormals();
    const finGeo = new THREE.BoxGeometry(5.4, 0.35, 2.0);
    const stalkGeo = new THREE.CylinderGeometry(0.45, 1.05, 4.4, 10);
    stalkGeo.rotateX(Math.PI / 2);
    const flukeGeo = new THREE.BoxGeometry(7.2, 0.34, 2.4);

    const specs = [
      { r: 175, y: 26, speed: 0.036, scale: 1.75, angle: 0.6 },
      { r: 345, y: 30, speed: -0.025, scale: 2.15, angle: 3.7 },
    ];

    specs.forEach((sp, i) => {
      const whale = new THREE.Group();
      whale.add(new THREE.Mesh(bodyGeo, mat));
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, mat);
        fin.position.set(side * 3.6, -0.6, 2.2);
        fin.rotation.set(0, side * -0.45, side * -0.25);
        whale.add(fin);
      }

      const tail = new THREE.Group();
      tail.position.set(0, 0, -9.8);
      const stalk = new THREE.Mesh(stalkGeo, mat);
      stalk.position.z = -1.8;
      const fluke = new THREE.Mesh(flukeGeo, mat);
      fluke.position.z = -4.2;
      tail.add(stalk, fluke);
      whale.add(tail);

      whale.scale.setScalar(sp.scale);
      scene.add(whale);

      this.whales.push({
        group: whale,
        tail,
        orbitRadius: sp.r,
        orbitSpeed: sp.speed,
        angle: sp.angle,
        baseY: sp.y,
        phase: i * 2.2,
      });
    });
  }

  private buildSeaTurtles(scene: THREE.Scene): void {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x2d6a4f,
      roughness: 0.55,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x52b788,
      roughness: 0.6,
    });

    const shellGeo = new THREE.SphereGeometry(1.15, 14, 10);
    shellGeo.scale(0.95, 0.42, 1.25);
    const headGeo = new THREE.SphereGeometry(0.38, 10, 8);
    const flipperGeo = new THREE.BoxGeometry(1.45, 0.12, 0.52);

    const orbits = [
      { c: new THREE.Vector3(32, 0, 32), r: 30, y: 18, speed: 0.16 },
      { c: new THREE.Vector3(-330, 0, 248), r: 42, y: 14, speed: -0.14 },
      { c: new THREE.Vector3(300, 0, 260), r: 38, y: 16, speed: 0.17 },
      { c: new THREE.Vector3(-335, 0, -135), r: 38, y: 20, speed: 0.15 },
      { c: new THREE.Vector3(340, 0, -120), r: 42, y: 19, speed: -0.13 },
      { c: new THREE.Vector3(-15, 0, 370), r: 44, y: 22, speed: 0.15 },
    ];

    orbits.forEach((o, i) => {
      const group = new THREE.Group();
      const shell = new THREE.Mesh(shellGeo, shellMat);
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.set(0, -0.05, 1.55);

      const frontLeft = new THREE.Mesh(flipperGeo, skinMat);
      frontLeft.position.set(1.15, -0.1, 0.55);
      const frontRight = new THREE.Mesh(flipperGeo, skinMat);
      frontRight.position.set(-1.15, -0.1, 0.55);

      group.add(shell, head, frontLeft, frontRight);
      group.scale.setScalar(1.2 + (i % 3) * 0.2);
      scene.add(group);

      this.turtles.push({
        group,
        frontLeft,
        frontRight,
        orbitCenter: o.c,
        orbitRadius: o.r,
        orbitSpeed: o.speed,
        angle: i * 1.4,
        baseY: o.y,
        phase: i * 1.2,
      });
    });
  }

  public getRelics(): RelicInfo[] {
    return this.relics.map((r) => ({ ...r.info }));
  }

  public getRelicMapData(): {
    x: number;
    z: number;
    found: boolean;
    pinged: boolean;
  }[] {
    return this.relics.map((r) => ({
      x: r.position.x,
      z: r.position.z,
      found: r.info.found,
      pinged: r.beaconTimer > 0,
    }));
  }

  public getLandmarkMapData(): {
    x: number;
    z: number;
    label: string;
    color: string;
  }[] {
    return this.landmarks.map((l) => ({
      x: l.position.x,
      z: l.position.z,
      label: l.label,
      color: l.color,
    }));
  }

  public revealAllRelics(duration = 45): number {
    let count = 0;
    for (const r of this.relics) {
      if (!r.info.found) {
        r.beaconTimer = Math.max(r.beaconTimer, duration);
        count++;
      }
    }
    return count;
  }

  public pingSonar(
    playerPos: THREE.Vector3,
    range: number
  ): { name: string; distance: number } | null {
    let nearest: RelicEntity | null = null;
    let bestDist = Infinity;

    for (const r of this.relics) {
      if (r.info.found) continue;
      const d = playerPos.distanceTo(r.position);
      if (d <= range) {
        r.beaconTimer = 10.0;
      }
      if (d < bestDist) {
        bestDist = d;
        nearest = r;
      }
    }

    if (nearest && bestDist <= range * 1.55) {
      nearest.beaconTimer = Math.max(nearest.beaconTimer, 10.0);
      return { name: nearest.info.name, distance: Math.round(bestDist) };
    }
    return null;
  }

  public getNearestUndiscoveredRelic(
    playerPos: THREE.Vector3,
    maxDist: number
  ): { name: string; distance: number } | null {
    let nearest: RelicEntity | null = null;
    let bestDist = maxDist;
    for (const r of this.relics) {
      if (r.info.found) continue;
      const d = playerPos.distanceTo(r.position);
      if (d < bestDist) {
        bestDist = d;
        nearest = r;
      }
    }
    return nearest
      ? { name: nearest.info.name, distance: Math.round(bestDist) }
      : null;
  }

  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    discoveredLandmarks: Set<string>,
    nightMix: number
  ): SunkenWorldEvents {
    let relicFound: RelicInfo | null = null;
    let landmarkDiscovered: { id: string; name: string } | null = null;
    let geyserBoost = false;

    for (const r of this.relics) {
      if (!r.info.found) {
        r.group.rotation.y = time * 0.55 + r.phase;
        const pulse = 0.92 + Math.sin(time * 3.2 + r.phase) * 0.14;
        r.halo.scale.setScalar(pulse);

        if (r.beaconTimer > 0) {
          r.beaconTimer -= dt;
          r.beaconMat.opacity = 0.45 + Math.sin(time * 8) * 0.16;
        } else {
          r.beaconMat.opacity = THREE.MathUtils.lerp(0.12, 0.28, nightMix);
        }

        if (playerPos.distanceTo(r.position) < 4.8) {
          r.info.found = true;
          r.halo.visible = false;
          r.beacon.visible = false;
          relicFound = { ...r.info };
        }
      }
    }

    for (const lm of this.landmarks) {
      if (
        !discoveredLandmarks.has(lm.id) &&
        playerPos.distanceTo(lm.position) < lm.radius
      ) {
        landmarkDiscovered = { id: lm.id, name: lm.name };
        break;
      }
    }

    if (this.templeCrystal) {
      this.templeCrystal.rotation.y = time * 0.7;
      this.templeCrystal.position.y = 7.4 + Math.sin(time * 1.8) * 0.55;
    }
    this.templeRings.forEach((ring, i) => {
      ring.rotation.z = time * (i === 0 ? 0.65 : -0.45);
      ring.rotation.y = time * 0.35;
    });

    for (const g of this.geysers) {
      if (g.cooldown > 0) g.cooldown -= dt;
      for (let i = 0; i < g.bubbles.length; i++) {
        const b = g.bubbles[i];
        b.position.y += 14 * dt;
        if (b.position.y > Math.min(WATER_SURFACE_Y - 1, g.position.y + 34)) {
          b.position.y = g.position.y;
        }
      }

      const horiz = Math.hypot(
        playerPos.x - g.position.x,
        playerPos.z - g.position.z
      );
      if (
        horiz < 4.2 &&
        playerPos.y > g.position.y - 1 &&
        playerPos.y < g.position.y + 32 &&
        g.cooldown <= 0
      ) {
        g.cooldown = 1.6;
        geyserBoost = true;
      }
    }

    if (++this.seagrassTick % 3 === 0) {
      const sg = this.seagrass;
      const cullSq = 175 * 175;
      let updatedAny = false;
      for (let i = 0; i < sg.positions.length; i++) {
        const p = sg.positions[i];
        const dx = p.x - playerPos.x;
        const dz = p.z - playerPos.z;
        if (dx * dx + dz * dz > cullSq) continue;
        this.dummy.position.copy(p);
        this.dummy.rotation.set(
          Math.sin(time * 1.45 + sg.phases[i]) * 0.2,
          sg.rotYs[i],
          Math.cos(time * 1.15 + sg.phases[i]) * 0.16
        );
        this.dummy.scale.copy(sg.scales[i]);
        this.dummy.updateMatrix();
        sg.mesh.setMatrixAt(i, this.dummy.matrix);
        updatedAny = true;
      }
      if (updatedAny) sg.mesh.instanceMatrix.needsUpdate = true;
    }

    for (const w of this.whales) {
      w.angle += dt * w.orbitSpeed;
      const wx = Math.cos(w.angle) * w.orbitRadius;
      const wz = Math.sin(w.angle) * w.orbitRadius;
      const wy = w.baseY + Math.sin(time * 0.35 + w.phase) * 4.0;
      w.group.position.set(wx, wy, wz);
      const dir = Math.sign(w.orbitSpeed);
      w.group.rotation.y = Math.atan2(
        -Math.sin(w.angle) * dir,
        Math.cos(w.angle) * dir
      );
      w.group.rotation.x = Math.cos(time * 0.35 + w.phase) * 0.05;
      w.tail.rotation.x = Math.sin(time * 1.3 + w.phase) * 0.32;
    }

    for (const t of this.turtles) {
      t.angle += dt * t.orbitSpeed;
      const x = t.orbitCenter.x + Math.cos(t.angle) * t.orbitRadius;
      const z = t.orbitCenter.z + Math.sin(t.angle) * t.orbitRadius;
      const y = t.baseY + Math.sin(time * 0.8 + t.phase) * 2.0;
      t.group.position.set(x, y, z);

      const dir = Math.sign(t.orbitSpeed);
      t.group.rotation.y = Math.atan2(
        -Math.sin(t.angle) * dir,
        Math.cos(t.angle) * dir
      );
      const flap = Math.sin(time * 2.5 + t.phase) * 0.42;
      t.frontLeft.rotation.z = flap;
      t.frontRight.rotation.z = -flap;
    }

    return { relicFound, landmarkDiscovered, geyserBoost };
  }
}
