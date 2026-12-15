import * as THREE from "three";
import { ArchInfo, getTerrainHeight } from "./worldBuilder";

interface PearlItem {
  group: THREE.Group;
  orb: THREE.Mesh;
  halo: THREE.Mesh;
  collected: boolean;
  baseY: number;
  phase: number;
}

interface FreeRingItem {
  group: THREE.Group;
  ring: THREE.Mesh;
  cooldown: number;
  position: THREE.Vector3;
  phase: number;
}

export class CollectiblesManager {
  private pearls: PearlItem[] = [];
  private rings: FreeRingItem[] = [];
  private collectedCount = 0;

  constructor(scene: THREE.Scene, arches: ArchInfo[]) {
    // 1. Place 16 glowing Pearls in scalloped shells across the reef
    const shellGeo = new THREE.SphereGeometry(
      1.05,
      14,
      10,
      0,
      Math.PI * 2,
      Math.PI * 0.52,
      Math.PI * 0.48
    );
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xd9a7c7,
      roughness: 0.45,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });

    const pearlGeo = new THREE.SphereGeometry(0.46, 16, 16);
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf5,
      emissive: 0xffe082,
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.25,
    });

    const haloGeo = new THREE.RingGeometry(0.62, 0.85, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pearlCoords: [number, number][] = [
      [-14, 6],
      [-42, 22],
      [18, 28],
      [-48, 38],
      [-20, -32],
      [115, -75],
      [-145, -32],
      [110, 88],
      [-125, 118],
      [195, -165],
      [245, -238],
      [285, -202],
      [-310, -25],
      [-395, -62],
      [-428, -28],
      [-212, 288],
      [-262, 325],
      [-188, 345],
      [365, 92],
      [412, 128],
      [345, 148],
      [98, 355],
      [148, 388],
      [-115, -265],
      [-175, -358],
      [-110, -372],
      [-325, 132],
      [172, 42],
    ];

    pearlCoords.forEach(([x, z], idx) => {
      const ground = getTerrainHeight(x, z);
      const group = new THREE.Group();
      group.position.set(x, ground + 0.55, z);

      // Lower & tilted upper clam shell
      const bottomShell = new THREE.Mesh(shellGeo, shellMat);
      bottomShell.position.y = 0.25;
      const topShell = new THREE.Mesh(shellGeo, shellMat);
      topShell.scale.y = -1;
      topShell.position.set(0, 0.35, -0.5);
      topShell.rotation.x = -0.85;

      const orb = new THREE.Mesh(pearlGeo, pearlMat);
      orb.position.y = 0.65;

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.65;

      group.add(bottomShell, topShell, orb, halo);
      group.rotation.y = idx * 0.7;
      scene.add(group);

      this.pearls.push({
        group,
        orb,
        halo,
        collected: false,
        baseY: 0.65,
        phase: idx * 0.8,
      });
    });

    // 2. Place 6 Free-Swim Shimmering Bubble Rings (some inside stone arches!)
    const ringGeo = new THREE.TorusGeometry(3.4, 0.16, 12, 36);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x72efdd,
      emissive: 0x00f5d4,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    });

    const ringSpecs: { pos: THREE.Vector3; rotY: number }[] = arches.map(
      (arch) => ({
        pos: new THREE.Vector3(
          arch.position.x,
          arch.position.y + 1.2,
          arch.position.z
        ),
        rotY: arch.rotationY,
      })
    );

    ringSpecs.push(
      { pos: new THREE.Vector3(24, 14, -18), rotY: 0.7 },
      { pos: new THREE.Vector3(-24, 15, -6), rotY: -0.6 }
    );

    ringSpecs.forEach((spec, idx) => {
      const group = new THREE.Group();
      group.position.copy(spec.pos);
      group.rotation.y = spec.rotY;

      const ring = new THREE.Mesh(ringGeo, ringMat.clone());
      group.add(ring);

      // Tiny accent pearls orbiting ring
      const dotGeo = new THREE.SphereGeometry(0.18, 8, 8);
      for (let d = 0; d < 8; d++) {
        const a = (d / 8) * Math.PI * 2;
        const dot = new THREE.Mesh(dotGeo, ringMat);
        dot.position.set(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0);
        group.add(dot);
      }

      scene.add(group);
      this.rings.push({
        group,
        ring,
        cooldown: 0,
        position: spec.pos.clone(),
        phase: idx * 1.1,
      });
    });
  }

  public getCollectedCount(): number {
    return this.collectedCount;
  }

  public getTotalPearls(): number {
    return this.pearls.length;
  }

  public setFreeRingsVisible(visible: boolean): void {
    for (const r of this.rings) {
      r.group.visible = visible;
    }
  }

  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3,
    freeRingsEnabled: boolean,
    pearlPickupRadius = 3.3
  ): { pearlCollected: boolean; ringPassed: boolean } {
    let pearlCollected = false;
    let ringPassed = false;

    for (const p of this.pearls) {
      if (p.collected) continue;

      p.orb.position.y = p.baseY + Math.sin(time * 2.4 + p.phase) * 0.2;
      p.halo.position.y = p.orb.position.y;
      p.halo.lookAt(cameraPos);
      const pulse = 0.92 + Math.sin(time * 3.2 + p.phase) * 0.14;
      p.halo.scale.setScalar(pulse);

      const worldPearlPos = p.group.position;
      if (playerPos.distanceTo(worldPearlPos) < pearlPickupRadius) {
        p.collected = true;
        p.orb.visible = false;
        p.halo.visible = false;
        this.collectedCount++;
        pearlCollected = true;
      }
    }

    if (freeRingsEnabled) {
      for (const r of this.rings) {
        if (r.cooldown > 0) {
          r.cooldown -= dt;
        }
        r.group.rotation.z = time * 0.55 + r.phase;
        const mat = r.ring.material as THREE.MeshStandardMaterial;
        mat.opacity = r.cooldown > 0 ? 0.25 : 0.78;

        if (r.cooldown <= 0 && playerPos.distanceTo(r.position) < 4.1) {
          r.cooldown = 4.5;
          ringPassed = true;
        }
      }
    }

    return { pearlCollected, ringPassed };
  }
}
