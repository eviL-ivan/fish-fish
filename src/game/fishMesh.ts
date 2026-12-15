import * as THREE from "three";
import { FishBodyShape, FishSkinConfig } from "./types";

export interface FishRig {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyBasePositions?: Float32Array;
  tailPivot: THREE.Group;
  dorsalFin: THREE.Mesh;
  leftPectoral: THREE.Mesh;
  rightPectoral: THREE.Mesh;
  whiskers?: THREE.Mesh[];
  swimPhase: number;
  emissiveMaterials: THREE.MeshStandardMaterial[];
}

const bodyGeoCache = new Map<FishBodyShape, THREE.BufferGeometry>();
const tailGeoCache = new Map<FishBodyShape, THREE.BufferGeometry>();
const dorsalGeoCache = new Map<FishBodyShape, THREE.BufferGeometry>();
let sharedPectoralGeo: THREE.BufferGeometry | null = null;
let sharedVentralGeo: THREE.BufferGeometry | null = null;
let sharedEyeWhiteGeo: THREE.SphereGeometry | null = null;
let sharedEyePupilGeo: THREE.SphereGeometry | null = null;
let sharedScaleBump: THREE.CanvasTexture | null = null;

function getScaleBumpTexture(): THREE.CanvasTexture {
  if (sharedScaleBump) return sharedScaleBump;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 128);

  // Overlapping fish scale relief map
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 18; col++) {
      const cx = col * 15 + (row % 2) * 7.5;
      const cy = row * 11;
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 8.5);
      grad.addColorStop(0, "#d0d0d0");
      grad.addColorStop(0.75, "#909090");
      grad.addColorStop(1, "#454545");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  sharedScaleBump = tex;
  return tex;
}

function getBodyGeometry(shape: FishBodyShape): THREE.BufferGeometry {
  const cached = bodyGeoCache.get(shape);
  if (cached) return cached;

  const geo = new THREE.SphereGeometry(1, 24, 16);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const zNorm = (z + 1) * 0.5; // 0 at tail, 1 at nose
    const poleFade = Math.sqrt(Math.max(0, 1 - z * z));

    let lengthScale = 1.26;
    let widthProfile = 0.34;
    let heightProfile = 0.56;
    let yShift = 0.04 * Math.sin(zNorm * Math.PI);

    if (shape === "fusiform") {
      lengthScale = 1.28;
      widthProfile =
        0.34 * Math.sin(Math.pow(zNorm, 0.72) * Math.PI) + 0.03 * (1 - zNorm);
      heightProfile =
        0.54 * Math.sin(Math.pow(zNorm, 0.66) * Math.PI) + 0.06 * (1 - zNorm);
    } else if (shape === "disc") {
      // Tall, thin reef angelfish / tang / Moorish idol disc silhouette
      lengthScale = 1.08;
      widthProfile =
        0.22 * Math.sin(Math.pow(zNorm, 0.78) * Math.PI) + 0.025 * (1 - zNorm);
      heightProfile =
        0.82 * Math.sin(Math.pow(zNorm, 0.62) * Math.PI) + 0.07 * (1 - zNorm);
      yShift = 0.06 * Math.sin(zNorm * Math.PI);
    } else if (shape === "catfish") {
      // Broad sleek catfish body: wider flattened head (+Z), long muscular tapering tail (-Z)
      lengthScale = 1.48;
      widthProfile =
        0.48 * Math.sin(Math.pow(zNorm, 0.52) * Math.PI) + 0.04 * (1 - zNorm);
      heightProfile =
        0.38 * Math.sin(Math.pow(zNorm, 0.65) * Math.PI) + 0.05 * (1 - zNorm);
      yShift = -0.02 * Math.sin(zNorm * Math.PI);
    } else {
      // Sleek elongated exotic veil fish (betta / mandarinfish)
      lengthScale = 1.38;
      widthProfile =
        0.27 * Math.sin(Math.pow(zNorm, 0.68) * Math.PI) + 0.02 * (1 - zNorm);
      heightProfile =
        0.44 * Math.sin(Math.pow(zNorm, 0.7) * Math.PI) + 0.05 * (1 - zNorm);
      yShift = 0.02 * Math.sin(zNorm * Math.PI);
    }

    pos.setXYZ(
      i,
      x * (0.04 + widthProfile * 1.08) * (0.4 + 0.6 * poleFade),
      y * (0.05 + heightProfile * 1.05) * (0.4 + 0.6 * poleFade) + yShift,
      z * lengthScale
    );
  }

  geo.computeVertexNormals();
  bodyGeoCache.set(shape, geo);
  return geo;
}

function getTailGeometry(shape: FishBodyShape): THREE.BufferGeometry {
  const cached = tailGeoCache.get(shape);
  if (cached) return cached;

  const s = new THREE.Shape();
  if (shape === "veil") {
    // Long flowing ribbon veil tail
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.45, 0.62, -1.22, 0.78);
    s.quadraticCurveTo(-0.92, 0.25, -0.82, 0);
    s.quadraticCurveTo(-0.92, -0.25, -1.22, -0.78);
    s.quadraticCurveTo(-0.45, -0.62, 0, 0);
  } else if (shape === "disc") {
    // Sleek crescent reef tail
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.28, 0.56, -0.72, 0.68);
    s.quadraticCurveTo(-0.42, 0.14, -0.34, 0);
    s.quadraticCurveTo(-0.42, -0.14, -0.72, -0.68);
    s.quadraticCurveTo(-0.28, -0.56, 0, 0);
  } else {
    // Classic rounded-forked tropical tail
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.35, 0.44, -0.8, 0.56);
    s.quadraticCurveTo(-0.54, 0.14, -0.46, 0);
    s.quadraticCurveTo(-0.54, -0.14, -0.8, -0.56);
    s.quadraticCurveTo(-0.35, -0.44, 0, 0);
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.018);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  tailGeoCache.set(shape, geo);
  return geo;
}

function getDorsalGeometry(shape: FishBodyShape): THREE.BufferGeometry {
  const cached = dorsalGeoCache.get(shape);
  if (cached) return cached;

  const s = new THREE.Shape();
  if (shape === "disc") {
    // Dramatic tall sweeping pennant / banner dorsal fin
    s.moveTo(0.32, 0);
    s.quadraticCurveTo(0.08, 0.92, -0.78, 1.08);
    s.quadraticCurveTo(-0.62, 0.42, -0.74, -0.05);
    s.lineTo(0.28, -0.12);
    s.closePath();
  } else if (shape === "veil") {
    // Flowing translucent crest
    s.moveTo(0.42, 0);
    s.quadraticCurveTo(0.02, 0.74, -0.95, 0.66);
    s.quadraticCurveTo(-0.82, 0.22, -0.68, -0.04);
    s.lineTo(0.36, -0.06);
    s.closePath();
  } else {
    s.moveTo(0.42, 0);
    s.quadraticCurveTo(0.15, 0.48, -0.25, 0.42);
    s.quadraticCurveTo(-0.58, 0.34, -0.68, 0.04);
    s.lineTo(-0.45, -0.06);
    s.lineTo(0.35, -0.06);
    s.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.014);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  dorsalGeoCache.set(shape, geo);
  return geo;
}

function getSharedPectoralGeometry(): THREE.BufferGeometry {
  if (sharedPectoralGeo) return sharedPectoralGeo;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.14, 0.18, 0.48, 0.1);
  shape.quadraticCurveTo(0.52, -0.12, 0.22, -0.2);
  shape.quadraticCurveTo(0.05, -0.15, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.01);
  geo.computeVertexNormals();
  sharedPectoralGeo = geo;
  return geo;
}

function getSharedVentralGeometry(): THREE.BufferGeometry {
  if (sharedVentralGeo) return sharedVentralGeo;
  const shape = new THREE.Shape();
  shape.moveTo(0.2, 0);
  shape.quadraticCurveTo(-0.1, -0.34, -0.54, -0.24);
  shape.lineTo(-0.4, 0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.012);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  sharedVentralGeo = geo;
  return geo;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

function createFishTexture(skin: FishSkinConfig): THREE.CanvasTexture {
  const key = `${skin.id}-${skin.primary}-${skin.secondary}-${skin.accent}-${skin.pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Smooth vertical shading (rich dorsal, sunlit pearlescent belly)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, skin.primary);
  baseGrad.addColorStop(0.74, skin.primary);
  baseGrad.addColorStop(1, "#fff8f0");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 0.76;
  ctx.fillStyle = skin.primary;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  if (skin.pattern === "clown") {
    const bands = [
      { x: 118, bw: 48 },
      { x: 256, bw: 56 },
      { x: 388, bw: 36 },
    ];
    for (const b of bands) {
      ctx.fillStyle = skin.accent;
      ctx.fillRect(b.x - 8, 0, b.bw + 16, h);
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(b.x, 0, b.bw, h);
    }
  } else if (skin.pattern === "catfish") {
    // Mottled river/deep catfish olive-slate skin with organic spots & pale belly
    ctx.fillStyle = skin.secondary;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * w,
        24 + Math.random() * 145,
        14 + Math.random() * 28,
        8 + Math.random() * 14,
        Math.random() * 0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Warm sand-gold lateral shimmer
    ctx.fillStyle = skin.accent;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, 128, w, 28);
    ctx.globalAlpha = 1;
  } else if (skin.pattern === "tang") {
    ctx.fillStyle = skin.secondary;
    ctx.beginPath();
    ctx.ellipse(256, 74, 156, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.primary;
    ctx.beginPath();
    ctx.ellipse(226, 98, 74, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    const tailGrad = ctx.createLinearGradient(0, 0, 110, 0);
    tailGrad.addColorStop(0, skin.accent);
    tailGrad.addColorStop(1, "rgba(255,214,10,0)");
    ctx.fillStyle = tailGrad;
    ctx.fillRect(0, 0, 110, h);
  } else if (skin.pattern === "mandarin") {
    // Psychedelic wavy neon turquoise & deep navy ribbons on orange
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const yBase = 24 + i * 26;
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 17;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const y = yBase + Math.sin(x * 0.032 + i * 1.1) * 16;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = skin.secondary;
      ctx.lineWidth = 9;
      ctx.stroke();
    }
  } else if (skin.pattern === "emperor") {
    // Emperor Angelfish glowing golden horizontal/curved stripes + sapphire face mask
    ctx.strokeStyle = skin.secondary;
    ctx.lineWidth = 10;
    for (let y = 20; y < h - 18; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(w * 0.45, y - 18, w * 0.85, y + 6);
      ctx.stroke();
    }
    // Royal cyan rim mask near nose
    ctx.fillStyle = "#0a1128";
    ctx.fillRect(w * 0.78, 0, w * 0.22, h);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(w * 0.76, 0, 10, h);
  } else if (skin.pattern === "idol") {
    // Moorish Idol dramatic black-white-gold vertical bands
    ctx.fillStyle = skin.secondary;
    ctx.fillRect(84, 0, 88, h);
    ctx.fillRect(285, 0, 112, h);
    // Warm sunlit gold saddle
    const goldGrad = ctx.createLinearGradient(170, 0, 285, 0);
    goldGrad.addColorStop(0, skin.accent);
    goldGrad.addColorStop(1, skin.primary);
    ctx.fillStyle = goldGrad;
    ctx.fillRect(172, 0, 113, h);
    // Orange snout accent
    ctx.fillStyle = "#ff7b00";
    ctx.fillRect(w - 52, 84, 52, 84);
  } else if (skin.pattern === "neon") {
    // Iridescent glowing cyan + magenta lateral bands & speckles
    const stripeGrad = ctx.createLinearGradient(0, 0, w, 0);
    stripeGrad.addColorStop(0, skin.accent);
    stripeGrad.addColorStop(0.5, skin.secondary);
    stripeGrad.addColorStop(1, "#ffffff");
    ctx.fillStyle = stripeGrad;
    ctx.fillRect(0, 92, w, 34);

    ctx.fillStyle = skin.accent;
    ctx.fillRect(0, 132, w * 0.72, 28);

    // Bioluminescent stardust spots
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * w, 30 + Math.random() * 190, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Tropical reef stripes + lateral iridescent sheen
    ctx.fillStyle = skin.secondary;
    ctx.globalAlpha = 0.82;
    for (let x = 75; x < 430; x += 72) {
      ctx.fillRect(x, 0, 28, h * 0.74);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = skin.accent;
    ctx.fillRect(0, 110, w, 16);
  }

  // Shimmering overlapping scale detail
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.4;
  for (let y = 20; y < h - 14; y += 22) {
    for (let x = 14; x < w; x += 26) {
      ctx.beginPath();
      ctx.arc(x + ((y / 22) % 2) * 13, y, 11, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, texture);
  return texture;
}

export function createFishRig(
  skin: FishSkinConfig,
  options?: { scale?: number; deformableBody?: boolean }
): FishRig {
  const scale = options?.scale ?? 1;
  const deformableBody = options?.deformableBody ?? false;
  const shape = skin.shape;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const texture = createFishTexture(skin);
  const scaleBump = getScaleBumpTexture();
  const bodyGeo = deformableBody
    ? getBodyGeometry(shape).clone()
    : getBodyGeometry(shape);

  const isGlowing = skin.pattern === "neon" || skin.pattern === "mandarin";

  const bodyMat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: scaleBump,
    bumpScale: 0.035,
    roughness: 0.22,
    metalness: 0.18,
    emissive: new THREE.Color(skin.emissive),
    emissiveIntensity: isGlowing ? 0.58 : 0.14,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skin.finColor),
    roughness: 0.3,
    metalness: 0.1,
    transparent: true,
    opacity: shape === "veil" ? 0.8 : 0.9,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(skin.emissive),
    emissiveIntensity: isGlowing ? 0.7 : 0.18,
  });

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  let bodyBasePositions: Float32Array | undefined;
  if (deformableBody) {
    const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
    bodyBasePositions = new Float32Array(pos.array.length);
    bodyBasePositions.set(pos.array as Float32Array);
  }

  const tailZ =
    shape === "disc"
      ? -0.98
      : shape === "catfish"
        ? -1.36
        : shape === "veil"
          ? -1.26
          : -1.16;
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, tailZ);
  const tailMesh = new THREE.Mesh(getTailGeometry(shape), finMat);
  tailPivot.add(tailMesh);
  root.add(tailPivot);

  // Sculpted long Catfish Barbels (Whiskers!)
  let whiskers: THREE.Mesh[] | undefined;
  if (shape === "catfish") {
    whiskers = [];
    const whiskerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.accent),
      roughness: 0.45,
    });
    const longWGeo = new THREE.CylinderGeometry(0.028, 0.008, 1.35, 6);
    longWGeo.translate(0, 0.67, 0);
    for (const side of [-1, 1]) {
      const upperW = new THREE.Mesh(longWGeo, whiskerMat);
      upperW.position.set(side * 0.22, -0.02, 1.24);
      upperW.rotation.set(0.35, 0, side * -1.15);
      root.add(upperW);
      whiskers.push(upperW);

      const lowerW = new THREE.Mesh(longWGeo, whiskerMat);
      lowerW.scale.set(0.75, 0.62, 0.75);
      lowerW.position.set(side * 0.14, -0.1, 1.28);
      lowerW.rotation.set(0.55, 0, side * -0.82);
      root.add(lowerW);
      whiskers.push(lowerW);
    }
  }

  const dorsalFin = new THREE.Mesh(getDorsalGeometry(shape), finMat);
  dorsalFin.position.set(
    0,
    shape === "disc" ? 0.62 : shape === "veil" ? 0.36 : 0.44,
    -0.05
  );
  root.add(dorsalFin);

  const ventralFin = new THREE.Mesh(getSharedVentralGeometry(), finMat);
  ventralFin.position.set(0, shape === "disc" ? -0.56 : -0.36, -0.18);
  root.add(ventralFin);

  const pecX = shape === "disc" ? 0.19 : 0.27;
  const leftPectoral = new THREE.Mesh(getSharedPectoralGeometry(), finMat);
  leftPectoral.position.set(pecX, -0.1, 0.24);
  leftPectoral.rotation.set(0.15, -0.65, -0.25);
  root.add(leftPectoral);

  const rightPectoral = new THREE.Mesh(getSharedPectoralGeometry(), finMat);
  rightPectoral.position.set(-pecX, -0.1, 0.24);
  rightPectoral.scale.x = -1;
  rightPectoral.rotation.set(0.15, 0.65, 0.25);
  root.add(rightPectoral);

  if (!sharedEyeWhiteGeo) {
    sharedEyeWhiteGeo = new THREE.SphereGeometry(0.11, 10, 10);
  }
  if (!sharedEyePupilGeo) {
    sharedEyePupilGeo = new THREE.SphereGeometry(0.068, 8, 8);
  }

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.08,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.04,
    metalness: 0.25,
  });

  const eyeX = shape === "disc" ? 0.15 : 0.22;
  const eyeZ = shape === "disc" ? 0.64 : 0.78;
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeX, 0.15, eyeZ);
    const white = new THREE.Mesh(sharedEyeWhiteGeo, eyeWhiteMat);
    const pupil = new THREE.Mesh(sharedEyePupilGeo, eyePupilMat);
    pupil.position.set(side * 0.052, 0.008, 0.05);
    eyeGroup.add(white, pupil);
    root.add(eyeGroup);
  }

  return {
    root,
    bodyMesh,
    bodyBasePositions,
    tailPivot,
    dorsalFin,
    leftPectoral,
    rightPectoral,
    whiskers,
    swimPhase: Math.random() * Math.PI * 2,
    emissiveMaterials: [bodyMat, finMat],
  };
}

export function animateFishRig(
  rig: FishRig,
  dt: number,
  speedRatio: number,
  turnAmount = 0
): void {
  const freq = 5.4 + speedRatio * 11.5;
  rig.swimPhase += dt * freq;

  const wagAmp = 0.28 + speedRatio * 0.36;
  const wave = Math.sin(rig.swimPhase);
  const waveLag = Math.sin(rig.swimPhase - 0.85);

  rig.tailPivot.rotation.y = wave * wagAmp - turnAmount * 0.4;
  rig.dorsalFin.rotation.z = waveLag * 0.13;

  const pecWave = Math.sin(rig.swimPhase * 0.75);
  rig.leftPectoral.rotation.y = -0.68 + pecWave * 0.3;
  rig.rightPectoral.rotation.y = 0.68 - pecWave * 0.3;

  if (rig.whiskers) {
    for (let i = 0; i < rig.whiskers.length; i++) {
      rig.whiskers[i].rotation.x =
        0.4 + Math.sin(rig.swimPhase * 0.8 + i) * 0.14 - speedRatio * 0.25;
    }
  }

  if (rig.bodyBasePositions) {
    const pos = rig.bodyMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = rig.bodyBasePositions;
    const bendStrength = 0.085 + speedRatio * 0.085;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const rearFactor = THREE.MathUtils.clamp((0.8 - bz) / 2.0, 0, 1);
      const flex =
        Math.sin(rig.swimPhase - bz * 2.15) *
          bendStrength *
          rearFactor *
          rearFactor -
        turnAmount * 0.19 * rearFactor * rearFactor;
      pos.setXYZ(i, bx + flex, by, bz);
    }
    pos.needsUpdate = true;
  }
}

export const NPC_SPECIES: FishSkinConfig[] = [
  {
    id: "bluetang",
    name: "Жёлтая зебрасома",
    title: "",
    subtitle: "",
    shape: "disc",
    primary: "#ffd13b",
    secondary: "#fff5b8",
    accent: "#ff9f1c",
    finColor: "#ffe066",
    emissive: "#4d3500",
    pattern: "reef",
    swatch: ["#ffd13b", "#fff5b8", "#ff9f1c"],
    startRegionId: "lagoon",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 2 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "neon",
    name: "Бирюзовый хромис",
    title: "",
    subtitle: "",
    shape: "fusiform",
    primary: "#00c8d7",
    secondary: "#7ef9ff",
    accent: "#0077b6",
    finColor: "#64dfdf",
    emissive: "#00778a",
    pattern: "neon",
    swatch: ["#00c8d7", "#7ef9ff", "#0077b6"],
    startRegionId: "lagoon",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 3 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "clownfish",
    name: "Коралловый антиас",
    title: "",
    subtitle: "",
    shape: "veil",
    primary: "#ff5c8a",
    secondary: "#ff9ebb",
    accent: "#ffd166",
    finColor: "#ff7aa2",
    emissive: "#4f0c24",
    pattern: "reef",
    swatch: ["#ff5c8a", "#ff9ebb", "#ffd166"],
    startRegionId: "lagoon",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 2 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "catfish",
    name: "Рифовый сомик",
    title: "",
    subtitle: "",
    shape: "catfish",
    primary: "#4a5d4e",
    secondary: "#8fa68e",
    accent: "#d4a373",
    finColor: "#6b7f6e",
    emissive: "#16241b",
    pattern: "catfish",
    swatch: ["#4a5d4e", "#8fa68e", "#d4a373"],
    startRegionId: "kelp_forest",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 2, stamina: 4, sonar: 4, glow: 2 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "mandarin",
    name: "Рифовая мандаринка",
    title: "",
    subtitle: "",
    shape: "veil",
    primary: "#ff6b35",
    secondary: "#00f5d4",
    accent: "#1d3557",
    finColor: "#38f9d7",
    emissive: "#006d77",
    pattern: "mandarin",
    swatch: ["#ff6b35", "#00f5d4", "#1d3557"],
    startRegionId: "ancient_temple",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 4 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "idol",
    name: "Вымпельная бабочка",
    title: "",
    subtitle: "",
    shape: "disc",
    primary: "#fffbeb",
    secondary: "#111827",
    accent: "#facc15",
    finColor: "#fef08a",
    emissive: "#3b3207",
    pattern: "idol",
    swatch: ["#fffbeb", "#111827", "#facc15"],
    startRegionId: "geyser_valley",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 2 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
  {
    id: "emperor",
    name: "Сапфировый ангел",
    title: "",
    subtitle: "",
    shape: "disc",
    primary: "#1e3a8a",
    secondary: "#ffd166",
    accent: "#38bdf8",
    finColor: "#fbbf24",
    emissive: "#16295c",
    pattern: "emperor",
    swatch: ["#1e3a8a", "#ffd166", "#38bdf8"],
    startRegionId: "colosseum_ruins",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 3, sonar: 3, glow: 3 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
];
