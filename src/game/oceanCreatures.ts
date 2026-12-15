import * as THREE from "three";
import { getTerrainHeight, WATER_SURFACE_Y } from "./worldBuilder";

interface SeaTurtleEntity {
  group: THREE.Group;
  leftFlipper: THREE.Group;
  rightFlipper: THREE.Group;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface SeahorseEntity {
  group: THREE.Group;
  dorsalFin: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
}

interface DolphinEntity {
  group: THREE.Group;
  tail: THREE.Mesh;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  angle: number;
  phase: number;
}

interface OctopusEntity {
  group: THREE.Group;
  tentacles: THREE.Mesh[];
  center: THREE.Vector3;
  radius: number;
  speed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface HermitCrabEntity {
  id: string;
  name: string;
  shellColor: string;
  group: THREE.Group;
  shellGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  leftClaw: THREE.Mesh;
  rightClaw: THREE.Mesh;
  legs: THREE.Mesh[];
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  stolen: boolean;
  panicTimer: number;
  regrowTimer: number;
  phase: number;
}

/** Builds a detailed multi-whorl sculpted 3D spiral snail/conch shell! */
export function createSpiralShellMesh(colorHex: string): THREE.Group {
  const grp = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex).multiplyScalar(0.28),
    roughness: 0.28,
    metalness: 0.18,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.22,
    metalness: 0.12,
  });

  // 4 stacked tapering whorls forming an unmistakable spiral hermit-crab shell!
  const whorls = [
    { r: 0.92, z: 0.0, y: 0.0, mat: baseMat },
    { r: 0.72, z: -0.58, y: 0.22, mat: stripeMat },
    { r: 0.5, z: -1.04, y: 0.42, mat: baseMat },
    { r: 0.3, z: -1.36, y: 0.56, mat: stripeMat },
  ];
  for (const w of whorls) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(w.r, 14, 10), w.mat);
    m.scale.set(1.0, 0.88, 1.05);
    m.position.set(0, w.y, w.z);
    grp.add(m);
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), baseMat);
  tip.position.set(0, 0.72, -1.65);
  tip.rotation.x = -Math.PI * 0.42;
  grp.add(tip);

  // Sculpted flared shell lip rim at the front opening
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.12, 8, 16),
    stripeMat
  );
  rim.position.set(0, -0.05, 0.62);
  grp.add(rim);

  return grp;
}

export class OceanCreaturesManager {
  private turtles: SeaTurtleEntity[] = [];
  private seahorses: SeahorseEntity[] = [];
  private dolphins: DolphinEntity[] = [];
  private octopuses: OctopusEntity[] = [];
  private hermitCrabs: HermitCrabEntity[] = [];

  public nearHermitCrab: HermitCrabEntity | null = null;
  public shellsStolenCount = 0;
  public wearingShellColor: string | null = null;
  private attachedPlayerShell: THREE.Group | null = null;

  constructor(scene: THREE.Scene) {
    this.buildSeaTurtles(scene);
    this.buildSeahorses(scene);
    this.buildDolphins(scene);
    this.buildOctopuses(scene);
    this.buildHermitCrabs(scene);
  }

  private buildSeaTurtles(scene: THREE.Scene): void {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x1b4332,
      emissive: 0x081c15,
      emissiveIntensity: 0.25,
      roughness: 0.48,
    });
    const scuteMat = new THREE.MeshStandardMaterial({
      color: 0x40916c,
      roughness: 0.42,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x52b788,
      roughness: 0.52,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xe9d8a6,
      roughness: 0.65,
    });

    const orbits = [
      { cx: -75, cz: 52, r: 34, y: 18, speed: 0.14, scale: 1.45 },
      { cx: 18, cz: 95, r: 30, y: 20, speed: -0.15, scale: 1.35 },
      { cx: -250, cz: 210, r: 45, y: 17, speed: 0.12, scale: 1.65 },
      { cx: 150, cz: -30, r: 42, y: 22, speed: -0.13, scale: 1.5 },
      { cx: 315, cz: -175, r: 40, y: 19, speed: 0.14, scale: 1.4 },
      { cx: -35, cz: -180, r: 48, y: 24, speed: 0.11, scale: 1.55 },
    ];

    orbits.forEach((o, idx) => {
      const group = new THREE.Group();
      group.scale.setScalar(o.scale);

      // Sculpted Domed Turtle Carapace + Hexagonal Scute Ridges + Cream Plastron
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        shellMat
      );
      shell.scale.set(1.0, 0.55, 1.28);
      const belly = new THREE.Mesh(
        new THREE.CylinderGeometry(1.38, 1.1, 0.24, 16),
        bellyMat
      );
      belly.scale.set(1.0, 1.0, 1.24);
      belly.position.y = -0.05;
      group.add(shell, belly);

      for (let s = -1; s <= 1; s++) {
        const scute = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.52, 0.12, 6),
          scuteMat
        );
        scute.position.set(0, 0.72 - Math.abs(s) * 0.12, s * 0.72);
        group.add(scute);
      }

      // Expressive Turtle Head & Eyes
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 12, 10),
        skinMat
      );
      head.scale.set(0.85, 0.82, 1.22);
      head.position.set(0, 0.08, 2.05);
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
        eye.position.set(side * 0.32, 0.22, 2.32);
        group.add(eye);
      }
      group.add(head);

      // Animated Sweeping Front Flippers + Back Paddle Flippers
      const flipGeo = new THREE.SphereGeometry(0.65, 10, 8);
      flipGeo.scale(2.4, 0.16, 0.75);
      flipGeo.translate(1.2, 0, 0);

      const leftFlipper = new THREE.Group();
      leftFlipper.position.set(1.05, -0.02, 0.85);
      leftFlipper.add(new THREE.Mesh(flipGeo, skinMat));
      group.add(leftFlipper);

      const rightFlipper = new THREE.Group();
      rightFlipper.position.set(-1.05, -0.02, 0.85);
      const rfMesh = new THREE.Mesh(flipGeo, skinMat);
      rfMesh.scale.x = -1;
      rightFlipper.add(rfMesh);
      group.add(rightFlipper);

      for (const side of [-1, 1]) {
        const backFlip = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.12, 0.42),
          skinMat
        );
        backFlip.position.set(side * 0.75, -0.06, -1.68);
        backFlip.rotation.y = side * 0.55;
        group.add(backFlip);
      }

      scene.add(group);
      this.turtles.push({
        group,
        leftFlipper,
        rightFlipper,
        center: new THREE.Vector3(o.cx, 0, o.cz),
        radius: o.r,
        speed: o.speed,
        angle: idx * 1.15,
        baseY: o.y,
        phase: idx * 1.7,
      });
    });
  }

  private buildSeahorses(scene: THREE.Scene): void {
    // 14 Adorable Bobbing Sculpted 3D Seahorses (Морские Коньки!)
    const palette = [0xfbbf24, 0xf472b6, 0x34d399, 0x38bdf8, 0xfb923c];
    const spots: [number, number][] = [
      [-94, 48],
      [-82, 66],
      [-58, 56],
      [-32, 74],
      [-10, 86],
      [14, 104],
      [26, 124],
      [44, 108],
      [-268, 224],
      [-292, 238],
      [-255, 252],
      [158, -32],
      [338, -192],
      [268, 274],
    ];

    spots.forEach(([sx, sz], idx) => {
      const col = palette[idx % palette.length];
      const bodyMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.35,
        roughness: 0.32,
      });
      const finMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: col,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });

      const grp = new THREE.Group();
      const gy = getTerrainHeight(sx, sz);
      const basePos = new THREE.Vector3(sx, gy + 3.6 + (idx % 3) * 1.3, sz);
      grp.position.copy(basePos);
      grp.scale.setScalar(0.95 + (idx % 3) * 0.18);

      // Iconic S-Curved Upright Seahorse Torso & Curled Prehensile Tail!
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.35, 0.25), // Head crown
        new THREE.Vector3(0, 0.85, 0.02), // Arched neck
        new THREE.Vector3(0, 0.15, 0.35), // Plump seahorse belly
        new THREE.Vector3(0, -0.75, -0.05), // Lower tail
        new THREE.Vector3(0, -1.25, 0.35), // Curled tail tip
        new THREE.Vector3(0, -0.95, 0.55), // Inner spiral curl!
      ]);
      const bodyMesh = new THREE.Mesh(
        new THREE.TubeGeometry(sCurve, 22, 0.26, 9, false),
        bodyMat
      );
      grp.add(bodyMesh);

      // Plump Rounded Chest Belly Bulge
      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        bodyMat
      );
      belly.scale.set(0.8, 1.25, 0.92);
      belly.position.set(0, 0.12, 0.3);
      grp.add(belly);

      // Cute Seahorse Head, Coronet Crown & Slender Trumpet Snout!
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        bodyMat
      );
      head.position.set(0, 1.35, 0.26);
      const snout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.11, 0.65, 8),
        bodyMat
      );
      snout.rotation.x = Math.PI / 2 + 0.18;
      snout.position.set(0, 1.25, 0.72);
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.32, 5),
        bodyMat
      );
      crown.position.set(0, 1.72, 0.22);
      crown.rotation.x = -0.3;
      grp.add(head, snout, crown);

      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
        eye.position.set(side * 0.25, 1.4, 0.38);
        grp.add(eye);
      }

      // Fluttering Tiny Translucent Dorsal Fin on its back!
      const dorsalFin = new THREE.Mesh(
        new THREE.CircleGeometry(0.38, 10, -Math.PI * 0.5, Math.PI),
        finMat
      );
      dorsalFin.rotation.y = Math.PI / 2;
      dorsalFin.position.set(0, 0.18, -0.18);
      grp.add(dorsalFin);

      scene.add(grp);
      this.seahorses.push({
        group: grp,
        dorsalFin,
        basePos,
        phase: idx * 1.45,
      });
    });
  }

  private buildDolphins(scene: THREE.Scene): void {
    // 4 Playful Leaping Ocean Dolphins (Дельфины!) near the sunlit surface!
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x6495b5,
      roughness: 0.18,
      metalness: 0.25,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xe6f2f8,
      roughness: 0.25,
    });

    const orbits = [
      { cx: -60, cz: 15, r: 58, speed: 0.28 },
      { cx: 95, cz: 70, r: 62, speed: -0.25 },
      { cx: -140, cz: 150, r: 66, speed: 0.24 },
      { cx: 180, cz: -100, r: 70, speed: -0.26 },
    ];

    orbits.forEach((o, idx) => {
      const grp = new THREE.Group();
      grp.scale.setScalar(1.35);

      const torso = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 18, 12),
        bodyMat
      );
      torso.scale.set(0.85, 0.82, 3.1);
      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 14, 10),
        bellyMat
      );
      belly.scale.set(0.82, 0.55, 2.6);
      belly.position.set(0, -0.26, 0.2);

      // Cute dolphin rostrum beak
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.1, 10),
        bodyMat
      );
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.06, 2.55);

      // Curved dorsal fin
      const dorsal = new THREE.Mesh(
        new THREE.ConeGeometry(0.35, 1.15, 6),
        bodyMat
      );
      dorsal.scale.set(0.28, 1, 1.1);
      dorsal.position.set(0, 0.82, -0.15);
      dorsal.rotation.x = -0.45;

      // Horizontal fluke tail
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.12, 0.72),
        bodyMat
      );
      tail.position.set(0, 0, -2.4);

      for (const side of [-1, 1]) {
        const flip = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.12, 0.45),
          bodyMat
        );
        flip.position.set(side * 0.75, -0.25, 0.75);
        flip.rotation.set(0, side * -0.45, side * -0.32);
        grp.add(flip);
      }

      grp.add(torso, belly, beak, dorsal, tail);
      scene.add(grp);

      this.dolphins.push({
        group: grp,
        tail,
        center: new THREE.Vector3(o.cx, 0, o.cz),
        radius: o.r,
        speed: o.speed,
        angle: idx * 1.6,
        phase: idx * 2.1,
      });
    });
  }

  private buildOctopuses(scene: THREE.Scene): void {
    // 4 Graceful Gliding Reef Octopuses (Осьминоги!)
    const colors = [0xd946ef, 0xf97316, 0x38bdf8, 0xf43f5e];
    const orbits = [
      { cx: -48, cz: 102, r: 22, y: 10, speed: 0.16 },
      { cx: 68, cz: 82, r: 26, y: 12, speed: -0.15 },
      { cx: -210, cz: 170, r: 30, y: 14, speed: 0.14 },
      { cx: 215, cz: -75, r: 28, y: 15, speed: -0.17 },
    ];

    orbits.forEach((o, idx) => {
      const col = colors[idx % colors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.28,
        roughness: 0.34,
      });
      const grp = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), mat);
      head.scale.set(0.95, 1.32, 0.95);
      head.position.y = 0.8;
      grp.add(head);

      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a });
      const pupMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      for (const side of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeMat);
        e.position.set(side * 0.55, 0.35, 0.72);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), pupMat);
        p.position.set(side * 0.62, 0.35, 0.9);
        grp.add(e, p);
      }

      const tentacles: THREE.Mesh[] = [];
      const tGeo = new THREE.CylinderGeometry(0.15, 0.04, 2.8, 7);
      tGeo.translate(0, -1.4, 0);
      for (let t = 0; t < 8; t++) {
        const a = (t / 8) * Math.PI * 2;
        const tent = new THREE.Mesh(tGeo, mat);
        tent.position.set(Math.cos(a) * 0.6, 0.1, Math.sin(a) * 0.6);
        grp.add(tent);
        tentacles.push(tent);
      }

      scene.add(grp);
      this.octopuses.push({
        group: grp,
        tentacles,
        center: new THREE.Vector3(o.cx, 0, o.cz),
        radius: o.r,
        speed: o.speed,
        angle: idx * 1.4,
        baseY: o.y,
        phase: idx * 1.9,
      });
    });
  }

  private buildHermitCrabs(scene: THREE.Scene): void {
    // 8 Interactive Sculpted Hermit Crabs with Stealable Colorful Spiral Shells!
    const specs = [
      { id: "hc-1", name: "Краб-Отшельник Борис", x: -78, z: 56, col: "#f97316" },
      { id: "hc-2", name: "Краб-Модник Жорик", x: -46, z: 74, col: "#ec4899" },
      { id: "hc-3", name: "Золотой Отшельник Клешня", x: -8, z: 96, col: "#eab308" },
      { id: "hc-4", name: "Краб-Засоня Тимоха", x: 16, z: 100, col: "#06b6d4" },
      { id: "hc-5", name: "Фиолетовый Отшельник", x: 48, z: 126, col: "#a855f7" },
      { id: "hc-6", name: "Изумрудный Отшельник", x: -116, z: 62, col: "#10b981" },
      { id: "hc-7", name: "Пиратский Отшельник", x: 142, z: -26, col: "#ef4444" },
      { id: "hc-8", name: "Лесной Отшельник", x: -262, z: 222, col: "#38bdf8" },
    ];

    specs.forEach((s, idx) => {
      const gy = getTerrainHeight(s.x, s.z);
      const group = new THREE.Group();
      const homePos = new THREE.Vector3(s.x, gy + 0.7, s.z);
      group.position.copy(homePos);
      group.scale.setScalar(1.35);

      const crabMat = new THREE.MeshStandardMaterial({
        color: 0xe76f51,
        emissive: 0x5c1a0f,
        emissiveIntensity: 0.2,
        roughness: 0.4,
      });

      const bodyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 12, 10),
        crabMat
      );
      bodyMesh.scale.set(1.05, 0.65, 1.15);
      group.add(bodyMesh);

      // Cute stalked crab eyes!
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
      const pupMat = new THREE.MeshStandardMaterial({ color: 0x090d16 });
      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6),
          crabMat
        );
        stalk.position.set(side * 0.25, 0.45, 0.56);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), eyeMat);
        eye.position.set(side * 0.25, 0.68, 0.6);
        const pup = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), pupMat);
        pup.position.set(side * 0.25, 0.7, 0.71);
        group.add(stalk, eye, pup);
      }

      // Expressive Front Claws!
      const clawGeo = new THREE.SphereGeometry(0.32, 10, 8);
      clawGeo.scale(0.85, 0.7, 1.45);
      const leftClaw = new THREE.Mesh(clawGeo, crabMat);
      leftClaw.position.set(0.68, 0.08, 0.85);
      const rightClaw = new THREE.Mesh(clawGeo, crabMat);
      rightClaw.position.set(-0.68, 0.08, 0.85);
      group.add(leftClaw, rightClaw);

      const legs: THREE.Mesh[] = [];
      const legGeo = new THREE.CylinderGeometry(0.05, 0.035, 0.85, 5);
      for (const side of [-1, 1]) {
        for (let l = 0; l < 3; l++) {
          const leg = new THREE.Mesh(legGeo, crabMat);
          leg.position.set(side * 0.72, -0.15, 0.3 - l * 0.34);
          leg.rotation.z = side * 0.95;
          group.add(leg);
          legs.push(leg);
        }
      }

      // STEALABLE COLORFUL 3D SPIRAL SHELL sitting right on his back!
      const shellGroup = createSpiralShellMesh(s.col);
      shellGroup.position.set(0, 0.48, -0.45);
      shellGroup.rotation.x = 0.22;
      group.add(shellGroup);

      scene.add(group);
      this.hermitCrabs.push({
        id: s.id,
        name: s.name,
        shellColor: s.col,
        group,
        shellGroup,
        bodyMesh,
        leftClaw,
        rightClaw,
        legs,
        homePos,
        pos: homePos.clone(),
        vel: new THREE.Vector3(),
        stolen: false,
        panicTimer: 0,
        regrowTimer: 0,
        phase: idx * 1.35,
      });
    });
  }

  /** Attaches (or swaps) the stolen 3D spiral shell right onto the player's fish back! */
  public attachShellToPlayer(playerRoot: THREE.Group, colorHex: string): void {
    if (this.attachedPlayerShell && this.attachedPlayerShell.parent) {
      this.attachedPlayerShell.parent.remove(this.attachedPlayerShell);
    }
    const shell = createSpiralShellMesh(colorHex);
    shell.scale.setScalar(0.55);
    shell.position.set(0, 0.62, -0.1);
    shell.rotation.set(0.18, 0, 0);
    playerRoot.add(shell);
    this.attachedPlayerShell = shell;
    this.wearingShellColor = colorHex;
  }

  public reattachShellIfWearing(playerRoot: THREE.Group): void {
    if (this.wearingShellColor) {
      this.attachShellToPlayer(playerRoot, this.wearingShellColor);
    }
  }

  public stealNearbyShell(
    playerRoot: THREE.Group,
    playerPos: THREE.Vector3
  ): { crabName: string; shellColor: string } | null {
    const crab = this.nearHermitCrab;
    if (!crab || crab.stolen) return null;

    crab.stolen = true;
    crab.shellGroup.visible = false;
    crab.panicTimer = 8.0;
    crab.regrowTimer = 48.0;

    // Embarrassed naked pink-red blush on the crab!
    const mat = crab.bodyMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0xff758f);
    mat.emissive.setHex(0xe11d48);
    mat.emissiveIntensity = 0.55;

    // Push crab scuttling away in hilarious panic!
    const away = crab.pos.clone().sub(playerPos).setY(0).normalize();
    crab.vel.copy(away.multiplyScalar(11));

    this.shellsStolenCount += 1;
    this.attachShellToPlayer(playerRoot, crab.shellColor);
    this.nearHermitCrab = null;

    return { crabName: crab.name, shellColor: crab.shellColor };
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    inInteriorOrDungeon: boolean
  ): void {
    if (inInteriorOrDungeon) {
      this.nearHermitCrab = null;
      return;
    }

    // 1. Animate 6 Sea Turtles
    for (const t of this.turtles) {
      t.angle += dt * t.speed;
      const x = t.center.x + Math.cos(t.angle) * t.radius;
      const z = t.center.z + Math.sin(t.angle) * t.radius;
      const y =
        Math.max(getTerrainHeight(x, z) + 5, t.baseY) +
        Math.sin(time * 0.9 + t.phase) * 1.8;
      t.group.position.set(x, y, z);
      const dir = Math.sign(t.speed);
      t.group.rotation.y = Math.atan2(
        -Math.sin(t.angle) * dir,
        Math.cos(t.angle) * dir
      );
      const flap = Math.sin(time * 2.4 + t.phase) * 0.52;
      t.leftFlipper.rotation.z = flap;
      t.rightFlipper.rotation.z = -flap;
    }

    // 2. Animate 14 Bobbing Seahorses
    for (const sh of this.seahorses) {
      sh.group.position.y =
        sh.basePos.y + Math.sin(time * 1.9 + sh.phase) * 0.65;
      sh.group.rotation.y = Math.sin(time * 0.7 + sh.phase) * 0.85;
      sh.dorsalFin.rotation.y =
        Math.PI / 2 + Math.sin(time * 18 + sh.phase) * 0.42;
    }

    // 3. Animate 4 Playful Leaping Dolphins!
    for (const d of this.dolphins) {
      d.angle += dt * d.speed;
      const x = d.center.x + Math.cos(d.angle) * d.radius;
      const z = d.center.z + Math.sin(d.angle) * d.radius;
      const leapWave = Math.sin(time * 1.45 + d.phase);
      const y = WATER_SURFACE_Y - 3.5 + leapWave * 7.8;
      d.group.position.set(x, y, z);
      const dir = Math.sign(d.speed);
      d.group.rotation.y = Math.atan2(
        -Math.sin(d.angle) * dir,
        Math.cos(d.angle) * dir
      );
      d.group.rotation.x = -Math.cos(time * 1.45 + d.phase) * 0.48;
      d.tail.rotation.x = Math.sin(time * 9 + d.phase) * 0.45;
    }

    // 4. Animate 4 Gliding Octopuses
    for (const o of this.octopuses) {
      o.angle += dt * o.speed;
      const x = o.center.x + Math.cos(o.angle) * o.radius;
      const z = o.center.z + Math.sin(o.angle) * o.radius;
      const y =
        Math.max(getTerrainHeight(x, z) + 4.5, o.baseY) +
        Math.sin(time * 1.2 + o.phase) * 2.2;
      o.group.position.set(x, y, z);
      o.group.rotation.y = o.angle;
      o.tentacles.forEach((tent, idx) => {
        tent.rotation.x = Math.sin(time * 3.0 + o.phase + idx) * 0.42;
        tent.rotation.z = Math.cos(time * 2.6 + o.phase + idx) * 0.32;
      });
    }

    // 5. Animate 8 Interactive Hermit Crabs (scuttling, frantic naked panic & shell proximity!)
    let bestCrab: HermitCrabEntity | null = null;
    let bestDist = 8.5;

    for (const c of this.hermitCrabs) {
      if (c.stolen) {
        c.regrowTimer -= dt;
        if (c.regrowTimer <= 0) {
          c.stolen = false;
          c.shellGroup.visible = true;
          const mat = c.bodyMesh.material as THREE.MeshStandardMaterial;
          mat.color.setHex(0xe76f51);
          mat.emissive.setHex(0x5c1a0f);
          mat.emissiveIntensity = 0.2;
        }
      }

      if (c.panicTimer > 0) {
        c.panicTimer -= dt;
        c.pos.addScaledVector(c.vel, dt);
        c.vel.multiplyScalar(0.95);
        c.pos.y = getTerrainHeight(c.pos.x, c.pos.z) + 0.7;
        // Frantic waving claws & fast scuttling legs!
        c.leftClaw.rotation.x = -0.8 + Math.sin(time * 18 + c.phase) * 0.55;
        c.rightClaw.rotation.x = -0.8 - Math.sin(time * 18 + c.phase) * 0.55;
        c.legs.forEach((leg, i) => {
          leg.rotation.x = Math.sin(time * 22 + i) * 0.45;
        });
      } else {
        // Gentle strolling around home spot
        const targetX = c.homePos.x + Math.cos(time * 0.5 + c.phase) * 3.2;
        const targetZ = c.homePos.z + Math.sin(time * 0.45 + c.phase) * 3.2;
        c.pos.x = THREE.MathUtils.lerp(c.pos.x, targetX, dt * 1.4);
        c.pos.z = THREE.MathUtils.lerp(c.pos.z, targetZ, dt * 1.4);
        c.pos.y = getTerrainHeight(c.pos.x, c.pos.z) + 0.7;
        c.leftClaw.rotation.x = Math.sin(time * 2.5 + c.phase) * 0.15;
        c.rightClaw.rotation.x = -Math.sin(time * 2.5 + c.phase) * 0.15;
        c.legs.forEach((leg, i) => {
          leg.rotation.x = Math.sin(time * 5 + i + c.phase) * 0.18;
        });
      }

      c.group.position.copy(c.pos);
      if (!c.stolen) {
        const d = c.pos.distanceTo(playerPos);
        if (d < bestDist) {
          bestDist = d;
          bestCrab = c;
        }
      }
    }

    this.nearHermitCrab = bestCrab;
  }
}
