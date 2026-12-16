import * as THREE from "three";
import { ExpeditionMapId } from "./types";
import { WATER_SURFACE_Y } from "./worldBuilder";

interface SplashDrop {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

export type FishEmoteVfxKind = "heart" | "music" | "sparkle";

interface EmoteSpriteParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

let sharedBokehSprite: THREE.CanvasTexture | null = null;

/** Generates a soft glowing circular bokeh sprite so PointsMaterial NEVER renders hard white squares! */
export function getSoftBokehTexture(): THREE.CanvasTexture {
  if (sharedBokehSprite) return sharedBokehSprite;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
  grad.addColorStop(0.35, "rgba(220, 250, 255, 0.78)");
  grad.addColorStop(0.72, "rgba(140, 230, 255, 0.22)");
  grad.addColorStop(1, "rgba(140, 230, 255, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedBokehSprite = tex;
  return tex;
}

/**
 * High-impact underwater atmosphere & VFX system:
 * 1. 320 wrapping Marine Snow / Bioluminescent Plankton particles around the player
 * 2. Dynamic volumetric Sun God-Rays following the player on sunlit shallows
 * 3. Water Surface Breach/Dive 3D Splash Droplets & Expanding Ripple Rings
 * 4. Expanding 3D Ability & Level-Up Energy Shockwaves
 */
export class VisualEffectsManager {
  private scene: THREE.Scene;

  // 1. Marine Snow / Plankton
  private planktonPoints: THREE.Points;
  private planktonMat: THREE.PointsMaterial;
  private planktonPosAttr: THREE.BufferAttribute;
  private planktonOffsets: Float32Array;
  private readonly planktonCount = 320;
  private readonly planktonBox = 84;

  // 2. Local Volumetric God-Rays
  private rayGroup = new THREE.Group();
  private rayMats: THREE.MeshBasicMaterial[] = [];

  // 3. Splash Droplets & Expanding Rings
  private splashDrops: SplashDrop[] = [];
  private shockRings: ShockRing[] = [];
  private emoteSprites: EmoteSpriteParticle[] = [];
  private emoteTexCache = new Map<FishEmoteVfxKind, THREE.CanvasTexture>();
  private dropGeo = new THREE.SphereGeometry(0.16, 6, 6);
  private ringGeo = new THREE.RingGeometry(0.82, 1.0, 32);

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. Build 320 wrapping marine snow particles
    const positions = new Float32Array(this.planktonCount * 3);
    this.planktonOffsets = new Float32Array(this.planktonCount * 3);
    for (let i = 0; i < this.planktonCount; i++) {
      const rx = (Math.random() - 0.5) * this.planktonBox;
      const ry = (Math.random() - 0.5) * 44;
      const rz = (Math.random() - 0.5) * this.planktonBox;
      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;
      this.planktonOffsets[i * 3] = Math.random() * Math.PI * 2;
      this.planktonOffsets[i * 3 + 1] = 0.25 + Math.random() * 0.65;
      this.planktonOffsets[i * 3 + 2] = Math.random() * Math.PI * 2;
    }

    const pGeo = new THREE.BufferGeometry();
    this.planktonPosAttr = new THREE.BufferAttribute(positions, 3);
    pGeo.setAttribute("position", this.planktonPosAttr);

    this.planktonMat = new THREE.PointsMaterial({
      color: 0xa5f3fc,
      map: getSoftBokehTexture(),
      size: 0.68,
      transparent: true,
      opacity: 0.62,
      alphaTest: 0.01,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.planktonPoints = new THREE.Points(pGeo, this.planktonMat);
    this.planktonPoints.frustumCulled = false;
    scene.add(this.planktonPoints);

    // 2. Build 7 angled local volumetric god-ray cones
    const coneGeo = new THREE.CylinderGeometry(1.4, 5.2, 48, 12, 1, true);
    for (let i = 0; i < 7; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xbef8ff,
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.rayMats.push(mat);
      const ray = new THREE.Mesh(coneGeo, mat);
      const angle = (i / 7) * Math.PI * 2;
      const rad = 12 + (i % 3) * 11;
      ray.position.set(Math.cos(angle) * rad, WATER_SURFACE_Y - 22, Math.sin(angle) * rad);
      ray.rotation.z = 0.22;
      ray.rotation.x = 0.08;
      this.rayGroup.add(ray);
    }
    scene.add(this.rayGroup);
  }

  public triggerWaterSplash(x: number, z: number, intensity = 1): void {
    // 2 concentric surface ripple rings
    for (let r = 0; r < 2; r++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, WATER_SURFACE_Y + 0.12 + r * 0.04, z);
      mesh.scale.setScalar(0.6 + r * 0.45);
      this.scene.add(mesh);
      this.shockRings.push({
        mesh,
        mat,
        age: r * -0.1,
        maxAge: 1.05,
        maxScale: (5.8 + r * 3.2) * intensity,
      });
    }

    // 14 glistening water droplets bursting above the waves
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.9,
    });
    const count = Math.round(12 * intensity);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = (2.8 + Math.random() * 4.5) * intensity;
      const mesh = new THREE.Mesh(this.dropGeo, dropMat);
      mesh.position.set(x, WATER_SURFACE_Y + 0.25, z);
      this.scene.add(mesh);
      this.splashDrops.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(a) * spd,
          (6.5 + Math.random() * 6.5) * intensity,
          Math.sin(a) * spd
        ),
        life: 0,
        maxLife: 0.72 + Math.random() * 0.35,
      });
    }
  }

  public triggerAbilityBurst(
    pos: THREE.Vector3,
    colorHex: string,
    maxScale = 14
  ): void {
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.position.copy(pos);
      if (i === 0) mesh.rotation.x = Math.PI / 2;
      else mesh.rotation.y = Math.PI / 4;
      mesh.scale.setScalar(0.8);
      this.scene.add(mesh);
      this.shockRings.push({
        mesh,
        mat,
        age: 0,
        maxAge: 0.85 + i * 0.2,
        maxScale: maxScale * (1 - i * 0.18),
      });
    }
  }

  private getEmoteTexture(kind: FishEmoteVfxKind): THREE.CanvasTexture {
    const existing = this.emoteTexCache.get(kind);
    if (existing) return existing;
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 96, 96);

    if (kind === "heart") {
      const grad = ctx.createRadialGradient(42, 36, 4, 48, 48, 40);
      grad.addColorStop(0, "#fda4af");
      grad.addColorStop(0.55, "#f43f5e");
      grad.addColorStop(1, "#be123c");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(48, 78);
      ctx.bezierCurveTo(18, 58, 12, 34, 28, 22);
      ctx.bezierCurveTo(38, 14, 48, 24, 48, 32);
      ctx.bezierCurveTo(48, 24, 58, 14, 68, 22);
      ctx.bezierCurveTo(84, 34, 78, 58, 48, 78);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(34, 32, 6, 4, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "music") {
      ctx.fillStyle = "#fde047";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(34, 66, 13, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(42, 22, 8, 44);
      ctx.beginPath();
      ctx.moveTo(42, 22);
      ctx.quadraticCurveTo(70, 26, 70, 44);
      ctx.lineTo(62, 44);
      ctx.quadraticCurveTo(60, 32, 42, 32);
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(48, 48, 2, 48, 48, 40);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#67e8f9");
      grad.addColorStop(1, "rgba(244,114,182,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 40 : 12;
        const x = 48 + Math.cos(a) * r;
        const y = 48 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.emoteTexCache.set(kind, tex);
    return tex;
  }

  public triggerEmoteBurst(pos: THREE.Vector3, kind: FishEmoteVfxKind): void {
    const tex = this.getEmoteTexture(kind);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(
        pos.x + Math.cos(a) * 1.4,
        pos.y + 0.6 + (i % 3) * 0.4,
        pos.z + Math.sin(a) * 1.4
      );
      const sz = 1.05 + (i % 3) * 0.25;
      sp.scale.set(sz, sz, 1);
      this.scene.add(sp);
      this.emoteSprites.push({
        sprite: sp,
        mat,
        vel: new THREE.Vector3(Math.cos(a) * 1.6, 2.8 + Math.random() * 1.4, Math.sin(a) * 1.6),
        life: 0,
        maxLife: 1.6,
      });
    }
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    nightMix: number,
    activeMap: ExpeditionMapId,
    inInteriorOrDungeon: boolean
  ): void {
    // 1. Wrap marine snow around player so ocean ALWAYS feels richly volumetric
    const half = this.planktonBox * 0.5;
    const halfY = 22;
    const arr = this.planktonPosAttr.array as Float32Array;

    for (let i = 0; i < this.planktonCount; i++) {
      const idx = i * 3;
      const phase = this.planktonOffsets[idx];
      const spd = this.planktonOffsets[idx + 1];

      let x = arr[idx] + Math.sin(time * 0.45 + phase) * dt * 0.85;
      let y = arr[idx + 1] + dt * spd * 0.42;
      let z = arr[idx + 2] + Math.cos(time * 0.4 + phase) * dt * 0.85;

      if (x - playerPos.x > half) x -= this.planktonBox;
      else if (x - playerPos.x < -half) x += this.planktonBox;

      if (y - playerPos.y > halfY) y -= halfY * 2;
      else if (y - playerPos.y < -halfY) y += halfY * 2;

      if (z - playerPos.z > half) z -= this.planktonBox;
      else if (z - playerPos.z < -half) z += this.planktonBox;

      // Clamp below water surface when in main ocean
      if (activeMap === "main_ocean" && !inInteriorOrDungeon && y > WATER_SURFACE_Y - 0.5) {
        y = playerPos.y - halfY + 2;
      }

      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
    }
    this.planktonPosAttr.needsUpdate = true;

    // Adapt plankton tint smoothly to biome / map / night
    if (activeMap === "sunset_atoll") {
      this.planktonMat.color.setHex(0xfde68a);
      this.planktonMat.opacity = 0.62;
    } else if (activeMap === "leviathan_canyon") {
      this.planktonMat.color.setHex(0xd8b4fe);
      this.planktonMat.opacity = 0.72;
    } else if (nightMix > 0.45) {
      this.planktonMat.color.setHex(0x38bdf8);
      this.planktonMat.opacity = 0.68;
    } else {
      this.planktonMat.color.setHex(0xcffafe);
      this.planktonMat.opacity = 0.48;
    }

    // 2. Smoothly follow player with sunlit local god-rays
    const showRays =
      activeMap === "main_ocean" &&
      !inInteriorOrDungeon &&
      playerPos.y > -28 &&
      nightMix < 0.72;
    this.rayGroup.visible = showRays;
    if (showRays) {
      this.rayGroup.position.x = THREE.MathUtils.lerp(
        this.rayGroup.position.x,
        playerPos.x,
        Math.min(1, dt * 1.4)
      );
      this.rayGroup.position.z = THREE.MathUtils.lerp(
        this.rayGroup.position.z,
        playerPos.z,
        Math.min(1, dt * 1.4)
      );
      const depthFade = THREE.MathUtils.clamp((playerPos.y + 28) / 48, 0, 1);
      const dayFade = 1 - nightMix;
      this.rayMats.forEach((m, i) => {
        const shimmer = 0.72 + Math.sin(time * 1.1 + i * 1.4) * 0.28;
        m.opacity = 0.052 * depthFade * dayFade * shimmer;
      });
    }

    // 3. Update splash droplets
    for (let i = this.splashDrops.length - 1; i >= 0; i--) {
      const d = this.splashDrops[i];
      d.life += dt;
      d.vel.y -= 24 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      const t = d.life / d.maxLife;
      d.mesh.scale.setScalar(Math.max(0.05, 1 - t));
      if (d.life >= d.maxLife || d.mesh.position.y < WATER_SURFACE_Y - 1.5) {
        this.scene.remove(d.mesh);
        this.splashDrops.splice(i, 1);
      }
    }

    // 4. Update expanding splash & shockwave rings
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.age += dt;
      if (r.age < 0) continue;
      const t = Math.min(1, r.age / r.maxAge);
      const eased = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.8 + eased * r.maxScale);
      r.mat.opacity = (1 - t) * 0.85;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        r.mat.dispose();
        this.shockRings.splice(i, 1);
      }
    }

    // 5. Update rising cute Fish Emote sprites
    for (let i = this.emoteSprites.length - 1; i >= 0; i--) {
      const e = this.emoteSprites[i];
      e.life += dt;
      e.sprite.position.addScaledVector(e.vel, dt);
      e.sprite.position.x += Math.sin(time * 4 + i) * dt * 0.6;
      const t = Math.min(1, e.life / e.maxLife);
      e.mat.opacity = 1 - t * t;
      if (e.life >= e.maxLife) {
        this.scene.remove(e.sprite);
        e.mat.dispose();
        this.emoteSprites.splice(i, 1);
      }
    }
  }
}
