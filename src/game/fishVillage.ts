import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig, NPC_SPECIES } from "./fishMesh";
import { PLAYER_SKINS, WorldNpcInfo } from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

interface VillageNpcEntry {
  info: WorldNpcInfo;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  fishRig?: FishRig;
  animParts: THREE.Object3D[];
  ring: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
}

interface TownFish {
  rig: FishRig;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  angle: number;
  baseY: number;
}

interface StinkPuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

export const VILLAGE_CENTER = { x: 32, z: 115 };
export const FAIRGROUND_CENTER = { x: 66, z: 136 };

export class FishVillageManager {
  private scene: THREE.Scene;
  public readonly colliders: WorldCollider[] = [];
  private npcs: VillageNpcEntry[] = [];
  private townFish: TownFish[] = [];

  // Animated Grand Town & Fairground landmarks!
  private lighthouseBeacon?: THREE.Group;
  private ferrisWheelRotor?: THREE.Group;
  private ferrisGondolas: THREE.Group[] = [];
  private buntingLights: THREE.Mesh[] = [];

  // Hobo fish stalking + stink smoke cloud ("дымок вони") state!
  private hoboEntry!: VillageNpcEntry;
  private hoboPos = new THREE.Vector3();
  private hoboYaw = 0;
  public hoboFollowing = false;
  public hoboAsked = false;
  private stinkPuffs: StinkPuff[] = [];
  private stinkSpawnAccum = 0;
  private puffGeo: THREE.SphereGeometry;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.puffGeo = new THREE.SphereGeometry(0.45, 7, 6);

    this.buildGrandTownArchitecture();
    this.buildGrandFairground();
    this.buildVillageAndFairNpcs();
    this.buildTownCitizens();
    this.initStinkCloudPool();
  }

  private buildGrandTownArchitecture(): void {
    const cx = VILLAGE_CENTER.x;
    const cz = VILLAGE_CENTER.z;
    const plazaY = getTerrainHeight(cx, cz);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4d32,
      roughness: 0.78,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x4e3020,
      roughness: 0.85,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb7c9d4,
      roughness: 0.65,
    });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.7,
    });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffbe0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    // 1. EXPANDED TOWN SQUARE + COZY FAIRGROUND PROMENADE
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0xd9c29c,
      roughness: 0.86,
      metalness: 0.04,
    });
    const mainPlaza = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 34, 0.7, 32),
      plazaMat
    );
    mainPlaza.position.set(cx, plazaY + 0.05, cz);
    this.scene.add(mainPlaza);

    // Central Grand Pearl Fountain
    const fountain = new THREE.Group();
    fountain.position.set(cx, plazaY + 0.35, cz);
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.6, 1.5, 18),
      stoneMat
    );
    basin.position.y = 0.75;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.2, 4.2, 12),
      stoneMat
    );
    stem.position.y = 2.7;
    const giantPearl = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xffc857,
        emissiveIntensity: 1.5,
        roughness: 0.14,
      })
    );
    giantPearl.position.y = 5.4;
    const fLight = new THREE.PointLight(0xffd166, 2.5, 42, 1.3);
    fLight.position.y = 6.2;
    fountain.add(basin, stem, giantPearl, fLight);
    this.scene.add(fountain);
    this.colliders.push({
      x: cx,
      y: plazaY + 2.8,
      z: cz,
      rx: 4.5,
      ry: 3.6,
      rz: 4.5,
    });

    // 2. GRAND WELCOME ARCHWAY facing Coral Lagoon & Home Site
    const archX = cx - 28;
    const archZ = cz - 22;
    const archY = getTerrainHeight(archX, archZ);
    const archGroup = new THREE.Group();
    archGroup.position.set(archX, archY, archZ);
    archGroup.rotation.y = Math.PI * 0.28;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.85, 12.5, 10),
        woodMat
      );
      post.position.set(side * 8.0, 6.2, 0);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 10, 10),
        lanternMat
      );
      lamp.position.set(side * 8.0, 12.8, 0);
      archGroup.add(post, lamp);

      const cosA = Math.cos(Math.PI * 0.28);
      const sinA = Math.sin(Math.PI * 0.28);
      this.colliders.push({
        x: archX + side * 8.0 * cosA,
        y: archY + 6.2,
        z: archZ - side * 8.0 * sinA,
        rx: 1.2,
        ry: 6.4,
        rz: 1.2,
      });
    }
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 1.8, 0.7),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.5,
        roughness: 0.4,
      })
    );
    banner.position.set(0, 11.4, 0);
    archGroup.add(banner);
    this.scene.add(archGroup);

    // 3. ICONIC 22-METER STRIPED CORAL LIGHTHOUSE (visible across the ocean!)
    const lhX = cx - 22;
    const lhZ = cz - 34;
    const lhY = getTerrainHeight(lhX, lhZ);
    const lhGrp = new THREE.Group();
    lhGrp.position.set(lhX, lhY - 0.5, lhZ);
    const redBandMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x4c0519,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });
    const creamBandMat = new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.55,
    });
    for (let seg = 0; seg < 6; seg++) {
      const rBot = 4.2 - seg * 0.36;
      const rTop = 4.2 - (seg + 1) * 0.36;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, 3.2, 16),
        seg % 2 === 0 ? creamBandMat : redBandMat
      );
      band.position.y = 1.6 + seg * 3.2;
      lhGrp.add(band);
    }
    const gallery = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 2.4, 0.8, 16),
      darkWoodMat
    );
    gallery.position.y = 19.4;
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.7, 2.8, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xffbe0b,
        emissiveIntensity: 2.2,
        transparent: true,
        opacity: 0.85,
      })
    );
    lanternGlass.position.y = 21.0;
    const lhRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 2.6, 14),
      redBandMat
    );
    lhRoof.position.y = 23.6;

    // Rotating golden lighthouse beam cones!
    this.lighthouseBeacon = new THREE.Group();
    this.lighthouseBeacon.position.y = 21.0;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamGeo = new THREE.ConeGeometry(3.8, 28, 12, 1, true);
    beamGeo.translate(0, -14, 0);
    beamGeo.rotateX(Math.PI / 2);
    const b1 = new THREE.Mesh(beamGeo, beamMat);
    const b2 = new THREE.Mesh(beamGeo, beamMat);
    b2.rotation.y = Math.PI;
    this.lighthouseBeacon.add(b1, b2);

    const lhLight = new THREE.PointLight(0xffd166, 3.6, 65, 1.2);
    lhLight.position.y = 21.5;
    lhGrp.add(gallery, lanternGlass, lhRoof, this.lighthouseBeacon, lhLight);
    this.scene.add(lhGrp);
    this.colliders.push({
      x: lhX,
      y: lhY + 11,
      z: lhZ,
      rx: 4.3,
      ry: 12.5,
      rz: 4.3,
    });

    // 4. VARIED ARCHITECTURAL HOUSES AROUND THE EXPANDED VILLAGE!
    // Style A: 4 Spiral-Shell Cottages
    const shellHouses = [
      { x: cx - 20, z: cz - 6, rotY: 1.15, wall: 0xffe8d6, roof: 0xf97316, s: 1.2, shop: true },
      { x: cx + 18, z: cz - 14, rotY: -1.0, wall: 0xdbeafe, roof: 0x0ea5e9, s: 1.25, shop: true },
      { x: cx - 8, z: cz - 28, rotY: 0.12, wall: 0xdcfce7, roof: 0x10b981, s: 1.15, shop: false },
      { x: cx - 28, z: cz + 14, rotY: 1.9, wall: 0xfce7f3, roof: 0xec4899, s: 1.1, shop: false },
    ];
    for (const h of shellHouses) {
      const gy = getTerrainHeight(h.x, h.z);
      const grp = new THREE.Group();
      grp.position.set(h.x, gy - 0.3, h.z);
      grp.rotation.y = h.rotY;
      grp.scale.setScalar(h.s);

      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.9, 5.2, 14),
        new THREE.MeshStandardMaterial({ color: h.wall, roughness: 0.7 })
      );
      wall.position.y = 2.6;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.9, 3.9, 14),
        new THREE.MeshStandardMaterial({
          color: h.roof,
          emissive: h.roof,
          emissiveIntensity: 0.22,
          roughness: 0.42,
        })
      );
      roof.position.y = 6.9;
      const chimney = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 2.4, 8),
        stoneMat
      );
      chimney.position.set(1.5, 7.5, -0.6);
      grp.add(wall, roof, chimney);

      for (const ang of [0, 1.25, -1.25, 2.6, -2.6]) {
        const win = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.7, 0.3, 12),
          windowMat
        );
        win.rotation.z = Math.PI / 2;
        win.rotation.y = ang;
        win.position.set(Math.cos(ang) * 3.55, 2.9, -Math.sin(ang) * 3.55);
        grp.add(win);
      }

      if (h.shop) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.38, 2.6),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xca8a04,
            emissiveIntensity: 0.32,
          })
        );
        awning.position.set(0, 4.0, 4.2);
        awning.rotation.x = 0.26;
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(5.0, 1.4, 1.25),
          woodMat
        );
        counter.position.set(0, 0.85, 4.5);
        grp.add(awning, counter);
      }
      this.scene.add(grp);
      this.colliders.push({
        x: h.x,
        y: gy + 3.6 * h.s,
        z: h.z,
        rx: 4.2 * h.s,
        ry: 4.5 * h.s,
        rz: 4.2 * h.s,
      });
    }

    // Style B: 3 Raised Wooden Stilt Reef Villas (2-level pagoda roofs over coral pilings!)
    const stiltVillas = [
      { x: cx + 10, z: cz - 34, rotY: -0.35, roofCol: 0x14b8a6 },
      { x: cx - 36, z: cz - 6, rotY: 1.4, roofCol: 0xf59e0b },
      { x: cx + 2, z: cz + 34, rotY: 2.8, roofCol: 0xa855f7 },
    ];
    for (const v of stiltVillas) {
      const gy = getTerrainHeight(v.x, v.z);
      const grp = new THREE.Group();
      grp.position.set(v.x, gy - 0.2, v.z);
      grp.rotation.y = v.rotY;

      // 4 sturdy timber stilts lifting the villa above the seabed
      for (const [px, pz] of [
        [-2.8, -2.8],
        [2.8, -2.8],
        [-2.8, 2.8],
        [2.8, 2.8],
      ]) {
        const stilt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.42, 4.4, 8),
          darkWoodMat
        );
        stilt.position.set(px, 2.2, pz);
        grp.add(stilt);
      }
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(7.8, 0.5, 7.8),
        woodMat
      );
      deck.position.y = 4.2;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 4.2, 5.6),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
      );
      cabin.position.y = 6.5;
      const roofMat = new THREE.MeshStandardMaterial({
        color: v.roofCol,
        emissive: v.roofCol,
        emissiveIntensity: 0.24,
        roughness: 0.4,
      });
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.4, 4), roofMat);
      roof1.rotation.y = Math.PI / 4;
      roof1.position.y = 9.7;
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.1, 4), roofMat);
      roof2.rotation.y = Math.PI / 4;
      roof2.position.y = 11.4;
      const porchLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 8),
        lanternMat
      );
      porchLamp.position.set(0, 3.6, 3.6);
      const frontWin = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.5, 0.2),
        windowMat
      );
      frontWin.position.set(0, 6.7, 2.85);
      grp.add(deck, cabin, roof1, roof2, porchLamp, frontWin);
      this.scene.add(grp);
      this.colliders.push({
        x: v.x,
        y: gy + 6.2,
        z: v.z,
        rx: 4.4,
        ry: 6.4,
        rz: 4.4,
      });
    }

    // Style C: 2 Translucent Glass-Dome Botanical Conservatories (glowing coral & crystal gardens inside!)
    const glassDomes = [
      { x: cx + 32, z: cz - 26, crystalCol: 0x38bdf8 },
      { x: cx - 22, z: cz + 36, crystalCol: 0xf472b6 },
    ];
    for (const gd of glassDomes) {
      const gy = getTerrainHeight(gd.x, gd.z);
      const grp = new THREE.Group();
      grp.position.set(gd.x, gy - 0.2, gd.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(5.2, 5.8, 1.6, 20),
        stoneMat
      );
      base.position.y = 0.8;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(5.0, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x0284c7,
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.34,
          roughness: 0.1,
          metalness: 0.25,
          side: THREE.DoubleSide,
        })
      );
      dome.position.y = 1.5;
      // Glowing exotic crystal tree inside the glass conservatory!
      const cMat = new THREE.MeshStandardMaterial({
        color: gd.crystalCol,
        emissive: gd.crystalCol,
        emissiveIntensity: 1.4,
      });
      for (let c = 0; c < 4; c++) {
        const spire = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95 + (c % 2) * 0.4, 0),
          cMat
        );
        spire.scale.set(0.65, 2.2, 0.65);
        spire.position.set((c - 1.5) * 1.1, 2.8 + (c % 2) * 0.6, (c % 2 - 0.5) * 1.2);
        grp.add(spire);
      }
      const gLight = new THREE.PointLight(gd.crystalCol, 2.0, 26, 1.4);
      gLight.position.y = 4.2;
      grp.add(base, dome, gLight);
      this.scene.add(grp);
      this.colliders.push({
        x: gd.x,
        y: gy + 3.2,
        z: gd.z,
        rx: 5.4,
        ry: 4.8,
        rz: 5.4,
      });
    }

    // Style D: 2 Inverted Shipwreck-Hull Seaside Taverns ("Таверна Пьяный Кальмар"!)
    const hullTaverns = [
      { x: cx + 32, z: cz + 4, rotY: -1.45 },
      { x: cx - 34, z: cz + 26, rotY: 0.85 },
    ];
    for (const ht of hullTaverns) {
      const gy = getTerrainHeight(ht.x, ht.z);
      const grp = new THREE.Group();
      grp.position.set(ht.x, gy - 0.2, ht.z);
      grp.rotation.y = ht.rotY;

      const hull = new THREE.Mesh(
        new THREE.SphereGeometry(5.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        darkWoodMat
      );
      hull.scale.set(0.82, 0.92, 1.55);
      hull.position.y = 0.2;
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.52, 3.6, 8),
        stoneMat
      );
      pipe.position.set(0, 5.4, -1.8);
      for (const side of [-1, 1]) {
        for (const pz of [-2.2, 0.5, 3.0]) {
          const porthole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.65, 0.65, 0.4, 12),
            windowMat
          );
          porthole.rotation.z = Math.PI / 2;
          porthole.position.set(side * 3.8, 2.1, pz);
          grp.add(porthole);
        }
      }
      const signLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 10, 10),
        lanternMat
      );
      signLamp.position.set(0, 3.6, 7.6);
      grp.add(hull, pipe, signLamp);
      this.scene.add(grp);
      this.colliders.push({
        x: ht.x,
        y: gy + 2.8,
        z: ht.z,
        rx: 5.5,
        ry: 4.5,
        rz: 5.5,
      });
    }

    // Hobo Fish's Crooked Rusty Barrel on the Village Edge
    const hx = cx - 15;
    const hz = cz + 21;
    const hy = getTerrainHeight(hx, hz);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 2.9, 12),
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 })
    );
    barrel.position.set(hx - 2.6, hy + 1.2, hz + 1.2);
    barrel.rotation.z = Math.PI * 0.44;
    barrel.rotation.y = 0.5;
    this.scene.add(barrel);
    this.colliders.push({
      x: hx - 2.6,
      y: hy + 1.2,
      z: hz + 1.2,
      rx: 1.7,
      ry: 1.5,
      rz: 1.7,
    });
  }

  private buildGrandFairground(): void {
    // =========================================================================
    // GRAND REEF FAIRGROUND ("Большая Рифовая Ярмарка" at FAIRGROUND_CENTER!)
    // =========================================================================
    const fx = FAIRGROUND_CENTER.x;
    const fz = FAIRGROUND_CENTER.z;
    const fy = getTerrainHeight(fx, fz);

    // Festive Stone Fairground Esplanade
    const fairPad = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 30, 0.7, 30),
      new THREE.MeshStandardMaterial({ color: 0xe7d2b5, roughness: 0.82 })
    );
    fairPad.position.set(fx, fy + 0.05, fz);
    this.scene.add(fairPad);

    // 1. GIANT 24-METER SPINNING UNDERWATER FERRIS WHEEL ("Колесо Обозрения из Ракушек"!)
    const fwX = fx + 14;
    const fwZ = fz - 12;
    const fwY = getTerrainHeight(fwX, fwZ);
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(fwX, fwY, fwZ);
    wheelGroup.rotation.y = -0.55;

    const goldFrameMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      metalness: 0.65,
      roughness: 0.25,
    });
    const neonRimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
    });

    // Twin A-frame support legs
    for (const side of [-1, 1]) {
      for (const tilt of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.62, 16.5, 8),
          goldFrameMat
        );
        leg.position.set(tilt * 6.5, 7.6, side * 2.4);
        leg.rotation.z = tilt;
        wheelGroup.add(leg);
      }
    }

    // Rotating Ferris Wheel Rotor + 8 Glowing Pearl Gondolas!
    this.ferrisWheelRotor = new THREE.Group();
    this.ferrisWheelRotor.position.set(0, 14.8, 0);

    const outerRim1 = new THREE.Mesh(
      new THREE.TorusGeometry(11.2, 0.36, 8, 36),
      neonRimMat
    );
    outerRim1.position.z = 1.4;
    const outerRim2 = outerRim1.clone();
    outerRim2.position.z = -1.4;
    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(6.4, 0.25, 8, 28),
      goldFrameMat
    );
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 4.2, 14),
      goldFrameMat
    );
    hub.rotation.x = Math.PI / 2;
    this.ferrisWheelRotor.add(outerRim1, outerRim2, innerRim, hub);

    const gondolaColors = [
      0xf472b6, 0x38bdf8, 0xfacc15, 0x34d399, 0xa855f7, 0xfb923c, 0x2dd4bf,
      0xfb7185,
    ];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 22.4, 6),
        goldFrameMat
      );
      spoke.rotation.z = a;
      if (i < 4) this.ferrisWheelRotor.add(spoke);

      const gondola = new THREE.Group();
      gondola.position.set(Math.cos(a) * 11.2, Math.sin(a) * 11.2, 0);
      const col = gondolaColors[i];
      const basket = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 12, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.65,
          roughness: 0.28,
          side: THREE.DoubleSide,
        })
      );
      basket.position.y = -1.1;
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      lantern.position.y = -0.3;
      gondola.add(basket, lantern);
      this.ferrisWheelRotor.add(gondola);
      this.ferrisGondolas.push(gondola);
    }

    const fwLight = new THREE.PointLight(0x38bdf8, 3.0, 52, 1.25);
    fwLight.position.set(0, 15, 4);
    wheelGroup.add(this.ferrisWheelRotor, fwLight);
    this.scene.add(wheelGroup);
    this.colliders.push({
      x: fwX,
      y: fwY + 7,
      z: fwZ,
      rx: 4.5,
      ry: 7.5,
      rz: 4.5,
    });

    // 2. GRAND STRIPED CIRCUS / FAIRGROUND PAVILION TENT ("Шатёр Большой Ярмарки"!)
    const tentX = fx - 6;
    const tentZ = fz + 15;
    const tentY = getTerrainHeight(tentX, tentZ);
    const tentGrp = new THREE.Group();
    tentGrp.position.set(tentX, tentY - 0.2, tentZ);

    const tentRed = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.3,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const tentGold = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    // 12-wedge alternating striped circus canopy
    for (let w = 0; w < 12; w++) {
      const wedge = new THREE.Mesh(
        new THREE.ConeGeometry(
          10.5,
          6.8,
          3,
          1,
          true,
          (w / 12) * Math.PI * 2,
          (1 / 12) * Math.PI * 2 + 0.02
        ),
        w % 2 === 0 ? tentRed : tentGold
      );
      wedge.position.y = 9.4;
      tentGrp.add(wedge);
    }
    const centerPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.5, 14.5, 8),
      goldFrameMat
    );
    centerPole.position.y = 7.2;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 2.8, 5),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
      })
    );
    flag.rotation.z = -Math.PI / 2;
    flag.position.set(1.2, 14.2, 0);
    const tentLight = new THREE.PointLight(0xffbe0b, 2.8, 36, 1.3);
    tentLight.position.y = 6.5;
    tentGrp.add(centerPole, flag, tentLight);
    this.scene.add(tentGrp);
    this.colliders.push({
      x: tentX,
      y: tentY + 6.5,
      z: tentZ,
      rx: 1.5,
      ry: 7.0,
      rz: 1.5,
    });

    // 3. FIVE COLORFUL FAIRGROUND MARKET STALLS & BOOTHS!
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4d32,
      roughness: 0.78,
    });
    const stalls = [
      { x: fx - 14, z: fz - 8, rotY: 0.6, col: 0xf43f5e },
      { x: fx - 4, z: fz - 16, rotY: 0.15, col: 0x22c55e },
      { x: fx + 15, z: fz + 10, rotY: -2.1, col: 0xa855f7 },
      { x: fx + 18, z: fz + 24, rotY: -2.5, col: 0x06b6d4 },
      { x: fx - 20, z: fz + 8, rotY: 1.35, col: 0xf97316 },
    ];
    for (const st of stalls) {
      const sy = getTerrainHeight(st.x, st.z);
      const sg = new THREE.Group();
      sg.position.set(st.x, sy - 0.1, st.z);
      sg.rotation.y = st.rotY;

      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.6, 1.8),
        woodMat
      );
      counter.position.y = 0.8;
      for (const sx of [-2.5, 2.5]) {
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.2, 4.8, 7),
          woodMat
        );
        p.position.set(sx, 2.4, -0.6);
        sg.add(p);
      }
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 0.35, 3.2),
        new THREE.MeshStandardMaterial({
          color: st.col,
          emissive: st.col,
          emissiveIntensity: 0.35,
          roughness: 0.45,
        })
      );
      roof.position.set(0, 4.8, 0.2);
      roof.rotation.x = 0.18;
      // Glowing colorful potion bottles & jars on the stall counter!
      for (let j = -1; j <= 1; j++) {
        const jar = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 8),
          new THREE.MeshStandardMaterial({
            color: j === 0 ? 0xfef08a : st.col,
            emissive: j === 0 ? 0xf59e0b : st.col,
            emissiveIntensity: 1.2,
          })
        );
        jar.position.set(j * 1.1, 1.9, 0.2);
        sg.add(jar);
      }
      sg.add(counter, roof);
      this.scene.add(sg);
      this.colliders.push({
        x: st.x,
        y: sy + 2.2,
        z: st.z,
        rx: 3.0,
        ry: 2.6,
        rz: 2.2,
      });
    }

    // 4. FESTIVE STRINGS OF GLOWING FAIRY LANTERNS DRAPED ACROSS VILLAGE & FAIRGROUND!
    const garlandSpans: [THREE.Vector3, THREE.Vector3][] = [
      [
        new THREE.Vector3(VILLAGE_CENTER.x - 14, getTerrainHeight(VILLAGE_CENTER.x - 14, VILLAGE_CENTER.z - 8) + 9, VILLAGE_CENTER.z - 8),
        new THREE.Vector3(VILLAGE_CENTER.x + 14, getTerrainHeight(VILLAGE_CENTER.x + 14, VILLAGE_CENTER.z - 8) + 9, VILLAGE_CENTER.z - 8),
      ],
      [
        new THREE.Vector3(VILLAGE_CENTER.x + 14, getTerrainHeight(VILLAGE_CENTER.x + 14, VILLAGE_CENTER.z + 8) + 9, VILLAGE_CENTER.z + 8),
        new THREE.Vector3(fx - 10, fy + 9.5, fz - 4),
      ],
      [
        new THREE.Vector3(fx - 14, fy + 9.5, fz - 8),
        new THREE.Vector3(fx + 14, fy + 9.5, fz + 8),
      ],
    ];
    const bulbPalette = [0xfef08a, 0xff66c4, 0x38bdf8, 0x34d399, 0xfb923c];
    const bulbGeo = new THREE.SphereGeometry(0.45, 8, 8);
    garlandSpans.forEach(([a, b], sIdx) => {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 2.4; // Natural festive catenary droop!
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.06, 5, false),
        new THREE.MeshBasicMaterial({ color: 0x475569 })
      );
      this.scene.add(wire);
      for (let k = 1; k <= 7; k++) {
        const pt = curve.getPointAt(k / 8);
        const col = bulbPalette[(sIdx * 3 + k) % bulbPalette.length];
        const bulb = new THREE.Mesh(
          bulbGeo,
          new THREE.MeshBasicMaterial({ color: col })
        );
        bulb.position.copy(pt).add(new THREE.Vector3(0, -0.4, 0));
        this.scene.add(bulb);
        this.buntingLights.push(bulb);
      }
    });
  }

  private buildVillageAndFairNpcs(): void {
    const cx = VILLAGE_CENTER.x;
    const cz = VILLAGE_CENTER.z;
    const fx = FAIRGROUND_CENTER.x;
    const fz = FAIRGROUND_CENTER.z;

    const specs: {
      info: WorldNpcInfo;
      modelType: "fish" | "octopus_magician" | "chef_crab" | "seahorse_bard" | "architect_turtle";
      skinId?: string;
      scale: number;
      hatColor?: number;
      isHobo?: boolean;
    }[] = [
      {
        info: {
          id: "npc-village-bulka",
          name: "Карась-Весельчак Бульк",
          title: "Лавка «Пузырь и Смех»",
          role: "village_shop",
          speciesLabel: "Весёлый торговец",
          greeting:
            "Буль-буль, добро пожаловать в нашу обновлённую Рыбью Деревушку и Большую Ярмарку! Свежайшие эликсиры, аптечки и Мыльная Жемчужина от запаха Бродяги!",
          loreTip:
            "Загляни на восточную площадь к Колесу Обозрения — там Осьминог-Фокусник крутит Колесо Фортуны, а Краб-Повар печёт пирожки!",
          x: cx - 12,
          z: cz - 3,
          color: "#fb923c",
        },
        modelType: "fish",
        skinId: "clownfish",
        scale: 1.75,
        hatColor: 0xef4444,
      },
      {
        info: {
          id: "npc-village-smith",
          name: "Фугу-Кузнец Пых",
          title: "Кузня «Шип и Плавник»",
          role: "village_smith",
          speciesLabel: "Весёлый кузнец",
          greeting:
            "Ха-ха, собрался в Подземелье к жабам и птицам? Неси жемчуг — выкую такую Гидро-Волну и Коралловый Щит, что даже Король-Жаба ахнет!",
          loreTip:
            "В бою жми [F] или кликай мышкой (на телефоне — кнопка «Удар»), чтобы выпускать мощную Гидро-Волну!",
          x: cx + 11,
          z: cz - 9,
          color: "#facc15",
        },
        modelType: "fish",
        skinId: "puffer",
        scale: 1.85,
        hatColor: 0x334155,
      },
      {
        info: {
          id: "npc-hobo-fish",
          name: "Бродяга-Рваный Плавник",
          title: "Рыба-бомж у старой бочки",
          role: "hobo",
          speciesLabel: "Рыба-бомж",
          greeting:
            "Эй, дружище... На Ярмарке все веселятся, а у меня крабы старую бочку отжали! Пусти переночевать к себе? Обещаю, я тихий и почти не пахну...",
          loreTip:
            "Если согласишься, он увяжется за тобой со шлейфом зелёного дымка вони! Смыть можно мылом у Булька, 3 прыжками из воды или сном в своём доме!",
          x: cx - 12,
          z: cz + 19,
          color: "#84cc16",
        },
        modelType: "fish",
        skinId: "catfish",
        scale: 1.45,
        isHobo: true,
      },
      {
        info: {
          id: "npc-fair-magician",
          name: "Осьминог Фокус-Покус",
          title: "Колесо Фортуны Ярмарки",
          role: "fair_wheel",
          speciesLabel: "Ярмарочный фокусник",
          greeting:
            "Подплывай, не стесняйся! Только на нашей Большой Ярмарке — крути Колесо Фортуны всего за 3 жемчужины! Можно сорвать Джекпот +12 жемчуга или выиграть стройматериалы для дома!",
          loreTip:
            "Каждый спин всегда даёт приз: жемчуг, турбо-эликсир или редкие ресурсы для твоего дома!",
          x: fx + 4,
          z: fz - 4,
          color: "#c084fc",
        },
        modelType: "octopus_magician",
        scale: 1.25,
      },
      {
        info: {
          id: "npc-fair-chef",
          name: "Краб-Повар Клешнёв",
          title: "Ярмарочная «Жареный Планктон»",
          role: "fair_chef",
          speciesLabel: "Весёлый повар",
          greeting:
            "Горячие пирожки с ламинарией, свежайший бульон и Набор Строителя Дома! Угощайся — после моего пирожка твоя рыбка поплывёт как торпеда!",
          loreTip:
            "Если лень искать ресурсы для дома по дну — бери у меня Набор Строителя (Кораллы + Ракушки + Кристалл) или угони ракушку у Краба-Отшельника!",
          x: fx - 9,
          z: fz - 6,
          color: "#f43f5e",
        },
        modelType: "chef_crab",
        scale: 1.5,
      },
      {
        info: {
          id: "npc-fair-fortune",
          name: "Удильщик-Гадалка Луна",
          title: "Шатёр Предсказаний Ярмарки",
          role: "fair_fortune",
          speciesLabel: "Мистик Ярмарки",
          greeting:
            "Мой фонарь видит сквозь толщу океана... Загляни в Шатёр Ярмарки — за 3 жемчужины я открою тебе тайное пророчество и подсвечу все спрятанные реликвии на карте!",
          loreTip:
            "За нашим Ярмарочным Шатром светится фиолетовый Портал Подземелья — там тебя ждут загадки, жабы, птицы и горы золота.",
          x: fx - 6,
          z: fz + 8,
          color: "#38bdf8",
        },
        modelType: "fish",
        skinId: "angler",
        scale: 1.5,
      },
      {
        info: {
          id: "npc-village-bard",
          name: "Конёк-Бард Трель",
          title: "Уличный музыкант площади",
          role: "sage",
          speciesLabel: "Морской конёк-бард",
          greeting:
            "Тра-ля-буль! Слышишь, как поёт Ярмарка? Я сочиняю баллады про храбрых рыбок, которые строят себе дома, дружат с черепахами и угоняют ракушки у зазевавшихся крабов!",
          loreTip:
            "Если построишь себе дом и купишь Граммофон-Раковину, музыка будет играть прямо у тебя в комнате!",
          x: cx + 2,
          z: cz + 9,
          color: "#fbbf24",
        },
        modelType: "seahorse_bard",
        scale: 1.35,
      },
      {
        info: {
          id: "npc-village-architect",
          name: "Черепаха-Прораб Панцирь",
          title: "Главный архитектор деревни",
          role: "sage",
          speciesLabel: "Черепаха-строитель",
          greeting:
            "Приветствую, юный зодчий! Видишь зелёный маяк к западу от нашей арки? Это участок для твоего личного дома. Собери кораллы, ракушки и кристаллы — и возведём дворец!",
          loreTip:
            "Внутри своего дома можно спать в кровати-ракушке, чтобы менять время суток, восстанавливать силы и прогонять запах Бродяги!",
          x: cx - 18,
          z: cz - 18,
          color: "#34d399",
        },
        modelType: "architect_turtle",
        scale: 1.25,
      },
    ];

    specs.forEach((spec, idx) => {
      const ground = getTerrainHeight(spec.info.x, spec.info.z);
      const root = new THREE.Group();
      const basePos = new THREE.Vector3(spec.info.x, ground + 3.2, spec.info.z);
      root.position.copy(basePos);

      const bodyGroup = new THREE.Group();
      const animParts: THREE.Object3D[] = [];
      let fishRig: FishRig | undefined;

      if (spec.modelType === "fish") {
        const skin =
          PLAYER_SKINS.find((s) => s.id === spec.skinId) ?? PLAYER_SKINS[0];
        fishRig = createFishRig(skin, { scale: spec.scale });
        if (spec.isHobo) {
          fishRig.emissiveMaterials[0].color.setHex(0x8a8b68);
          fishRig.emissiveMaterials[0].emissive.setHex(0x2e3b14);
          fishRig.emissiveMaterials[0].emissiveIntensity = 0.35;
          const tinHat = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.34, 0.42, 10),
            new THREE.MeshStandardMaterial({
              color: 0x78716c,
              metalness: 0.6,
              roughness: 0.55,
            })
          );
          tinHat.position.set(0.08, 0.52, 0.65);
          tinHat.rotation.z = -0.35;
          fishRig.root.add(tinHat);
        } else if (spec.hatColor !== undefined) {
          const cap = new THREE.Mesh(
            new THREE.ConeGeometry(0.42, 0.65, 10),
            new THREE.MeshStandardMaterial({
              color: spec.hatColor,
              emissive: spec.hatColor,
              emissiveIntensity: 0.28,
            })
          );
          cap.position.set(0, 0.85, 0.25);
          cap.rotation.x = -0.18;
          fishRig.root.add(cap);
        }
        bodyGroup.add(fishRig.root);
      } else if (spec.modelType === "octopus_magician") {
        const octMat = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x581c87,
          emissiveIntensity: 0.35,
          roughness: 0.3,
        });
        const mantle = new THREE.Mesh(
          new THREE.SphereGeometry(1.05, 16, 12),
          octMat
        );
        mantle.scale.set(0.95, 1.35, 0.95);
        mantle.position.y = 0.9;
        // Magician's Top Hat!
        const hatMat = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.35,
        });
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 0.16, 16),
          hatMat
        );
        brim.position.y = 2.25;
        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(0.72, 0.65, 1.25, 14),
          hatMat
        );
        top.position.y = 2.95;
        const ribbon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, 0.24, 14),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xd97706,
            emissiveIntensity: 0.6,
          })
        );
        ribbon.position.y = 2.45;
        bodyGroup.add(mantle, brim, top, ribbon);

        const tGeo = new THREE.CylinderGeometry(0.15, 0.04, 2.3, 7);
        tGeo.translate(0, -1.15, 0);
        for (let t = 0; t < 8; t++) {
          const a = (t / 8) * Math.PI * 2;
          const tent = new THREE.Mesh(tGeo, octMat);
          tent.position.set(Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55);
          bodyGroup.add(tent);
          animParts.push(tent);
        }
        bodyGroup.scale.setScalar(spec.scale);
      } else if (spec.modelType === "chef_crab") {
        const cMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0x881337,
          emissiveIntensity: 0.25,
          roughness: 0.35,
        });
        const body = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 14, 10),
          cMat
        );
        body.scale.set(1.25, 0.72, 0.95);
        // Fluffy white Chef Toque Hat!
        const chefMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const hatBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.58, 0.52, 0.55, 12),
          chefMat
        );
        hatBase.position.y = 0.85;
        const hatPuff = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 12, 10),
          chefMat
        );
        hatPuff.position.y = 1.32;
        const cl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), cMat);
        cl.position.set(1.15, 0.2, 0.8);
        const cr = cl.clone();
        cr.position.x = -1.15;
        bodyGroup.add(body, hatBase, hatPuff, cl, cr);
        animParts.push(cl, cr);
        bodyGroup.scale.setScalar(spec.scale);
      } else if (spec.modelType === "seahorse_bard") {
        const shMat = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xb45309,
          emissiveIntensity: 0.4,
          roughness: 0.28,
        });
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.35, 0.2),
          new THREE.Vector3(0, 0.7, 0),
          new THREE.Vector3(0, 0, 0.35),
          new THREE.Vector3(0, -0.95, -0.05),
          new THREE.Vector3(0, -1.25, 0.4),
        ]);
        const torso = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 18, 0.28, 8, false),
          shMat
        );
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 12, 10),
          shMat
        );
        head.position.set(0, 1.4, 0.22);
        const snout = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.12, 0.65, 8),
          shMat
        );
        snout.rotation.x = Math.PI / 2 + 0.18;
        snout.position.set(0, 1.3, 0.72);
        // Cute bard feather cap!
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.6, 8),
          new THREE.MeshStandardMaterial({ color: 0xec4899 })
        );
        cap.position.set(0, 1.9, 0.15);
        cap.rotation.z = 0.28;
        bodyGroup.add(torso, head, snout, cap);
        bodyGroup.scale.setScalar(spec.scale);
      } else {
        // Architect Turtle with yellow hard-hat!
        const tShell = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48 })
        );
        tShell.scale.set(1.0, 0.55, 1.25);
        const tHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.48, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 })
        );
        tHead.position.set(0, 0.05, 1.85);
        const hardHat = new THREE.Mesh(
          new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xca8a04,
            emissiveIntensity: 0.35,
            roughness: 0.22,
          })
        );
        hardHat.position.set(0, 0.34, 1.88);
        bodyGroup.add(tShell, tHead, hardHat);
        bodyGroup.scale.setScalar(spec.scale);
      }

      root.add(bodyGroup);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.8, 4.3, 32),
        new THREE.MeshBasicMaterial({
          color: spec.info.color,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -2.8;
      root.add(ring);

      this.scene.add(root);

      const entry: VillageNpcEntry = {
        info: spec.info,
        root,
        bodyGroup,
        fishRig,
        animParts,
        ring,
        basePos,
        phase: idx * 1.7,
      };
      this.npcs.push(entry);
      if (spec.isHobo) {
        this.hoboEntry = entry;
        this.hoboPos.copy(basePos);
      }
    });
  }

  private buildTownCitizens(): void {
    // 26 Lively Town & Fairground Citizens swimming through streets and around the Ferris Wheel!
    for (let i = 0; i < 26; i++) {
      const sp = NPC_SPECIES[i % NPC_SPECIES.length];
      const rig = createFishRig(sp, { scale: 0.65 + (i % 4) * 0.14 });
      const atFair = i >= 14;
      const cx = atFair ? FAIRGROUND_CENTER.x : VILLAGE_CENTER.x;
      const cz = atFair ? FAIRGROUND_CENTER.z : VILLAGE_CENTER.z;
      const radius = 8 + (i % 5) * 6.5;
      const angle = (i / 14) * Math.PI * 2;
      const gx = cx + Math.cos(angle) * radius;
      const gz = cz + Math.sin(angle) * radius;
      const baseY = getTerrainHeight(gx, gz) + 2.6 + (i % 5) * 1.6;
      rig.root.position.set(gx, baseY, gz);
      this.scene.add(rig.root);

      this.townFish.push({
        rig,
        center: new THREE.Vector3(cx, 0, cz),
        radius,
        speed: (i % 2 === 0 ? 1 : -1) * (0.22 + (i % 4) * 0.09),
        angle,
        baseY,
      });
    }
  }

  private initStinkCloudPool(): void {
    const stinkPalette = [0xa3e635, 0x84cc16, 0x65a30d, 0xbef264];
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: stinkPalette[i % stinkPalette.length],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.stinkPuffs.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        age: 99,
        maxAge: 1.8,
      });
    }
  }

  public acceptHoboSleepover(): void {
    this.hoboFollowing = true;
    this.hoboAsked = true;
    this.hoboEntry.ring.visible = false;
  }

  public declineHoboSleepover(): void {
    this.hoboAsked = true;
  }

  public washOffHobo(): boolean {
    if (!this.hoboFollowing) return false;
    this.hoboFollowing = false;
    this.hoboEntry.ring.visible = true;
    for (const p of this.stinkPuffs) {
      p.age = 99;
      p.mesh.visible = false;
    }
    return true;
  }

  public getNpcList(): WorldNpcInfo[] {
    return this.npcs.map((n) => ({
      ...n.info,
      x: n.root.position.x,
      z: n.root.position.z,
    }));
  }

  public findNearbyNpc(playerPos: THREE.Vector3): WorldNpcInfo | null {
    let best: WorldNpcInfo | null = null;
    let bestDist = 11.5;
    for (const n of this.npcs) {
      if (n === this.hoboEntry && this.hoboFollowing) continue;
      const d = n.root.position.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = n.info;
      }
    }
    return best;
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    inInteriorOrDungeon: boolean
  ): void {
    // Rotate Lighthouse Beacon & Giant Fairground Ferris Wheel!
    if (this.lighthouseBeacon) {
      this.lighthouseBeacon.rotation.y = time * 0.75;
    }
    if (this.ferrisWheelRotor) {
      const rot = time * 0.28;
      this.ferrisWheelRotor.rotation.z = rot;
      // Keep all 8 pearl gondolas level upright as the wheel rotates!
      for (const g of this.ferrisGondolas) {
        g.rotation.z = -rot;
      }
    }
    // Gentle twinkling fairy bunting lanterns
    for (let i = 0; i < this.buntingLights.length; i++) {
      const s = 0.85 + Math.sin(time * 3.5 + i * 0.9) * 0.22;
      this.buntingLights[i].scale.setScalar(s);
    }

    // Animate all 8 Village & Fairground NPCs
    for (const n of this.npcs) {
      if (n === this.hoboEntry) continue;
      n.root.position.y = n.basePos.y + Math.sin(time * 2.0 + n.phase) * 0.42;
      const dx = playerPos.x - n.root.position.x;
      const dz = playerPos.z - n.root.position.z;
      if (!inInteriorOrDungeon && dx * dx + dz * dz < 42 * 42) {
        n.bodyGroup.rotation.y = Math.atan2(dx, dz);
      } else {
        n.bodyGroup.rotation.y = Math.sin(time * 0.55 + n.phase) * 0.5;
      }
      if (n.fishRig) {
        animateFishRig(n.fishRig, dt, 0.35, 0);
      } else if (n.animParts.length > 0) {
        n.animParts.forEach((p, idx) => {
          p.rotation.x = Math.sin(time * 2.8 + n.phase + idx) * 0.32;
        });
      }
      n.ring.rotation.z = time * 0.45;
    }

    // Animate Hobo Fish (either lounging by his barrel OR relentlessly stalking the player!)
    if (this.hoboFollowing) {
      const followTarget = new THREE.Vector3(
        playerPos.x - Math.sin(playerYaw) * 4.2 + Math.cos(time * 1.4) * 1.1,
        playerPos.y + 0.35 + Math.sin(time * 2.5) * 0.45,
        playerPos.z - Math.cos(playerYaw) * 4.2 + Math.sin(time * 1.4) * 1.1
      );
      const dist = this.hoboPos.distanceTo(followTarget);
      if (dist > 60) {
        this.hoboPos.copy(followTarget);
      } else {
        const chaseSpeed = Math.min(28, Math.max(7, dist * 3.1));
        const dir = followTarget.clone().sub(this.hoboPos);
        if (dir.lengthSq() > 0.04) {
          dir.normalize();
          this.hoboPos.addScaledVector(dir, Math.min(dist, chaseSpeed * dt));
          this.hoboYaw = Math.atan2(dir.x, dir.z);
        }
      }
      this.hoboEntry.root.position.copy(this.hoboPos);
      this.hoboEntry.bodyGroup.rotation.y = this.hoboYaw;
      if (this.hoboEntry.fishRig) {
        animateFishRig(
          this.hoboEntry.fishRig,
          dt,
          THREE.MathUtils.clamp(dist / 6, 0.4, 1.3),
          0
        );
      }
    } else {
      this.hoboPos.lerp(this.hoboEntry.basePos, Math.min(1, dt * 2.5));
      this.hoboEntry.root.position.set(
        this.hoboPos.x,
        this.hoboPos.y + Math.sin(time * 1.8) * 0.4,
        this.hoboPos.z
      );
      const dx = playerPos.x - this.hoboPos.x;
      const dz = playerPos.z - this.hoboPos.z;
      if (!inInteriorOrDungeon && dx * dx + dz * dz < 34 * 34) {
        this.hoboEntry.bodyGroup.rotation.y = Math.atan2(dx, dz);
      }
      if (this.hoboEntry.fishRig) {
        animateFishRig(this.hoboEntry.fishRig, dt, 0.25, 0);
      }
      this.hoboEntry.ring.rotation.z = time * 0.5;
    }

    // Spawn & animate green toxic stink smoke puffs ("дымок вони")
    this.stinkSpawnAccum += dt;
    const spawnInterval = this.hoboFollowing ? 0.095 : 0.34;
    if (this.stinkSpawnAccum >= spawnInterval) {
      this.stinkSpawnAccum = 0;
      const slot = this.stinkPuffs.find((p) => p.age >= p.maxAge);
      if (slot) {
        slot.age = 0;
        slot.maxAge = 1.45 + Math.random() * 0.85;
        const aroundPlayer = this.hoboFollowing && Math.random() < 0.55;
        const origin = aroundPlayer ? playerPos : this.hoboEntry.root.position;
        slot.mesh.position.set(
          origin.x + (Math.random() - 0.5) * 2.2,
          origin.y + (Math.random() - 0.3) * 1.1,
          origin.z + (Math.random() - 0.5) * 2.2
        );
        slot.vel.set(
          (Math.random() - 0.5) * 1.1,
          1.4 + Math.random() * 1.3,
          (Math.random() - 0.5) * 1.1
        );
        slot.mesh.scale.setScalar(0.55);
        slot.mesh.visible = true;
      }
    }

    for (const p of this.stinkPuffs) {
      if (p.age >= p.maxAge) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.mesh.visible = false;
        continue;
      }
      const frac = p.age / p.maxAge;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.position.x += Math.sin(time * 3.5 + p.age * 4) * 0.55 * dt;
      p.mesh.scale.setScalar(0.55 + frac * 1.85);
      p.mat.opacity = Math.sin(frac * Math.PI) * (this.hoboFollowing ? 0.54 : 0.34);
    }

    // Animate 26 bustling town & fairground citizens
    if (!inInteriorOrDungeon) {
      for (const tf of this.townFish) {
        tf.angle += dt * tf.speed;
        const nx = tf.center.x + Math.cos(tf.angle) * tf.radius;
        const nz = tf.center.z + Math.sin(tf.angle) * tf.radius;
        const ny = tf.baseY + Math.sin(time * 1.6 + tf.angle * 2) * 0.7;
        const tx = -Math.sin(tf.angle) * Math.sign(tf.speed);
        const tz = Math.cos(tf.angle) * Math.sign(tf.speed);
        tf.rig.root.position.set(nx, ny, nz);
        tf.rig.root.rotation.y = Math.atan2(tx, tz);
        animateFishRig(tf.rig, dt, 0.48, 0);
      }
    }
  }
}
