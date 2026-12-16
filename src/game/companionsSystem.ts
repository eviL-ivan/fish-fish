import * as THREE from "three";
import { CompanionId } from "./types";

export interface CompanionUpdateResult {
  bonusPearls: number;
  autoFireShot: boolean;
  toast: string | null;
}

/**
 * 4 Lovingly Sculpted Animated 3D Companion Pets following the player everywhere!
 * - Боевой Гусёк «Гоша» (+3 ж. every 20s)
 * - Мини-Черепашка «Торти» (+15% damage reduction)
 * - Медузка «Искра» (built-in abyssal PointLight + +12m pearl magnet)
 * - Дракончик «Леви» (auto-fires combat bolts during battles!)
 */
export class CompanionsManager {
  public activeCompanion: CompanionId = "none";
  private root = new THREE.Group();
  private models = new Map<Exclude<CompanionId, "none">, THREE.Group>();
  private animatedParts = new Map<Exclude<CompanionId, "none">, THREE.Object3D[]>();
  private jellyLight: THREE.PointLight;
  private pos = new THREE.Vector3();
  private gooseTimer = 18;
  private dragonShotTimer = 1.6;

  constructor(scene: THREE.Scene) {
    this.buildPetGoose();
    this.buildPetTurtle();
    this.buildPetJelly();
    this.buildPetDragon();

    this.jellyLight = new THREE.PointLight(0x38bdf8, 0, 55, 1.1);
    this.root.add(this.jellyLight);

    this.models.forEach((m) => {
      m.visible = false;
      this.root.add(m);
    });
    this.root.visible = false;
    scene.add(this.root);
  }

  private buildPetGoose(): void {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    const helmet = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.8,
      roughness: 0.2,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), white);
    body.scale.set(0.85, 0.72, 1.35);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.95, 8), white);
    neck.position.set(0, 0.58, 0.56);
    neck.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), white);
    head.position.set(0, 1.05, 0.7);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 6), orange);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.0, 1.02);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 6), helmet);
    crown.position.set(0, 1.32, 0.7);

    const wGeo = new THREE.BoxGeometry(0.85, 0.08, 0.58);
    const lw = new THREE.Mesh(wGeo, white);
    lw.position.set(-0.62, 0.12, -0.05);
    const rw = new THREE.Mesh(wGeo, white);
    rw.position.set(0.62, 0.12, -0.05);

    g.add(body, neck, head, beak, crown, lw, rw);
    this.models.set("pet_goose", g);
    this.animatedParts.set("pet_goose", [lw, rw]);
  }

  private buildPetTurtle(): void {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x065f46,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    shell.scale.set(1.0, 0.65, 1.2);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.09, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.4 })
    );
    rim.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x34d399 })
    );
    head.position.set(0, 0.08, 0.95);
    const fGeo = new THREE.BoxGeometry(0.9, 0.09, 0.35);
    const lf = new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({ color: 0x34d399 }));
    lf.position.set(-0.72, 0, 0.32);
    const rf = new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({ color: 0x34d399 }));
    rf.position.set(0.72, 0, 0.32);
    g.add(shell, rim, head, lf, rf);
    this.models.set("pet_turtle", g);
    this.animatedParts.set("pet_turtle", [lf, rf]);
  }

  private buildPetJelly(): void {
    const g = new THREE.Group();
    const bellMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.78,
      roughness: 0.1,
    });
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      bellMat
    );
    g.add(bell);
    const tents: THREE.Object3D[] = [bell];
    const tMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.15, 5), tMat);
      t.position.set(Math.cos(a) * 0.38, -0.58, Math.sin(a) * 0.38);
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
      emissive: 0x7e22ce,
      emissiveIntensity: 0.7,
      roughness: 0.24,
      metalness: 0.45,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      metalness: 0.85,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), bodyMat);
    body.scale.set(0.8, 0.72, 1.65);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), bodyMat);
    head.position.set(0, 0.25, 0.85);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 6), bodyMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0, -1.25);

    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 5), goldMat);
      horn.position.set(s * 0.2, 0.62, 0.75);
      horn.rotation.z = -s * 0.35;
      g.add(horn);
    }

    const wGeo = new THREE.ConeGeometry(0.55, 1.25, 4);
    const lw = new THREE.Mesh(wGeo, goldMat);
    lw.rotation.z = Math.PI / 2;
    lw.position.set(-0.72, 0.22, 0.05);
    const rw = new THREE.Mesh(wGeo, goldMat);
    rw.rotation.z = -Math.PI / 2;
    rw.position.set(0.72, 0.22, 0.05);

    g.add(body, head, tail, lw, rw);
    this.models.set("pet_dragon", g);
    this.animatedParts.set("pet_dragon", [lw, rw, tail]);
  }

  public setCompanion(id: CompanionId): void {
    this.activeCompanion = id;
    this.root.visible = id !== "none";
    this.models.forEach((m, key) => {
      m.visible = key === id;
    });
    this.jellyLight.intensity = id === "pet_jelly" ? 3.2 : 0;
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

    // Animate pet limbs
    const parts = this.animatedParts.get(this.activeCompanion);
    if (parts) {
      if (this.activeCompanion === "pet_goose" || this.activeCompanion === "pet_turtle") {
        const flap = Math.sin(time * 8.5) * 0.55;
        parts[0].rotation.z = flap;
        parts[1].rotation.z = -flap;
      } else if (this.activeCompanion === "pet_jelly") {
        const pulse = 1 + Math.sin(time * 4.2) * 0.14;
        parts[0].scale.set(pulse, 1 / pulse, pulse);
        for (let i = 1; i < parts.length; i++) {
          parts[i].rotation.x = Math.sin(time * 3.5 + i) * 0.25;
        }
      } else if (this.activeCompanion === "pet_dragon") {
        const wing = Math.sin(time * 9.5) * 0.45;
        parts[0].rotation.z = Math.PI / 2 + wing;
        parts[1].rotation.z = -Math.PI / 2 - wing;
        parts[2].rotation.y = Math.sin(time * 7) * 0.35;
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
