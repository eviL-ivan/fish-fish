import * as THREE from "three";
import { createFishRig, FishRig } from "./fishMesh";
import { getRuinsTexture, getWoodPlankTextures } from "./textures";
import {
  BuildingTypeId,
  OCEAN_REGIONS,
  PlacedBuilding,
  PLAYER_SKINS,
  RegionInfo,
  WorldNpcInfo,
} from "./types";
import { getTerrainHeight, WorldCollider } from "./worldBuilder";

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
  public readonly colliders: WorldCollider[] = [];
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
        // Textured Wood Squid Merchant Stall with potion bottles, pearl basket, map scroll & lanterns!
        const woodTex = getWoodPlankTextures();
        const woodMat = new THREE.MeshStandardMaterial({
          color: 0x8b5a3c,
          map: woodTex.map,
          bumpMap: woodTex.bumpMap,
          bumpScale: 0.22,
          roughness: 0.72,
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
          emissiveIntensity: 1.45,
        });
        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xffd166,
          metalness: 0.78,
          roughness: 0.22,
        });

        const stall = new THREE.Group();
        stall.position.set(0, 0, -2.8);
        for (const sx of [-2.3, 2.3]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.4, 8), woodMat);
          post.position.set(sx, 2.6, 0);
          stall.add(post);
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), lanternMat);
          lantern.position.set(sx, 4.3, 0.45);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 8), goldMat);
          cap.position.set(sx, 4.65, 0.45);
          stall.add(lantern, cap);
        }
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.65, 1.95, 8), canopyMat);
        canopy.position.set(0, 5.7, 0);
        const canopyFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), goldMat);
        canopyFinial.position.set(0, 6.85, 0);
        stall.add(canopy, canopyFinial);

        const counter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.35, 1.45), woodMat);
        counter.position.set(0, 0.7, 0.35);
        stall.add(counter);

        // Counter wares: 3 colorful glowing potion bottles, pearl basket & rolled treasure scroll!
        const potionCols = [0x38bdf8, 0xf43f5e, 0xa855f7];
        for (let p = 0; p < 3; p++) {
          const bottle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.22, 0.56, 8),
            new THREE.MeshPhysicalMaterial({
              color: potionCols[p],
              emissive: potionCols[p],
              emissiveIntensity: 0.65,
              roughness: 0.12,
              clearcoat: 1.0,
            })
          );
          bottle.position.set(-1.55 + p * 0.42, 1.66, 0.5);
          const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 6), woodMat);
          cork.position.set(-1.55 + p * 0.42, 1.98, 0.5);
          stall.add(bottle, cork);
        }
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.42, 10), woodMat);
        basket.position.set(0.15, 1.56, 0.42);
        stall.add(basket);
        for (const [ox, oz] of [[-0.16, 0.38], [0.18, 0.36], [0.0, 0.55]]) {
          const bp = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 0.5 })
          );
          bp.position.set(0.15 + ox, 1.8, oz);
          stall.add(bp);
        }
        const scroll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 1.05, 8),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 })
        );
        scroll.rotation.z = Math.PI / 2;
        scroll.rotation.y = 0.35;
        scroll.position.set(1.45, 1.5, 0.55);
        stall.add(scroll);
        root.add(stall);
        this.colliders.push({
          x: info.x,
          y: ground + 2.5,
          z: info.z - 2.8,
          rx: 2.6,
          ry: 3.0,
          rz: 1.5,
        });

        // Stylized 3D Squid with merchant top-hat, flared mantle fins & gleaming eyes
        const skinMat = new THREE.MeshStandardMaterial({
          color: info.color,
          emissive: info.color,
          emissiveIntensity: 0.28,
          roughness: 0.28,
        });
        const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), skinMat);
        mantle.scale.set(0.88, 1.55, 0.88);
        mantle.position.y = 1.35;
        bodyGroup.add(mantle);

        for (const s of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 4), skinMat);
          fin.scale.set(0.25, 1, 0.85);
          fin.rotation.z = s * -0.75;
          fin.position.set(s * 0.75, 2.05, 0);
          bodyGroup.add(fin);
        }

        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.16, 16), goldMat);
        hatBrim.position.y = 2.42;
        const hatCrown = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.72, 0.85, 14),
          new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45 })
        );
        hatCrown.position.y = 2.9;
        const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.74, 0.18, 14), goldMat);
        hatBand.position.y = 2.58;
        bodyGroup.add(hatBrim, hatCrown, hatBand);

        const eyeWhite = new THREE.MeshStandardMaterial({
          color: 0xfff8dc,
          emissive: 0xffe066,
          emissiveIntensity: 0.35,
        });
        const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
        const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), eyeWhite);
          eye.position.set(side * 0.42, 0.55, 0.68);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), pupilMat);
          pupil.position.set(side * 0.46, 0.55, 0.88);
          const glint = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), glintMat);
          glint.position.set(side * 0.49, 0.64, 0.96);
          bodyGroup.add(eye, pupil, glint);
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
        // Wise Ancient Sea Turtle NPC with scalloped golden rim, scute plates, tapered flippers & sage halo!
        const shellMat = new THREE.MeshPhysicalMaterial({
          color: 0x1b4332,
          emissive: 0x081c15,
          roughness: 0.4,
          clearcoat: 0.7,
        });
        const scuteMat = new THREE.MeshStandardMaterial({
          color: 0x2d6a4f,
          roughness: 0.5,
        });
        const goldRimMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xa16207,
          emissiveIntensity: 0.3,
          metalness: 0.65,
          roughness: 0.25,
        });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.52 });

        const shell = new THREE.Mesh(new THREE.SphereGeometry(1.78, 18, 14), shellMat);
        shell.scale.set(1.0, 0.48, 1.25);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.16, 8, 24), goldRimMat);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(1.0, 1.24, 0.8);
        rim.position.y = -0.08;
        bodyGroup.add(shell, rim);

        // 6 Raised Hexagonal Scute Dome Plates
        const scuteOffsets: [number, number][] = [
          [0, 0],
          [0, 0.85],
          [0, -0.85],
          [0.72, 0.42],
          [-0.72, 0.42],
          [0.72, -0.42],
        ];
        for (const [sx, sz] of scuteOffsets) {
          const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.22, 6), scuteMat);
          sc.position.set(sx, 0.72 - Math.abs(sz) * 0.12 - Math.abs(sx) * 0.15, sz);
          bodyGroup.add(sc);
        }

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), skinMat);
        head.scale.set(0.95, 0.88, 1.15);
        head.position.set(0, 0.0, 2.35);
        const sageHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.65, 0.07, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        sageHalo.rotation.x = Math.PI / 2;
        sageHalo.position.set(0, 1.15, 2.35);

        for (const s of [-1, 1]) {
          const eye = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          eye.position.set(s * 0.38, 0.2, 2.72);
          const pupil = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0x090d16 })
          );
          pupil.position.set(s * 0.42, 0.2, 2.83);

          // Tapered curved front & rear flippers
          const fFlip = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), skinMat);
          fFlip.scale.set(1.25, 0.16, 0.48);
          fFlip.rotation.y = s * -0.42;
          fFlip.position.set(s * 1.85, -0.1, 0.85);

          const rFlip = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 8), skinMat);
          rFlip.scale.set(0.95, 0.14, 0.42);
          rFlip.rotation.y = s * 0.55;
          rFlip.position.set(s * 1.35, -0.15, -1.65);

          bodyGroup.add(eye, pupil, fFlip, rFlip);
        }
        bodyGroup.add(head, sageHalo);
      }

      root.add(bodyGroup);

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

    const ruinsTex = getRuinsTexture();
    const stonePedestalMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: ruinsTex.map,
      bumpMap: ruinsTex.bumpMap,
      bumpScale: 0.28,
      roughness: 0.65,
    });

    if (data.type === "shell_house") {
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0xffb3c6,
        roughness: 0.35,
        metalness: 0.14,
      });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.25, 0.6, 18), stonePedestalMat);
      plinth.position.y = 0.25;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        shellMat
      );
      dome.scale.set(1.1, 1.05, 1.25);
      dome.position.y = 0.45;
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.98, 2.3, 12),
        new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.38 })
      );
      spire.position.set(0, 2.3, -0.7);
      spire.rotation.x = -0.42;
      // 3 Sculpted Spiral Ridges across the shell dome + tiny shell chimney
      for (let r = 0; r < 3; r++) {
        const ridge = new THREE.Mesh(
          new THREE.TorusGeometry(2.28 - r * 0.35, 0.12, 8, 22, Math.PI * 1.1),
          new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.35 })
        );
        ridge.position.set(0, 0.8 + r * 0.62, 0);
        ridge.rotation.x = Math.PI * 0.48;
        ridge.rotation.z = r * 0.4;
        group.add(ridge);
      }
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.9, 8), shellMat);
      chimney.position.set(1.15, 2.25, -0.4);
      const doorFrame = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.14, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.4, roughness: 0.25 })
      );
      doorFrame.position.set(0, 1.25, 2.65);
      const door = new THREE.Mesh(
        new THREE.CircleGeometry(0.75, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffe66d,
          emissive: 0xffb703,
          emissiveIntensity: 1.35,
        })
      );
      door.position.set(0, 1.25, 2.68);
      group.add(plinth, dome, spire, chimney, doorFrame, door);
      this.colliders.push({
        x: data.x,
        y: data.y + 1.6,
        z: data.z,
        rx: 2.9,
        ry: 2.4,
        rz: 3.1,
      });
    } else if (data.type === "bio_lamp") {
      const stemMat = new THREE.MeshStandardMaterial({
        color: 0x1b4965,
        roughness: 0.6,
      });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 4.8, 10), stemMat);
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
      group.add(pole, orb);
      this.colliders.push({
        x: data.x,
        y: data.y + 2.5,
        z: data.z,
        rx: 0.75,
        ry: 2.8,
        rz: 0.75,
      });
    } else if (data.type === "pearl_farm") {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.95, 0.55, 18), stonePedestalMat);
      base.position.y = 0.25;
      group.add(base);
      const clamMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.42 });
      const pearlMat = new THREE.MeshStandardMaterial({
        color: 0xfffdf0,
        emissive: 0xffd60a,
        emissiveIntensity: 1.15,
        roughness: 0.08,
        metalness: 0.3,
      });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const cx = Math.cos(a) * 1.32;
        const cz = Math.sin(a) * 1.32;
        // Hinged scalloped giant clam shell cradling each growing pearl!
        const clamGrp = new THREE.Group();
        clamGrp.position.set(cx, 0.65, cz);
        clamGrp.rotation.y = -a + Math.PI / 2;
        const botValve = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), clamMat);
        botValve.scale.set(1.15, 0.55, 1.0);
        const topValve = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), clamMat);
        topValve.scale.set(1.15, 0.55, 1.0);
        topValve.rotation.x = -0.85;
        topValve.position.set(0, 0.25, -0.35);
        clamGrp.add(botValve, topValve);
        group.add(clamGrp);

        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), pearlMat);
        pearl.position.set(cx, 0.95, cz);
        group.add(pearl);
        animatedParts.push(pearl);
      }
      this.colliders.push({
        x: data.x,
        y: data.y + 0.8,
        z: data.z,
        rx: 2.9,
        ry: 1.3,
        rz: 2.9,
      });
    } else if (data.type === "reef_beacon") {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.45, 9.2, 8), stonePedestalMat);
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
      const filigreeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });
      const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.09, 8, 24), filigreeMat);
      orbit1.position.y = 10.4;
      orbit1.rotation.x = 0.6;
      const orbit2 = orbit1.clone();
      orbit2.rotation.y = Math.PI / 2;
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
      group.add(pillar, crystal, orbit1, orbit2, beam);
      this.colliders.push({
        x: data.x,
        y: data.y + 5.2,
        z: data.z,
        rx: 1.6,
        ry: 5.5,
        rz: 1.6,
      });
    } else if (data.type === "speed_arch") {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.26, 12, 32),
        new THREE.MeshStandardMaterial({
          color: 0xffd60a,
          emissive: 0xff9f1c,
          emissiveIntensity: 1.35,
          transparent: true,
          opacity: 0.92,
        })
      );
      ring.position.y = 4.4;
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.85, 0.14, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
      );
      innerRing.position.y = 4.4;
      animatedParts.push(ring);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 3.0, 8), stonePedestalMat);
        post.position.set(side * 2.9, 1.4, 0);
        const chev = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.75, 4),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        chev.rotation.x = Math.PI / 2;
        chev.position.set(side * 3.4, 4.4, 0);
        group.add(post, chev);
        // Solid stone pillar colliders rotated by data.rotY (so ring center stays 100% passable!)
        const px = data.x + Math.cos(data.rotY) * (side * 2.9);
        const pz = data.z - Math.sin(data.rotY) * (side * 2.9);
        this.colliders.push({
          x: px,
          y: data.y + 2.0,
          z: pz,
          rx: 0.8,
          ry: 2.2,
          rz: 0.8,
        });
      }
      group.add(ring, innerRing);
    } else if (data.type === "mine_drill") {
      // Automated Underwater Ore Drill Rig!
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 3.4), stonePedestalMat);
      base.position.y = 0.45;
      const frame = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.6, 4.5, 6),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 })
      );
      frame.position.y = 2.8;
      const drill = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 2.8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.5,
          metalness: 0.85,
          roughness: 0.2,
        })
      );
      drill.rotation.x = Math.PI;
      drill.position.y = 1.6;
      animatedParts.push(drill);
      group.add(base, frame, drill);
      this.colliders.push({
        x: data.x,
        y: data.y + 2.5,
        z: data.z,
        rx: 2.0,
        ry: 2.8,
        rz: 2.0,
      });
    } else if (data.type === "kelp_garden") {
      // Glowing Seaweed Nursery Garden
      const bed = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.6, 0.7, 10),
        stonePedestalMat
      );
      bed.position.y = 0.35;
      group.add(bed);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.6,
      });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = 0.7 + (i % 3) * 0.75;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.8 + (i % 3) * 0.8, 5), bladeMat);
        blade.position.set(Math.cos(a) * r, 2.2, Math.sin(a) * r);
        group.add(blade);
        animatedParts.push(blade);
      }
    } else if (data.type === "watch_tower") {
      // Reef Lighthouse Watchtower
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.9, 10.5, 8),
        stonePedestalMat
      );
      tower.position.y = 5.2;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.5,
        })
      );
      dome.position.y = 11.2;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 })
      );
      roof.position.y = 12.8;
      animatedParts.push(dome);
      group.add(tower, dome, roof);
      this.colliders.push({
        x: data.x,
        y: data.y + 6.0,
        z: data.z,
        rx: 2.0,
        ry: 6.2,
        rz: 2.0,
      });
    } else if (data.type === "cozy_hotel_pod") {
      // Mini Coral Guest Capsule Hotel
      const pod = new THREE.Mesh(
        new THREE.SphereGeometry(3.2, 14, 12),
        new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xbe185d,
          emissiveIntensity: 0.25,
          roughness: 0.45,
        })
      );
      pod.scale.set(1.1, 0.85, 1.1);
      pod.position.y = 2.6;
      const win = new THREE.Mesh(
        new THREE.CircleGeometry(1.3, 14),
        new THREE.MeshStandardMaterial({
          color: 0xfffbeb,
          emissive: 0xfef08a,
          emissiveIntensity: 1.4,
        })
      );
      win.position.set(0, 2.8, 3.45);
      const pearlSign = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xfacc15,
          emissiveIntensity: 1.1,
        })
      );
      pearlSign.position.y = 5.8;
      animatedParts.push(pearlSign);
      group.add(pod, win, pearlSign);
      this.colliders.push({
        x: data.x,
        y: data.y + 2.8,
        z: data.z,
        rx: 3.6,
        ry: 3.0,
        rz: 3.6,
      });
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
      } else if (st.data.type === "anemone_garden" || st.data.type === "kelp_garden") {
        st.animatedParts.forEach((stem, i) => {
          stem.rotation.x = Math.sin(time * 2.2 + i) * 0.22;
        });
      } else if (st.data.type === "mine_drill") {
        if (st.animatedParts[0]) st.animatedParts[0].rotation.y = time * 4.5;
        st.farmTimer -= dt;
        if (st.farmTimer <= 0) {
          st.farmTimer = 22;
          farmPearlsHarvested += 2;
        }
      } else if (st.data.type === "cozy_hotel_pod") {
        if (st.animatedParts[0]) st.animatedParts[0].rotation.y = time * 1.4;
        st.farmTimer -= dt;
        if (st.farmTimer <= 0) {
          st.farmTimer = 24;
          farmPearlsHarvested += 2;
        }
      } else if (st.data.type === "watch_tower") {
        if (st.animatedParts[0]) {
          st.animatedParts[0].scale.setScalar(0.95 + Math.sin(time * 3.5) * 0.08);
        }
      }
    }

    return { nearbyNpc, customArchBoost, farmPearlsHarvested };
  }
}
