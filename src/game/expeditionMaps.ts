import * as THREE from "three";
import { ExpeditionMapId } from "./types";

export const SUNSET_ATOLL_Y = -420;
export const LEVIATHAN_CANYON_Y = -520;

interface ExpeditionCollectible {
  mapId: ExpeditionMapId;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  reward: number;
  label: string;
  collected: boolean;
  phase: number;
}

interface SpeedRing {
  mapId: ExpeditionMapId;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  cooldown: number;
}

export class ExpeditionMapsManager {
  private atollRoot = new THREE.Group();
  private canyonRoot = new THREE.Group();
  private collectibles: ExpeditionCollectible[] = [];
  private rings: SpeedRing[] = [];
  public activeMap: ExpeditionMapId = "main_ocean";

  constructor(scene: THREE.Scene) {
    this.buildSunsetAtoll();
    this.buildLeviathanCanyon();
    this.atollRoot.visible = false;
    this.canyonRoot.visible = false;
    scene.add(this.atollRoot, this.canyonRoot);
  }

  private buildSunsetAtoll(): void {
    const oy = SUNSET_ATOLL_Y;
    this.atollRoot.position.set(0, oy, 0);

    // Warm golden tropical sand bowl floor + glowing coral-sunset dome sky!
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(135, 145, 3, 40),
      new THREE.MeshStandardMaterial({
        color: 0xf6d59f,
        roughness: 0.85,
      })
    );
    floor.position.y = -22;
    this.atollRoot.add(floor);

    // Translucent warm golden sunset dome above the Atoll!
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(148, 28, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff9f68,
        transparent: true,
        opacity: 0.35,
        side: THREE.BackSide,
      })
    );
    this.atollRoot.add(skyDome);

    // Warm golden tropical sunlight
    const sun1 = new THREE.PointLight(0xffb703, 4.2, 220, 1.0);
    sun1.position.set(0, 48, 0);
    const sun2 = new THREE.PointLight(0xf472b6, 2.5, 190, 1.1);
    sun2.position.set(-45, 25, -45);
    this.atollRoot.add(sun1, sun2);

    // 14 Giant Floating Lily Pads & Blooming Pink-Gold Lotus Flowers overhead!
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 28 + (i % 3) * 28;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(6.5 + (i % 3) * 2.5, 6.5 + (i % 3) * 2.5, 0.4, 18, 1, false, 0, Math.PI * 1.85),
        padMat
      );
      pad.position.set(lx, 24, lz);
      pad.rotation.y = a;
      this.atollRoot.add(pad);

      // Hanging glowing lotus root tendrils
      const root = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.08, 22, 6),
        padMat
      );
      root.position.set(lx, 12, lz);
      this.atollRoot.add(root);

      // Glowing pink lotus blossom
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 5), petalMat);
        pet.position.set(lx + Math.cos(pa) * 1.4, 25.2, lz + Math.sin(pa) * 1.4);
        pet.rotation.z = Math.cos(pa) * -0.5;
        pet.rotation.x = Math.sin(pa) * 0.5;
        this.atollRoot.add(pet);
      }
    }

    // 6 Golden Sunset Speed Arches arranged in a scenic lagoon loop!
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      metalness: 0.6,
      roughness: 0.22,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * 58;
      const rz = Math.sin(a) * 58;
      const ry = -4 + Math.sin(i * 1.5) * 6;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.65, 10, 28), archMat);
      ring.position.set(rx, ry, rz);
      ring.rotation.y = -a;
      this.atollRoot.add(ring);
      this.rings.push({
        mapId: "sunset_atoll",
        mesh: ring,
        pos: new THREE.Vector3(rx, oy + ry, rz),
        cooldown: 0,
      });
    }

    // 12 Radiant Sunset Sun-Pearls (+4 ж. each!)
    const sunPearlMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xffb703,
      emissiveIntensity: 1.8,
      roughness: 0.08,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.25;
      const r = 22 + (i % 3) * 30;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      const py = -12 + (i % 4) * 5.5;
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 1), sunPearlMat);
      mesh.position.set(px, py, pz);
      this.atollRoot.add(mesh);
      this.collectibles.push({
        mapId: "sunset_atoll",
        mesh,
        pos: new THREE.Vector3(px, oy + py, pz),
        reward: 4,
        label: "Солнечная жемчужина Атолла",
        collected: false,
        phase: i * 1.2,
      });
    }
  }

  private buildLeviathanCanyon(): void {
    const oy = LEVIATHAN_CANYON_Y;
    this.canyonRoot.position.set(0, oy, 0);

    // Dark obsidian volcanic canyon floor + glowing magma rift veins!
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(142, 150, 3, 40),
      new THREE.MeshStandardMaterial({ color: 0x111326, roughness: 0.92 })
    );
    floor.position.y = -24;
    this.canyonRoot.add(floor);

    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const crack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 95), lavaMat);
      crack.position.set(Math.cos(a) * 36, -22.3, Math.sin(a) * 36);
      crack.rotation.y = a;
      this.canyonRoot.add(crack);
    }

    // COLOSSAL 100-METER ANCIENT LEVIATHAN SKELETON RIBCAGE TUNNEL!
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x3b0764,
      emissiveIntensity: 0.3,
      roughness: 0.55,
    });
    for (let r = 0; r < 14; r++) {
      const rz = 56 - r * 9.5;
      const t = r / 13;
      const ribRadius = 11 + Math.sin(t * Math.PI) * 14;
      // Giant arched bone ribcage!
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(ribRadius, 1.35, 8, 22, Math.PI * 1.15),
        boneMat
      );
      rib.position.set(Math.sin(t * 2.5) * 6, -18, rz);
      rib.rotation.z = -0.22;
      this.canyonRoot.add(rib);

      // Massive spine vertebra column along the top
      const vert = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.6, 7.5, 8),
        boneMat
      );
      vert.rotation.x = Math.PI / 2;
      vert.position.set(Math.sin(t * 2.5) * 6, -18 + ribRadius, rz);
      this.canyonRoot.add(vert);
    }

    // Colossal Horned Leviathan Skull resting at the north end (z = -84)!
    const skull = new THREE.Group();
    skull.position.set(0, -10, -84);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), boneMat);
    cranium.scale.set(1.15, 0.8, 1.55);
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 10), eyeGlowMat);
      eye.position.set(side * 8.5, 2.5, 11.5);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(2.2, 18, 8), boneMat);
      horn.position.set(side * 10, 12, -4);
      horn.rotation.set(-0.45, 0, side * -0.55);
      skull.add(eye, horn);
    }
    skull.add(cranium);
    this.canyonRoot.add(skull);

    // Dramatic Violet & Lava Canyon Lighting
    const l1 = new THREE.PointLight(0xa855f7, 4.2, 180, 1.0);
    l1.position.set(0, 16, -20);
    const l2 = new THREE.PointLight(0xf97316, 3.6, 160, 1.1);
    l2.position.set(0, -10, 35);
    const l3 = new THREE.PointLight(0x22d3ee, 3.8, 140, 1.1);
    l3.position.set(0, 4, -75);
    this.canyonRoot.add(l1, l2, l3);

    // 12 Prismatic Leviathan Crystals (+5 ж. each!) + 2 Giant Vault Crystals (+15 ж. inside skull!)
    const prismMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa855f7,
      emissiveIntensity: 1.75,
      roughness: 0.1,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      metalness: 0.8,
      roughness: 0.12,
    });
    for (let i = 0; i < 12; i++) {
      const z = 48 - i * 10;
      const x = Math.sin(i * 1.3) * 14;
      const y = -12 + (i % 3) * 5;
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), prismMat);
      mesh.scale.set(0.75, 1.65, 0.75);
      mesh.position.set(x, y, z);
      this.canyonRoot.add(mesh);
      this.collectibles.push({
        mapId: "leviathan_canyon",
        mesh,
        pos: new THREE.Vector3(x, oy + y, z),
        reward: 5,
        label: "Кристалл Левиафана",
        collected: false,
        phase: i * 1.4,
      });
    }
    for (const side of [-1, 1]) {
      const mega = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), crownMat);
      mega.position.set(side * 12, -10, -64);
      this.canyonRoot.add(mega);
      this.collectibles.push({
        mapId: "leviathan_canyon",
        mesh: mega,
        pos: new THREE.Vector3(side * 12, oy - 10, -64),
        reward: 15,
        label: "Сердце Левиафана",
        collected: false,
        phase: side * 2,
      });
    }
  }

  public switchMap(mapId: ExpeditionMapId): THREE.Vector3 {
    this.activeMap = mapId;
    this.atollRoot.visible = mapId === "sunset_atoll";
    this.canyonRoot.visible = mapId === "leviathan_canyon";

    // Refresh collectibles on expedition entry so re-exploring is always rewarding!
    if (mapId !== "main_ocean") {
      for (const c of this.collectibles) {
        if (c.mapId === mapId) {
          c.collected = false;
          c.mesh.visible = true;
        }
      }
    }

    if (mapId === "sunset_atoll") {
      return new THREE.Vector3(0, SUNSET_ATOLL_Y - 4, 48);
    }
    if (mapId === "leviathan_canyon") {
      return new THREE.Vector3(0, LEVIATHAN_CANYON_Y - 6, 72);
    }
    return new THREE.Vector3(-92, 12, 48);
  }

  public clampPlayerInExpedition(pos: THREE.Vector3): void {
    if (this.activeMap === "main_ocean") return;
    const oy =
      this.activeMap === "sunset_atoll" ? SUNSET_ATOLL_Y : LEVIATHAN_CANYON_Y;
    pos.y = THREE.MathUtils.clamp(pos.y, oy - 19, oy + 21);
    const r = Math.hypot(pos.x, pos.z);
    if (r > 128) {
      pos.x = (pos.x / r) * 128;
      pos.z = (pos.z / r) * 128;
    }
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3
  ): {
    pearlsGained: number;
    collectedLabel: string | null;
    ringBoost: boolean;
  } {
    const res = { pearlsGained: 0, collectedLabel: null as string | null, ringBoost: false };
    if (this.activeMap === "main_ocean") return res;

    for (const c of this.collectibles) {
      if (c.mapId !== this.activeMap || c.collected) continue;
      c.mesh.rotation.y = time * 1.8 + c.phase;
      c.mesh.position.y =
        c.pos.y -
        (this.activeMap === "sunset_atoll" ? SUNSET_ATOLL_Y : LEVIATHAN_CANYON_Y) +
        Math.sin(time * 2.4 + c.phase) * 0.65;
      if (playerPos.distanceTo(c.pos) < 5.0) {
        c.collected = true;
        c.mesh.visible = false;
        res.pearlsGained += c.reward;
        res.collectedLabel = `${c.label} (+${c.reward} ж.)`;
      }
    }

    for (const r of this.rings) {
      if (r.mapId !== this.activeMap) continue;
      if (r.cooldown > 0) r.cooldown -= dt;
      r.mesh.rotation.z = time * 0.6;
      if (r.cooldown <= 0 && playerPos.distanceTo(r.pos) < 7.2) {
        r.cooldown = 3.0;
        res.ringBoost = true;
      }
    }

    return res;
  }
}
