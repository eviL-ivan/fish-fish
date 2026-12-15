import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig, NPC_SPECIES } from "./fishMesh";
import { PLAYER_SKINS, WorldNpcInfo } from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

interface VillageNpcEntry {
  info: WorldNpcInfo;
  root: THREE.Group;
  fishRig: FishRig;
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
  onPlayer: boolean;
}

export const VILLAGE_CENTER = { x: 32, z: 115 };

export class FishVillageManager {
  private scene: THREE.Scene;
  public readonly colliders: WorldCollider[] = [];
  private npcs: VillageNpcEntry[] = [];
  private townFish: TownFish[] = [];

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

    this.buildVillageArchitecture();
    this.buildVillageNpcs();
    this.buildTownCitizens();
    this.initStinkCloudPool();
  }

  private buildVillageArchitecture(): void {
    const cx = VILLAGE_CENTER.x;
    const cz = VILLAGE_CENTER.z;
    const plazaY = getTerrainHeight(cx, cz);

    // 1. Cozy Cobblestone / Shell Plaza Disc
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0xd9c29c,
      roughness: 0.85,
      metalness: 0.05,
    });
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 26, 0.6, 28),
      plazaMat
    );
    plaza.position.set(cx, plazaY + 0.1, cz);
    this.scene.add(plaza);

    // Central Glowing Pearl Fountain in the Village Square!
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb7c9d4,
      roughness: 0.65,
    });
    const pearlGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffc857,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const fountain = new THREE.Group();
    fountain.position.set(cx, plazaY + 0.3, cz);
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.8, 1.4, 16),
      stoneMat
    );
    basin.position.y = 0.7;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 1.0, 3.6, 12),
      stoneMat
    );
    stem.position.y = 2.4;
    const giantPearl = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 14),
      pearlGlowMat
    );
    giantPearl.position.y = 4.6;
    const fLight = new THREE.PointLight(0xffd166, 2.2, 38, 1.3);
    fLight.position.y = 5.4;
    fountain.add(basin, stem, giantPearl, fLight);
    this.scene.add(fountain);
    this.colliders.push({
      x: cx,
      y: plazaY + 2.4,
      z: cz,
      rx: 3.7,
      ry: 3.2,
      rz: 3.7,
    });

    // 2. Warm Glowing Welcome Arch facing Coral Lagoon!
    const archX = cx - 20;
    const archZ = cz - 20;
    const archY = getTerrainHeight(archX, archZ);
    const archGroup = new THREE.Group();
    archGroup.position.set(archX, archY, archZ);
    archGroup.rotation.y = Math.PI * 0.25;
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4d32,
      roughness: 0.78,
    });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.65,
    });
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.72, 10.5, 10),
        woodMat
      );
      post.position.set(side * 6.5, 5.2, 0);
      archGroup.add(post);

      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 10, 10),
        lanternMat
      );
      lamp.position.set(side * 6.5, 10.7, 0);
      archGroup.add(lamp);

      const cosA = Math.cos(Math.PI * 0.25);
      const sinA = Math.sin(Math.PI * 0.25);
      this.colliders.push({
        x: archX + side * 6.5 * cosA,
        y: archY + 5.2,
        z: archZ - side * 6.5 * sinA,
        rx: 1.1,
        ry: 5.5,
        rz: 1.1,
      });
    }
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 1.5, 0.6),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.45,
        roughness: 0.45,
      })
    );
    banner.position.set(0, 9.6, 0);
    const archLight = new THREE.PointLight(0xffb703, 2.4, 42, 1.3);
    archLight.position.set(0, 9.2, 0);
    archGroup.add(banner, archLight);
    this.scene.add(archGroup);

    // 3. Six Colorful Underwater Shell-Roofed Houses & Market Stalls (with solid colliders!)
    const houses: {
      x: number;
      z: number;
      rotY: number;
      wallCol: number;
      roofCol: number;
      scale: number;
      isShop?: boolean;
    }[] = [
      {
        x: cx - 16,
        z: cz - 6,
        rotY: 1.1,
        wallCol: 0xffe8d6,
        roofCol: 0xf97316,
        scale: 1.15,
        isShop: true,
      },
      {
        x: cx + 17,
        z: cz - 9,
        rotY: -1.1,
        wallCol: 0xdbeafe,
        roofCol: 0x0ea5e9,
        scale: 1.2,
        isShop: true,
      },
      {
        x: cx + 22,
        z: cz + 11,
        rotY: -2.2,
        wallCol: 0xfce7f3,
        roofCol: 0xec4899,
        scale: 1.05,
      },
      {
        x: cx - 6,
        z: cz - 22,
        rotY: 0.15,
        wallCol: 0xdcfce7,
        roofCol: 0x10b981,
        scale: 1.1,
      },
      {
        x: cx + 8,
        z: cz + 23,
        rotY: 2.9,
        wallCol: 0xfef3c7,
        roofCol: 0x8b5cf6,
        scale: 1.12,
      },
      {
        x: cx - 22,
        z: cz + 15,
        rotY: 2.1,
        wallCol: 0xe0f2fe,
        roofCol: 0x14b8a6,
        scale: 1.0,
      },
    ];

    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffbe0b,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });

    for (const h of houses) {
      const gy = getTerrainHeight(h.x, h.z);
      const grp = new THREE.Group();
      grp.position.set(h.x, gy - 0.3, h.z);
      grp.rotation.y = h.rotY;
      grp.scale.setScalar(h.scale);

      // Cozy round coral-plaster house wall
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.9, 5.0, 12),
        new THREE.MeshStandardMaterial({ color: h.wallCol, roughness: 0.72 })
      );
      wall.position.y = 2.5;
      grp.add(wall);

      // Sculpted Spiral-Shell Dome Roof!
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.8, 3.6, 12),
        new THREE.MeshStandardMaterial({
          color: h.roofCol,
          emissive: h.roofCol,
          emissiveIntensity: 0.22,
          roughness: 0.45,
        })
      );
      roof.position.y = 6.6;
      grp.add(roof);

      // Cute chimney coral pipe with tiny pearl cap
      const chimney = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 2.2, 8),
        stoneMat
      );
      chimney.position.set(1.4, 7.2, -0.6);
      grp.add(chimney);

      // Glowing round porthole windows
      for (const ang of [0, 1.2, -1.2, 2.6, -2.6]) {
        const win = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, 0.3, 12),
          windowMat
        );
        win.rotation.z = Math.PI / 2;
        win.rotation.y = ang;
        win.position.set(
          Math.cos(ang) * 3.55,
          2.9,
          -Math.sin(ang) * 3.55
        );
        grp.add(win);
      }

      // Colorful shop awning + crates if it's a village market stall
      if (h.isShop) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 0.35, 2.5),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xca8a04,
            emissiveIntensity: 0.32,
            roughness: 0.5,
          })
        );
        awning.position.set(0, 3.9, 4.1);
        awning.rotation.x = 0.26;
        grp.add(awning);

        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 1.35, 1.2),
          woodMat
        );
        counter.position.set(0, 0.85, 4.4);
        grp.add(counter);

        const shopLantern = new THREE.PointLight(0xffd166, 1.7, 26, 1.4);
        shopLantern.position.set(0, 4.5, 4.6);
        grp.add(shopLantern);
      }

      this.scene.add(grp);

      // Solid house collider so fish swim AROUND village houses, never through them!
      this.colliders.push({
        x: h.x,
        y: gy + 3.4 * h.scale,
        z: h.z,
        rx: 4.1 * h.scale,
        ry: 4.2 * h.scale,
        rz: 4.1 * h.scale,
      });
    }

    // 4. Glowing Coral Streetlamps around the Village Square
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const lx = cx + Math.cos(a) * 14.5;
      const lz = cz + Math.sin(a) * 14.5;
      const ly = getTerrainHeight(lx, lz);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 5.8, 7),
        woodMat
      );
      pole.position.set(lx, ly + 2.9, lz);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 8, 8),
        lanternMat
      );
      bulb.position.set(lx, ly + 6.0, lz);
      this.scene.add(pole, bulb);
    }

    // 5. Hobo Fish's Crooked Rusty Barrel & Seaweed Shack on the Village Edge!
    const hx = cx - 13;
    const hz = cz + 17;
    const hy = getTerrainHeight(hx, hz);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 2.8, 12),
      new THREE.MeshStandardMaterial({
        color: 0x5c4033,
        roughness: 0.92,
      })
    );
    barrel.position.set(hx - 2.4, hy + 1.2, hz + 1.2);
    barrel.rotation.z = Math.PI * 0.44;
    barrel.rotation.y = 0.5;
    this.scene.add(barrel);
    this.colliders.push({
      x: hx - 2.4,
      y: hy + 1.2,
      z: hz + 1.2,
      rx: 1.7,
      ry: 1.5,
      rz: 1.7,
    });
  }

  private buildVillageNpcs(): void {
    const cx = VILLAGE_CENTER.x;
    const cz = VILLAGE_CENTER.z;

    const specs: {
      info: WorldNpcInfo;
      skinId: string;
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
            "Буль-буль, добро пожаловать в нашу Рыбью Деревушку! Свежайшие эликсиры, ракушки-аптечки и знаменитая Мыльная Жемчужина — отмоет даже самый ядерный запах Бродяги!",
          loreTip:
            "За деревней на юго-востоке гудит древний Портал Подземелья. Перед походом запасись аптечкой и зайди к нашему кузнецу Фугу!",
          x: cx - 10,
          z: cz - 3,
          color: "#fb923c",
        },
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
            "Ха-ха, плывёшь бить болотных жаб и наглых птиц в Подземелье? Дай сюда пару жемчужин — я так прокачаю твою Гидро-Волну и Коралловый Щит, что враги разлетятся во все стороны!",
          loreTip:
            "В бою жми [F] или кликай мышкой (на телефоне — кнопка «Удар»), чтобы выпускать мощную Гидро-Волну!",
          x: cx + 11,
          z: cz - 5,
          color: "#facc15",
        },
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
            "Эй, дружище... Крабы выгнали меня из старой бочки, а вода сегодня ледяная! Пусти переночевать к себе? Обещаю, я тихий, скромный и почти не пахну тухлыми водорослями...",
          loreTip:
            "Подумай дважды! Если согласишься, он увяжется за тобой по пятам со шлейфом зелёного дымка вони. Отмыться можно мылом в лавке Булька или 3 прыжками из воды!",
          x: cx - 11,
          z: cz + 15,
          color: "#84cc16",
        },
        skinId: "catfish",
        scale: 1.45,
        isHobo: true,
      },
    ];

    specs.forEach((spec, idx) => {
      const ground = getTerrainHeight(spec.info.x, spec.info.z);
      const root = new THREE.Group();
      const basePos = new THREE.Vector3(spec.info.x, ground + 3.2, spec.info.z);
      root.position.copy(basePos);

      const skin =
        PLAYER_SKINS.find((s) => s.id === spec.skinId) ?? PLAYER_SKINS[0];
      const fishRig = createFishRig(skin, { scale: spec.scale });

      if (spec.isHobo) {
        // Tint hobo fish scruffy muddy-olive + add crooked rusty tin-can hat!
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
        tinHat.rotation.x = 0.15;
        fishRig.root.add(tinHat);
      } else if (spec.hatColor !== undefined) {
        // Cheerful shopkeeper cap!
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 0.62, 10),
          new THREE.MeshStandardMaterial({
            color: spec.hatColor,
            emissive: spec.hatColor,
            emissiveIntensity: 0.25,
            roughness: 0.4,
          })
        );
        cap.position.set(0, 0.85, 0.25);
        cap.rotation.x = -0.18;
        fishRig.root.add(cap);
      }

      root.add(fishRig.root);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.8, 4.25, 32),
        new THREE.MeshBasicMaterial({
          color: spec.info.color,
          transparent: true,
          opacity: 0.48,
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
        fishRig,
        ring,
        basePos,
        phase: idx * 2.1,
      };
      this.npcs.push(entry);
      if (spec.isHobo) {
        this.hoboEntry = entry;
        this.hoboPos.copy(basePos);
      }
    });
  }

  private buildTownCitizens(): void {
    const cx = VILLAGE_CENTER.x;
    const cz = VILLAGE_CENTER.z;
    for (let i = 0; i < 10; i++) {
      const sp = NPC_SPECIES[i % NPC_SPECIES.length];
      const rig = createFishRig(sp, { scale: 0.68 + (i % 3) * 0.14 });
      const radius = 7 + (i % 4) * 5.2;
      const angle = (i / 10) * Math.PI * 2;
      const gx = cx + Math.cos(angle) * radius;
      const gz = cz + Math.sin(angle) * radius;
      const baseY = getTerrainHeight(gx, gz) + 2.8 + (i % 4) * 1.4;
      rig.root.position.set(gx, baseY, gz);
      this.scene.add(rig.root);

      this.townFish.push({
        rig,
        center: new THREE.Vector3(cx, 0, cz),
        radius,
        speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12),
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
        onPlayer: i % 2 === 0,
      });
    }
  }

  public acceptHoboSleepover(): void {
    this.hoboFollowing = true;
    this.hoboAsked = true;
    // Hide ground interaction ring while he stalks you!
    this.hoboEntry.ring.visible = false;
  }

  public declineHoboSleepover(): void {
    this.hoboAsked = true;
  }

  public washOffHobo(): boolean {
    if (!this.hoboFollowing) return false;
    this.hoboFollowing = false;
    this.hoboEntry.ring.visible = true;
    // Hide active stink puffs immediately!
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
      // Once the hobo is actively stalking you, you don't re-trigger his sleepover dialog every second!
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
    inDungeon: boolean
  ): void {
    // Animate village NPCs
    for (const n of this.npcs) {
      if (n === this.hoboEntry) continue;
      n.root.position.y = n.basePos.y + Math.sin(time * 2.0 + n.phase) * 0.45;
      const dx = playerPos.x - n.root.position.x;
      const dz = playerPos.z - n.root.position.z;
      if (dx * dx + dz * dz < 42 * 42) {
        n.fishRig.root.rotation.y = Math.atan2(dx, dz);
      } else {
        n.fishRig.root.rotation.y = Math.sin(time * 0.6 + n.phase) * 0.5;
      }
      animateFishRig(n.fishRig, dt, 0.35, 0);
      n.ring.rotation.z = time * 0.45;
    }

    // Animate Hobo Fish (either lounging by his barrel OR relentlessly stalking the player!)
    if (this.hoboFollowing) {
      // Target a spot just behind & slightly to the side of the player fish!
      const followTarget = new THREE.Vector3(
        playerPos.x - Math.sin(playerYaw) * 4.2 + Math.cos(time * 1.4) * 1.1,
        playerPos.y + 0.35 + Math.sin(time * 2.5) * 0.45,
        playerPos.z - Math.cos(playerYaw) * 4.2 + Math.sin(time * 1.4) * 1.1
      );
      const dist = this.hoboPos.distanceTo(followTarget);
      if (dist > 60) {
        // Snap closer if player teleported into/out of dungeon!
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
      this.hoboEntry.fishRig.root.rotation.y = this.hoboYaw;
      animateFishRig(
        this.hoboEntry.fishRig,
        dt,
        THREE.MathUtils.clamp(dist / 6, 0.4, 1.3),
        0
      );
    } else {
      // Gently return to his rusty barrel in the village
      this.hoboPos.lerp(this.hoboEntry.basePos, Math.min(1, dt * 2.5));
      this.hoboEntry.root.position.set(
        this.hoboPos.x,
        this.hoboPos.y + Math.sin(time * 1.8) * 0.4,
        this.hoboPos.z
      );
      const dx = playerPos.x - this.hoboPos.x;
      const dz = playerPos.z - this.hoboPos.z;
      if (!inDungeon && dx * dx + dz * dz < 34 * 34) {
        this.hoboEntry.fishRig.root.rotation.y = Math.atan2(dx, dz);
      }
      animateFishRig(this.hoboEntry.fishRig, dt, 0.25, 0);
      this.hoboEntry.ring.rotation.z = time * 0.5;
    }

    // Spawn & animate rising green toxic stink smoke puffs ("дымок вони")!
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
      const scale = 0.55 + frac * 1.85;
      p.mesh.scale.setScalar(scale);
      p.mat.opacity = Math.sin(frac * Math.PI) * (this.hoboFollowing ? 0.54 : 0.34);
    }

    // Animate cheerful town citizen fish swimming around the village plaza
    if (!inDungeon) {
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
