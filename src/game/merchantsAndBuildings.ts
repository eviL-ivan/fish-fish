import * as THREE from "three";
import { createFishRig, FishRig } from "./fishMesh";
import {
  BuildingTypeId,
  OCEAN_REGIONS,
  PlacedBuilding,
  PLAYER_SKINS,
  RegionInfo,
  WorldNpcInfo,
} from "./types";
import { getTerrainHeight } from "./worldBuilder";

interface NpcEntity {
  info: WorldNpcInfo;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  tentacles: THREE.Mesh[];
  fishRig?: FishRig;
  ring: THREE.Mesh;
  baseY: number;
  phase: number;
}

interface BuiltStructureEntity {
  data: PlacedBuilding;
  group: THREE.Group;
  animatedParts: THREE.Object3D[];
  speedCooldown: number;
  farmTimer: number;
}

export function detectRegion(x: number, z: number): RegionInfo {
  for (let i = 1; i < OCEAN_REGIONS.length; i++) {
    const r = OCEAN_REGIONS[i];
    if (Math.hypot(x - r.x, z - r.z) < r.radius) {
      return r;
    }
  }
  return OCEAN_REGIONS[0];
}

export class MerchantsAndBuildingsManager {
  private scene: THREE.Scene;
  private npcs: NpcEntity[] = [];
  private structures: BuiltStructureEntity[] = [];

  constructor(scene: THREE.Scene, savedBuildings: PlacedBuilding[]) {
    this.scene = scene;
    this.buildRegionalNpcs();

    for (const b of savedBuildings) {
      this.spawnStructureMesh(b);
    }
  }

  private buildRegionalNpcs(): void {
    const specs: WorldNpcInfo[] = [
      {
        id: "npc-octopus",
        name: "Кальмар Октопус",
        title: "Торговец Коралловой Лагуны",
        role: "merchant",
        speciesLabel: "Кальмар-купец",
        greeting:
          "Добро пожаловать к причалу! Принёс жемчуга? У меня есть карты всех реликвий, эликсиры течений и улучшение плавников.",
        loreTip:
          "Остерегайся рыбацких лодок у поверхности — если попадёшься на крючок, быстро жми Пробел, чтобы сорваться!",
        x: -88,
        z: 32,
        color: "#e879f9",
      },
      {
        id: "npc-racer-marlin",
        name: "Капитан Вихрь",
        title: "Организатор Большой Гонки",
        role: "racer",
        speciesLabel: "Рыба-гонщик",
        greeting:
          "Ищешь скорости? Трасса Большой Гонки проходит через древние арки лагуны! Готов бросить вызов пяти лучшим спринтерам рифа?",
        loreTip:
          "Перед заплывом загляни к кальмару за Эликсиром течений или прокачай хвост — соперники не любят проигрывать.",
        x: -126,
        z: 18,
        color: "#fbbf24",
      },
      {
        id: "npc-inky",
        name: "Кальмар Чернилька",
        title: "Антиквар Цитадели Посейдона",
        role: "merchant",
        speciesLabel: "Глубинный кальмар",
        greeting:
          "Ты доплыл до самой Цитадели! Мало кто забирается так далеко от лагуны. Хочешь карту спрятанных сокровищ или прокачку сонара?",
        loreTip:
          "К северу отсюда земля обрывается в Бездонную Расщелину — там глубина больше ста метров и водятся кристальные крабы.",
        x: -375,
        z: -172,
        color: "#38bdf8",
      },
      {
        id: "npc-catfish-sage",
        name: "Старый Сом Бородач",
        title: "Хранитель Леса Водорослей",
        role: "sage",
        speciesLabel: "Древний сом",
        greeting:
          "Мои усы давно чуяли нового странника. В этом огромном океане можно плыть и в стае, и одному — слушай течения, они сами приведут к тайникам.",
        loreTip:
          "Если поплывёшь по светящимся подводным потокам, пересечёшь весь океан за секунды. А в гуще водорослей спрятан Грот Сомов.",
        x: -278,
        z: 225,
        color: "#34d399",
      },
      {
        id: "npc-turtle-talla",
        name: "Черепаха Талла",
        title: "Летописец Затонувшего Города",
        role: "sage",
        speciesLabel: "Морская черепаха",
        greeting:
          "Я помню этот амфитеатр ещё до того, как волны накрыли его. Загляни под рухнувшую арку на востоке — там хранится древняя Ложа Императора.",
        loreTip:
          "Построй на дне пару Жемчужных ферм или Маяк глубин — так даже самый дальний край океана станет твоим домом.",
        x: 345,
        z: -195,
        color: "#fb7185",
      },
    ];

    specs.forEach((info, idx) => {
      const ground = getTerrainHeight(info.x, info.z);
      const root = new THREE.Group();
      root.position.set(info.x, ground, info.z);

      const bodyGroup = new THREE.Group();
      const baseY = 3.5;
      bodyGroup.position.set(0, baseY, 0.4);
      const tentacles: THREE.Mesh[] = [];
      let fishRig: FishRig | undefined;

      if (info.role === "merchant") {
        // Cozy Squid Merchant stall + animated Squid body
        const woodMat = new THREE.MeshStandardMaterial({
          color: 0x6c462f,
          roughness: 0.8,
        });
        const canopyMat = new THREE.MeshStandardMaterial({
          color: info.color,
          emissive: info.color,
          emissiveIntensity: 0.35,
          roughness: 0.45,
          side: THREE.DoubleSide,
        });
        const lanternMat = new THREE.MeshStandardMaterial({
          color: 0xfff3b0,
          emissive: 0xffbe0b,
          emissiveIntensity: 1.35,
        });

        const stall = new THREE.Group();
        stall.position.set(0, 0, -2.8);
        for (const sx of [-2.3, 2.3]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.18, 5.4, 8),
            woodMat
          );
          post.position.set(sx, 2.6, 0);
          stall.add(post);
          const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.34, 10, 10),
            lanternMat
          );
          lantern.position.set(sx, 4.3, 0.45);
          stall.add(lantern);
        }
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(3.6, 1.9, 6),
          canopyMat
        );
        canopy.position.set(0, 5.7, 0);
        stall.add(canopy);
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(4.5, 1.35, 1.35),
          woodMat
        );
        counter.position.set(0, 0.7, 0.35);
        stall.add(counter);
        root.add(stall);

        // Stylized 3D Squid
        const skinMat = new THREE.MeshStandardMaterial({
          color: info.color,
          emissive: info.color,
          emissiveIntensity: 0.28,
          roughness: 0.3,
        });
        const mantle = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 16, 14),
          skinMat
        );
        mantle.scale.set(0.88, 1.55, 0.88);
        mantle.position.y = 1.35;
        bodyGroup.add(mantle);

        const hatBrim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 1.05, 0.16, 16),
          new THREE.MeshStandardMaterial({
            color: 0xffd166,
            metalness: 0.7,
            roughness: 0.25,
          })
        );
        hatBrim.position.y = 2.42;
        bodyGroup.add(hatBrim);

        const eyeWhite = new THREE.MeshStandardMaterial({
          color: 0xfff8dc,
          emissive: 0xffe066,
          emissiveIntensity: 0.35,
        });
        const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(
            new THREE.SphereGeometry(0.27, 10, 10),
            eyeWhite
          );
          eye.position.set(side * 0.42, 0.55, 0.68);
          const pupil = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 8, 8),
            pupilMat
          );
          pupil.position.set(side * 0.46, 0.55, 0.88);
          bodyGroup.add(eye, pupil);
        }

        const tentGeo = new THREE.CylinderGeometry(0.14, 0.04, 2.2, 7);
        tentGeo.translate(0, -1.1, 0);
        for (let t = 0; t < 8; t++) {
          const a = (t / 8) * Math.PI * 2;
          const tent = new THREE.Mesh(tentGeo, skinMat);
          tent.position.set(Math.cos(a) * 0.52, 0.15, Math.sin(a) * 0.52);
          bodyGroup.add(tent);
          tentacles.push(tent);
        }
      } else if (info.role === "racer") {
        // Racing Host Buoy + Sleek Golden-Blue Sprinter Fish!
        const buoyPillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.65, 7.5, 10),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
        );
        buoyPillar.position.set(-2.5, 3.6, -1.5);
        const flagRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.2, 0.16, 10, 28),
          new THREE.MeshStandardMaterial({
            color: 0xffd60a,
            emissive: 0xffaa00,
            emissiveIntensity: 1.4,
          })
        );
        flagRing.position.set(-2.5, 7.6, -1.5);
        root.add(buoyPillar, flagRing);

        const racerSkin = PLAYER_SKINS.find((s) => s.id === "bluetang")!;
        fishRig = createFishRig(racerSkin, { scale: 1.65 });
        bodyGroup.add(fishRig.root);
      } else if (info.id === "npc-catfish-sage") {
        // Giant Wise Whiskered Catfish Sage!
        const catSkin = PLAYER_SKINS.find((s) => s.id === "catfish")!;
        fishRig = createFishRig(catSkin, { scale: 2.35 });
        bodyGroup.add(fishRig.root);
      } else {
        // Wise Ancient Sea Turtle NPC!
        const shellMat = new THREE.MeshStandardMaterial({
          color: 0x1b4332,
          emissive: 0x081c15,
          roughness: 0.5,
        });
        const skinMat = new THREE.MeshStandardMaterial({
          color: 0x52b788,
          roughness: 0.55,
        });
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(1.75, 16, 12),
          shellMat
        );
        shell.scale.set(1.0, 0.48, 1.25);
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.58, 12, 10),
          skinMat
        );
        head.position.set(0, -0.05, 2.3);
        const flipGeo = new THREE.BoxGeometry(2.1, 0.16, 0.72);
        const fl = new THREE.Mesh(flipGeo, skinMat);
        fl.position.set(1.65, -0.1, 0.8);
        const fr = new THREE.Mesh(flipGeo, skinMat);
        fr.position.set(-1.65, -0.1, 0.8);
        bodyGroup.add(shell, head, fl, fr);
      }

      const npcLight = new THREE.PointLight(info.color, 1.6, 24, 1.4);
      npcLight.position.set(0, 4.8, 0.8);
      root.add(npcLight, bodyGroup);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 5.3, 36),
        new THREE.MeshBasicMaterial({
          color: info.color,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.3;
      root.add(ring);

      this.scene.add(root);

      this.npcs.push({
        info,
        root,
        bodyGroup,
        tentacles,
        fishRig,
        ring,
        baseY,
        phase: idx * 1.9,
      });
    });
  }

  public getNpcList(): WorldNpcInfo[] {
    return this.npcs.map((n) => n.info);
  }

  public addStructure(
    type: BuildingTypeId,
    x: number,
    z: number,
    rotY: number
  ): PlacedBuilding {
    const y = getTerrainHeight(x, z);
    const data: PlacedBuilding = {
      uid: `bld_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      type,
      x,
      y,
      z,
      rotY,
    };
    this.spawnStructureMesh(data);
    return data;
  }

  private spawnStructureMesh(data: PlacedBuilding): void {
    const group = new THREE.Group();
    group.position.set(data.x, data.y, data.z);
    group.rotation.y = data.rotY;
    const animatedParts: THREE.Object3D[] = [];

    if (data.type === "shell_house") {
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0xffb3c6,
        roughness: 0.38,
        metalness: 0.12,
      });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        shellMat
      );
      dome.scale.set(1.1, 1.05, 1.25);
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.98, 2.3, 12),
        new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.4 })
      );
      spire.position.set(0, 1.85, -0.7);
      spire.rotation.x = -0.42;
      const door = new THREE.Mesh(
        new THREE.CircleGeometry(0.7, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffe66d,
          emissive: 0xffb703,
          emissiveIntensity: 1.35,
        })
      );
      door.position.set(0, 0.9, 2.65);
      const light = new THREE.PointLight(0xffd166, 1.5, 18, 1.5);
      light.position.set(0, 1.6, 3.0);
      group.add(dome, spire, door, light);
    } else if (data.type === "bio_lamp") {
      const stemMat = new THREE.MeshStandardMaterial({
        color: 0x1b4965,
        roughness: 0.6,
      });
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.26, 4.8, 10),
        stemMat
      );
      pole.position.y = 2.3;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0x7ef9ff,
          emissive: 0x00f5d4,
          emissiveIntensity: 1.7,
          roughness: 0.1,
        })
      );
      orb.position.set(0, 4.6, 0.6);
      animatedParts.push(orb);
      const light = new THREE.PointLight(0x5efce8, 2.6, 32, 1.3);
      light.position.set(0, 4.6, 0.6);
      group.add(pole, orb, light);
    } else if (data.type === "pearl_farm") {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.5, 2.8, 0.5, 18),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 })
      );
      base.position.y = 0.2;
      group.add(base);
      const pearlMat = new THREE.MeshStandardMaterial({
        color: 0xfffdf0,
        emissive: 0xffd60a,
        emissiveIntensity: 1.15,
        roughness: 0.08,
        metalness: 0.3,
      });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.4, 12, 12),
          pearlMat
        );
        pearl.position.set(Math.cos(a) * 1.25, 0.95, Math.sin(a) * 1.25);
        group.add(pearl);
        animatedParts.push(pearl);
      }
      const glow = new THREE.PointLight(0xffe066, 1.2, 16, 1.5);
      glow.position.y = 1.6;
      group.add(glow);
    } else if (data.type === "reef_beacon") {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 1.35, 9.2, 6),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.6,
          metalness: 0.25,
        })
      );
      pillar.position.y = 4.5;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        new THREE.MeshStandardMaterial({
          color: 0x00f5d4,
          emissive: 0x00e5ff,
          emissiveIntensity: 1.8,
        })
      );
      crystal.position.y = 10.4;
      animatedParts.push(crystal);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 1.1, 38, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x7ef9ff,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.y = 26;
      const light = new THREE.PointLight(0x00f5d4, 2.8, 36, 1.3);
      light.position.y = 10.4;
      group.add(pillar, crystal, beam, light);
    } else if (data.type === "speed_arch") {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.24, 12, 32),
        new THREE.MeshStandardMaterial({
          color: 0xffd60a,
          emissive: 0xff9f1c,
          emissiveIntensity: 1.35,
          transparent: true,
          opacity: 0.9,
        })
      );
      ring.position.y = 4.4;
      animatedParts.push(ring);
      const standMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        roughness: 0.7,
      });
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.5, 2.8, 8),
          standMat
        );
        post.position.set(side * 2.9, 1.3, 0);
        group.add(post);
      }
      group.add(ring);
    } else {
      const rockBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.7, 0.55, 14),
        new THREE.MeshStandardMaterial({ color: 0x3b4d59, roughness: 0.85 })
      );
      rockBase.position.y = 0.2;
      group.add(rockBase);
      const colors = [0xff4d9e, 0xa855f7, 0x00f5d4, 0xffbe0b];
      const tentGeo = new THREE.CylinderGeometry(0.08, 0.15, 1.9, 6);
      tentGeo.translate(0, 0.95, 0);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = 0.4 + (i % 3) * 0.6;
        const col = colors[i % colors.length];
        const stem = new THREE.Mesh(
          tentGeo,
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.8,
          })
        );
        stem.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r);
        stem.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
        group.add(stem);
        animatedParts.push(stem);
      }
    }

    this.scene.add(group);
    this.structures.push({
      data,
      group,
      animatedParts,
      speedCooldown: 0,
      farmTimer: 20,
    });
  }

  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3
  ): {
    nearbyNpc: WorldNpcInfo | null;
    customArchBoost: boolean;
    farmPearlsHarvested: number;
  } {
    let nearbyNpc: WorldNpcInfo | null = null;
    let customArchBoost = false;
    let farmPearlsHarvested = 0;

    for (const npc of this.npcs) {
      npc.bodyGroup.position.y =
        npc.baseY + Math.sin(time * 1.8 + npc.phase) * 0.38;

      const dist = Math.hypot(
        playerPos.x - npc.info.x,
        playerPos.z - npc.info.z
      );
      if (dist < 22) {
        const targetYaw = Math.atan2(
          playerPos.x - npc.info.x,
          playerPos.z - npc.info.z
        );
        npc.bodyGroup.rotation.y = THREE.MathUtils.lerp(
          npc.bodyGroup.rotation.y,
          targetYaw,
          dt * 3
        );
      }
      if (dist < 11.5) {
        nearbyNpc = npc.info;
      }

      for (let t = 0; t < npc.tentacles.length; t++) {
        npc.tentacles[t].rotation.x =
          Math.sin(time * 2.6 + npc.phase + t * 0.8) * 0.28;
        npc.tentacles[t].rotation.z =
          Math.cos(time * 2.2 + npc.phase + t * 0.6) * 0.25;
      }

      if (npc.fishRig) {
        npc.fishRig.tailPivot.rotation.y = Math.sin(time * 5 + npc.phase) * 0.3;
      }

      npc.ring.scale.setScalar(1 + Math.sin(time * 3 + npc.phase) * 0.06);
    }

    for (const st of this.structures) {
      if (st.data.type === "reef_beacon" && st.animatedParts[0]) {
        st.animatedParts[0].rotation.y = time * 1.2;
        st.animatedParts[0].position.y = 10.4 + Math.sin(time * 2.2) * 0.3;
      } else if (st.data.type === "bio_lamp" && st.animatedParts[0]) {
        st.animatedParts[0].scale.setScalar(0.95 + Math.sin(time * 3) * 0.08);
      } else if (st.data.type === "pearl_farm") {
        st.animatedParts.forEach((p, i) => {
          p.position.y = 0.95 + Math.sin(time * 2.5 + i * 1.5) * 0.14;
        });
        st.farmTimer -= dt;
        if (st.farmTimer <= 0) {
          st.farmTimer = 20;
          farmPearlsHarvested += 1;
        }
      } else if (st.data.type === "speed_arch") {
        if (st.speedCooldown > 0) st.speedCooldown -= dt;
        if (st.animatedParts[0]) st.animatedParts[0].rotation.z = time * 1.1;
        const archCenter = new THREE.Vector3(
          st.data.x,
          st.data.y + 4.4,
          st.data.z
        );
        if (st.speedCooldown <= 0 && playerPos.distanceTo(archCenter) < 4.2) {
          st.speedCooldown = 3.5;
          customArchBoost = true;
        }
      } else if (st.data.type === "anemone_garden") {
        st.animatedParts.forEach((stem, i) => {
          stem.rotation.x = Math.sin(time * 2.2 + i) * 0.22;
        });
      }
    }

    return { nearbyNpc, customArchBoost, farmPearlsHarvested };
  }
}
