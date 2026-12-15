import * as THREE from "three";
import { OceanEventHudState, OceanEventId } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y } from "./worldBuilder";

interface FallingPearl {
  group: THREE.Group;
  pos: THREE.Vector3;
  fallSpeed: number;
  active: boolean;
  phase: number;
}

interface StormChest {
  group: THREE.Group;
  lid: THREE.Group;
  pos: THREE.Vector3;
  active: boolean;
  opened: boolean;
}

export interface OceanEventsUpdateResult {
  pearlsGained: number;
  xpGained: number;
  toast: string | null;
  popupText: string | null;
  treasureOpened: boolean;
  playedSound: "pearl" | "chest" | null;
  speedBonus: number;
}

const EVENT_CYCLE: OceanEventId[] = [
  "pearl_shower",
  "ghost_galleon",
  "firefly_tide",
  "ocean_storm",
];

/**
 * Dynamic Live Ocean Events & Weather System:
 * - Золотой Ливень Жемчужин (12 falling sky-pearls with light shafts)
 * - Призрачный Галеон (28m glowing 3D phantom pirate ship with quarterdeck treasure chest)
 * - Течение Светлячков (bioluminescent tide granting +22% speed & stamina regen)
 * - Океанский Шторм (atmospheric lightning flashes + 3 glowing storm seabed chests)
 */
export class OceanEventsManager {
  private root = new THREE.Group();
  private fallingPearls: FallingPearl[] = [];
  private stormChests: StormChest[] = [];

  // 3D Ghost Galleon
  private galleonGroup = new THREE.Group();
  private galleonChestLid = new THREE.Group();
  private galleonChestOpened = false;
  private galleonAngle = 0;
  private galleonCenter = new THREE.Vector3();
  private galleonSails: THREE.Mesh[] = [];

  private currentEvent: OceanEventId = "calm";
  private eventTimer = 26; // First live event starts ~26s after diving in!
  private cycleIdx = 0;
  private lightningFlash = 0;
  private nextLightningTimer = 3.5;

  constructor(scene: THREE.Scene) {
    this.buildFallingPearls();
    this.buildStormChests();
    this.buildGhostGalleon();
    scene.add(this.root);
  }

  private buildFallingPearls(): void {
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.12,
      metalness: 0.6,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const orbGeo = new THREE.SphereGeometry(0.95, 14, 12);
    const beamGeo = new THREE.CylinderGeometry(0.18, 0.72, 16, 8, 1, true);

    for (let i = 0; i < 12; i++) {
      const grp = new THREE.Group();
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 8;
      grp.add(orb, beam);
      grp.visible = false;
      this.root.add(grp);
      this.fallingPearls.push({
        group: grp,
        pos: new THREE.Vector3(),
        fallSpeed: 2.2 + (i % 4) * 0.45,
        active: false,
        phase: i * 1.3,
      });
    }
  }

  private buildStormChests(): void {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      roughness: 0.72,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.85,
      metalness: 0.82,
      roughness: 0.18,
    });
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let i = 0; i < 3; i++) {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 1.8), woodMat);
      base.position.y = 0.75;
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.26, 1.88), goldMat);
      band.position.y = 0.75;

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 1.5, -0.9);
      const lidMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 2.82, 12, 1, false, 0, Math.PI),
        woodMat
      );
      lidMesh.rotation.z = Math.PI / 2;
      lidMesh.position.set(0, 0, 0.9);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.22), goldMat);
      clasp.position.set(0, 0.05, 1.82);
      lidPivot.add(lidMesh, clasp);

      // Glowing coin pile inside + vertical beacon shaft
      const coins = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), goldMat);
      coins.scale.set(1.2, 0.45, 0.75);
      coins.position.y = 1.42;

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 1.1, 24, 8, 1, true),
        beaconMat
      );
      beacon.position.y = 12;

      grp.add(base, band, lidPivot, coins, beacon);
      grp.visible = false;
      this.root.add(grp);
      this.stormChests.push({
        group: grp,
        lid: lidPivot,
        pos: new THREE.Vector3(),
        active: false,
        opened: false,
      });
    }
  }

  private buildGhostGalleon(): void {
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.78,
      roughness: 0.35,
    });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Sculpted 26m phantom pirate galleon hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 22), hullMat);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7.2, 4), hullMat);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0.2, 14.2);

    const sternCabin = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.8, 6.2), hullMat);
    sternCabin.position.set(0, 3.6, -8.2);

    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 8.5, 8), hullMat);
    bowsprit.rotation.x = Math.PI * 0.36;
    bowsprit.position.set(0, 3.4, 16.5);

    this.galleonGroup.add(hull, prow, sternCabin, bowsprit);

    // 3 Towering Masts with billowing translucent ghost sails!
    const mastZ = [5.5, -0.5, -7.2];
    const mastH = [13.5, 16.5, 12.0];
    mastZ.forEach((z, idx) => {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.36, mastH[idx], 8),
        hullMat
      );
      mast.position.set(0, 2 + mastH[idx] * 0.5, z);
      this.galleonGroup.add(mast);

      const sail = new THREE.Mesh(
        new THREE.PlaneGeometry(idx === 1 ? 8.2 : 6.4, idx === 1 ? 6.8 : 5.2, 6, 4),
        sailMat
      );
      sail.position.set(0, 4.5 + mastH[idx] * 0.38, z + 0.35);
      this.galleonGroup.add(sail);
      this.galleonSails.push(sail);
    });

    // Glowing stern lanterns
    for (const sx of [-2.4, 0, 2.4]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), lanternMat);
      l.position.set(sx, 5.8, -11.5);
      this.galleonGroup.add(l);
    }

    // Glowing Phantom Quarterdeck Treasure Chest (+25 pearls!)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      metalness: 0.85,
      roughness: 0.15,
    });
    const chestBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.0), goldMat);
    chestBase.position.set(0, 6.4, -8.0);
    this.galleonChestLid.position.set(0, 7.3, -9.0);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.7, 2.05), goldMat);
    lid.position.set(0, 0.35, 1.0);
    this.galleonChestLid.add(lid);

    const ghostBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.2, 34, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ghostBeam.position.set(0, 21, -8.0);

    this.galleonGroup.add(chestBase, this.galleonChestLid, ghostBeam);
    this.galleonGroup.visible = false;
    this.root.add(this.galleonGroup);
  }

  public triggerNextEvent(playerPos: THREE.Vector3): OceanEventHudState {
    const next = EVENT_CYCLE[this.cycleIdx % EVENT_CYCLE.length];
    this.cycleIdx++;
    this.startEvent(next, playerPos);
    return this.getHudState();
  }

  private clearAllEventProps(): void {
    for (const p of this.fallingPearls) {
      p.active = false;
      p.group.visible = false;
    }
    for (const c of this.stormChests) {
      c.active = false;
      c.group.visible = false;
    }
    this.galleonGroup.visible = false;
  }

  private startEvent(id: OceanEventId, playerPos: THREE.Vector3): void {
    this.clearAllEventProps();
    this.currentEvent = id;
    this.eventTimer = id === "calm" ? 42 : 46;
    this.lightningFlash = 0;

    if (id === "pearl_shower") {
      this.fallingPearls.forEach((p, idx) => {
        const a = (idx / this.fallingPearls.length) * Math.PI * 2 + Math.random() * 0.4;
        const r = 14 + Math.random() * 34;
        const px = playerPos.x + Math.cos(a) * r;
        const pz = playerPos.z + Math.sin(a) * r;
        p.pos.set(px, WATER_SURFACE_Y - 1.5 - (idx % 3) * 4, pz);
        p.group.position.copy(p.pos);
        p.group.visible = true;
        p.active = true;
      });
    } else if (id === "ocean_storm") {
      this.nextLightningTimer = 1.6;
      this.stormChests.forEach((c, idx) => {
        const a = (idx / 3) * Math.PI * 2 + 0.5;
        const r = 24 + idx * 12;
        const cx = playerPos.x + Math.cos(a) * r;
        const cz = playerPos.z + Math.sin(a) * r;
        const gy = getTerrainHeight(cx, cz);
        c.pos.set(cx, gy + 0.1, cz);
        c.group.position.copy(c.pos);
        c.group.rotation.y = a + Math.PI;
        c.lid.rotation.x = 0;
        c.opened = false;
        c.active = true;
        c.group.visible = true;
      });
    } else if (id === "ghost_galleon") {
      this.galleonCenter.set(playerPos.x, Math.min(WATER_SURFACE_Y - 14, Math.max(12, playerPos.y + 4)), playerPos.z);
      this.galleonAngle = 0;
      this.galleonChestOpened = false;
      this.galleonChestLid.rotation.x = 0;
      this.galleonGroup.visible = true;
    }
  }

  public getHudState(): OceanEventHudState {
    if (this.currentEvent === "pearl_shower") {
      return {
        id: "pearl_shower",
        title: "Золотой Ливень Жемчужин",
        subtitle: "Лови падающие небесные жемчужины (+4 ж. каждая)!",
        timeLeft: Math.ceil(this.eventTimer),
        accent: "#fbbf24",
        lightningFlash: 0,
      };
    }
    if (this.currentEvent === "firefly_tide") {
      return {
        id: "firefly_tide",
        title: "Течение Светлячков",
        subtitle: "Вода светится! Скорость +22% и ускоренный рывок!",
        timeLeft: Math.ceil(this.eventTimer),
        accent: "#2dd4bf",
        lightningFlash: 0,
      };
    }
    if (this.currentEvent === "ocean_storm") {
      return {
        id: "ocean_storm",
        title: "Океанский Шторм",
        subtitle: "Гроза над волнами! Открой 3 штормовых сундука на дне (+12 ж.)!",
        timeLeft: Math.ceil(this.eventTimer),
        accent: "#38bdf8",
        lightningFlash: this.lightningFlash,
      };
    }
    if (this.currentEvent === "ghost_galleon") {
      return {
        id: "ghost_galleon",
        title: "Призрачный Галеон",
        subtitle: this.galleonChestOpened
          ? "Клад галеона взят! Корабль-призрак уходит в туман..."
          : "Плыви на палубу Призрачного Галеона за сундуком (+25 ж.)!",
        timeLeft: Math.ceil(this.eventTimer),
        accent: "#34d399",
        lightningFlash: 0,
      };
    }
    return {
      id: "calm",
      title: "Спокойный Океан",
      subtitle: "Чистые течения",
      timeLeft: Math.ceil(this.eventTimer),
      accent: "#94a3b8",
      lightningFlash: 0,
    };
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inMainOcean: boolean,
    started: boolean
  ): OceanEventsUpdateResult {
    const res: OceanEventsUpdateResult = {
      pearlsGained: 0,
      xpGained: 0,
      toast: null,
      popupText: null,
      treasureOpened: false,
      playedSound: null,
      speedBonus: this.currentEvent === "firefly_tide" && inMainOcean ? 1.22 : 1.0,
    };

    this.root.visible = inMainOcean;
    if (!started || !inMainOcean) {
      this.lightningFlash = 0;
      return res;
    }

    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      if (this.currentEvent === "calm") {
        const next = EVENT_CYCLE[this.cycleIdx % EVENT_CYCLE.length];
        this.cycleIdx++;
        this.startEvent(next, playerPos);
        const hud = this.getHudState();
        res.toast = `Событие океана: ${hud.title}! ${hud.subtitle}`;
      } else {
        this.startEvent("calm", playerPos);
      }
    }

    // 1. Update Golden Pearl Shower
    if (this.currentEvent === "pearl_shower") {
      for (const p of this.fallingPearls) {
        if (!p.active) continue;
        p.pos.y -= p.fallSpeed * dt;
        p.pos.x += Math.sin(time * 1.8 + p.phase) * dt * 1.1;
        const floorY = getTerrainHeight(p.pos.x, p.pos.z) + 1.5;
        if (p.pos.y < floorY) p.pos.y = floorY;

        p.group.position.copy(p.pos);
        p.group.rotation.y = time * 2.2 + p.phase;

        if (p.pos.distanceTo(playerPos) < 5.5) {
          p.active = false;
          p.group.visible = false;
          res.pearlsGained += 4;
          res.xpGained += 12;
          res.playedSound = "pearl";
          res.popupText = "Зол. жемчужина +4 ж.!";
        }
      }
    }

    // 2. Update Ocean Storm Lightning & Seabed Chests
    if (this.currentEvent === "ocean_storm") {
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.6);
      }
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.lightningFlash = 0.72;
        this.nextLightningTimer = 4.2 + Math.random() * 5.0;
      }

      for (const c of this.stormChests) {
        if (!c.active) continue;
        if (c.opened) {
          c.lid.rotation.x = THREE.MathUtils.lerp(c.lid.rotation.x, -1.65, dt * 6);
        } else if (c.pos.distanceTo(playerPos) < 5.2) {
          c.opened = true;
          res.pearlsGained += 12;
          res.xpGained += 30;
          res.treasureOpened = true;
          res.playedSound = "chest";
          res.popupText = "ШТОРМОВОЙ СУНДУК +12 ж.!";
          res.toast = "Ты вскрыл Штормовой Сундук со дна (+12 ж., +30 XP)!";
        }
      }
    }

    // 3. Update Gliding 3D Ghost Galleon & Quarterdeck Chest
    if (this.currentEvent === "ghost_galleon") {
      this.galleonAngle += dt * 0.14;
      const rad = 42;
      const gx = this.galleonCenter.x + Math.cos(this.galleonAngle) * rad;
      const gz = this.galleonCenter.z + Math.sin(this.galleonAngle) * rad;
      const gy =
        Math.max(getTerrainHeight(gx, gz) + 9, this.galleonCenter.y) +
        Math.sin(time * 1.1) * 1.6;
      this.galleonGroup.position.set(gx, gy, gz);
      this.galleonGroup.rotation.y = Math.atan2(
        -Math.sin(this.galleonAngle),
        Math.cos(this.galleonAngle)
      );
      this.galleonGroup.rotation.z = Math.sin(time * 0.9) * 0.08;

      this.galleonSails.forEach((s, i) => {
        s.scale.x = 1 + Math.sin(time * 2.4 + i) * 0.08;
      });

      if (this.galleonChestOpened) {
        this.galleonChestLid.rotation.x = THREE.MathUtils.lerp(
          this.galleonChestLid.rotation.x,
          -1.6,
          dt * 5
        );
      } else {
        const chestWorld = new THREE.Vector3(0, 6.4, -8.0).applyMatrix4(
          this.galleonGroup.matrixWorld
        );
        if (chestWorld.distanceTo(playerPos) < 7.8) {
          this.galleonChestOpened = true;
          res.pearlsGained += 25;
          res.xpGained += 65;
          res.treasureOpened = true;
          res.playedSound = "chest";
          res.popupText = "КЛАД ПРИЗРАЧНОГО ГАЛЕОНА +25 ж.!";
          res.toast = "Ты добыл легендарный клад Призрачного Галеона (+25 ж.)!";
        }
      }
    }

    return res;
  }
}
