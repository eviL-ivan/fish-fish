import * as THREE from "three";
import { getRuinsTexture, getWoodPlankTextures } from "./textures";
import { TournamentId } from "./types";
import { getTerrainHeight, WATER_SURFACE_Y, WorldCollider } from "./worldBuilder";

export const KINGDOM_POS = new THREE.Vector3(680, 0, 620);

interface GooseEntity {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  angle: number;
  speed: number;
  phase: number;
  eggCooldown: number;
}

interface GooseEgg {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  active: boolean;
}

interface NavalMine {
  group: THREE.Group;
  pos: THREE.Vector3;
  baseY: number;
  phase: number;
  cooldown: number;
}

interface SkyRing {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  cooldown: number;
}

interface GuardFish {
  group: THREE.Group;
  angle: number;
  radius: number;
  yOffset: number;
}

interface JellyTrampoline {
  group: THREE.Group;
  cap: THREE.Mesh;
  pos: THREE.Vector3;
  phase: number;
  bounceAnim: number;
  cooldown: number;
}

interface ActiveTargetEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  kind: "enemy" | "ring" | "trophy";
  alive: boolean;
  phase: number;
}

interface PlayerBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export interface GrandWorldUpdateResult {
  pearlsGained: number;
  xpGained: number;
  toast: string | null;
  popupText: string | null;
  gooseEggFound: boolean;
  skyRingPassed: boolean;
  jellyBounce: boolean;
  damageTaken: number;
  playedSound: "pearl" | "ring" | "fanfare" | "hit" | "goose" | null;
  activityWonKind:
    | "guild_war"
    | "kingdom_siege"
    | "kingdom_reconquest"
    | "tournament"
    | null;
  kingdomSeizedByInvaders: boolean;
  siegeStartedAlert: boolean;
}

/**
 * Massive World 3.0 Expansion:
 * - 3 brand-new 3D Villages + Taverns + Notice Boards (Порт-Коралл, Ледяной Городок, Цитадель Бездны)
 * - Player's 3D Royal Kingdom Castle with passive pearl taxes & periodic Invasion Sieges!
 * - 12 hilarious animated 3D Geese (Гуськи!) paddling, honking & laying Golden Eggs!
 * - Deep Ocean Dangers (16 Spiked Naval Mines + 10 Electric Shock Jellies)
 * - Live 3D Combat & Competitions: Guild Wars, 3 Ocean Tournaments & Kingdom Siege Defense / Reconquest!
 */
export class GrandWorldExpansionManager {
  public readonly colliders: WorldCollider[] = [];
  private scene: THREE.Scene;
  private worldRoot = new THREE.Group();
  private activityRoot = new THREE.Group();
  private kingdomBannerMats: THREE.MeshStandardMaterial[] = [];

  private geese: GooseEntity[] = [];
  private gooseEggs: GooseEgg[] = [];
  private mines: NavalMine[] = [];
  private skyRings: SkyRing[] = [];
  private royalGuards: GuardFish[] = [];
  private trampolines: JellyTrampoline[] = [];
  private targets: ActiveTargetEntity[] = [];
  private bolts: PlayerBolt[] = [];

  // Kingdom & Siege live state
  public kingdomTreasury = 0;
  private taxTimer = 22;
  private siegeCooldownTimer = 140; // Automatic siege attempt every ~2.3 min when you own a Kingdom!
  public kingdomUnderSiege = false;

  // Active live activity (Guild War / Siege / Reconquest / Tournament)
  public activityKind:
    | "none"
    | "guild_war"
    | "kingdom_siege"
    | "kingdom_reconquest"
    | "tournament" = "none";
  public activityTitle = "";
  public activitySubtitle = "";
  public activityProgress = 0;
  public activityTarget = 6;
  public activityTimeLeft = 0;
  public playerHp = 100;
  public playerMaxHp = 100;
  private boltCooldown = 0;
  private enemyHitTimer = 0;
  private hazardHitTimer = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.buildThreeOuterVillagesAndTaverns();
    this.buildRoyalKingdomCastle();
    this.buildTropicalPalmIslandsAndSkyRings();
    this.buildJellyTrampolines();
    this.buildTwelveGeese();
    this.buildDeepOceanDangers();
    scene.add(this.worldRoot, this.activityRoot);
  }

  private createFloatingSignSprite(text: string, accentHex: string): THREE.Sprite {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "rgba(8, 18, 36, 0.82)";
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, 492, 76, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 48);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(24, 4.6, 1);
    return sp;
  }

  private buildTropicalPalmIslandsAndSkyRings(): void {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf6d59f, roughness: 0.88 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x14532d,
      emissiveIntensity: 0.2,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });

    // 2 Scenic Tropical Palm Islands poking right out of the ocean surface!
    const islandCoords: [number, number][] = [
      [-235, 255],
      [395, -185],
    ];
    islandCoords.forEach(([ix, iz]) => {
      const grp = new THREE.Group();
      grp.position.set(ix, WATER_SURFACE_Y - 1.5, iz);

      const mound = new THREE.Mesh(
        new THREE.CylinderGeometry(18, 34, 9, 18),
        sandMat
      );
      mound.position.y = 1.5;
      grp.add(mound);

      // 4 Curved 3D Palm Trees per island
      for (let t = 0; t < 4; t++) {
        const a = (t / 4) * Math.PI * 2 + 0.5;
        const px = Math.cos(a) * 9.5;
        const pz = Math.sin(a) * 9.5;
        const tree = new THREE.Group();
        tree.position.set(px, 5.8, pz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.82, 13, 8), trunkMat);
        trunk.position.y = 6.2;
        trunk.rotation.z = Math.cos(a) * 0.22;
        tree.add(trunk);

        for (let f = 0; f < 6; f++) {
          const fa = (f / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.2, 4), frondMat);
          frond.scale.set(1, 1, 0.2);
          frond.position.set(Math.cos(a) * 1.4 + Math.cos(fa) * 2.2, 12.6, Math.sin(fa) * 2.2);
          frond.rotation.z = -Math.cos(fa) * 1.1;
          frond.rotation.x = Math.sin(fa) * 1.1;
          tree.add(frond);
        }
        grp.add(tree);
      }
      this.worldRoot.add(grp);
      this.colliders.push({
        x: ix,
        y: WATER_SURFACE_Y,
        z: iz,
        rx: 25,
        ry: 6,
        rz: 25,
      });
    });

    // 8 Glowing Aerial Sky-Rings high above the ocean waves for Fish-Plane aerial flight!
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      metalness: 0.7,
      roughness: 0.15,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = 165 + (i % 2) * 85;
      const sx = Math.cos(a) * rad;
      const sz = Math.sin(a) * rad;
      const sy = WATER_SURFACE_Y + 34 + (i % 3) * 22;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.75, 10, 28), ringMat);
      ring.position.set(sx, sy, sz);
      ring.rotation.y = -a;
      this.worldRoot.add(ring);
      this.skyRings.push({ mesh: ring, pos: new THREE.Vector3(sx, sy, sz), cooldown: 0 });
    }
  }

  private buildSettlementCluster(
    cx: number,
    cz: number,
    wallHex: number,
    roofHex: number,
    glowHex: number,
    signText: string,
    isIce = false
  ): void {
    const woodTex = getWoodPlankTextures();
    const ruinsTex = getRuinsTexture();
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      map: isIce ? ruinsTex.map : woodTex.map,
      bumpMap: isIce ? ruinsTex.bumpMap : woodTex.bumpMap,
      bumpScale: 0.25,
      roughness: isIce ? 0.22 : 0.68,
      metalness: isIce ? 0.18 : 0.08,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: isIce ? 0xcffafe : 0x64748b,
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.28,
      roughness: 0.65,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      map: woodTex.map,
      roughness: 0.78,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: roofHex,
      emissive: roofHex,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    const lampMat = new THREE.MeshBasicMaterial({ color: glowHex });
    const doorwayMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });

    // Central Grand Tavern Hall with stone foundation, timber beams, glowing entrance & lantern posts!
    const gy = getTerrainHeight(cx, cz);
    const tavern = new THREE.Group();
    tavern.position.set(cx, gy, cz);
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(20, 1.8, 16), stoneMat);
    foundation.position.y = 0.6;
    const hall = new THREE.Mesh(
      isIce
        ? new THREE.SphereGeometry(11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)
        : new THREE.BoxGeometry(18, 11, 14),
      wallMat
    );
    hall.position.y = isIce ? 0 : 6.0;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(13.5, 6.5, 4),
      roofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = isIce ? 10 : 14.5;
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.8, 0.5), roofMat);
    signPost.position.set(0, 9.2, 8.2);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 5.2),
      new THREE.MeshStandardMaterial({
        color: glowHex,
        emissive: glowHex,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    banner.position.set(0, 18.2, 1.2);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), lampMat);
    lantern.position.set(0, 19.2, 0);

    // Arched glowing front tavern doorway + timber corner posts + twin street lanterns
    const archFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.2, 0.9), stoneMat);
    archFrame.position.set(0, 3.6, 7.2);
    const doorHole = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 1.05), doorwayMat);
    doorHole.position.set(0, 3.0, 7.25);
    const doorWarmGlow = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), lampMat);
    doorWarmGlow.position.set(0, 5.5, 7.75);
    tavern.add(foundation, hall, roof, signPost, banner, lantern, archFrame, doorHole, doorWarmGlow);

    if (!isIce) {
      for (const px of [-8.8, 8.8]) {
        for (const pz of [-6.8, 6.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11.4, 1.1), timberMat);
          post.position.set(px, 6.0, pz);
          tavern.add(post);
        }
      }
    }
    for (const lx of [-5.2, 5.2]) {
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 7.5, 8), timberMat);
      lPost.position.set(lx, 3.8, 9.6);
      const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), lampMat);
      lBulb.position.set(lx, 7.8, 9.6);
      tavern.add(lPost, lBulb);
    }
    this.worldRoot.add(tavern);
    this.colliders.push({
      x: cx,
      y: gy + (isIce ? 5.5 : 8.0),
      z: cz,
      rx: isIce ? 10.5 : 9.6,
      ry: isIce ? 6.5 : 8.5,
      rz: isIce ? 10.5 : 7.8,
    });

    // Tall Beacon Shaft so player spots every village across the vast 3.6km ocean!
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.8, 65, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: glowHex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beacon.position.set(cx, gy + 32, cz);
    this.worldRoot.add(beacon);

    // 6 Surrounding Detailed Textured Village Houses with chimneys, roof eaves, glowing windows & flower boxes!
    const flowerBoxMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 });
    const chimneyMat = stoneMat;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const hx = cx + Math.cos(a) * 34;
      const hz = cz + Math.sin(a) * 34;
      const hy = getTerrainHeight(hx, hz);
      const house = new THREE.Group();
      house.position.set(hx, hy, hz);
      house.rotation.y = -a;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 1.2, 8), stoneMat);
      plinth.position.y = 0.4;
      const b = new THREE.Mesh(
        isIce
          ? new THREE.SphereGeometry(5.5, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)
          : new THREE.BoxGeometry(8.2, 6.8, 7.6),
        wallMat
      );
      b.position.y = isIce ? 0 : 4.2;
      const r = new THREE.Mesh(new THREE.ConeGeometry(6.8, 4.4, isIce ? 8 : 4), roofMat);
      r.rotation.y = isIce ? 0 : Math.PI / 4;
      r.position.y = isIce ? 5.6 : 9.8;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 1.2), chimneyMat);
      chimney.position.set(2.4, isIce ? 5.5 : 9.4, -1.6);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.4), lampMat);
      winL.position.set(-2.2, 4.6, 3.9);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.4), lampMat);
      winR.position.set(2.2, 4.6, 3.9);
      const flowerL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.6), flowerBoxMat);
      flowerL.position.set(-2.2, 3.6, 4.15);
      const flowerR = flowerL.clone();
      flowerR.position.x = 2.2;
      const hDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.1, 0.6), doorwayMat);
      hDoor.position.set(0, 2.2, 3.85);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 1.5), roofMat);
      awning.position.set(0, 4.1, 4.5);
      house.add(plinth, b, r, chimney, winL, winR, flowerL, flowerR, hDoor, awning);
      this.worldRoot.add(house);
      this.colliders.push({
        x: hx,
        y: hy + (isIce ? 3.2 : 5.2),
        z: hz,
        rx: 5.5,
        ry: 6.2,
        rz: 5.5,
      });
    }

    const label = this.createFloatingSignSprite(
      signText,
      `#${glowHex.toString(16).padStart(6, "0")}`
    );
    label.position.set(cx, gy + 24, cz);
    this.worldRoot.add(label);
  }

  private buildThreeOuterVillagesAndTaverns(): void {
    // 1. Порт-Коралл и Таверна «Пьяный Омар»
    this.buildSettlementCluster(
      -760,
      180,
      0xfb7185,
      0xf59e0b,
      0xfef08a,
      "ТАВЕРНА «ПЬЯНЫЙ ОМАР»",
      false
    );
    // 2. Ледяной Городок и Таверна «Северный Кальмар»
    this.buildSettlementCluster(
      740,
      -680,
      0xbae6fd,
      0x0284c7,
      0x38bdf8,
      "ТАВЕРНА «СЕВЕРНЫЙ КАЛЬМАР»",
      true
    );
    // 3. Цитадель Бездны и Таверна «Чёрная Жемчужина»
    this.buildSettlementCluster(
      -690,
      -740,
      0x312e81,
      0x7e22ce,
      0xe879f9,
      "ТАВЕРНА «ЧЁРНАЯ ЖЕМЧУЖИНА»",
      false
    );
  }

  private buildRoyalKingdomCastle(): void {
    const cx = KINGDOM_POS.x;
    const cz = KINGDOM_POS.z;
    const gy = getTerrainHeight(cx, cz);
    KINGDOM_POS.y = gy + 10;

    const ruinsTex = getRuinsTexture();
    const marble = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.35,
      roughness: 0.38,
      metalness: 0.22,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.18,
    });

    const castle = new THREE.Group();
    castle.position.set(cx, gy, cz);

    // Grand Central Palace Keep + Crystal Dome
    const keep = new THREE.Mesh(new THREE.BoxGeometry(28, 22, 28), marble);
    keep.position.y = 11;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(11.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      gold
    );
    dome.position.y = 22;
    const crownSpire = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), gold);
    crownSpire.position.y = 35;
    castle.add(keep, dome, crownSpire);

    // 4 Corner Royal Turrets with dynamic status banners (Gold = yours, Red = under siege!)
    for (const sx of [-16, 16]) {
      for (const sz of [-16, 16]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 30, 12), marble);
        tower.position.set(sx, 15, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(5.6, 9, 12), gold);
        cap.position.set(sx, 34, sz);
        const banMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
          side: THREE.DoubleSide,
        });
        this.kingdomBannerMats.push(banMat);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 7.5), banMat);
        banner.position.set(sx, 26, sz + (sz > 0 ? 4.5 : -4.5));
        castle.add(tower, cap, banner);
        this.colliders.push({
          x: cx + sx,
          y: gy + 17,
          z: cz + sz,
          rx: 5.2,
          ry: 17,
          rz: 5.2,
        });
      }
    }
    this.colliders.push({
      x: cx,
      y: gy + 12,
      z: cz,
      rx: 14.8,
      ry: 13,
      rz: 14.8,
    });

    // Sculpted Castle Battlements (зубцы), Glowing Golden Palace Gate, Courtyard Carpet & Crystal Fountain!
    for (let b = -12; b <= 12; b += 4.8) {
      const merlonF = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 2.0), marble);
      merlonF.position.set(b, 23.2, 13.5);
      const merlonB = merlonF.clone();
      merlonB.position.z = -13.5;
      castle.add(merlonF, merlonB);
    }

    const gateArch = new THREE.Mesh(
      new THREE.TorusGeometry(5.2, 0.9, 10, 20, Math.PI),
      gold
    );
    gateArch.position.set(0, 5.2, 14.3);
    const gateGlow = new THREE.Mesh(
      new THREE.CircleGeometry(4.8, 18, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    gateGlow.position.set(0, 5.2, 14.2);
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.35, 22),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.7 })
    );
    carpet.position.set(0, 0.25, 24);

    // Courtyard Crystal Fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.0, 1.8, 14), marble);
    fBase.position.set(0, 0.9, 36);
    const fCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.5,
      })
    );
    fCrystal.position.set(0, 4.6, 36);

    const kSign = this.createFloatingSignSprite("ЗОЛОТОЕ КОРОЛЕВСТВО", "#facc15");
    kSign.position.set(0, 42, 0);
    castle.add(gateArch, gateGlow, carpet, fBase, fCrystal, kSign);

    // 4 Golden Armored Royal Guard Fish patrolling proudly around the castle!
    for (let i = 0; i < 4; i++) {
      const gf = this.createCombatEnemyMesh(0xfacc15);
      gf.scale.setScalar(0.85);
      this.worldRoot.add(gf);
      this.royalGuards.push({
        group: gf,
        angle: (i / 4) * Math.PI * 2,
        radius: 29 + (i % 2) * 6,
        yOffset: 10 + (i % 2) * 6,
      });
    }

    this.worldRoot.add(castle);
  }

  private buildJellyTrampolines(): void {
    const spots: [number, number][] = [
      [-88, 38],
      [-48, 72],
      [25, 108],
      [76, 134],
      [660, 650],
    ];
    const capColors = [0xf472b6, 0x22d3ee, 0xc084fc, 0xfb7185, 0x34d399];
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    const tentMat = new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      transparent: true,
      opacity: 0.72,
    });

    spots.forEach(([x, z], idx) => {
      const gy = getTerrainHeight(x, z);
      const pos = new THREE.Vector3(x, gy + 4.5, z);
      const col = capColors[idx % capColors.length];
      const capMat = new THREE.MeshPhysicalMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.68,
        transparent: true,
        opacity: 0.84,
        roughness: 0.14,
        clearcoat: 0.8,
      });

      const grp = new THREE.Group();
      grp.position.copy(pos);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(4.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat
      );
      cap.scale.set(1, 0.58, 1);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.26, 8, 28), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.15;

      grp.add(cap, rim);
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2;
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.06, 4.2, 6), tentMat);
        tent.position.set(Math.cos(a) * 2.2, -2.1, Math.sin(a) * 2.2);
        grp.add(tent);
      }

      this.worldRoot.add(grp);
      this.trampolines.push({
        group: grp,
        cap,
        pos,
        phase: idx * 1.3,
        bounceAnim: 0,
        cooldown: 0,
      });
    });
  }

  /** 12 Hilarious Animated 3D Swimming Geese (Гуськи!) paddling & honking across the ocean surface! */
  private buildTwelveGeese(): void {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eggMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.3,
      metalness: 0.78,
      roughness: 0.14,
    });

    const spots: [number, number][] = [
      [-95, 30],
      [-55, 65],
      [35, 115],
      [60, 155],
      [-140, -15],
      [140, 20],
      [-740, 170],
      [-780, 200],
      [720, -660],
      [760, -695],
      [660, 610],
      [705, 640],
    ];

    spots.forEach(([gx, gz], idx) => {
      const grp = new THREE.Group();
      grp.scale.setScalar(1.65);

      const body = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), whiteMat);
      body.scale.set(0.88, 0.72, 1.45);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.95, 6), whiteMat);
      tail.rotation.x = -Math.PI * 0.38;
      tail.position.set(0, 0.45, -1.5);

      // Iconic long goose neck + head + bright orange bill!
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.85, 8), whiteMat);
      neck.position.set(0, 1.15, 1.12);
      neck.rotation.x = 0.24;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), whiteMat);
      head.position.set(0, 2.05, 1.38);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.78, 6), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 1.98, 1.92);

      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
        e.position.set(s * 0.3, 2.15, 1.62);
        grp.add(e);
      }

      const wingGeo = new THREE.BoxGeometry(1.45, 0.14, 1.05);
      const leftWing = new THREE.Mesh(wingGeo, whiteMat);
      leftWing.position.set(-1.15, 0.25, -0.1);
      const rightWing = new THREE.Mesh(wingGeo, whiteMat);
      rightWing.position.set(1.15, 0.25, -0.1);

      grp.add(body, tail, neck, head, beak, leftWing, rightWing);
      grp.position.set(gx, WATER_SURFACE_Y - 0.15, gz);
      this.worldRoot.add(grp);

      this.geese.push({
        group: grp,
        leftWing,
        rightWing,
        centerX: gx,
        centerZ: gz,
        radius: 14 + (idx % 3) * 8,
        angle: idx * 0.9,
        speed: (idx % 2 === 0 ? 1 : -1) * (0.28 + (idx % 3) * 0.08),
        phase: idx * 1.4,
        eggCooldown: 4 + idx * 1.5,
      });

      // Pre-allocate 1 Golden Goose Egg slot per goose!
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), eggMat);
      egg.scale.set(0.82, 1.25, 0.82);
      egg.visible = false;
      this.worldRoot.add(egg);
      this.gooseEggs.push({ mesh: egg, pos: new THREE.Vector3(), active: false });
    });
  }

  private buildDeepOceanDangers(): void {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.35,
    });
    const redGlow = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const spikeGeo = new THREE.ConeGeometry(0.24, 1.15, 5);

    // 16 Spiked Underwater Naval Mines across deep trenches & outer regions
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.3;
      const dist = 290 + (i % 4) * 210;
      const mx = Math.cos(a) * dist;
      const mz = Math.sin(a) * dist;
      const gy = getTerrainHeight(mx, mz);
      const my = Math.min(WATER_SURFACE_Y - 12, gy + 14 + (i % 3) * 8);

      const grp = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), ironMat);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), redGlow);
      lamp.position.y = 1.95;
      grp.add(sphere, lamp);

      const dirs = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      for (const [dx, dy, dz] of dirs) {
        const sp = new THREE.Mesh(spikeGeo, ironMat);
        sp.position.set(dx * 2.0, dy * 2.0, dz * 2.0);
        sp.lookAt(dx * 4, dy * 4, dz * 4);
        sp.rotateX(Math.PI / 2);
        grp.add(sp);
      }

      grp.position.set(mx, my, mz);
      this.worldRoot.add(grp);
      this.mines.push({
        group: grp,
        pos: new THREE.Vector3(mx, my, mz),
        baseY: my,
        phase: i * 1.1,
        cooldown: 0,
      });
    }
  }

  private clearActivity(): void {
    for (const t of this.targets) {
      this.activityRoot.remove(t.mesh);
    }
    for (const b of this.bolts) {
      this.activityRoot.remove(b.mesh);
    }
    this.targets = [];
    this.bolts = [];
    this.activityKind = "none";
    this.activityProgress = 0;
    this.activityTarget = 1;
    this.activityTimeLeft = 0;
  }

  private createCombatEnemyMesh(colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.25,
      roughness: 0.24,
      metalness: 0.3,
      clearcoat: 0.85,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.22,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });

    // Sculpted Muscular 3D Armored Raider Shark!
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 10), bodyMat);
    torso.scale.set(0.85, 0.92, 2.35);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 10), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(0.95, 1.0, 0.65);
    snout.position.set(0, -0.05, 2.55);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.02, 12, 8), bellyMat);
    belly.scale.set(0.76, 0.48, 2.05);
    belly.position.set(0, -0.52, 0.15);

    // Armored Collar Ring + Glowing Shoulder Spike
    const armorBand = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.22, 8, 16), armorMat);
    armorBand.position.set(0, 0, 0.85);
    const armorSpike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 6), armorMat);
    armorSpike.position.set(0, 1.25, 0.85);

    // Tall Swept Dorsal Fin + Crescent Forked Tail Fluke + Swept Pectoral Fins
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.1, 4), bodyMat);
    dorsal.scale.set(0.28, 1, 1.2);
    dorsal.rotation.x = -0.35;
    dorsal.position.set(0, 1.35, -0.35);

    const tailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.05, 4), bodyMat);
    tailUpper.scale.set(0.22, 1, 0.8);
    tailUpper.rotation.x = -0.55;
    tailUpper.position.set(0, 0.62, -2.95);
    const tailLower = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.45, 4), bodyMat);
    tailLower.scale.set(0.22, 1, 0.8);
    tailLower.rotation.x = Math.PI + 0.55;
    tailLower.position.set(0, -0.45, -2.85);

    g.add(torso, snout, belly, armorBand, armorSpike, dorsal, tailUpper, tailLower);

    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 4), bodyMat);
      pec.scale.set(0.9, 1, 0.24);
      pec.rotation.z = s * -1.18;
      pec.rotation.y = s * 0.35;
      pec.position.set(s * 1.28, -0.38, 0.35);

      const e = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeMat);
      e.position.set(s * 0.68, 0.28, 1.72);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), pupilMat);
      pupil.position.set(s * 0.78, 0.28, 1.85);
      g.add(pec, e, pupil);
    }
    return g;
  }

  public startGuildWar(
    playerPos: THREE.Vector3,
    maxHp: number
  ): void {
    this.clearActivity();
    this.activityKind = "guild_war";
    this.activityTitle = "БИТВА ГИЛЬДИЙ";
    this.activitySubtitle = "Одолей 6 бойцов вражеской гильдии ([F / клик] или таран)!";
    this.activityTarget = 6;
    this.activityTimeLeft = 65;
    this.playerMaxHp = maxHp;
    this.playerHp = maxHp;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pos = new THREE.Vector3(
        playerPos.x + Math.cos(a) * 36,
        Math.min(WATER_SURFACE_Y - 5, playerPos.y + (i % 3 - 1) * 4),
        playerPos.z + Math.sin(a) * 36
      );
      const mesh = this.createCombatEnemyMesh(0xf43f5e);
      mesh.position.copy(pos);
      this.activityRoot.add(mesh);
      this.targets.push({
        mesh,
        pos,
        vel: new THREE.Vector3(),
        hp: 40,
        kind: "enemy",
        alive: true,
        phase: i * 1.2,
      });
    }
  }

  public startKingdomSiege(
    isReconquest: boolean,
    maxHp: number
  ): THREE.Vector3 {
    this.clearActivity();
    this.kingdomUnderSiege = !isReconquest;
    this.activityKind = isReconquest ? "kingdom_reconquest" : "kingdom_siege";
    this.activityTitle = isReconquest
      ? "ШТУРМ И ОТВОЕВАНИЕ КОРОЛЕВСТВА!"
      : "ОСАДА КОРОЛЕВСТВА! ЗАЩИТИ ТРОН!";
    this.activitySubtitle =
      "Уничтожь 6 пиратских захватчиков вокруг Золотого Замка ([F / клик] / транспорт)!";
    this.activityTarget = 6;
    this.activityTimeLeft = 75;
    this.playerMaxHp = maxHp;
    this.playerHp = maxHp;

    const spawn = new THREE.Vector3(KINGDOM_POS.x, KINGDOM_POS.y + 10, KINGDOM_POS.z + 44);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pos = new THREE.Vector3(
        KINGDOM_POS.x + Math.cos(a) * 34,
        KINGDOM_POS.y + 8 + (i % 3) * 5,
        KINGDOM_POS.z + Math.sin(a) * 34
      );
      const mesh = this.createCombatEnemyMesh(0xd946ef);
      mesh.scale.setScalar(1.25);
      mesh.position.copy(pos);
      this.activityRoot.add(mesh);
      this.targets.push({
        mesh,
        pos,
        vel: new THREE.Vector3(),
        hp: 50,
        kind: "enemy",
        alive: true,
        phase: i * 1.5,
      });
    }
    return spawn;
  }

  public startTournament(
    id: TournamentId,
    playerPos: THREE.Vector3,
    maxHp: number
  ): void {
    this.clearActivity();
    this.activityKind = "tournament";
    this.playerMaxHp = maxHp;
    this.playerHp = maxHp;
    this.activityTimeLeft = 48;

    if (id === "speed_cup") {
      this.activityTitle = "ТУРНИР • КУБОК СКОРОСТИ";
      this.activitySubtitle = "Пролети 6 золотых колец за 48 сек!";
      this.activityTarget = 6;
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pos = new THREE.Vector3(
          playerPos.x + Math.cos(a) * (36 + i * 7),
          Math.min(WATER_SURFACE_Y - 4, Math.max(getTerrainHeight(playerPos.x, playerPos.z) + 8, playerPos.y + Math.sin(i) * 8)),
          playerPos.z + Math.sin(a) * (36 + i * 7)
        );
        const grp = new THREE.Group();
        const torus = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.55, 10, 26), ringMat);
        grp.add(torus);
        grp.position.copy(pos);
        this.activityRoot.add(grp);
        this.targets.push({ mesh: grp, pos, vel: new THREE.Vector3(), hp: 1, kind: "ring", alive: true, phase: i });
      }
    } else if (id === "arena_clash") {
      this.activityTitle = "ТУРНИР • АРЕНА ЧЕМПИОНОВ";
      this.activitySubtitle = "Победи 6 соперников на Арене ([F / клик])!";
      this.activityTarget = 6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pos = new THREE.Vector3(
          playerPos.x + Math.cos(a) * 32,
          Math.min(WATER_SURFACE_Y - 5, playerPos.y + (i % 3 - 1) * 4),
          playerPos.z + Math.sin(a) * 32
        );
        const mesh = this.createCombatEnemyMesh(0x38bdf8);
        mesh.position.copy(pos);
        this.activityRoot.add(mesh);
        this.targets.push({ mesh, pos, vel: new THREE.Vector3(), hp: 35, kind: "enemy", alive: true, phase: i });
      }
    } else {
      this.activityTitle = "ТУРНИР • ОХОТА ЗА КУБКАМИ";
      this.activitySubtitle = "Собери 8 золотых кубков за 48 сек!";
      this.activityTarget = 8;
      const cupMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xd97706,
        emissiveIntensity: 1.5,
        metalness: 0.85,
      });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 24 + (i % 3) * 18;
        const pos = new THREE.Vector3(
          playerPos.x + Math.cos(a) * r,
          Math.min(WATER_SURFACE_Y - 4, playerPos.y + ((i % 3) - 1) * 5),
          playerPos.z + Math.sin(a) * r
        );
        const grp = new THREE.Group();
        const cup = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), cupMat);
        grp.add(cup);
        grp.position.copy(pos);
        this.activityRoot.add(grp);
        this.targets.push({ mesh: grp, pos, vel: new THREE.Vector3(), hp: 1, kind: "trophy", alive: true, phase: i });
      }
    }
  }

  public fireWeaponBolt(
    playerPos: THREE.Vector3,
    forward: THREE.Vector3,
    isVehicleWeapon: boolean
  ): boolean {
    if (this.boltCooldown > 0) return false;
    this.boltCooldown = isVehicleWeapon ? 0.18 : 0.28;

    const col = isVehicleWeapon ? 0xfacc15 : 0x38bdf8;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(isVehicleWeapon ? 0.72 : 0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: col })
    );
    mesh.position.copy(playerPos).addScaledVector(forward, 2.2);
    this.activityRoot.add(mesh);

    // Gentle auto-aim toward closest living enemy target!
    let bestDir = forward.clone().normalize();
    let bestDist = 85;
    for (const t of this.targets) {
      if (!t.alive || t.kind !== "enemy") continue;
      const d = t.pos.distanceTo(playerPos);
      if (d < bestDist) {
        const toT = t.pos.clone().sub(playerPos).normalize();
        if (toT.dot(bestDir) > 0.3) {
          bestDist = d;
          bestDir = bestDir.clone().lerp(toT, 0.65).normalize();
        }
      }
    }

    this.bolts.push({
      mesh,
      vel: bestDir.multiplyScalar(isVehicleWeapon ? 88 : 66),
      life: 1.9,
    });
    return true;
  }

  public collectTreasury(): number {
    const amt = this.kingdomTreasury;
    this.kingdomTreasury = 0;
    return amt;
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inMainOcean: boolean,
    started: boolean,
    kingdomOwned: boolean,
    kingdomLost: boolean,
    damageReduction: number,
    playerDamageBonus: number,
    playerScale: number
  ): GrandWorldUpdateResult {
    const res: GrandWorldUpdateResult = {
      pearlsGained: 0,
      xpGained: 0,
      toast: null,
      popupText: null,
      gooseEggFound: false,
      skyRingPassed: false,
      jellyBounce: false,
      damageTaken: 0,
      playedSound: null,
      activityWonKind: null,
      kingdomSeizedByInvaders: false,
      siegeStartedAlert: false,
    };

    if (this.boltCooldown > 0) this.boltCooldown -= dt;
    if (this.enemyHitTimer > 0) this.enemyHitTimer -= dt;
    if (this.hazardHitTimer > 0) this.hazardHitTimer -= dt;

    this.worldRoot.visible = inMainOcean;
    this.activityRoot.visible = inMainOcean;
    if (!inMainOcean || !started) return res;

    // 1. Kingdom Banner Glow & Passive Pearl Taxes + Periodic Invasion Siege!
    const banHex = this.kingdomUnderSiege || kingdomLost ? 0xf43f5e : kingdomOwned ? 0xfacc15 : 0x64748b;
    for (const bm of this.kingdomBannerMats) {
      bm.color.setHex(banHex);
      bm.emissive.setHex(banHex);
    }

    if (kingdomOwned && !kingdomLost && !this.kingdomUnderSiege) {
      this.taxTimer -= dt;
      if (this.taxTimer <= 0) {
        this.taxTimer = 25;
        this.kingdomTreasury = Math.min(150, this.kingdomTreasury + 4);
      }
      if (this.activityKind === "none") {
        this.siegeCooldownTimer -= dt;
        if (this.siegeCooldownTimer <= 0) {
          this.siegeCooldownTimer = 155;
          this.startKingdomSiege(false, this.playerMaxHp);
          res.siegeStartedAlert = true;
          res.toast =
            "ТРЕВОГА! Захватчики напали на твоё Королевство! Открой «Империя» и защити трон!";
        }
      }
    }

    // 1.5 Animate Royal Guard Fish & Aerial Sky-Rings above the clouds!
    for (const rg of this.royalGuards) {
      rg.angle += dt * 0.42;
      const rx = KINGDOM_POS.x + Math.cos(rg.angle) * rg.radius;
      const rz = KINGDOM_POS.z + Math.sin(rg.angle) * rg.radius;
      rg.group.position.set(rx, KINGDOM_POS.y + rg.yOffset + Math.sin(time * 2 + rg.angle) * 1.4, rz);
      rg.group.rotation.y = Math.atan2(-Math.sin(rg.angle), Math.cos(rg.angle));
    }

    for (const sr of this.skyRings) {
      if (sr.cooldown > 0) sr.cooldown -= dt;
      sr.mesh.rotation.z = time * 0.85;
      if (sr.cooldown <= 0 && sr.pos.distanceTo(playerPos) < 9.5) {
        sr.cooldown = 5.0;
        res.skyRingPassed = true;
        res.pearlsGained += 5;
        res.xpGained += 15;
        res.playedSound = "ring";
        res.popupText = "НЕБЕСНОЕ КОЛЬЦО +5 ж.!";
        res.toast = "Высший пилотаж! Пролёт через Небесное Кольцо (+5 ж., +15 XP)!";
      }
    }

    // 1.75 Animate 5 Bouncy 3D Jellyfish Trampolines!
    for (const tr of this.trampolines) {
      if (tr.cooldown > 0) tr.cooldown -= dt;
      if (tr.bounceAnim > 0) tr.bounceAnim = Math.max(0, tr.bounceAnim - dt * 2.6);
      const breath = 1 + Math.sin(time * 2.4 + tr.phase) * 0.05;
      const spring = 1 + Math.sin(tr.bounceAnim * Math.PI * 2) * 0.28 * tr.bounceAnim;
      tr.cap.scale.set(breath * spring, (0.58 * breath) / spring, breath * spring);
      tr.group.position.y = tr.pos.y + Math.sin(time * 1.5 + tr.phase) * 0.45;

      if (tr.cooldown <= 0 && tr.pos.distanceTo(playerPos) < 5.2) {
        tr.cooldown = 1.6;
        tr.bounceAnim = 1.0;
        res.jellyBounce = true;
        res.pearlsGained += 2;
        res.xpGained += 10;
        res.playedSound = "ring";
        res.popupText = "БОЙНГ! Медуза-батут +2 ж.!";
      }
    }

    // 2. Animate 12 Geese (Гуськи!) & Golden Eggs!
    for (let i = 0; i < this.geese.length; i++) {
      const g = this.geese[i];
      g.angle += dt * g.speed;
      const gx = g.centerX + Math.cos(g.angle) * g.radius;
      const gz = g.centerZ + Math.sin(g.angle) * g.radius;
      const gy = WATER_SURFACE_Y - 0.1 + Math.sin(time * 2.8 + g.phase) * 0.35;
      g.group.position.set(gx, gy, gz);
      const dir = Math.sign(g.speed);
      g.group.rotation.y = Math.atan2(-Math.sin(g.angle) * dir, Math.cos(g.angle) * dir);

      const near = Math.hypot(gx - playerPos.x, gz - playerPos.z) < 22;
      const flapFreq = near ? 13 : 4;
      const flap = Math.sin(time * flapFreq + g.phase) * (near ? 0.65 : 0.22);
      g.leftWing.rotation.z = flap;
      g.rightWing.rotation.z = -flap;

      if (g.eggCooldown > 0) g.eggCooldown -= dt;
      const egg = this.gooseEggs[i];
      if (near && g.eggCooldown <= 0 && !egg.active) {
        g.eggCooldown = 26;
        egg.active = true;
        egg.pos.set(gx, WATER_SURFACE_Y - 3.5, gz);
        egg.mesh.position.copy(egg.pos);
        egg.mesh.visible = true;
        res.playedSound = "goose";
        res.toast = "ГА-ГА! Весёлый Гусёк захлопал крыльями и снёс Золотое Яйцо (+6 ж.)!";
      }

      if (egg.active) {
        egg.mesh.rotation.y = time * 2.5;
        if (egg.pos.distanceTo(playerPos) < 5.0 + playerScale * 0.5) {
          egg.active = false;
          egg.mesh.visible = false;
          res.pearlsGained += 6;
          res.xpGained += 16;
          res.gooseEggFound = true;
          res.playedSound = "pearl";
          res.popupText = "Золотое Яйцо Гуська +6 ж.!";
        }
      }
    }

    // 3. Animate Deep Naval Mines (Dodge or blast!)
    for (const m of this.mines) {
      if (m.cooldown > 0) {
        m.cooldown -= dt;
        m.group.visible = m.cooldown <= 0;
        continue;
      }
      m.pos.y = m.baseY + Math.sin(time * 1.4 + m.phase) * 1.2;
      m.group.position.copy(m.pos);
      m.group.rotation.y = time * 0.5 + m.phase;

      if (m.pos.distanceTo(playerPos) < 3.8 + playerScale * 0.45 && this.hazardHitTimer <= 0) {
        m.cooldown = 16;
        m.group.visible = false;
        this.hazardHitTimer = 1.6;
        const dmg = Math.max(4, Math.round(22 * (1 - damageReduction)));
        res.damageTaken += dmg;
        res.playedSound = "hit";
        res.toast = `БУМ! Ты задел глубинную мину (-${dmg} HP — броня смягчила удар!)`;
      }
    }

    // 4. Update Weapon Bolts (hit enemies OR detonate mines!)
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let remove = b.life <= 0;

      for (const m of this.mines) {
        if (m.cooldown <= 0 && b.mesh.position.distanceTo(m.pos) < 3.6) {
          m.cooldown = 20;
          m.group.visible = false;
          remove = true;
          res.pearlsGained += 2;
          res.popupText = "Мина обезврежена +2 ж.";
          res.playedSound = "ring";
          break;
        }
      }

      if (!remove) {
        for (const t of this.targets) {
          if (!t.alive || t.kind !== "enemy") continue;
          if (b.mesh.position.distanceTo(t.pos) < 4.5) {
            remove = true;
            t.hp -= 24 + playerDamageBonus;
            res.playedSound = "hit";
            if (t.hp <= 0) {
              t.alive = false;
              t.mesh.visible = false;
              this.activityProgress++;
              res.popupText = `Враг повержен (${this.activityProgress}/${this.activityTarget})`;
            }
            break;
          }
        }
      }

      if (remove) {
        this.activityRoot.remove(b.mesh);
        this.bolts.splice(i, 1);
      }
    }

    // 5. Update Active Activity (Guild War / Kingdom Siege / Tournament)
    if (this.activityKind !== "none") {
      this.activityTimeLeft -= dt;

      for (const t of this.targets) {
        if (!t.alive) continue;
        if (t.kind === "ring" || t.kind === "trophy") {
          t.mesh.rotation.y = time * 2.0 + t.phase;
          const grabDist = t.kind === "ring" ? 7.5 + playerScale : 5.2 + playerScale;
          if (t.pos.distanceTo(playerPos) < grabDist) {
            t.alive = false;
            t.mesh.visible = false;
            this.activityProgress++;
            res.playedSound = t.kind === "ring" ? "ring" : "pearl";
            res.popupText = `${t.kind === "ring" ? "Кольцо" : "Кубок"} ${this.activityProgress}/${this.activityTarget}!`;
          }
        } else {
          // Enemy AI orbits & charges player!
          const toP = playerPos.clone().sub(t.pos);
          const dist = toP.length();
          if (dist > 1) {
            toP.normalize();
            const spd = dist > 18 ? 16 : 9;
            t.pos.addScaledVector(toP, spd * dt);
            t.pos.y = Math.min(WATER_SURFACE_Y - 3, Math.max(getTerrainHeight(t.pos.x, t.pos.z) + 3, t.pos.y));
            t.mesh.position.copy(t.pos);
            t.mesh.lookAt(playerPos);
          }

          // Giant Growth Evolution (3.5x+) OR Ramming damages enemies on contact!
          if (dist < 3.6 + playerScale * 0.6) {
            if (playerScale >= 2.5) {
              t.alive = false;
              t.mesh.visible = false;
              this.activityProgress++;
              res.playedSound = "ring";
              res.popupText = `РАСТОПТАН ГИГАНТОМ (${this.activityProgress}/${this.activityTarget})!`;
            } else if (this.enemyHitTimer <= 0) {
              this.enemyHitTimer = 1.25;
              const dmg = Math.max(3, Math.round(14 * (1 - damageReduction)));
              this.playerHp = Math.max(0, this.playerHp - dmg);
              res.damageTaken += dmg;
              res.playedSound = "hit";
            }
          }
        }
      }

      // Check Victory!
      if (this.activityProgress >= this.activityTarget) {
        const won = this.activityKind;
        this.kingdomUnderSiege = false;
        this.clearActivity();
        res.activityWonKind = won;
        res.playedSound = "fanfare";
        if (won === "guild_war") {
          res.pearlsGained += 45;
          res.xpGained += 120;
          res.toast = "ПОБЕДА В БИТВЕ ГИЛЬДИЙ! (+45 ж., +120 XP, +25 рейтинга!)";
        } else if (won === "kingdom_siege" || won === "kingdom_reconquest") {
          res.pearlsGained += 65;
          res.xpGained += 180;
          res.toast =
            won === "kingdom_reconquest"
              ? "ТРОН ОТВОЁВАН! Королевство снова твоё! (+65 ж., +180 XP!)"
              : "ОСАДА ОТБИТА! Твоё Королевство спасено! (+65 ж., +180 XP!)";
        } else {
          res.pearlsGained += 40;
          res.xpGained += 100;
          res.toast = "ЧЕМПИОН ТУРНИРА! Кубок Океана твой! (+40 ж., +100 XP!)";
        }
      } else if (this.activityTimeLeft <= 0 || this.playerHp <= 0) {
        const failedKind = this.activityKind;
        this.clearActivity();
        if (failedKind === "kingdom_siege") {
          this.kingdomUnderSiege = false;
          res.kingdomSeizedByInvaders = true;
          res.toast =
            "Захватчики прорвали оборону и заняли твой замок! Соберись и начни Штурм Отвоевания в меню «Империя»!";
        } else {
          res.toast = "Испытание завершилось — подлечись в таверне или надень броню и попробуй снова!";
        }
      }
    }

    return res;
  }
}
