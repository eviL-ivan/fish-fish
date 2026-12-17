import * as THREE from "three";
import { CompanionId } from "./types";

export interface CompanionUpdateResult {
  bonusPearls: number;
  autoFireShot: boolean;
  toast: string | null;
}

/**
 * 4 Sculpted, Expressive 3D Companion Pets following the player everywhere!
 * - Боевой Гусёк «Гоша» (+3 ж. every 20s)
 * - Мини-Черепашка «Торти» (+15% damage reduction)
 * - Медузка «Искра» (abyssal bio-glow + +12m pearl magnet)
 * - Дракончик «Леви» (auto-fires combat bolts during battles!)
 */
export class CompanionsManager {
  public activeCompanion: CompanionId = "none";
  private root = new THREE.Group();
  private models = new Map<Exclude<CompanionId, "none">, THREE.Group>();
  private animatedParts = new Map<Exclude<CompanionId, "none">, THREE.Object3D[]>();
  private pos = new THREE.Vector3();
  private gooseTimer = 18;
  private dragonShotTimer = 1.6;

  constructor(scene: THREE.Scene) {
    this.buildPetGoose();
    this.buildPetTurtle();
    this.buildPetJelly();
    this.buildPetDragon();

    this.models.forEach((m) => {
      m.visible = false;
      this.root.add(m);
    });
    this.root.visible = false;
    scene.add(this.root);
  }

  private addExpressiveEyes(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius = 0.068,
    irisHex = 0x0b1120
  ): void {
    const eyeMat = new THREE.MeshStandardMaterial({
      color: irisHex,
      roughness: 0.08,
      metalness: 0.2,
    });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), eyeMat);
      eye.position.set(s * x, y, z);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 6, 6), glintMat);
      glint.position.set(s * (x + radius * 0.25), y + radius * 0.35, z + radius * 0.72);
      parent.add(eye, glint);
    }
  }

  private buildPetGoose(): void {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
    const wingFeather = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32 });
    const helmet = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.82,
      roughness: 0.18,
    });

    // Plump teardrop goose torso + upturned tail tuft
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), white);
    body.scale.set(0.86, 0.74, 1.38);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 8), white);
    tail.rotation.x = -Math.PI * 0.38;
    tail.position.set(0, 0.26, -0.88);

    // Graceful S-curved neck using CatmullRomCurve3
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0.48),
      new THREE.Vector3(0, 0.58, 0.64),
      new THREE.Vector3(0, 1.02, 0.72),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.145, 8, false), white);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), white);
    head.scale.set(0.95, 0.92, 1.12);
    head.position.set(0, 1.08, 0.74);

    // Rounded goose bill (upper + lower) & golden aviator crown
    const bill = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), orange);
    bill.scale.set(0.9, 0.52, 1.85);
    bill.position.set(0, 1.02, 1.06);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.14, 10), helmet);
    crown.position.set(0, 1.34, 0.72);
    this.addExpressiveEyes(g, 0.21, 1.13, 0.88, 0.058);

    // Sculpted curved feathered wings (pivoted at shoulders!)
    const makeWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.42, 0.15, 0.05);
      const primary = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), white);
      primary.scale.set(1.55, 0.18, 0.82);
      primary.position.set(side * 0.48, 0, -0.06);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), wingFeather);
      tip.scale.set(1.25, 0.14, 0.62);
      tip.position.set(side * 0.92, -0.02, -0.18);
      pivot.add(primary, tip);
      return pivot;
    };
    const lw = makeWing(-1);
    const rw = makeWing(1);

    // Cute tucked webbed feet
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), orange);
      foot.scale.set(1.1, 0.25, 1.45);
      foot.position.set(s * 0.24, -0.46, -0.12);
      g.add(foot);
    }

    g.add(body, tail, neck, head, bill, crown, lw, rw);
    this.models.set("pet_goose", g);
    this.animatedParts.set("pet_goose", [lw, rw]);
  }

  private buildPetTurtle(): void {
    const g = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      emissive: 0x065f46,
      emissiveIntensity: 0.35,
      roughness: 0.34,
    });
    const scuteMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.38 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.45 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });

    // Sculpted domed carapace + hexagonal scute pattern + cream plastron
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      shellMat
    );
    shell.scale.set(1.0, 0.62, 1.24);
    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.16, 16), bellyMat);
    belly.scale.set(1.0, 1.0, 1.22);
    belly.position.y = -0.04;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.075, 8, 20), bellyMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.0, 1.22, 1.0);

    for (const sz of [-0.36, 0, 0.36]) {
      const scute = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 6), scuteMat);
      scute.position.set(0, 0.44 - Math.abs(sz) * 0.16, sz);
      g.add(scute);
    }

    // Cute rounded head + big expressive eyes + tiny tail
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), skinMat);
    head.scale.set(0.92, 0.88, 1.18);
    head.position.set(0, 0.08, 1.02);
    this.addExpressiveEyes(g, 0.2, 0.15, 1.22, 0.062);

    const tinyTail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), skinMat);
    tinyTail.rotation.x = -Math.PI / 2;
    tinyTail.position.set(0, -0.02, -1.04);

    // Smooth curved paddle flippers (pivoted at shoulders — zero boxy paddles!)
    const makeFlipper = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.56, -0.02, 0.42);
      const blade = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), skinMat);
      blade.scale.set(1.85, 0.22, 0.68);
      blade.position.set(side * 0.42, 0, -0.08);
      blade.rotation.y = -side * 0.25;
      pivot.add(blade);
      return pivot;
    };
    const lf = makeFlipper(-1);
    const rf = makeFlipper(1);

    for (const s of [-1, 1]) {
      const rear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), skinMat);
      rear.scale.set(1.25, 0.2, 0.65);
      rear.position.set(s * 0.48, -0.06, -0.78);
      rear.rotation.y = s * 0.5;
      g.add(rear);
    }

    g.add(shell, belly, rim, head, tinyTail, lf, rf);
    this.models.set("pet_turtle", g);
    this.animatedParts.set("pet_turtle", [lf, rf]);
  }

  private buildPetJelly(): void {
    const g = new THREE.Group();
    const bellMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xe879f9,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });

    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      bellMat
    );
    const frill = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.08, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.7 })
    );
    frill.rotation.x = Math.PI / 2;
    frill.position.y = -0.08;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), coreMat);
    core.position.y = 0.22;
    g.add(bell, frill, core);
    this.addExpressiveEyes(g, 0.22, 0.22, 0.56, 0.068, 0x020617);

    // 8 Graceful Wavy Ribbon Tentacles using TubeGeometry (zero rigid sticks!)
    const tents: THREE.Object3D[] = [bell];
    const tMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? 0.42 : 0.22;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 0.14, -0.42, Math.sin(a) * 0.14),
        new THREE.Vector3(-Math.cos(a) * 0.12, -0.85, -Math.sin(a) * 0.12),
        new THREE.Vector3(Math.cos(a) * 0.08, -1.25, Math.sin(a) * 0.08),
      ]);
      const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 6, false), tMat);
      t.position.set(Math.cos(a) * rad, -0.08, Math.sin(a) * rad);
      g.add(t);
      tents.push(t);
    }
    this.models.set("pet_jelly", g);
    this.animatedParts.set("pet_jelly", tents);
  }

  private buildPetDragon(): void {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      emissive: 0x6b21a8,
      emissiveIntensity: 0.55,
      roughness: 0.24,
      metalness: 0.35,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    });
    const wingMembraneMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      roughness: 0.25,
    });

    // Streamlined Sea-Dragon torso + golden belly + arched neck + sculpted snout
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), bodyMat);
    body.scale.set(0.82, 0.74, 1.65);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bellyMat);
    belly.scale.set(0.74, 0.5, 1.45);
    belly.position.set(0, -0.18, 0.05);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), bodyMat);
    head.scale.set(0.95, 0.85, 1.25);
    head.position.set(0, 0.28, 0.92);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bodyMat);
    snout.scale.set(0.95, 0.68, 1.38);
    snout.position.set(0, 0.2, 1.28);
    this.addExpressiveEyes(g, 0.24, 0.35, 1.12, 0.068, 0xfef08a);

    // Swept-back golden dragon horns + dorsal crest spikes
    for (const s of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.16, 0.52, 0.84),
        new THREE.Vector3(s * 0.28, 0.74, 0.62),
        new THREE.Vector3(s * 0.34, 0.84, 0.36),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.048, 6, false), goldMat);
      g.add(horn);
    }
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), goldMat);
      fin.position.set(0, 0.44 - i * 0.04, 0.45 - i * 0.36);
      fin.rotation.x = -0.35;
      g.add(fin);
    }

    // Sinuous Dragon Tail with Spade Fin!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.78);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.08, -0.58),
      new THREE.Vector3(0, 0.06, -1.18),
    ]);
    const tailTube = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.14, 8, false), bodyMat);
    const tailSpade = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
    tailSpade.scale.set(1.4, 0.22, 1.35);
    tailSpade.position.set(0, 0.06, -1.25);
    tailPivot.add(tailTube, tailSpade);

    // Real Sculpted Swept Dragon Membrane Wings (ShapeGeometry + Bone Spar — NO weird cones!)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.85, 0.42);
    wingShape.lineTo(1.38, 0.18);
    wingShape.quadraticCurveTo(1.05, -0.18, 0.82, -0.32);
    wingShape.quadraticCurveTo(0.45, -0.16, 0.25, -0.42);
    wingShape.quadraticCurveTo(0.1, -0.2, 0, -0.22);
    wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape);
    wingGeo.rotateX(Math.PI / 2);

    const makeDragonWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.34, 0.24, 0.18);
      const mem = new THREE.Mesh(wingGeo, wingMembraneMat);
      if (side < 0) mem.scale.x = -1;
      const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 1.05, 6), goldMat);
      spar.rotation.z = side * -Math.PI * 0.42;
      spar.rotation.y = side * 0.28;
      spar.position.set(side * 0.48, 0.14, 0.18);
      pivot.add(mem, spar);
      return pivot;
    };
    const lw = makeDragonWing(-1);
    const rw = makeDragonWing(1);

    g.add(body, belly, head, snout, tailPivot, lw, rw);
    this.models.set("pet_dragon", g);
    this.animatedParts.set("pet_dragon", [lw, rw, tailPivot]);
  }

  public setCompanion(id: CompanionId): void {
    this.activeCompanion = id;
    this.root.visible = id !== "none";
    this.models.forEach((m, key) => {
      m.visible = key === id;
    });
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    fishScale: number,
    inCombat: boolean,
    started: boolean
  ): CompanionUpdateResult {
    const res: CompanionUpdateResult = {
      bonusPearls: 0,
      autoFireShot: false,
      toast: null,
    };
    if (this.activeCompanion === "none" || !started) {
      this.root.visible = false;
      return res;
    }

    this.root.visible = true;
    const offsetDist = 2.6 + fishScale * 0.7;
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const target = new THREE.Vector3(
      playerPos.x + rightX * offsetDist,
      playerPos.y + 1.15 + Math.sin(time * 2.6) * 0.42,
      playerPos.z + rightZ * offsetDist
    );

    if (this.pos.lengthSq() < 0.01) this.pos.copy(target);
    this.pos.lerp(target, Math.min(1, dt * 5.2));
    this.root.position.copy(this.pos);
    this.root.rotation.y = playerYaw;

    // Animate pet limbs cleanly
    const parts = this.animatedParts.get(this.activeCompanion);
    if (parts) {
      if (this.activeCompanion === "pet_goose" || this.activeCompanion === "pet_turtle") {
        const flap = Math.sin(time * 7.5) * 0.48;
        parts[0].rotation.z = flap;
        parts[1].rotation.z = -flap;
      } else if (this.activeCompanion === "pet_jelly") {
        const pulse = 1 + Math.sin(time * 4.2) * 0.12;
        parts[0].scale.set(pulse, 1 / pulse, pulse);
        for (let i = 1; i < parts.length; i++) {
          parts[i].rotation.x = Math.sin(time * 3.5 + i) * 0.22;
        }
      } else if (this.activeCompanion === "pet_dragon") {
        const wing = Math.sin(time * 8.5) * 0.48;
        parts[0].rotation.z = wing;
        parts[1].rotation.z = -wing;
        parts[2].rotation.y = Math.sin(time * 6.5) * 0.35;
      }
    }

    // Companion Active Perks!
    if (this.activeCompanion === "pet_goose") {
      this.gooseTimer -= dt;
      if (this.gooseTimer <= 0) {
        this.gooseTimer = 20;
        res.bonusPearls = 3;
        res.toast = "ГА-ГА! Боевой Гусёк «Гоша» принёс тебе +3 ж.!";
      }
    } else if (this.activeCompanion === "pet_dragon" && inCombat) {
      this.dragonShotTimer -= dt;
      if (this.dragonShotTimer <= 0) {
        this.dragonShotTimer = 1.75;
        res.autoFireShot = true;
      }
    }

    return res;
  }
}
