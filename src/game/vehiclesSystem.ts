import * as THREE from "three";
import { VEHICLE_DEFS, VehicleDef, VehicleId } from "./types";

/**
 * 10 Sculpted, Clean-Silhouette 3D Fish Vehicles!
 * Every vehicle has proper proportions, transparent glass cockpit dome for the fish pilot,
 * zero clipping stripes/floating barrels, and animated wheels/rotors/propellers/claws/flames.
 */
export class VehiclesManager {
  public activeVehicle: VehicleId = "none";
  private root = new THREE.Group();
  private models = new Map<Exclude<VehicleId, "none">, THREE.Group>();
  private spinningX: THREE.Object3D[] = [];
  private spinningY: THREE.Object3D[] = [];
  private spinningZ: THREE.Object3D[] = [];
  private wobbleParts: { obj: THREE.Object3D; phase: number; axis: "x" | "y" | "z"; amp: number }[] = [];
  private flameCones: THREE.Mesh[] = [];
  private animTime = 0;

  constructor(scene: THREE.Scene) {
    this.models.set("fish_car", this.buildFishCar());
    this.models.set("mini_sub", this.buildMiniSub());
    this.models.set("hover_bike", this.buildHoverBike());
    this.models.set("reef_yacht", this.buildReefYacht());
    this.models.set("fish_tank", this.buildFishTank());
    this.models.set("monster_crab", this.buildMonsterCrab());
    this.models.set("pirate_brig", this.buildPirateBrig());
    this.models.set("heli_jelly", this.buildHeliJelly());
    this.models.set("fish_jet", this.buildFishJet());
    this.models.set("rocket_sled", this.buildRocketSled());

    this.models.forEach((m) => {
      m.visible = false;
      this.root.add(m);
    });
    this.root.visible = false;
    scene.add(this.root);
  }

  private createGlassCanopy(sx: number, sy: number, sz: number, tint = 0xa5f3fc): THREE.Mesh {
    const mat = new THREE.MeshPhysicalMaterial({
      color: tint,
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
    });
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat
    );
    m.scale.set(sx, sy, sz);
    return m;
  }

  // 1. Sleek Sports Coupe «Коралл-Турбо» (remodeled: curved fenders, hood stripes only on hood, clean glass!)
  private buildFishCar(): THREE.Group {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0x881337,
      emissiveIntensity: 0.28,
      roughness: 0.16,
      metalness: 0.65,
      clearcoat: 0.95,
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.55 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
    const neon = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    // Sculpted streamlined chassis (rounded capsule-like lower body + tapered nose)
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 5.4), paint);
    lowerHull.position.set(0, -0.45, 0.15);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.32, 16, 10), paint);
    nose.scale.set(1.0, 0.34, 1.35);
    nose.position.set(0, -0.42, 2.75);
    const rearDeck = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 10), paint);
    rearDeck.scale.set(1.0, 0.38, 0.95);
    rearDeck.position.set(0, -0.35, -2.35);

    const canopy = this.createGlassCanopy(1.18, 1.08, 1.85);
    canopy.position.set(0, -0.08, -0.15);

    // Front splitter + grille + hood racing stripes (ONLY on front hood — never clipping glass!)
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 0.18), dark);
    grille.position.set(0, -0.56, 4.1);
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.12, 0.56), paint);
    spoilerWing.position.set(0, 0.85, -2.65);

    for (const sx of [-1, 1]) {
      const fender = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), paint);
      fender.scale.set(0.65, 0.72, 1.45);
      fender.position.set(sx * 1.15, -0.38, 1.72);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 0.26), dark);
      strut.position.set(sx * 0.98, 0.42, -2.65);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), headMat);
      lamp.scale.set(1.15, 0.75, 0.8);
      lamp.position.set(sx * 0.88, -0.3, 3.72);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.14), tailMat);
      tail.position.set(sx * 0.78, -0.22, -3.28);
      const hoodStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.04, 1.75),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      hoodStripe.position.set(sx * 0.32, -0.02, 2.55);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 10), chrome);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx * 0.62, -0.54, -3.22);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 8), neon);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(sx * 0.62, -0.54, -3.82);
      g.add(fender, strut, lamp, tail, hoodStripe, pipe, flame);
      this.flameCones.push(flame);
    }

    const under = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 4.6), neon);
    under.position.y = -0.84;

    const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.38, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.38, 0.07, 8, 16);
    rimGeo.rotateY(Math.PI / 2);
    for (const sx of [-1.4, 1.4]) {
      for (const sz of [1.72, -1.72]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(sx, -0.68, sz);
        wGrp.add(new THREE.Mesh(wheelGeo, dark), new THREE.Mesh(rimGeo, neon));
        g.add(wGrp);
        this.spinningX.push(wGrp);
      }
    }

    g.add(lowerHull, nose, rearDeck, canopy, grille, spoilerWing, under);
    return g;
  }

  // 2. NEW! Deep-Sea Bathyscaphe «Наутилус-1000» (Yellow submarine with panoramic front dome, arms & rear propeller!)
  private buildMiniSub(): THREE.Group {
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.25,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.85,
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

    // Rounded yellow pressure hull
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.55, 20, 14), yellowMat);
    hull.scale.set(1.02, 0.92, 1.85);
    hull.position.set(0, -0.15, -0.15);

    // Panoramic transparent bubble dome on top/front
    const dome = this.createGlassCanopy(1.22, 1.15, 1.65, 0xbae6fd);
    dome.position.set(0, 0.25, 0.45);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.12, 8, 22), brass);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.35, 0.45);

    // Conning tower & brass periscope
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.05, 12), yellowMat);
    tower.position.set(0, 1.38, -1.15);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8), steel);
    scope.position.set(0, 2.25, -1.15);
    const scopeLens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.36), brass);
    scopeLens.position.set(0, 2.68, -0.98);

    // Side ballast tanks + searchlights + articulated mining claw arms
    for (const s of [-1, 1]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 12), steel);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(s * 1.48, -0.58, -0.1);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lightMat);
      lamp.position.set(s * 1.48, -0.58, 1.55);
      const arm = new THREE.Group();
      arm.position.set(s * 0.92, -0.88, 1.75);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.1, 8), steel);
      forearm.rotation.x = Math.PI / 2;
      forearm.position.z = 0.55;
      const claw = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12, Math.PI * 1.35), brass);
      claw.rotation.x = Math.PI / 2;
      claw.position.set(0, 0, 1.15);
      arm.add(forearm, claw);
      g.add(tank, lamp, arm);
      this.wobbleParts.push({ obj: arm, phase: s > 0 ? 0 : Math.PI, axis: "y", amp: 0.18 });
    }

    // Rear shrouded propeller
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 8, 20), steel);
    shroud.position.set(0, -0.15, -3.15);
    const prop = new THREE.Group();
    prop.position.set(0, -0.15, -3.15);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.06), brass);
      blade.rotation.z = (i / 4) * Math.PI;
      prop.add(blade);
    }
    this.spinningZ.push(prop);

    g.add(hull, dome, collar, tower, scope, scopeLens, shroud, prop);
    return g;
  }

  // 3. Amphibious Hover-Bike «Неон-Скат»
  private buildHoverBike(): THREE.Group {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.22 });
    const neonMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const coilMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 10), frameMat);
    hull.scale.set(0.72, 0.55, 2.75);
    hull.position.set(0, -0.45, 0.1);
    const shield = this.createGlassCanopy(0.86, 0.92, 1.65);
    shield.position.set(0, -0.1, 0.35);

    const barCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.85, 8), frameMat);
    barCenter.rotation.z = Math.PI / 2;
    barCenter.position.set(0, 0.28, 1.35);
    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    headlight.position.set(0, -0.28, 2.42);

    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.3, 4), neonMat);
    dorsalFin.scale.set(0.22, 1, 1.2);
    dorsalFin.rotation.x = -0.55;
    dorsalFin.position.set(0, 0.35, -1.75);

    for (const side of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 8), neonMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(side * 0.92, 0.28, 1.35);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 3.2, 12), frameMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 1.12, -0.42, -0.18);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 16), neonMat);
      ring.position.set(side * 1.12, -0.42, 1.44);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 6, 14), coilMat);
      coil.position.set(side * 1.12, -0.42, -0.35);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 8), neonMat);
      jet.rotation.x = -Math.PI / 2;
      jet.position.set(side * 1.12, -0.42, -2.45);
      g.add(grip, pod, ring, coil, jet);
      this.flameCones.push(jet);
    }

    g.add(hull, shield, barCenter, headlight, dorsalFin);
    return g;
  }

  // 4. NEW! Luxury Reef Speed-Yacht «Жемчужная Волна»
  private buildReefYacht(): THREE.Group {
    const g = new THREE.Group();
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const teakMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
    const blueStripe = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.3 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14 });
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

    // Sculpted V-hull speedboat silhouette
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12), whiteMat);
    hull.scale.set(1.15, 0.55, 2.75);
    hull.position.set(0, -0.58, 0.2);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 5.2), teakMat);
    deck.position.set(0, -0.12, -0.25);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.22, 5.4), blueStripe);
    stripe.position.set(0, -0.42, 0.15);

    const bridge = this.createGlassCanopy(1.18, 1.05, 1.95, 0x7dd3fc);
    bridge.position.set(0, -0.05, 0.1);
    const radarArch = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 8, 18, Math.PI), whiteMat);
    radarArch.position.set(0, 0.55, -1.25);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.2, 8), chrome);
    mast.position.set(0, 2.15, -1.25);
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    navBulb.position.set(0, 2.8, -1.25);

    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.4, 6), chrome);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(s * 1.32, 0.22, 0.25);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.55, 8), wakeMat);
      jet.rotation.x = -Math.PI / 2;
      jet.position.set(s * 0.65, -0.58, -3.95);
      g.add(rail, jet);
      this.flameCones.push(jet);
    }

    g.add(hull, deck, stripe, bridge, radarArch, mast, navBulb);
    return g;
  }

  // 5. Remodeled Armored Tank «Акула-Танк» (continuous tread housings + properly mounted turret barrels!)
  private buildFishTank(): THREE.Group {
    const g = new THREE.Group();
    const armor = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: 0x14532d,
      emissiveIntensity: 0.26,
      metalness: 0.62,
      roughness: 0.35,
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 5.4), armor);
    hull.position.y = -0.35;
    const glacis = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.85, 1.35), armor);
    glacis.position.set(0, -0.45, 2.95);
    glacis.rotation.x = 0.48;
    const canopy = this.createGlassCanopy(1.22, 0.98, 1.65);
    canopy.position.set(0, 0.26, 0.25);

    // Properly connected Roof Turret + Gun Mantlet + Dual Barrels anchored INSIDE turret!
    const turretGrp = new THREE.Group();
    turretGrp.position.set(0, 1.28, -0.45);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.12, 0.68, 12), steel);
    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.44, 0.55), armor);
    mantlet.position.set(0, 0.04, 0.85);
    turretGrp.add(turret, mantlet);
    for (const bx of [-0.28, 0.28]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.85, 8), steel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 0.05, 2.25);
      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 6, 12), glow);
      muzzleRing.position.set(bx, 0.05, 3.65);
      turretGrp.add(barrel, muzzleRing);
    }

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 2.1, 6), steel);
    antenna.position.set(-0.65, 2.25, -0.85);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    antTip.position.set(-0.65, 3.32, -0.85);

    // Continuous Armored Treads + 6 Road Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.48, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1.85, 1.85]) {
      const treadBelt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.24, 5.45), treadMat);
      treadBelt.position.set(sx, -0.78, 0);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 5.55), armor);
      skirt.position.set(sx * 1.14, -0.45, 0);
      const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), headLightMat);
      tHead.position.set(sx * 0.62, -0.18, 3.25);
      g.add(treadBelt, skirt, tHead);
      for (const sz of [-1.85, 0, 1.85]) {
        const w = new THREE.Mesh(wheelGeo, steel);
        w.position.set(sx, -0.82, sz);
        g.add(w);
        this.spinningX.push(w);
      }
    }

    const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.45, 8), glow);
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(0, -0.35, -3.45);
    this.flameCones.push(exhaust);

    g.add(hull, glacis, canopy, turretGrp, antenna, antTip, exhaust);
    return g;
  }

  // 6. NEW! Armored Mech-Crab Walker «Титан»
  private buildMonsterCrab(): THREE.Group {
    const g = new THREE.Group();
    const orangeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.28,
      metalness: 0.65,
      roughness: 0.25,
      clearcoat: 0.85,
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const carapace = new THREE.Mesh(new THREE.SphereGeometry(1.85, 18, 12), orangeMat);
    carapace.scale.set(1.22, 0.62, 1.15);
    carapace.position.set(0, -0.12, -0.1);
    const canopy = this.createGlassCanopy(1.18, 0.95, 1.25, 0xfde68a);
    canopy.position.set(0, 0.35, 0.15);

    // Shoulder plasma cannon
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 10), steel);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 1.45, 0.65);
    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 12), glow);
    tip.position.set(0, 1.45, 1.75);
    g.add(gun, tip);

    // Twin Giant Hydraulic Crab Claws!
    for (const s of [-1, 1]) {
      const clawGrp = new THREE.Group();
      clawGrp.position.set(s * 1.85, -0.25, 1.15);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.55, 8), steel);
      arm.rotation.x = Math.PI / 2;
      arm.position.z = 0.65;
      const pincerTop = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), orangeMat);
      pincerTop.scale.set(0.75, 0.52, 1.65);
      pincerTop.position.set(0, 0.16, 1.95);
      const pincerBot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), orangeMat);
      pincerBot.scale.set(0.65, 0.38, 1.35);
      pincerBot.position.set(0, -0.24, 1.82);
      clawGrp.add(arm, pincerTop, pincerBot);
      g.add(clawGrp);
      this.wobbleParts.push({ obj: clawGrp, phase: s > 0 ? 0 : Math.PI, axis: "y", amp: 0.22 });

      // 3 articulated armored walker legs per side
      for (let l = 0; l < 3; l++) {
        const leg = new THREE.Group();
        leg.position.set(s * 1.92, -0.38, 0.35 - l * 0.95);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.35, 8), steel);
        upper.rotation.z = s * -0.95;
        upper.position.set(s * 0.55, 0.1, 0);
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.45, 8), orangeMat);
        lower.rotation.z = s * 0.28;
        lower.position.set(s * 1.15, -0.58, 0);
        leg.add(upper, lower);
        g.add(leg);
        this.wobbleParts.push({ obj: leg, phase: l * 1.4 + (s > 0 ? 0 : Math.PI), axis: "z", amp: 0.25 });
      }
    }

    g.add(carapace, canopy);
    return g;
  }

  // 7. NEW! Pirate Brigantine «Летучий Карп» (Wooden 3D Ship with Sails, Bowsprit & Side Cannons!)
  private buildPirateBrig(): THREE.Group {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.18,
      side: THREE.DoubleSide,
      roughness: 0.55,
    });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.3 });

    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 12), woodMat);
    hull.scale.set(1.12, 0.72, 2.75);
    hull.position.set(0, -0.52, 0);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.16, 8, 22), goldMat);
    rail.rotation.x = Math.PI / 2;
    rail.scale.set(1.1, 2.35, 1);
    rail.position.set(0, -0.1, 0);

    // Stern quarterdeck + bowsprit spar
    const stern = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.65), woodMat);
    stern.position.set(0, 0.28, -2.55);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lantern.position.set(0, 1.12, -3.35);
    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 3.1, 8), woodMat);
    bowsprit.rotation.x = Math.PI * 0.42;
    bowsprit.position.set(0, 0.32, 4.45);

    // Tall Mast + Billowing Curved Sail + Jolly Flag
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.8, 10), woodMat);
    mast.position.set(0, 2.1, -0.55);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8), woodMat);
    yard.rotation.z = Math.PI / 2;
    yard.position.set(0, 3.3, -0.45);
    const sail = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 2.4, 14, 1, true, -0.7, 1.4),
      sailMat
    );
    sail.position.set(0, 2.2, -2.15);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.72),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    flag.position.set(0.62, 4.35, -0.55);

    // 4 Broadside Iron Cannons
    for (const s of [-1, 1]) {
      for (const z of [-0.6, 1.1]) {
        const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.95, 8), ironMat);
        cannon.rotation.z = Math.PI / 2;
        cannon.position.set(s * 1.65, -0.18, z);
        g.add(cannon);
      }
    }

    const canopy = this.createGlassCanopy(1.05, 0.95, 1.45);
    canopy.position.set(0, -0.05, 0.65);

    g.add(hull, rail, stern, lantern, bowsprit, mast, yard, sail, flag, canopy);
    return g;
  }

  // 8. NEW! Bio-Helicopter «Медуза-Коптер» (Transparent dome + spinning main & tail rotors + sky flight!)
  private buildHeliJelly(): THREE.Group {
    const g = new THREE.Group();
    const violetMat = new THREE.MeshPhysicalMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.35,
      metalness: 0.55,
      roughness: 0.18,
      clearcoat: 1.0,
    });
    const steel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const pod = new THREE.Mesh(new THREE.SphereGeometry(1.42, 18, 14), violetMat);
    pod.scale.set(0.95, 0.92, 1.48);
    pod.position.set(0, 0.05, 0.25);
    const cockpit = this.createGlassCanopy(1.18, 1.05, 1.45, 0xe9d5ff);
    cockpit.position.set(0, 0.22, 0.62);

    // Landing skids
    for (const s of [-1, 1]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), steel);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(s * 1.25, -1.35, 0.15);
      const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), steel);
      strutF.rotation.z = s * 0.35;
      strutF.position.set(s * 0.98, -0.95, 1.0);
      const strutR = strutF.clone();
      strutR.position.z = -0.8;
      const gunPod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 8), steel);
      gunPod.rotation.x = Math.PI / 2;
      gunPod.position.set(s * 1.45, -0.25, 0.85);
      g.add(skid, strutF, strutR, gunPod);
    }

    // Tail boom + spinning tail rotor
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.8, 10), violetMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0.28, -2.85);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.95), violetMat);
    tailFin.position.set(0, 0.65, -4.55);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.26, 0.55, -4.55);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.14), glow);
      b.rotation.x = (i / 4) * Math.PI;
      tailRotor.add(b);
    }
    this.spinningX.push(tailRotor);

    // Overhead spinning 4-blade Main Rotor!
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.72, 10), steel);
    mast.position.set(0, 1.62, 0.15);
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 1.98, 0.15);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), steel);
    mainRotor.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 6.2), glow);
      blade.rotation.y = (i / 4) * Math.PI;
      mainRotor.add(blade);
    }
    this.spinningY.push(mainRotor);

    g.add(pod, cockpit, boom, tailFin, tailRotor, mast, mainRotor);
    return g;
  }

  // 9. Remodeled Supersonic Fighter Jet «Гидро-Стрела» (REAL Swept Delta Wings via ExtrudeGeometry — NO boxy bar, NO weird front propeller!)
  private buildFishJet(): THREE.Group {
    const g = new THREE.Group();
    const goldJet = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xa16207,
      emissiveIntensity: 0.28,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 0.95,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.32,
      metalness: 0.68,
      roughness: 0.2,
    });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 1.06, 6.4, 16), goldJet);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = -0.22;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 3.1), wingMat);
    spine.position.set(0, 0.42, -1.45);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.5, 16), wingMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.22, 4.45);

    const canopy = this.createGlassCanopy(0.92, 0.98, 2.15);
    canopy.position.set(0, 0.16, 0.65);

    // REAL Swept-Back Fighter Delta Wings (Extruded 2D polygon — looks like an actual jet!)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 1.6);
    wingShape.lineTo(4.6, -1.1);
    wingShape.lineTo(4.6, -2.0);
    wingShape.lineTo(0, -1.5);
    wingShape.lineTo(-4.6, -2.0);
    wingShape.lineTo(-4.6, -1.1);
    wingShape.closePath();
    const deltaGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.16, bevelEnabled: false });
    deltaGeo.rotateX(Math.PI / 2);
    const deltaWings = new THREE.Mesh(deltaGeo, wingMat);
    deltaWings.position.set(0, -0.18, -0.25);

    const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.0), goldJet);
    tailPlane.position.set(0, -0.1, -3.15);

    for (const side of [-1, 1]) {
      const vFin = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.75, 4), goldJet);
      vFin.scale.set(0.18, 1, 1.2);
      vFin.position.set(side * 1.1, 0.68, -2.8);
      vFin.rotation.z = side * 0.26;
      const navLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0xf43f5e : 0x22c55e })
      );
      navLight.position.set(side * 4.65, -0.22, -1.55);
      const missile = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5 })
      );
      missile.rotation.x = Math.PI / 2;
      missile.position.set(side * 2.45, -0.52, -0.45);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.65, 12), steelMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(side * 0.52, -0.24, -3.45);
      const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.3, 8), flameMat);
      jetFlame.rotation.x = -Math.PI / 2;
      jetFlame.position.set(side * 0.52, -0.24, -4.5);
      g.add(vFin, navLight, missile, nozzle, jetFlame);
      this.flameCones.push(jetFlame);
    }

    g.add(fuselage, spine, nose, canopy, deltaWings, tailPlane);
    return g;
  }

  // 10. NEW! Hyper-Torpedo Rocket Capsule «Молния» (×2.9 Speed Record!)
  private buildRocketSled(): THREE.Group {
    const g = new THREE.Group();
    const pinkChrome = new THREE.MeshPhysicalMaterial({
      color: 0xec4899,
      emissive: 0x9d174d,
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.14,
      clearcoat: 1.0,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.2 });
    const plasmaMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 5.4, 18), pinkChrome);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, -0.15, -0.1);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.6, 18), whiteMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.15, 3.9);

    const canopy = this.createGlassCanopy(0.88, 0.92, 1.85, 0xfbcfe8);
    canopy.position.set(0, 0.35, 0.55);

    // Glowing plasma warp ring around rocket body
    const warpRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 10, 26), plasmaMat);
    warpRing.position.set(0, -0.15, -1.65);
    this.spinningZ.push(warpRing);

    // 4 Swept Rocket Fins
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.85), whiteMat);
      fin.position.set(Math.cos(a) * 1.15, -0.15 + Math.sin(a) * 1.15, -2.1);
      fin.rotation.z = a - Math.PI / 2;
      g.add(fin);
    }

    const megaFlame = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.2, 12), plasmaMat);
    megaFlame.rotation.x = -Math.PI / 2;
    megaFlame.position.set(0, -0.15, -4.35);
    this.flameCones.push(megaFlame);

    g.add(body, nose, canopy, warpRing, megaFlame);
    return g;
  }

  public setVehicle(id: VehicleId): void {
    this.activeVehicle = id;
    this.root.visible = id !== "none";
    this.models.forEach((m, key) => {
      m.visible = key === id;
    });
  }

  public getActiveDef(): VehicleDef | null {
    if (this.activeVehicle === "none") return null;
    return VEHICLE_DEFS.find((v) => v.id === this.activeVehicle) ?? null;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    yaw: number,
    pitch: number,
    roll: number,
    speed: number,
    isBoosting: boolean,
    fishScale: number,
    firstPerson: boolean
  ): void {
    if (this.activeVehicle === "none") {
      this.root.visible = false;
      return;
    }

    this.animTime += dt;
    this.root.visible = !firstPerson;
    this.root.position.copy(playerPos);
    this.root.rotation.order = "YXZ";
    this.root.rotation.set(-pitch, yaw, roll);
    const vScale = Math.max(1.0, fishScale * 0.72);
    this.root.scale.setScalar(vScale);

    const spinRate = dt * (4 + Math.abs(speed) * 0.65);
    for (const part of this.spinningX) part.rotation.x += spinRate;
    for (const part of this.spinningY) part.rotation.y += dt * (14 + Math.abs(speed) * 0.4);
    for (const part of this.spinningZ) part.rotation.z += spinRate * 1.4;

    const moveFactor = Math.min(1, Math.abs(speed) / 8 + 0.25);
    for (const w of this.wobbleParts) {
      w.obj.rotation[w.axis] = Math.sin(this.animTime * 6.5 + w.phase) * w.amp * moveFactor;
    }

    const flameLen = isBoosting ? 1.55 : Math.abs(speed) > 1 ? 0.85 : 0.25;
    for (const fc of this.flameCones) {
      fc.scale.set(
        isBoosting ? 1.25 : 0.9,
        flameLen + Math.sin(this.animTime * 28) * 0.16,
        isBoosting ? 1.25 : 0.9
      );
    }
  }
}
