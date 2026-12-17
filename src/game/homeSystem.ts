import * as THREE from "three";
import {
  HOME_BUILD_COST,
  HomeFurnitureId,
  HomeHudState,
  HomeResources,
} from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

export const HOME_SITE_POS = { x: -18, z: 88 };
export const HOME_INTERIOR_Y = -320;
const HOME_STORAGE_KEY_PREFIX = "fish_fish_live_home_v1_slot_";
const LEGACY_HOME_STORAGE_KEY = "fish_fish_live_home_v1";

type ResourceKind = keyof HomeResources;

interface ResourceNode {
  kind: ResourceKind;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  collected: boolean;
  respawnTimer: number;
  phase: number;
}

interface SavedHomeData {
  built: boolean;
  resources: HomeResources;
  ownedFurniture: HomeFurnitureId[];
}

export interface HomeStepResult {
  collectedLabel: string | null;
  playedCollectSound: boolean;
}

export class HomeManager {
  private scene: THREE.Scene;
  public readonly exteriorColliders: WorldCollider[] = [];

  // Persistent state
  public activeSlot = 1;
  public built = false;
  public resources: HomeResources = {
    coralWood: 0,
    shellStone: 0,
    glowCrystal: 0,
  };
  public ownedFurniture = new Set<HomeFurnitureId>();

  // Runtime state
  public inside = false;
  public nearSite = false;
  public nearDoor = false;
  public nearBed = false;
  public nearExit = false;
  public sleepingFade = false;
  public wellRestedTimer = 0;

  // 3D Groups
  private resourceNodes: ResourceNode[] = [];
  private siteBlueprintGroup = new THREE.Group();
  private builtHouseGroup = new THREE.Group();
  private interiorRoot = new THREE.Group();
  private furnitureGroups = new Map<HomeFurnitureId, THREE.Group>();
  private starterBedGroup = new THREE.Group();
  private miniJellies: THREE.Mesh[] = [];
  private musicBubbles: THREE.Mesh[] = [];
  private doorPos = new THREE.Vector3();
  private bedPos = new THREE.Vector3(8.2, HOME_INTERIOR_Y - 5.5, -4.5);
  private exitPos = new THREE.Vector3(0, HOME_INTERIOR_Y - 4.5, 11.4);
  public porchReturnPos = new THREE.Vector3();

  constructor(scene: THREE.Scene, slot = 1) {
    this.scene = scene;
    this.activeSlot = slot;
    this.load();
    this.buildResourceNodes();
    this.buildExteriorSiteAndHouse();
    this.buildInteriorRoom();
    this.syncVisibility();
  }

  public reloadForSlot(slot: number): void {
    this.activeSlot = slot;
    this.built = false;
    this.inside = false;
    this.resources = { coralWood: 0, shellStone: 0, glowCrystal: 0 };
    this.ownedFurniture = new Set();
    this.load();
    this.syncVisibility();
  }

  public resetForSlot(slot: number): void {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(`${HOME_STORAGE_KEY_PREFIX}${slot}`);
        if (slot === 1) {
          window.localStorage.removeItem(LEGACY_HOME_STORAGE_KEY);
        }
      } catch {
        // ignore
      }
    }
    if (slot === this.activeSlot) {
      this.reloadForSlot(slot);
    }
  }

  private load(): void {
    if (typeof window === "undefined") return;
    try {
      let raw = window.localStorage.getItem(
        `${HOME_STORAGE_KEY_PREFIX}${this.activeSlot}`
      );
      if (!raw && this.activeSlot === 1) {
        raw = window.localStorage.getItem(LEGACY_HOME_STORAGE_KEY);
      }
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedHomeData>;
      if (typeof parsed.built === "boolean") this.built = parsed.built;
      if (parsed.resources) {
        this.resources = {
          coralWood: parsed.resources.coralWood ?? 0,
          shellStone: parsed.resources.shellStone ?? 0,
          glowCrystal: parsed.resources.glowCrystal ?? 0,
        };
      }
      if (Array.isArray(parsed.ownedFurniture)) {
        this.ownedFurniture = new Set(parsed.ownedFurniture);
      }
    } catch {
      // Ignore storage errors
    }
  }

  public save(): void {
    if (typeof window === "undefined") return;
    const payload: SavedHomeData = {
      built: this.built,
      resources: this.resources,
      ownedFurniture: Array.from(this.ownedFurniture),
    };
    try {
      window.localStorage.setItem(
        `${HOME_STORAGE_KEY_PREFIX}${this.activeSlot}`,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore
    }
  }

  private buildResourceNodes(): void {
    // 27 brightly glowing 3D gatherable resource nodes placed around Lagoon, Home Site, Fish Village & Kelp edge!
    const coralCoords: [number, number][] = [
      [-86, 62],
      [-64, 76],
      [-45, 54],
      [-28, 66],
      [-5, 72],
      [14, 84],
      [-52, 98],
      [-34, 112],
      [-118, 72],
      [48, 86],
    ];
    const shellCoords: [number, number][] = [
      [-74, 48],
      [-42, 82],
      [-12, 108],
      [8, 92],
      [24, 138],
      [-68, 108],
      [-98, 28],
      [56, 118],
      [-24, 48],
    ];
    const crystalCoords: [number, number][] = [
      [-58, 36],
      [-18, 62],
      [6, 128],
      [-46, 126],
      [42, 146],
      [-82, 96],
      [-132, 54],
      [18, 64],
    ];

    const coralMat = new THREE.MeshStandardMaterial({
      color: 0xff6b8b,
      emissive: 0xe11d48,
      emissiveIntensity: 0.72,
      roughness: 0.35,
    });
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.25,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.1,
      roughness: 0.12,
      metalness: 0.35,
    });

    const addNode = (kind: ResourceKind, x: number, z: number, idx: number) => {
      const gy = getTerrainHeight(x, z);
      const grp = new THREE.Group();
      const pos = new THREE.Vector3(x, gy + 1.8, z);
      grp.position.copy(pos);

      if (kind === "coralWood") {
        // Sculpted branching pink coral timber bundle
        for (let b = 0; b < 3; b++) {
          const br = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.3, 1.85, 6),
            coralMat
          );
          br.rotation.set((b - 1) * 0.42, b * 2.1, (b - 1) * 0.35);
          grp.add(br);
        }
      } else if (kind === "shellStone") {
        // Pearlescent giant clam shell resource
        const shell = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, 1.55, 10),
          shellMat
        );
        shell.rotation.z = 0.6;
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        pearl.position.set(0.2, 0.2, 0.2);
        grp.add(shell, pearl);
      } else {
        // Radiant twin crystal cluster
        const c1 = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.75, 0),
          crystalMat
        );
        c1.scale.set(0.65, 1.45, 0.65);
        const c2 = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          crystalMat
        );
        c2.scale.set(0.65, 1.3, 0.65);
        c2.position.set(0.5, -0.2, 0.2);
        c2.rotation.z = -0.45;
        grp.add(c1, c2);
      }

      // Soft ground glow halo so resources are joyful & easy to spot!
      const ringCol =
        kind === "coralWood"
          ? 0xff6b8b
          : kind === "shellStone"
            ? 0xfbbf24
            : 0x22d3ee;
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.45, 20),
        new THREE.MeshBasicMaterial({
          color: ringCol,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -1.2;
      grp.add(halo);

      this.scene.add(grp);
      this.resourceNodes.push({
        kind,
        mesh: grp,
        pos,
        collected: false,
        respawnTimer: 0,
        phase: idx * 1.3,
      });
    };

    coralCoords.forEach(([x, z], i) => addNode("coralWood", x, z, i));
    shellCoords.forEach(([x, z], i) => addNode("shellStone", x, z, i + 20));
    crystalCoords.forEach(([x, z], i) => addNode("glowCrystal", x, z, i + 40));
  }

  private buildExteriorSiteAndHouse(): void {
    const hx = HOME_SITE_POS.x;
    const hz = HOME_SITE_POS.z;
    const gy = getTerrainHeight(hx, hz);

    this.doorPos.set(hx, gy + 3.2, hz + 6.4);
    this.porchReturnPos.set(hx, gy + 4.5, hz + 10.5);

    // 1. BLUEPRINT CONSTRUCTION SITE (visible before player builds the house!)
    this.siteBlueprintGroup.position.set(hx, gy, hz);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.2, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0xe6d5b8, roughness: 0.88 })
    );
    pad.position.y = 0.2;
    this.siteBlueprintGroup.add(pad);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.4, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.55;
    this.siteBlueprintGroup.add(ring);

    // 4 Corner Blueprint Stakes + Glowing Translucent Shell-House Hologram!
    const stakeMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.8,
    });
    for (const [sx, sz] of [
      [-6.5, -6.5],
      [6.5, -6.5],
      [-6.5, 6.5],
      [6.5, 6.5],
    ]) {
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.25, 3.6, 7),
        stakeMat
      );
      stake.position.set(sx, 1.8, sz);
      this.siteBlueprintGroup.add(stake);
    }

    const holoMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    });
    const holoDome = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      holoMat
    );
    holoDome.position.y = 1.2;
    this.siteBlueprintGroup.add(holoDome);

    // Tall guiding emerald beacon so player can always spot their Home Construction Plot!
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 2.0, 44, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beacon.position.y = 22;
    this.siteBlueprintGroup.add(beacon);
    this.scene.add(this.siteBlueprintGroup);

    // 2. BUILT GORGEOUS 3D SHELL-DOMED PERSONAL HOUSE!
    this.builtHouseGroup.position.set(hx, gy - 0.2, hz);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xfff1e6,
      roughness: 0.62,
    });
    const shellRoofMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0x9d174d,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.15,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.25,
    });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffbe0b,
      emissiveIntensity: 1.75,
    });

    const foundation = new THREE.Mesh(
      new THREE.CylinderGeometry(7.8, 8.6, 1.4, 24),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 })
    );
    foundation.position.y = 0.7;
    this.builtHouseGroup.add(foundation);

    const bodyWall = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.2, 6.4, 20),
      wallMat
    );
    bodyWall.position.y = 4.4;
    this.builtHouseGroup.add(bodyWall);

    // Sculpted Spiral-Shell Roof Dome!
    const roofDome = new THREE.Mesh(
      new THREE.SphereGeometry(6.8, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
      shellRoofMat
    );
    roofDome.position.y = 6.9;
    this.builtHouseGroup.add(roofDome);

    const roofFinial = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 14, 12),
      goldTrimMat
    );
    roofFinial.position.y = 13.8;
    this.builtHouseGroup.add(roofFinial);

    // Cozy Illuminated Front Entrance Doorway (+Z facing player!)
    const doorArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.48, 8, 18, Math.PI),
      goldTrimMat
    );
    doorArch.position.set(0, 3.2, 5.9);
    const doorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 18),
      new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    doorGlow.position.set(0, 3.2, 6.0);
    this.builtHouseGroup.add(doorArch, doorGlow);

    // Round glowing windows around sides
    for (const ang of [-1.15, 1.15, -2.35, 2.35]) {
      const win = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 0.4, 14),
        warmWindowMat
      );
      win.rotation.z = Math.PI / 2;
      win.rotation.y = ang;
      win.position.set(Math.cos(ang) * 5.8, 4.8, -Math.sin(ang) * 5.8);
      this.builtHouseGroup.add(win);
    }

    // Twin front porch pearl lanterns + home warm point light
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 4.4, 8),
        goldTrimMat
      );
      post.position.set(side * 3.4, 2.4, 6.8);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 10, 10),
        warmWindowMat
      );
      lamp.position.set(side * 3.4, 4.7, 6.8);
      this.builtHouseGroup.add(post, lamp);
    }

    this.scene.add(this.builtHouseGroup);

    // Solid collider for the built house (so fish swim around the walls and enter via the door prompt!)
    this.exteriorColliders.push({
      x: hx,
      y: gy + 5.2,
      z: hz,
      rx: 6.4,
      ry: 6.5,
      rz: 6.0,
    });
  }

  private buildInteriorRoom(): void {
    const oy = HOME_INTERIOR_Y;
    this.interiorRoot.position.set(0, oy, 0);

    // Warm pearlescent circular shell dome room (radius 14m)
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xffe8d6,
      emissive: 0x3b2218,
      emissiveIntensity: 0.28,
      roughness: 0.65,
      side: THREE.BackSide,
    });
    const roomDome = new THREE.Mesh(
      new THREE.SphereGeometry(14.5, 28, 18),
      domeMat
    );
    roomDome.position.y = -0.5;
    this.interiorRoot.add(roomDome);

    // Cozy warm sandy-wood floor disc
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(14.2, 14.2, 1.0, 32),
      new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.8 })
    );
    floor.position.y = -7.2;
    this.interiorRoot.add(floor);

    // 3 Giant Panoramic Ocean View Windows looking out at luminous aqua water!
    const oceanWinMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.5,
      roughness: 0.3,
    });
    for (const [wx, wz, rotY] of [
      [0, -13.1, 0],
      [-11.8, -5.2, 1.05],
      [11.8, -5.2, -1.05],
    ]) {
      const wGrp = new THREE.Group();
      wGrp.position.set(wx, -0.5, wz);
      wGrp.rotation.y = rotY;
      const pane = new THREE.Mesh(new THREE.CircleGeometry(3.1, 22), oceanWinMat);
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(3.15, 0.35, 8, 22),
        frameMat
      );
      wGrp.add(pane, frame);
      this.interiorRoot.add(wGrp);
    }

    // Overhead Glowing Pearl Chandelier + Cozy Ambient Interior Lights!
    const chandelier = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xffd166,
        emissiveIntensity: 1.8,
      })
    );
    chandelier.position.set(0, 7.6, 0);
    this.interiorRoot.add(chandelier);

    // Glowing Exit Doorway (+Z wall)
    const exitDoor = new THREE.Group();
    exitDoor.position.set(0, -4.0, 12.6);
    const exitFrame = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.38, 8, 20, Math.PI),
      frameMat
    );
    const exitGlow = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 18),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    exitDoor.add(exitFrame, exitGlow);
    this.interiorRoot.add(exitDoor);

    // STARTER COZY SHELL BED (always present until upgraded to Royal Bed!)
    this.starterBedGroup.position.set(8.2, -6.5, -4.5);
    this.starterBedGroup.rotation.y = -0.55;
    const bedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.2, 0.7, 16),
      new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.45 })
    );
    const blanket = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 14, 10),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x065f46,
        emissiveIntensity: 0.3,
        roughness: 0.7,
      })
    );
    blanket.scale.set(1.0, 0.32, 0.85);
    blanket.position.y = 0.45;
    const pillow = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 })
    );
    pillow.scale.set(1.25, 0.5, 0.85);
    pillow.position.set(0, 0.72, -1.2);
    this.starterBedGroup.add(bedBase, blanket, pillow);
    this.interiorRoot.add(this.starterBedGroup);

    // =========================================================================
    // ALL 8 DECORATIVE 3D FURNITURE ITEMS (revealed as player decorates!)
    // =========================================================================

    // 1. Royal Clamshell Canopy Bed ("royal_bed")
    const royalBed = new THREE.Group();
    royalBed.position.set(8.2, -6.5, -4.5);
    royalBed.rotation.y = -0.55;
    const rShellMat = new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: 0xec4899,
      emissiveIntensity: 0.32,
      roughness: 0.22,
    });
    const rBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 2.8, 0.9, 18),
      rShellMat
    );
    const rBack = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      rShellMat
    );
    rBack.rotation.x = Math.PI * 0.38;
    rBack.position.set(0, 0.5, -1.6);
    const rMattress = new THREE.Mesh(
      new THREE.SphereGeometry(2.65, 16, 10),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x6b21a8,
        emissiveIntensity: 0.35,
        roughness: 0.5,
      })
    );
    rMattress.scale.set(1, 0.35, 0.92);
    rMattress.position.y = 0.65;
    const rPearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef08a,
        emissiveIntensity: 1.2,
      })
    );
    rPearl.position.set(0, 3.6, -2.0);
    royalBed.add(rBase, rBack, rMattress, rPearl);
    this.registerFurniture("royal_bed", royalBed);

    // 2. Plush Coral Sofa ("coral_sofa")
    const sofa = new THREE.Group();
    sofa.position.set(-8.6, -6.4, -3.0);
    sofa.rotation.y = 0.85;
    const sofaMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0x881337,
      emissiveIntensity: 0.25,
      roughness: 0.55,
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 2.2), sofaMat);
    seat.position.y = 0.6;
    const back = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 0.7), sofaMat);
    back.position.set(0, 1.5, -0.85);
    const pilMat = new THREE.MeshStandardMaterial({ color: 0xfef08a });
    for (const px of [-1.6, 1.6]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), pilMat);
      p.scale.set(1.1, 0.85, 0.65);
      p.position.set(px, 1.45, -0.2);
      sofa.add(p);
    }
    sofa.add(seat, back);
    this.registerFurniture("coral_sofa", sofa);

    // 3. Warm Pearl Floor Lamp ("pearl_lamp")
    const lamp = new THREE.Group();
    lamp.position.set(-8.2, -6.7, 3.8);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.38, 5.8, 10),
      frameMat
    );
    stem.position.y = 2.9;
    const shade = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.9,
      })
    );
    shade.position.y = 6.1;
    lamp.add(stem, shade);
    this.registerFurniture("pearl_lamp", lamp);

    // 4. Starfish Tea Table ("starfish_table")
    const table = new THREE.Group();
    table.position.set(-4.2, -6.7, -2.2);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.65, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
    );
    leg.position.y = 1.0;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 1.9, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: 0xfecdd3, roughness: 0.35 })
    );
    top.position.y = 2.1;
    const teapot = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    );
    teapot.position.set(0, 2.65, 0);
    table.add(leg, top, teapot);
    this.registerFurniture("starfish_table", table);

    // 5. Animated Mini Jellyfish Tank ("mini_jelly_tank")
    const tank = new THREE.Group();
    tank.position.set(0, -6.7, -9.2);
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 2.1, 2.0, 14),
      frameMat
    );
    stand.position.y = 1.0;
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.65, 4.2, 18),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.2,
      })
    );
    glass.position.y = 4.1;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 0.35, 16),
      frameMat
    );
    cap.position.y = 6.3;
    tank.add(stand, glass, cap);
    const jColors = [0xff66c4, 0x38bdf8, 0xc084fc];
    for (let j = 0; j < 3; j++) {
      const mj = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
        new THREE.MeshStandardMaterial({
          color: jColors[j],
          emissive: jColors[j],
          emissiveIntensity: 1.5,
          transparent: true,
          opacity: 0.85,
        })
      );
      mj.position.set((j - 1) * 0.72, 3.6 + j * 0.45, (j % 2 - 0.5) * 0.6);
      tank.add(mj);
      this.miniJellies.push(mj);
    }
    this.registerFurniture("mini_jelly_tank", tank);

    // 6. Home Golden Treasure Chest ("treasure_chest")
    const chest = new THREE.Group();
    chest.position.set(7.6, -6.7, 3.8);
    chest.rotation.y = -2.2;
    const cBox = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 1.8, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    cBox.position.y = 0.9;
    const cGold = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 12, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    cGold.scale.set(1.2, 0.45, 0.8);
    cGold.position.y = 1.85;
    chest.add(cBox, cGold);
    this.registerFurniture("treasure_chest", chest);

    // 7. Soft Iridescent Anemone Rug ("anemone_rug")
    const rug = new THREE.Group();
    rug.position.set(0, -6.65, 0.8);
    const rColors = [0xf472b6, 0x38bdf8, 0xfef08a];
    rColors.forEach((col, i) => {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6 - i * 1.25, 4.8 - i * 1.25, 0.14 + i * 0.04, 24),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.25,
          roughness: 0.85,
        })
      );
      disc.position.y = i * 0.05;
      rug.add(disc);
    });
    this.registerFurniture("anemone_rug", rug);

    // 8. Golden Conch-Shell Gramophone ("shell_gramophone")
    const gram = new THREE.Group();
    gram.position.set(5.4, -6.7, -8.8);
    gram.rotation.y = -0.45;
    const gBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.5, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 })
    );
    gBase.position.y = 0.75;
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(1.3, 2.5, 14, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xfcd34d,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        metalness: 0.75,
        roughness: 0.2,
        side: THREE.DoubleSide,
      })
    );
    horn.position.set(0, 2.6, 0.35);
    horn.rotation.x = Math.PI * 0.38;
    gram.add(gBase, horn);
    for (let m = 0; m < 5; m++) {
      const mb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({
          color: m % 2 === 0 ? 0xfef08a : 0x67e8f9,
          transparent: true,
          opacity: 0.8,
        })
      );
      mb.position.set((m - 2) * 0.4, 3.6 + m * 0.7, 0.8);
      gram.add(mb);
      this.musicBubbles.push(mb);
    }
    this.registerFurniture("shell_gramophone", gram);

    this.interiorRoot.visible = false;
    this.scene.add(this.interiorRoot);
  }

  private registerFurniture(id: HomeFurnitureId, grp: THREE.Group): void {
    grp.visible = this.ownedFurniture.has(id);
    this.furnitureGroups.set(id, grp);
    this.interiorRoot.add(grp);
  }

  private syncVisibility(): void {
    this.siteBlueprintGroup.visible = !this.built;
    this.builtHouseGroup.visible = this.built;
    this.starterBedGroup.visible = !this.ownedFurniture.has("royal_bed");
    this.furnitureGroups.forEach((grp, id) => {
      grp.visible = this.ownedFurniture.has(id);
    });
  }

  public canBuildHouse(): boolean {
    return (
      !this.built &&
      this.resources.coralWood >= HOME_BUILD_COST.coralWood &&
      this.resources.shellStone >= HOME_BUILD_COST.shellStone &&
      this.resources.glowCrystal >= HOME_BUILD_COST.glowCrystal
    );
  }

  public addResource(kind: ResourceKind, amount = 1): void {
    this.resources[kind] += amount;
    this.save();
  }

  public buildHouse(): boolean {
    if (!this.canBuildHouse()) return false;
    this.built = true;
    this.syncVisibility();
    this.save();
    return true;
  }

  public buyFurniture(id: HomeFurnitureId): boolean {
    if (this.ownedFurniture.has(id)) return false;
    this.ownedFurniture.add(id);
    this.syncVisibility();
    this.save();
    return true;
  }

  public enterHouse(): THREE.Vector3 {
    this.inside = true;
    this.interiorRoot.visible = true;
    return new THREE.Vector3(0, HOME_INTERIOR_Y - 3.0, 7.8);
  }

  public exitHouse(): THREE.Vector3 {
    this.inside = false;
    this.interiorRoot.visible = false;
    return this.porchReturnPos.clone();
  }

  public triggerSleep(): void {
    this.wellRestedTimer = 60;
    this.sleepingFade = true;
  }

  public clampPlayerInsideHome(pos: THREE.Vector3): void {
    if (!this.inside) return;
    const oy = HOME_INTERIOR_Y;
    pos.y = THREE.MathUtils.clamp(pos.y, oy - 5.4, oy + 5.8);
    const r = Math.hypot(pos.x, pos.z);
    if (r > 11.4) {
      pos.x = (pos.x / r) * 11.4;
      pos.z = (pos.z / r) * 11.4;
    }
  }

  public getHudState(): HomeHudState {
    return {
      built: this.built,
      inside: this.inside,
      nearSite: this.nearSite,
      nearDoor: this.nearDoor,
      nearBed: this.nearBed,
      nearExit: this.nearExit,
      canBuild: this.canBuildHouse(),
      resources: { ...this.resources },
      ownedFurniture: Array.from(this.ownedFurniture),
      sleepingFade: this.sleepingFade,
      wellRestedTimer: Math.ceil(this.wellRestedTimer),
    };
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inDungeon: boolean
  ): HomeStepResult {
    const res: HomeStepResult = {
      collectedLabel: null,
      playedCollectSound: false,
    };

    if (this.wellRestedTimer > 0) {
      this.wellRestedTimer = Math.max(0, this.wellRestedTimer - dt);
    }

    if (this.inside) {
      this.nearSite = false;
      this.nearDoor = false;
      this.nearBed = playerPos.distanceTo(this.bedPos) < 5.6;
      this.nearExit = playerPos.distanceTo(this.exitPos) < 4.8;

      // Animate mini jellyfish tank & musical gramophone bubbles!
      this.miniJellies.forEach((mj, idx) => {
        mj.position.y = 3.8 + Math.sin(time * 2.4 + idx * 1.8) * 0.75;
        const s = 1 + Math.sin(time * 4.0 + idx) * 0.14;
        mj.scale.set(s, 1 / s, s);
      });
      this.musicBubbles.forEach((mb, idx) => {
        const cyc = ((time * 0.65 + idx * 0.2) % 1);
        mb.position.y = 3.2 + cyc * 3.8;
        mb.position.x = Math.sin(time * 2.5 + idx) * 0.65;
        mb.scale.setScalar(0.6 + cyc * 0.8);
      });

      return res;
    }

    this.nearBed = false;
    this.nearExit = false;

    if (inDungeon) {
      this.nearSite = false;
      this.nearDoor = false;
      return res;
    }

    // Animate & collect 3D resources in the open ocean!
    for (const node of this.resourceNodes) {
      if (node.collected) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.collected = false;
          node.mesh.visible = true;
        }
        continue;
      }

      node.mesh.rotation.y = time * 1.2 + node.phase;
      node.mesh.position.y = node.pos.y + Math.sin(time * 2.2 + node.phase) * 0.35;

      if (playerPos.distanceTo(node.mesh.position) < 4.4) {
        node.collected = true;
        node.mesh.visible = false;
        node.respawnTimer = 65;
        this.resources[node.kind] += 1;
        this.save();
        res.playedCollectSound = true;
        res.collectedLabel =
          node.kind === "coralWood"
            ? `Коралловые блоки (${this.resources.coralWood}/${HOME_BUILD_COST.coralWood})`
            : node.kind === "shellStone"
              ? `Морские ракушки (${this.resources.shellStone}/${HOME_BUILD_COST.shellStone})`
              : `Светящиеся кристаллы (${this.resources.glowCrystal}/${HOME_BUILD_COST.glowCrystal})`;
      }
    }

    // Check proximity to Home Construction Site or Built House Door!
    if (!this.built) {
      const distSite = Math.hypot(
        playerPos.x - HOME_SITE_POS.x,
        playerPos.z - HOME_SITE_POS.z
      );
      this.nearSite = distSite < 12.0;
      this.nearDoor = false;
    } else {
      this.nearSite = false;
      this.nearDoor = playerPos.distanceTo(this.doorPos) < 7.8;
    }

    return res;
  }
}
