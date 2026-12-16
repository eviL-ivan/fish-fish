import * as THREE from "three";
import { VEHICLE_DEFS, VehicleDef, VehicleId } from "./types";

/**
 * GTA-Style Drivable & Flyable 3D Fish Vehicles!
 * - Рыбомобиль «Коралл-Турбо» (sports coupe with spinning wheels, headlights & spoiler)
 * - Гидро-Байк «Неон-Скат» (fast amphibious hover-bike with plasma cannons)
 * - Броневик «Акула-Танк» (armored combat vehicle with roof turret & +50% shield)
 * - Рыбосамолёт «Гидро-Истребитель» (seamless underwater-to-sky GTA fighter jet!)
 */
export class VehiclesManager {
  public activeVehicle: VehicleId = "none";
  private root = new THREE.Group();
  private models = new Map<Exclude<VehicleId, "none">, THREE.Group>();
  private spinningParts: THREE.Object3D[] = [];
  private flameCones: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene) {
    this.models.set("fish_car", this.buildFishCar());
    this.models.set("hover_bike", this.buildHoverBike());
    this.models.set("fish_tank", this.buildFishTank());
    this.models.set("fish_jet", this.buildFishJet());

    this.models.forEach((m) => {
      m.visible = false;
      this.root.add(m);
    });
    this.root.visible = false;
    scene.add(this.root);
  }

  private createGlassCanopy(sx: number, sy: number, sz: number): THREE.Mesh {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.36,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mat
    );
    m.scale.set(sx, sy, sz);
    return m;
  }

  private buildFishCar(): THREE.Group {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0x881337,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      metalness: 0.68,
      clearcoat: 0.9,
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 });
    const neon = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Sleek coupe chassis + aero nose hood + glass dome cockpit
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 5.4), paint);
    body.position.y = -0.35;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.8), paint);
    hood.position.set(0, -0.42, 3.1);
    hood.rotation.x = 0.22;
    const canopy = this.createGlassCanopy(1.22, 1.15, 1.95);
    canopy.position.set(0, 0.08, -0.1);

    // Racing rear spoiler wing
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.62), paint);
    spoilerWing.position.set(0, 0.95, -2.55);
    for (const sx of [-1.05, 1.05]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.3), dark);
      strut.position.set(sx, 0.45, -2.55);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), headMat);
      lamp.position.set(sx * 0.85, -0.22, 3.75);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 8), neon);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(sx * 0.65, -0.45, -3.35);
      g.add(strut, lamp, flame);
      this.flameCones.push(flame);
    }

    // Neon GTA underglow frame
    const under = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 4.8), neon);
    under.position.y = -0.88;

    // 4 Spinning Neon Hydro-Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.36, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.42, 0.07, 6, 14);
    rimGeo.rotateY(Math.PI / 2);
    for (const sx of [-1.42, 1.42]) {
      for (const sz of [1.75, -1.75]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(sx, -0.68, sz);
        wGrp.add(new THREE.Mesh(wheelGeo, dark), new THREE.Mesh(rimGeo, neon));
        g.add(wGrp);
        this.spinningParts.push(wGrp);
      }
    }

    g.add(body, hood, canopy, spoilerWing, under);
    return g;
  }

  private buildHoverBike(): THREE.Group {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.78,
      roughness: 0.22,
    });
    const neonMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 4.4), frameMat);
    hull.position.y = -0.5;
    const shield = this.createGlassCanopy(0.88, 0.9, 1.65);
    shield.position.set(0, -0.1, 0.4);

    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 3.2, 10), frameMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 1.15, -0.45, -0.2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), neonMat);
      ring.position.set(side * 1.15, -0.45, 1.42);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 8), neonMat);
      jet.rotation.x = -Math.PI / 2;
      jet.position.set(side * 1.15, -0.45, -2.5);
      g.add(pod, ring, jet);
      this.flameCones.push(jet);
    }

    g.add(hull, shield);
    return g;
  }

  private buildFishTank(): THREE.Group {
    const g = new THREE.Group();
    const armor = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: 0x14532d,
      emissiveIntensity: 0.28,
      metalness: 0.65,
      roughness: 0.35,
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.35, 5.8), armor);
    hull.position.y = -0.35;
    const canopy = this.createGlassCanopy(1.3, 1.05, 1.75);
    canopy.position.set(0, 0.32, 0.2);

    // Roof Dual-Barrel Plasma Turret!
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.65, 10), steel);
    turret.position.set(0, 1.42, -0.4);
    for (const bx of [-0.3, 0.3]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.1, 8), steel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 1.52, 1.25);
      g.add(barrel);
    }

    // 6 Chunky Tank Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.52, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1.85, 1.85]) {
      for (const sz of [-1.95, 0, 1.95]) {
        const w = new THREE.Mesh(wheelGeo, steel);
        w.position.set(sx, -0.78, sz);
        g.add(w);
        this.spinningParts.push(w);
      }
    }

    const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.5, 8), glow);
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(0, -0.35, -3.6);
    this.flameCones.push(exhaust);

    g.add(hull, canopy, turret, exhaust);
    return g;
  }

  private buildFishJet(): THREE.Group {
    const g = new THREE.Group();
    const goldJet = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xa16207,
      emissiveIntensity: 0.3,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.22,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    // Sleek Fighter Jet Fuselage + Nose Cone + Glass Canopy
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.08, 6.4, 14), goldJet);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = -0.25;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.3, 14), wingMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.25, 4.35);

    const canopy = this.createGlassCanopy(0.95, 1.05, 2.1);
    canopy.position.set(0, 0.18, 0.6);

    // Swept Delta Jet Wings + Twin Vertical Tail Fins + Under-Wing Missiles!
    const wings = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.18, 2.45), wingMat);
    wings.position.set(0, -0.25, -0.45);
    const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.1), goldJet);
    tailPlane.position.set(0, -0.1, -3.1);

    for (const side of [-1, 1]) {
      const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 1.35), goldJet);
      vFin.position.set(side * 1.15, 0.65, -2.85);
      vFin.rotation.z = side * 0.28;
      const missile = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5 })
      );
      missile.rotation.x = Math.PI / 2;
      missile.position.set(side * 2.9, -0.58, 0.2);

      const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.2, 8), flameMat);
      jetFlame.rotation.x = -Math.PI / 2;
      jetFlame.position.set(side * 0.52, -0.28, -4.35);
      g.add(vFin, missile, jetFlame);
      this.flameCones.push(jetFlame);
    }

    // Spinning Front Hydro-Propeller
    const prop = new THREE.Group();
    prop.position.set(0, -0.25, 5.45);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    prop.add(blade1, blade2);
    g.add(prop);
    this.spinningParts.push(prop);

    g.add(fuselage, nose, canopy, wings, tailPlane);
    return g;
  }

  public getActiveDef(): VehicleDef | null {
    if (this.activeVehicle === "none") return null;
    return VEHICLE_DEFS.find((v) => v.id === this.activeVehicle) ?? null;
  }

  public setVehicle(id: VehicleId): void {
    this.activeVehicle = id;
    this.root.visible = id !== "none";
    this.models.forEach((m, key) => {
      m.visible = key === id;
    });
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    yaw: number,
    pitch: number,
    roll: number,
    speed: number,
    boosting: boolean,
    fishScale: number,
    hideInFirstPerson: boolean
  ): void {
    if (this.activeVehicle === "none") {
      this.root.visible = false;
      return;
    }
    this.root.visible = !hideInFirstPerson;
    this.root.position.copy(playerPos);
    this.root.rotation.order = "YXZ";
    this.root.rotation.set(-pitch, yaw, roll * 1.15);

    // Scale vehicle gracefully so even a 4.5x Colossal Leviathan fits cleanly in its GTA Jet/Car!
    const vScale = Math.max(1.05, fishScale * 0.62);
    this.root.scale.setScalar(vScale);

    const spin = dt * (4 + Math.abs(speed) * 0.45);
    for (const p of this.spinningParts) {
      if (p.parent === this.models.get("fish_jet")) {
        p.rotation.z += spin * 2.5;
      } else {
        p.rotation.x += spin;
      }
    }

    const flameLen = boosting ? 1.55 + Math.random() * 0.4 : 0.75 + Math.abs(speed) * 0.02;
    for (const f of this.flameCones) {
      f.scale.set(1, flameLen, 1);
    }
  }
}
