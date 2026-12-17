import * as THREE from "three";
import { getRuinsTexture, getWoodPlankTextures } from "./textures";
import { RESOURCE_META, WorldResourceId } from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

interface ResourceNode {
  id: WorldResourceId;
  mesh: THREE.Group;
  ring: THREE.Mesh;
  position: THREE.Vector3;
  respawnTimer: number;
  phase: number;
}

interface VenueZone {
  label: string;
  position: THREE.Vector3;
  radius: number;
}

export interface FishLifeUpdateResult {
  harvested: {
    id: WorldResourceId;
    amount: number;
    name: string;
    color: string;
    isOre: boolean;
    isHerb: boolean;
  } | null;
  nearbyVenueLabel: string | null;
}

export class FishLifeWorldManager {
  public readonly root = new THREE.Group();
  public readonly colliders: WorldCollider[] = [];
  private resourceNodes: ResourceNode[] = [];
  private venueZones: VenueZone[] = [];
  private woodTex = getWoodPlankTextures();
  private ruinsTex = getRuinsTexture();

  constructor(scene: THREE.Scene) {
    this.buildLagoonServiceDistrict();
    this.buildVillageEmeraldForest();
    this.buildVillageGoldMineTown();
    this.buildVillagePearlResort();
    this.buildBambooGroveHamlet();
    this.buildUnderwaterForests();
    this.buildUnderwaterMines();
    this.spawnHarvestableResourceNodes();
    scene.add(this.root);
  }

  private createSignSprite(text: string, borderColor: string): THREE.Sprite {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "rgba(6, 20, 40, 0.86)";
      ctx.fillRect(8, 10, 496, 92);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 10, 496, 92);
      ctx.font = "900 32px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text, 256, 56);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(15.5, 3.4, 1);
    return sprite;
  }

  /**
   * Detailed architectural resident house with stone plinth, wood plank walls,
   * corner timber posts, overhanging tiered roof, stone chimney, arched glowing
   * windows with coral flower boxes, recessed door with brass knob & front porch!
   * Uses ZERO PointLights for 60 FPS GPU efficiency.
   */
  private addDetailedResidentHouse(
    x: number,
    z: number,
    wallHex: number,
    roofHex: number,
    glowHex: number,
    rotY = 0,
    scale = 1.0,
    signText?: string
  ): void {
    const y = getTerrainHeight(x, z);
    const house = new THREE.Group();
    house.position.set(x, y, z);
    house.rotation.y = rotY;
    house.scale.setScalar(scale);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      map: this.ruinsTex.map,
      bumpMap: this.ruinsTex.bumpMap,
      bumpScale: 0.25,
      roughness: 0.72,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      map: this.woodTex.map,
      bumpMap: this.woodTex.bumpMap,
      bumpScale: 0.22,
      roughness: 0.62,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      map: this.woodTex.map,
      roughness: 0.8,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: roofHex,
      emissive: roofHex,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: glowHex,
      emissiveIntensity: 1.45,
      roughness: 0.15,
    });
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      map: this.woodTex.map,
      roughness: 0.75,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.85,
      roughness: 0.2,
    });

    // 1. Stone Foundation Plinth + Front Steps
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 8.6), stoneMat);
    plinth.position.y = 0.6;
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 1.6), stoneMat);
    step.position.set(0, 0.35, 4.7);
    house.add(plinth, step);

    // 2. Main Textured Cabin Body + 4 Timber Corner Beams
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 6.2, 7.6), wallMat);
    body.position.y = 4.3;
    house.add(body);

    for (const cx of [-4.25, 4.25]) {
      for (const cz of [-3.75, 3.75]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.5, 0.62), timberMat);
        beam.position.set(cx, 4.3, cz);
        house.add(beam);
      }
    }

    // 3. Tiered Overhanging Pitched Roof + Ridge Trim
    const roofEave = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.45, 9.4), timberMat);
    roofEave.position.y = 7.45;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.2, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 9.7;
    const roofFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), brassMat);
    roofFinial.position.y = 12.0;
    house.add(roofEave, roof, roofFinial);

    // 4. Stone Chimney with glowing bubble vent
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.2, 1.35), stoneMat);
    chimney.position.set(2.8, 9.2, -1.9);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.35, 1.65), timberMat);
    chimneyCap.position.set(2.8, 11.4, -1.9);
    house.add(chimney, chimneyCap);

    // 5. Recessed Front Door with Arched Frame & Brass Handle + Porch Awning
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.38), timberMat);
    doorFrame.position.set(0, 3.1, 3.82);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 3.25, 0.42), doorMat);
    doorLeaf.position.set(0, 2.95, 3.88);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), brassMat);
    knob.position.set(0.62, 2.9, 4.16);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 1.8), roofMat);
    awning.rotation.x = 0.22;
    awning.position.set(0, 5.2, 4.65);
    house.add(doorFrame, doorLeaf, knob, awning);

    // 6. Multi-pane Glowing Windows + Coral Flower Boxes on Front & Sides
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.45,
    });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 });

    for (const sx of [-2.65, 2.65]) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.85, 0.32), timberMat);
      wFrame.position.set(sx, 4.4, 3.82);
      const wGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.36), windowMat);
      wGlass.position.set(sx, 4.4, 3.85);
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.4), timberMat);
      mullionV.position.set(sx, 4.4, 3.88);
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.4), timberMat);
      mullionH.position.set(sx, 4.4, 3.88);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.65), timberMat);
      box.position.set(sx, 3.3, 4.1);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 7), leafMat);
      bush.scale.set(1.8, 0.7, 0.8);
      bush.position.set(sx, 3.65, 4.15);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), flowerMat);
      bloom.position.set(sx + 0.35, 3.85, 4.25);
      house.add(wFrame, wGlass, mullionV, mullionH, box, bush, bloom);
    }

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.65, 2.1), windowMat);
      sw.position.set(side * 4.32, 4.5, 0);
      house.add(sw);
    }

    // 7. Front Porch Lantern Posts
    for (const lx of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 3.2, 6), timberMat);
      post.position.set(lx, 2.4, 5.2);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), windowMat);
      bulb.position.set(lx, 4.1, 5.2);
      house.add(post, bulb);
    }

    if (signText) {
      const sprite = this.createSignSprite(
        signText,
        `#${glowHex.toString(16).padStart(6, "0")}`
      );
      sprite.position.set(0, 14.5, 0);
      house.add(sprite);
    }

    this.root.add(house);
    this.colliders.push({
      x,
      y: y + 5.2 * scale,
      z,
      rx: 5.2 * scale,
      ry: 5.6 * scale,
      rz: 4.8 * scale,
    });
  }

  private addBeaconShaft(x: number, z: number, colorHex: number): void {
    const y = getTerrainHeight(x, z);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.4, 60, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beam.position.set(x, y + 30, z);
    this.root.add(beam);
  }

  private buildLagoonServiceDistrict(): void {
    // Bustling shops right beside Fish Village so players discover them within 15 seconds!
    const venues: Array<{
      x: number;
      z: number;
      wall: number;
      roof: number;
      glow: number;
      rot: number;
      sign: string;
      zoneLabel: string;
    }> = [
      {
        x: 78,
        z: 118,
        wall: 0x34d399,
        roof: 0x059669,
        glow: 0x6ee7b7,
        rot: -0.6,
        sign: "ПРОДУКТОВЫЙ «СВЕЖИЙ ПЛАНКТОН»",
        zoneLabel: "Продуктовый «Свежий Планктон»",
      },
      {
        x: 10,
        z: 176,
        wall: 0xa78bfa,
        roof: 0x7c3aed,
        glow: 0xfde047,
        rot: 0.35,
        sign: "СКУПЩИК РЕДКИХ ВЕЩЕЙ",
        zoneLabel: "Скупщик редких вещей",
      },
      {
        x: 92,
        z: 176,
        wall: 0x94a3b8,
        roof: 0xd97706,
        glow: 0xfb923c,
        rot: -0.8,
        sign: "КУЗНИЦА «МОЛОТ РИФА»",
        zoneLabel: "Кузница «Молот Рифа»",
      },
      {
        x: -24,
        z: 158,
        wall: 0xf9a8d4,
        roof: 0xec4899,
        glow: 0xfef08a,
        rot: 0.75,
        sign: "ОТЕЛЬ «ЖЕМЧУЖНЫЙ СОН»",
        zoneLabel: "Отель «Жемчужный Сон»",
      },
    ];

    for (const v of venues) {
      this.addDetailedResidentHouse(
        v.x,
        v.z,
        v.wall,
        v.roof,
        v.glow,
        v.rot,
        1.12,
        v.sign
      );
      this.venueZones.push({
        label: v.zoneLabel,
        position: new THREE.Vector3(v.x, getTerrainHeight(v.x, v.z) + 5, v.z),
        radius: 20,
      });
    }
  }

  private buildVillageEmeraldForest(): void {
    const cx = -440;
    const cz = 440;
    this.addBeaconShaft(cx, cz, 0x10b981);
    this.addDetailedResidentHouse(
      cx,
      cz,
      0x6ee7b7,
      0x047857,
      0xfef08a,
      0.2,
      1.35,
      "ТАВЕРНА «ЗЕЛЁНЫЙ ЛИСТ»"
    );
    this.venueZones.push({
      label: "Изумрудная Деревня (Таверна и Продуктовый)",
      position: new THREE.Vector3(cx, getTerrainHeight(cx, cz) + 6, cz),
      radius: 42,
    });

    const colors = [0x34d399, 0xfde68a, 0x93c5fd, 0xfda4af, 0xa7f3d0, 0xfdba74];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const hx = cx + Math.cos(a) * 32;
      const hz = cz + Math.sin(a) * 32;
      const label =
        i === 0
          ? "ПРОДУКТОВЫЙ ЛЕСА"
          : i === 2
            ? "СКУПЩИК ЯНТАРЯ"
            : i === 4
              ? "ЛЕСНОЙ ОТЕЛЬ"
              : undefined;
      this.addDetailedResidentHouse(
        hx,
        hz,
        colors[i],
        0x065f46,
        0x6ee7b7,
        -a + Math.PI / 2,
        1.0,
        label
      );
    }
  }

  private buildVillageGoldMineTown(): void {
    const cx = 460;
    const cz = 320;
    this.addBeaconShaft(cx, cz, 0xf59e0b);
    this.addDetailedResidentHouse(
      cx,
      cz,
      0xfcd34d,
      0xb45309,
      0xfb923c,
      -0.4,
      1.38,
      "КУЗНИЦА «ЗОЛОТАЯ ЖИЛА»"
    );
    this.venueZones.push({
      label: "Шахтёрский Городок «Золотая Жила» (Кузница и Скупщик)",
      position: new THREE.Vector3(cx, getTerrainHeight(cx, cz) + 6, cz),
      radius: 44,
    });

    const colors = [0xfde68a, 0xfdba74, 0xcbd5e1, 0xfecdd3, 0xfef08a, 0x94a3b8];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hx = cx + Math.cos(a) * 34;
      const hz = cz + Math.sin(a) * 34;
      const label =
        i === 1
          ? "СКУПЩИК РУДЫ"
          : i === 3
            ? "ТАВЕРНА ШАХТЁРОВ"
            : i === 5
              ? "ПРОДУКТОВЫЙ"
              : undefined;
      this.addDetailedResidentHouse(
        hx,
        hz,
        colors[i],
        0x92400e,
        0xfde047,
        -a + Math.PI / 2,
        1.02,
        label
      );
    }
  }

  private buildVillagePearlResort(): void {
    const cx = -180;
    const cz = 620;
    this.addBeaconShaft(cx, cz, 0xf472b6);
    this.addDetailedResidentHouse(
      cx,
      cz,
      0xfbcfe8,
      0xdb2777,
      0xfef08a,
      0,
      1.5,
      "ГРАНД-ОТЕЛЬ «ЖЕМЧУЖНЫЙ КУРОРТ»"
    );
    this.venueZones.push({
      label: "Жемчужный Курорт (Гранд-Отель и Ресторан)",
      position: new THREE.Vector3(cx, getTerrainHeight(cx, cz) + 6, cz),
      radius: 44,
    });

    const colors = [0xf9a8d4, 0x7dd3fc, 0xfef08a, 0xc4b5fd, 0x6ee7b7];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.5;
      const hx = cx + Math.cos(a) * 34;
      const hz = cz + Math.sin(a) * 34;
      const label =
        i === 0
          ? "КУРОРТНАЯ ТАВЕРНА"
          : i === 2
            ? "ПРОДУКТОВЫЙ «ЛАГУНА»"
            : undefined;
      this.addDetailedResidentHouse(
        hx,
        hz,
        colors[i],
        0xbe185d,
        0xfffbeb,
        -a + Math.PI / 2,
        1.02,
        label
      );
    }
  }

  private buildBambooGroveHamlet(): void {
    const cx = -240;
    const cz = 280;
    this.addBeaconShaft(cx, cz, 0x84cc16);
    this.addDetailedResidentHouse(
      cx,
      cz,
      0xd9f99d,
      0x4d7c0f,
      0xfef08a,
      0.5,
      1.2,
      "ЧАЙНАЯ ТАВЕРНА «БАМБУК»"
    );
    this.venueZones.push({
      label: "Деревушка Бамбуковой Рощи",
      position: new THREE.Vector3(cx, getTerrainHeight(cx, cz) + 5, cz),
      radius: 34,
    });

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const hx = cx + Math.cos(a) * 26;
      const hz = cz + Math.sin(a) * 26;
      this.addDetailedResidentHouse(
        hx,
        hz,
        0xbef264,
        0x3f6212,
        0xecfccb,
        -a + Math.PI / 2,
        0.95
      );
    }
  }

  private buildUnderwaterForests(): void {
    const forestCenters: Array<{ x: number; z: number; tint: number; count: number }> = [
      { x: -440, z: 440, tint: 0x10b981, count: 22 },
      { x: 340, z: -460, tint: 0x2dd4bf, count: 20 },
      { x: -240, z: 280, tint: 0x84cc16, count: 18 },
    ];

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x4b3621,
      map: this.woodTex.map,
      roughness: 0.85,
    });
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0 });

    for (const fc of forestCenters) {
      const leafMat = new THREE.MeshStandardMaterial({
        color: fc.tint,
        emissive: fc.tint,
        emissiveIntensity: 0.25,
        roughness: 0.55,
      });

      for (let i = 0; i < fc.count; i++) {
        const a = (i / fc.count) * Math.PI * 2 + (i % 3) * 0.45;
        const rad = 44 + (i % 5) * 16;
        const tx = fc.x + Math.cos(a) * rad;
        const tz = fc.z + Math.sin(a) * rad;
        const ty = getTerrainHeight(tx, tz);
        const h = 14 + (i % 4) * 5;

        const tree = new THREE.Group();
        tree.position.set(tx, ty, tz);

        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 1.35, h, 7),
          trunkMat
        );
        trunk.position.y = h * 0.5;
        tree.add(trunk);

        // Layered underwater canopy cones
        for (let tier = 0; tier < 3; tier++) {
          const canopy = new THREE.Mesh(
            new THREE.ConeGeometry(4.8 - tier * 1.1, 5.2, 7),
            leafMat
          );
          canopy.position.y = h * 0.72 + tier * 2.8;
          tree.add(canopy);
        }

        const glowPod = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 7), orbMat);
        glowPod.position.set(1.8, h * 0.75, 0);
        tree.add(glowPod);

        this.root.add(tree);
        this.colliders.push({
          x: tx,
          y: ty + h * 0.5,
          z: tz,
          rx: 1.8,
          ry: h * 0.5,
          rz: 1.8,
        });
      }
    }
  }

  private buildUnderwaterMines(): void {
    const mines: Array<{
      x: number;
      z: number;
      label: string;
      crystalHex: number;
    }> = [
      { x: 515, z: 295, label: "ШАХТА «ЗОЛОТАЯ ЖИЛА»", crystalHex: 0xfacc15 },
      { x: -520, z: -480, label: "ГЛУБОКАЯ ЖЕЛЕЗНАЯ ШАХТА", crystalHex: 0x38bdf8 },
      { x: -820, z: -820, label: "ОБСИДИАНОВАЯ ШАХТА 1000М", crystalHex: 0xc084fc },
    ];

    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x713f12,
      map: this.woodTex.map,
      roughness: 0.82,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: this.ruinsTex.map,
      roughness: 0.85,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.25,
    });

    for (const m of mines) {
      const y = getTerrainHeight(m.x, m.z);
      const grp = new THREE.Group();
      grp.position.set(m.x, y, m.z);

      // Rocky cavern mound
      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        rockMat
      );
      mound.position.set(0, -1, -6);
      grp.add(mound);

      // Timber portal arches & rails
      for (const zOff of [0, 4.5, 9.0]) {
        const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.95, 9.5, 0.95), timberMat);
        leftPost.position.set(-4.5, 4.6, zOff);
        const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.95, 9.5, 0.95), timberMat);
        rightPost.position.set(4.5, 4.6, zOff);
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.1, 1.1), timberMat);
        topBeam.position.set(0, 9.6, zOff);
        grp.add(leftPost, rightPost, topBeam);
      }

      for (const rx of [-1.4, 1.4]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 18), railMat);
        rail.position.set(rx, 0.35, 7);
        grp.add(rail);
      }

      // Glowing crystal clusters around shaft entrance
      const cryMat = new THREE.MeshStandardMaterial({
        color: m.crystalHex,
        emissive: m.crystalHex,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      });
      for (let c = 0; c < 6; c++) {
        const a = (c / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), cryMat);
        spire.scale.set(0.65, 2.2, 0.65);
        spire.position.set(Math.cos(a) * 8.2, 1.8, Math.sin(a) * 6.5 + 3);
        spire.rotation.z = Math.cos(a) * 0.3;
        grp.add(spire);
      }

      const sprite = this.createSignSprite(
        m.label,
        `#${m.crystalHex.toString(16).padStart(6, "0")}`
      );
      sprite.position.set(0, 14.5, 4);
      grp.add(sprite);

      this.root.add(grp);
      this.addBeaconShaft(m.x, m.z, m.crystalHex);
      this.venueZones.push({
        label: m.label,
        position: new THREE.Vector3(m.x, y + 6, m.z),
        radius: 34,
      });
      this.colliders.push({
        x: m.x,
        y: y + 4.5,
        z: m.z - 6,
        rx: 10.5,
        ry: 6.5,
        rz: 9.5,
      });
    }
  }

  private spawnHarvestableResourceNodes(): void {
    const specs: Array<{ id: WorldResourceId; x: number; z: number }> = [
      // Forest Herbs & Amber in Emerald Forest, Bamboo Grove & Coral Woods
      { id: "forestHerb", x: -410, z: 465 },
      { id: "forestHerb", x: -468, z: 412 },
      { id: "forestHerb", x: -485, z: 472 },
      { id: "forestHerb", x: -265, z: 255 },
      { id: "forestHerb", x: -210, z: 308 },
      { id: "forestHerb", x: -232, z: 244 },
      { id: "forestHerb", x: 318, z: -440 },
      { id: "forestHerb", x: 365, z: -485 },
      { id: "ancientAmber", x: -455, z: 492 },
      { id: "ancientAmber", x: -280, z: 300 },
      { id: "ancientAmber", x: 382, z: -442 },
      { id: "ancientAmber", x: -155, z: 585 },
      // Starter nearby nodes so player can immediately test mining & foraging!
      { id: "forestHerb", x: -145, z: 78 },
      { id: "ironOre", x: 118, z: 142 },
      { id: "ironOre", x: 140, z: 105 },
      { id: "goldOre", x: 155, z: 165 },
      // Gold Mine Town & Crystal Shaft
      { id: "ironOre", x: 495, z: 305 },
      { id: "ironOre", x: 528, z: 280 },
      { id: "ironOre", x: 540, z: 325 },
      { id: "ironOre", x: 480, z: 360 },
      { id: "goldOre", x: 510, z: 262 },
      { id: "goldOre", x: 552, z: 298 },
      { id: "goldOre", x: 432, z: 288 },
      { id: "goldOre", x: 470, z: 255 },
      // Deep Western Iron/Gold Mine
      { id: "ironOre", x: -505, z: -462 },
      { id: "ironOre", x: -545, z: -498 },
      { id: "goldOre", x: -532, z: -452 },
      { id: "abyssCrystal", x: -492, z: -515 },
      // Abyssal Trench & Eastern Hadal
      { id: "abyssCrystal", x: -45, z: -380 },
      { id: "abyssCrystal", x: -10, z: -415 },
      { id: "abyssCrystal", x: 960, z: -110 },
      { id: "abyssCrystal", x: 995, z: -145 },
      // Obsidian 1000m Deepest Mithril Mine!
      { id: "mithril", x: -805, z: -805 },
      { id: "mithril", x: -840, z: -815 },
      { id: "mithril", x: -818, z: -852 },
      { id: "mithril", x: -788, z: -838 },
      { id: "abyssCrystal", x: -858, z: -785 },
      { id: "ancientAmber", x: -195, z: 658 },
      { id: "forestHerb", x: -152, z: 645 },
      { id: "goldOre", x: 642, z: 590 },
      { id: "ironOre", x: -725, z: 165 },
      { id: "mithril", x: -830, z: -790 },
    ];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const meta = RESOURCE_META.find((r) => r.id === sp.id) ?? RESOURCE_META[0];
      const colHex = parseInt(meta.color.replace("#", ""), 16);
      const y = getTerrainHeight(sp.x, sp.z);

      const grp = new THREE.Group();
      grp.position.set(sp.x, y + 1.2, sp.z);

      const mat = new THREE.MeshStandardMaterial({
        color: colHex,
        emissive: colHex,
        emissiveIntensity: 0.95,
        metalness: sp.id === "forestHerb" ? 0.1 : 0.65,
        roughness: 0.25,
      });

      if (sp.id === "forestHerb") {
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 5), mat);
          blade.position.set(Math.cos(b * 1.57) * 0.5, 1.1, Math.sin(b * 1.57) * 0.5);
          blade.rotation.z = (b - 1.5) * 0.22;
          grp.add(blade);
        }
      } else {
        const rockBase = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.5, 0),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
        );
        rockBase.scale.set(1.2, 0.7, 1.2);
        grp.add(rockBase);

        for (let c = 0; c < 3; c++) {
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mat);
          crystal.scale.set(0.65, 1.85, 0.65);
          crystal.position.set(Math.cos(c * 2.1) * 0.7, 1.15, Math.sin(c * 2.1) * 0.7);
          crystal.rotation.z = (c - 1) * 0.35;
          grp.add(crystal);
        }
      }

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.1, 8, 22),
        new THREE.MeshBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: 0.72,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2;
      grp.add(ring);

      this.root.add(grp);
      this.resourceNodes.push({
        id: sp.id,
        mesh: grp,
        ring,
        position: grp.position,
        respawnTimer: 0,
        phase: i * 0.7,
      });
    }
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inMainOcean: boolean,
    yieldBonus: number
  ): FishLifeUpdateResult {
    this.root.visible = inMainOcean;
    if (!inMainOcean) {
      return { harvested: null, nearbyVenueLabel: null };
    }

    let harvested: FishLifeUpdateResult["harvested"] = null;
    let nearbyVenueLabel: string | null = null;

    // Check nearby venue sign
    for (const v of this.venueZones) {
      if (playerPos.distanceToSquared(v.position) < v.radius * v.radius) {
        nearbyVenueLabel = v.label;
        break;
      }
    }

    // Animate & harvest resource nodes
    for (const node of this.resourceNodes) {
      if (node.respawnTimer > 0) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.mesh.visible = true;
        }
        continue;
      }

      const distSq = playerPos.distanceToSquared(node.position);
      if (distSq > 260 * 260) {
        node.mesh.visible = false;
        continue;
      }
      node.mesh.visible = true;
      node.ring.rotation.z = time * 1.4 + node.phase;
      node.ring.scale.setScalar(1 + Math.sin(time * 3 + node.phase) * 0.08);

      if (!harvested && distSq < 6.2 * 6.2) {
        node.respawnTimer = 42;
        node.mesh.visible = false;
        const meta = RESOURCE_META.find((r) => r.id === node.id) ?? RESOURCE_META[0];
        const amount = Math.max(1, 1 + Math.floor(yieldBonus * 0.65));
        harvested = {
          id: node.id,
          amount,
          name: meta.name,
          color: meta.color,
          isOre:
            node.id === "ironOre" ||
            node.id === "goldOre" ||
            node.id === "abyssCrystal" ||
            node.id === "mithril",
          isHerb: node.id === "forestHerb" || node.id === "ancientAmber",
        };
      }
    }

    return { harvested, nearbyVenueLabel };
  }
}
