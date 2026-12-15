import * as THREE from "three";
import { FishSkinConfig, FishSkinId } from "./types";

export interface FishRig {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyBasePositions?: Float32Array;
  tailPivot: THREE.Group;
  dorsalFin: THREE.Mesh;
  leftPectoral: THREE.Mesh;
  rightPectoral: THREE.Mesh;
  whiskers?: THREE.Mesh[];
  anglerLantern?: THREE.Group;
  anglerBulb?: THREE.Mesh;
  swimPhase: number;
  emissiveMaterials: THREE.MeshStandardMaterial[];
}

const bodyGeoCache = new Map<string, THREE.BufferGeometry>();
const tailGeoCache = new Map<string, THREE.BufferGeometry>();
const dorsalGeoCache = new Map<string, THREE.BufferGeometry>();
const ventralGeoCache = new Map<string, THREE.BufferGeometry>();
const pectoralGeoCache = new Map<string, THREE.BufferGeometry>();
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

function getBodyGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = bodyGeoCache.get(skinId);
  if (cached) return cached;

  const geo = new THREE.SphereGeometry(1, 26, 18);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const zNorm = (z + 1) * 0.5; // 0 = tail, 1 = nose
    const poleFade = Math.sqrt(Math.max(0, 1 - z * z));

    let lengthScale = 1.25;
    let widthProfile = 0.34;
    let heightProfile = 0.55;
    let yShift = 0.03 * Math.sin(zNorm * Math.PI);

    if (skinId === "catfish") {
      // Unmistakable Catfish anatomy: wide, flat shovel head (+Z), sleek muscular long tapering tail (-Z)!
      lengthScale = 1.62;
      const headBroad = Math.pow(zNorm, 0.42);
      widthProfile = 0.58 * Math.sin(headBroad * Math.PI) + 0.14 * Math.pow(zNorm, 2.2);
      // Flattened dorsal-ventral profile, especially flat belly
      heightProfile = 0.34 * Math.sin(Math.pow(zNorm, 0.58) * Math.PI) + 0.05 * (1 - zNorm);
      // Flatten belly slightly
      const bellyFlat = y < 0 ? 0.78 : 1.05;
      yShift = -0.04 * zNorm;
      pos.setXYZ(
        i,
        x * (0.06 + widthProfile * 1.1) * (0.42 + 0.58 * poleFade),
        y * bellyFlat * (0.05 + heightProfile * 1.06) * (0.4 + 0.6 * poleFade) + yShift,
        z * lengthScale
      );
      continue;
    } else if (skinId === "angler") {
      // Iconic Deep-Sea Anglerfish: huge bulbous round head-body (+Z), abruptly tapering muscular tail (-Z)!
      lengthScale = 1.22;
      const bulbous = Math.pow(zNorm, 0.36);
      widthProfile = 0.64 * Math.sin(bulbous * Math.PI) + 0.16 * Math.pow(zNorm, 1.8);
      heightProfile = 0.66 * Math.sin(bulbous * Math.PI) + 0.14 * Math.pow(zNorm, 1.6);
      yShift = -0.02 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "idol") {
      // Moorish Idol: tall triangular compressed disc + narrow elongated protruding snout!
      lengthScale = 1.18;
      const snoutPinch = zNorm > 0.78 ? Math.pow((zNorm - 0.78) / 0.22, 1.5) : 0;
      widthProfile =
        0.18 * Math.sin(Math.pow(zNorm, 0.8) * Math.PI) * (1 - snoutPinch * 0.55) + 0.02;
      heightProfile =
        0.95 * Math.sin(Math.pow(zNorm, 0.58) * Math.PI) * (1 - snoutPinch * 0.68) + 0.07;
      yShift = 0.08 * Math.sin(zNorm * Math.PI) - snoutPinch * 0.18;
      // Extend narrow snout forward
      const extraSnout = snoutPinch * 0.42;
      pos.setXYZ(
        i,
        x * (0.03 + widthProfile * 1.05) * (0.4 + 0.6 * poleFade),
        y * (0.04 + heightProfile * 1.04) * (0.4 + 0.6 * poleFade) + yShift,
        z * lengthScale + extraSnout
      );
      continue;
    } else if (skinId === "emperor") {
      // Emperor Angelfish: tall stately oval-diamond reef silhouette
      lengthScale = 1.14;
      widthProfile = 0.23 * Math.sin(Math.pow(zNorm, 0.76) * Math.PI) + 0.025;
      heightProfile = 0.88 * Math.sin(Math.pow(zNorm, 0.64) * Math.PI) + 0.07;
      yShift = 0.04 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "bluetang") {
      // Blue Tang: sleek sporty oval torpedo with slim caudal peduncle
      lengthScale = 1.24;
      widthProfile = 0.24 * Math.sin(Math.pow(zNorm, 0.72) * Math.PI) + 0.02;
      heightProfile = 0.68 * Math.sin(Math.pow(zNorm, 0.66) * Math.PI) + 0.04;
      yShift = 0.03 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "mandarin") {
      // Mandarinfish (Dragonet): plump rounded cheeks, tapered elongated tail, flat underside
      lengthScale = 1.38;
      widthProfile = 0.42 * Math.sin(Math.pow(zNorm, 0.54) * Math.PI) + 0.03;
      heightProfile = 0.46 * Math.sin(Math.pow(zNorm, 0.56) * Math.PI) + 0.05;
      yShift = -0.02 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "neon") {
      // Neon Betta: slender elegant elongated fighter body
      lengthScale = 1.32;
      widthProfile = 0.23 * Math.sin(Math.pow(zNorm, 0.68) * Math.PI) + 0.02;
      heightProfile = 0.39 * Math.sin(Math.pow(zNorm, 0.7) * Math.PI) + 0.05;
      yShift = 0.02 * Math.sin(zNorm * Math.PI);
    } else {
      // Clownfish: friendly plump rounded coral-reef torso
      lengthScale = 1.22;
      widthProfile = 0.38 * Math.sin(Math.pow(zNorm, 0.68) * Math.PI) + 0.035;
      heightProfile = 0.6 * Math.sin(Math.pow(zNorm, 0.64) * Math.PI) + 0.065;
      yShift = 0.04 * Math.sin(zNorm * Math.PI);
    }

    pos.setXYZ(
      i,
      x * (0.04 + widthProfile * 1.08) * (0.4 + 0.6 * poleFade),
      y * (0.05 + heightProfile * 1.05) * (0.4 + 0.6 * poleFade) + yShift,
      z * lengthScale
    );
  }

  geo.computeVertexNormals();
  bodyGeoCache.set(skinId, geo);
  return geo;
}

function getTailGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = tailGeoCache.get(skinId);
  if (cached) return cached;

  const s = new THREE.Shape();
  if (skinId === "catfish" || skinId === "angler") {
    // Broad rounded paddle/spatula tail!
    s.moveTo(0, 0.12);
    s.quadraticCurveTo(-0.35, 0.48, -0.88, 0.36);
    s.quadraticCurveTo(-1.05, 0, -0.88, -0.36);
    s.quadraticCurveTo(-0.35, -0.48, 0, -0.12);
    s.closePath();
  } else if (skinId === "neon") {
    // Dramatic Halfmoon Betta huge fan veil tail!
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(-0.28, 0.92, -1.35, 1.08);
    s.quadraticCurveTo(-1.62, 0.4, -1.48, 0);
    s.quadraticCurveTo(-1.62, -0.4, -1.35, -1.08);
    s.quadraticCurveTo(-0.28, -0.92, 0, -0.08);
    s.closePath();
  } else if (skinId === "bluetang") {
    // Sharp swept athletic crescent speed tail
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.32, 0.62, -0.96, 0.78);
    s.quadraticCurveTo(-0.46, 0.16, -0.38, 0);
    s.quadraticCurveTo(-0.46, -0.16, -0.96, -0.78);
    s.quadraticCurveTo(-0.32, -0.62, 0, 0);
  } else if (skinId === "clownfish") {
    // Soft rounded tropical fan tail
    s.moveTo(0, 0.1);
    s.quadraticCurveTo(-0.36, 0.56, -0.76, 0.44);
    s.quadraticCurveTo(-0.88, 0, -0.76, -0.44);
    s.quadraticCurveTo(-0.36, -0.56, 0, -0.1);
    s.closePath();
  } else if (skinId === "mandarin") {
    // Wide scalloped dragonet fan tail
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(-0.42, 0.64, -1.02, 0.62);
    s.quadraticCurveTo(-1.12, 0, -1.02, -0.62);
    s.quadraticCurveTo(-0.42, -0.64, 0, -0.08);
    s.closePath();
  } else {
    // Graceful forked crescent reef tail (Emperor / Idol)
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.28, 0.58, -0.76, 0.68);
    s.quadraticCurveTo(-0.42, 0.14, -0.34, 0);
    s.quadraticCurveTo(-0.42, -0.14, -0.76, -0.68);
    s.quadraticCurveTo(-0.28, -0.58, 0, 0);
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
  tailGeoCache.set(skinId, geo);
  return geo;
}

function getDorsalGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = dorsalGeoCache.get(skinId);
  if (cached) return cached;

  const s = new THREE.Shape();
  if (skinId === "catfish") {
    // Compact triangular dorsal spine fin + low rear adipose ridge
    s.moveTo(0.45, 0);
    s.lineTo(0.22, 0.56);
    s.quadraticCurveTo(-0.08, 0.42, -0.22, 0.04);
    s.lineTo(-0.55, 0.04);
    s.quadraticCurveTo(-0.85, 0.24, -1.18, 0.06);
    s.lineTo(-1.12, -0.06);
    s.lineTo(0.42, -0.06);
    s.closePath();
  } else if (skinId === "idol") {
    // Iconic ultra-long trailing Moorish Idol dorsal pennant!
    s.moveTo(0.32, 0);
    s.quadraticCurveTo(0.18, 1.35, -1.65, 1.55);
    s.quadraticCurveTo(-0.72, 0.95, -0.58, 0.02);
    s.lineTo(0.28, -0.12);
    s.closePath();
  } else if (skinId === "neon") {
    // Huge billowing Betta dorsal sail
    s.moveTo(0.35, 0);
    s.quadraticCurveTo(0.05, 1.05, -1.18, 0.92);
    s.quadraticCurveTo(-1.05, 0.35, -0.78, -0.04);
    s.lineTo(0.3, -0.06);
    s.closePath();
  } else if (skinId === "mandarin") {
    // Tall spiky double dragonet dorsal crest!
    s.moveTo(0.55, 0);
    s.lineTo(0.38, 0.88);
    s.lineTo(0.05, 0.28);
    s.quadraticCurveTo(-0.35, 0.62, -0.82, 0.42);
    s.lineTo(-0.74, -0.04);
    s.lineTo(0.5, -0.06);
    s.closePath();
  } else if (skinId === "emperor") {
    // Sweeping regal angelfish back-swept dorsal plume
    s.moveTo(0.45, 0);
    s.quadraticCurveTo(0.05, 0.72, -1.08, 0.82);
    s.quadraticCurveTo(-0.78, 0.28, -0.75, -0.08);
    s.lineTo(0.38, -0.1);
    s.closePath();
  } else {
    // Rounded double-scalloped clownfish / tang dorsal
    s.moveTo(0.48, 0);
    s.quadraticCurveTo(0.26, 0.5, 0.02, 0.36);
    s.quadraticCurveTo(-0.32, 0.48, -0.68, 0.08);
    s.lineTo(-0.55, -0.06);
    s.lineTo(0.42, -0.06);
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
  dorsalGeoCache.set(skinId, geo);
  return geo;
}

function getVentralGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = ventralGeoCache.get(skinId);
  if (cached) return cached;

  const s = new THREE.Shape();
  if (skinId === "catfish") {
    // Long continuous catfish anal fin running along lower tail!
    s.moveTo(0.15, 0);
    s.quadraticCurveTo(-0.45, -0.34, -1.25, -0.18);
    s.lineTo(-1.15, 0.05);
    s.lineTo(0.1, 0.05);
    s.closePath();
  } else if (skinId === "neon") {
    // Flowing grand Betta lower veil skirt
    s.moveTo(0.32, 0);
    s.quadraticCurveTo(-0.18, -0.92, -1.15, -0.76);
    s.lineTo(-0.82, 0.05);
    s.closePath();
  } else if (skinId === "emperor" || skinId === "idol") {
    // Dramatic pointed lower crescent fin
    s.moveTo(0.22, 0);
    s.quadraticCurveTo(-0.1, -0.72, -0.95, -0.62);
    s.lineTo(-0.62, 0.06);
    s.closePath();
  } else {
    s.moveTo(0.2, 0);
    s.quadraticCurveTo(-0.1, -0.34, -0.54, -0.24);
    s.lineTo(-0.4, 0.04);
    s.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.012);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  ventralGeoCache.set(skinId, geo);
  return geo;
}

function getPectoralGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = pectoralGeoCache.get(skinId);
  if (cached) return cached;

  const shape = new THREE.Shape();
  if (skinId === "catfish" || skinId === "mandarin") {
    // Wide rounded bottom-dweller wing paddles
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.24, 0.28, 0.68, 0.14);
    shape.quadraticCurveTo(0.72, -0.18, 0.3, -0.28);
    shape.quadraticCurveTo(0.08, -0.2, 0, 0);
  } else {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.14, 0.18, 0.48, 0.1);
    shape.quadraticCurveTo(0.52, -0.12, 0.22, -0.2);
    shape.quadraticCurveTo(0.05, -0.15, 0, 0);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.01);
  geo.computeVertexNormals();
  pectoralGeoCache.set(skinId, geo);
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
    // Rich mottled olive-bronze river/deep catfish skin with pale creamy belly!
    const bellyGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
    bellyGrad.addColorStop(0, "rgba(218, 200, 168, 0)");
    bellyGrad.addColorStop(1, "#e2d4b7");
    ctx.fillStyle = bellyGrad;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);

    ctx.fillStyle = "#2d3b32";
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 48; i++) {
      ctx.beginPath();
      ctx.ellipse(
        ((i * 73) % w),
        18 + ((i * 41) % 128),
        16 + (i % 4) * 9,
        9 + (i % 3) * 6,
        (i % 5) * 0.2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Lateral golden-bronze whisker-line stripe
    ctx.fillStyle = skin.accent;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 126, w, 16);
    ctx.globalAlpha = 1;
  } else if (skin.pattern === "angler") {
    // Deep abyssal midnight-indigo mottled skin with eerie glowing cyan bioluminescent pores!
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#120f26");
    grad.addColorStop(0.55, "#231c47");
    grad.addColorStop(1, "#372c6b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing abyssal speckles along the flanks
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(0, 245, 212, 0.55)" : "rgba(192, 132, 252, 0.32)";
      ctx.beginPath();
      ctx.arc(((i * 67) % w), 28 + ((i * 43) % 190), 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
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
    ctx.strokeStyle = skin.secondary;
    ctx.lineWidth = 10;
    for (let y = 20; y < h - 18; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(w * 0.45, y - 18, w * 0.85, y + 6);
      ctx.stroke();
    }
    ctx.fillStyle = "#0a1128";
    ctx.fillRect(w * 0.78, 0, w * 0.22, h);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(w * 0.76, 0, 10, h);
  } else if (skin.pattern === "idol") {
    ctx.fillStyle = skin.secondary;
    ctx.fillRect(84, 0, 88, h);
    ctx.fillRect(285, 0, 112, h);
    const goldGrad = ctx.createLinearGradient(170, 0, 285, 0);
    goldGrad.addColorStop(0, skin.accent);
    goldGrad.addColorStop(1, skin.primary);
    ctx.fillStyle = goldGrad;
    ctx.fillRect(172, 0, 113, h);
    ctx.fillStyle = "#ff7b00";
    ctx.fillRect(w - 52, 84, 52, 84);
  } else if (skin.pattern === "neon") {
    const stripeGrad = ctx.createLinearGradient(0, 0, w, 0);
    stripeGrad.addColorStop(0, skin.accent);
    stripeGrad.addColorStop(0.5, skin.secondary);
    stripeGrad.addColorStop(1, "#ffffff");
    ctx.fillStyle = stripeGrad;
    ctx.fillRect(0, 92, w, 34);
    ctx.fillStyle = skin.accent;
    ctx.fillRect(0, 132, w * 0.72, 28);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc(((i * 53) % w), 30 + ((i * 37) % 190), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = skin.secondary;
    ctx.globalAlpha = 0.82;
    for (let x = 75; x < 430; x += 72) {
      ctx.fillRect(x, 0, 28, h * 0.74);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = skin.accent;
    ctx.fillRect(0, 110, w, 16);
  }

  // Subtle scales (smooth leathery skin for catfish!)
  if (skin.pattern !== "catfish") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.4;
    for (let y = 20; y < h - 14; y += 22) {
      for (let x = 14; x < w; x += 26) {
        ctx.beginPath();
        ctx.arc(x + ((y / 22) % 2) * 13, y, 11, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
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
  const skinId = skin.id;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const texture = createFishTexture(skin);
  const scaleBump = getScaleBumpTexture();
  const bodyGeo = deformableBody
    ? getBodyGeometry(skinId).clone()
    : getBodyGeometry(skinId);

  const isGlowing =
    skin.pattern === "neon" ||
    skin.pattern === "mandarin" ||
    skin.pattern === "angler";

  const bodyMat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: skinId === "catfish" ? null : scaleBump,
    bumpScale: 0.035,
    roughness: skinId === "catfish" ? 0.34 : 0.22,
    metalness: 0.16,
    emissive: new THREE.Color(skin.emissive),
    emissiveIntensity: isGlowing ? 0.58 : 0.15,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skin.finColor),
    roughness: 0.28,
    metalness: 0.1,
    transparent: true,
    opacity: skinId === "neon" ? 0.78 : 0.9,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(skin.emissive),
    emissiveIntensity: isGlowing ? 0.72 : 0.18,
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
    skinId === "catfish"
      ? -1.48
      : skinId === "idol" || skinId === "emperor"
        ? -1.04
        : skinId === "mandarin"
          ? -1.26
          : -1.16;
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, tailZ);
  const tailMesh = new THREE.Mesh(getTailGeometry(skinId), finMat);
  tailPivot.add(tailMesh);
  root.add(tailPivot);

  const dorsalY =
    skinId === "idol" || skinId === "emperor"
      ? 0.68
      : skinId === "catfish"
        ? 0.26
        : skinId === "neon"
          ? 0.32
          : 0.44;
  const dorsalFin = new THREE.Mesh(getDorsalGeometry(skinId), finMat);
  dorsalFin.position.set(0, dorsalY, -0.05);
  root.add(dorsalFin);

  const ventralY =
    skinId === "idol" || skinId === "emperor"
      ? -0.58
      : skinId === "catfish"
        ? -0.22
        : -0.34;
  const ventralFin = new THREE.Mesh(getVentralGeometry(skinId), finMat);
  ventralFin.position.set(0, ventralY, -0.18);
  root.add(ventralFin);

  const pecX =
    skinId === "catfish"
      ? 0.44
      : skinId === "angler"
        ? 0.58
        : skinId === "idol" || skinId === "emperor"
          ? 0.19
          : 0.28;
  const pecY = skinId === "catfish" ? -0.12 : -0.1;
  const pecZ = skinId === "catfish" ? 0.48 : 0.24;

  const pecGeo = getPectoralGeometry(skinId);
  const leftPectoral = new THREE.Mesh(pecGeo, finMat);
  leftPectoral.position.set(pecX, pecY, pecZ);
  leftPectoral.rotation.set(0.15, -0.65, -0.22);
  root.add(leftPectoral);

  const rightPectoral = new THREE.Mesh(pecGeo, finMat);
  rightPectoral.position.set(-pecX, pecY, pecZ);
  rightPectoral.scale.x = -1;
  rightPectoral.rotation.set(0.15, 0.65, 0.22);
  root.add(rightPectoral);

  // Species-specific anatomical features!
  let whiskers: THREE.Mesh[] | undefined;
  if (skinId === "catfish") {
    // 6 iconic curved Catfish Barbels (2 huge sweeping upper whiskers + 4 chin feelers) + broad catfish mouth rim!
    whiskers = [];
    const whiskerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.accent),
      emissive: new THREE.Color("#4a3319"),
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });

    // Curved whisker geometry via TubeGeometry for super organic feel!
    const longCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.42, -0.05, 0.25),
      new THREE.Vector3(0.95, -0.12, -0.15),
      new THREE.Vector3(1.38, -0.18, -0.82),
    ]);
    const longWGeo = new THREE.TubeGeometry(longCurve, 12, 0.032, 6, false);

    const shortCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.24, -0.15, 0.2),
      new THREE.Vector3(0.42, -0.35, 0.05),
    ]);
    const shortWGeo = new THREE.TubeGeometry(shortCurve, 8, 0.022, 5, false);

    for (const side of [-1, 1]) {
      const mainW = new THREE.Mesh(longWGeo, whiskerMat);
      mainW.position.set(side * 0.28, -0.04, 1.48);
      if (side < 0) mainW.scale.x = -1;
      root.add(mainW);
      whiskers.push(mainW);

      const chin1 = new THREE.Mesh(shortWGeo, whiskerMat);
      chin1.position.set(side * 0.2, -0.14, 1.52);
      if (side < 0) chin1.scale.x = -1;
      root.add(chin1);
      whiskers.push(chin1);

      const chin2 = new THREE.Mesh(shortWGeo, whiskerMat);
      chin2.scale.set(side * 0.65, 0.65, 0.65);
      chin2.position.set(side * 0.1, -0.18, 1.56);
      root.add(chin2);
      whiskers.push(chin2);
    }

    // Wide catfish lip/snout ridge
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.055, 8, 16, Math.PI),
      whiskerMat
    );
    lip.position.set(0, -0.08, 1.54);
    lip.rotation.x = Math.PI / 2;
    root.add(lip);
  }

  // Iconic Deep-Sea Anglerfish Lure (Curved Illicium + Glowing Esca Bulb + Wide Fanged Jaw!)
  let anglerLantern: THREE.Group | undefined;
  let anglerBulb: THREE.Mesh | undefined;
  if (skinId === "angler") {
    anglerLantern = new THREE.Group();
    anglerLantern.position.set(0, 0.56, 0.72);

    // Curved fishing stalk arching forward over the angler's mouth!
    const rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.52, 0.35),
      new THREE.Vector3(0, 0.56, 0.92),
      new THREE.Vector3(0, 0.16, 1.24),
    ]);
    const rodGeo = new THREE.TubeGeometry(rodCurve, 14, 0.036, 7, false);
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2d63,
      emissive: 0x1e1b4b,
      roughness: 0.4,
    });
    anglerLantern.add(new THREE.Mesh(rodGeo, rodMat));

    // Glowing Esca Lantern Bulb + translucent outer aura + real PointLight!
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xdffbff,
      emissive: 0x00f5d4,
      emissiveIntensity: 2.2,
      roughness: 0.08,
    });
    anglerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), bulbMat);
    anglerBulb.position.set(0, 0.12, 1.25);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x5efce8,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), haloMat);
    halo.position.copy(anglerBulb.position);

    const lureLight = new THREE.PointLight(0x00f5d4, 2.2, 18, 1.5);
    lureLight.position.copy(anglerBulb.position);

    anglerLantern.add(anglerBulb, halo, lureLight);
    root.add(anglerLantern);

    // Wide menacing lower jaw + tiny gleaming white needle fangs!
    const jawMat = new THREE.MeshStandardMaterial({
      color: 0x16122c,
      roughness: 0.45,
    });
    const lowerJaw = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.1, 8, 18, Math.PI),
      jawMat
    );
    lowerJaw.position.set(0, -0.22, 0.95);
    lowerJaw.rotation.set(Math.PI / 2 - 0.28, 0, 0);
    root.add(lowerJaw);

    const fangGeo = new THREE.ConeGeometry(0.038, 0.24, 5);
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.35,
      roughness: 0.15,
    });
    for (let f = -3; f <= 3; f++) {
      const ang = (f / 3.5) * 1.15;
      const fx = Math.sin(ang) * 0.41;
      const fz = 0.95 + Math.cos(ang) * 0.38;
      // Lower fangs pointing up
      const lf = new THREE.Mesh(fangGeo, fangMat);
      lf.position.set(fx, -0.1, fz);
      lf.rotation.x = -0.22;
      root.add(lf);

      // Upper fangs pointing down
      if (Math.abs(f) <= 2) {
        const uf = new THREE.Mesh(fangGeo, fangMat);
        uf.scale.setScalar(0.8);
        uf.position.set(fx * 0.92, 0.14, fz - 0.03);
        uf.rotation.x = Math.PI + 0.18;
        root.add(uf);
      }
    }
  }

  // Glossy Eyes positioned anatomically per species
  if (!sharedEyeWhiteGeo) {
    sharedEyeWhiteGeo = new THREE.SphereGeometry(0.11, 10, 10);
  }
  if (!sharedEyePupilGeo) {
    sharedEyePupilGeo = new THREE.SphereGeometry(0.068, 8, 8);
  }

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color:
      skinId === "catfish"
        ? 0xfef08a
        : skinId === "angler"
          ? 0x7ef9ff
          : 0xffffff,
    emissive: skinId === "angler" ? 0x00e5ff : 0x000000,
    emissiveIntensity: skinId === "angler" ? 0.65 : 0,
    roughness: 0.12,
    metalness: 0.08,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.04,
    metalness: 0.25,
  });

  const eyeX =
    skinId === "catfish"
      ? 0.34
      : skinId === "angler"
        ? 0.42
        : skinId === "idol" || skinId === "emperor"
          ? 0.15
          : 0.24;
  const eyeY =
    skinId === "catfish"
      ? 0.16
      : skinId === "angler"
        ? 0.24
        : skinId === "mandarin"
          ? 0.22
          : 0.15;
  const eyeZ =
    skinId === "catfish"
      ? 1.12
      : skinId === "angler"
        ? 0.88
        : skinId === "idol"
          ? 0.72
          : 0.78;
  const eyeScale =
    skinId === "mandarin"
      ? 1.25
      : skinId === "angler"
        ? 1.18
        : skinId === "catfish"
          ? 0.92
          : 1.0;

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeX, eyeY, eyeZ);
    eyeGroup.scale.setScalar(eyeScale);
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
    anglerLantern,
    anglerBulb,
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
      rig.whiskers[i].rotation.y =
        Math.sin(rig.swimPhase * 0.65 + i * 0.9) * 0.12;
      rig.whiskers[i].rotation.z =
        Math.cos(rig.swimPhase * 0.55 + i) * 0.08;
    }
  }

  if (rig.anglerLantern) {
    rig.anglerLantern.rotation.x = Math.sin(rig.swimPhase * 0.7) * 0.1;
    rig.anglerLantern.rotation.z = Math.cos(rig.swimPhase * 0.55) * 0.08;
  }
  if (rig.anglerBulb) {
    const pulse = 1 + Math.sin(rig.swimPhase * 0.9) * 0.14;
    rig.anglerBulb.scale.setScalar(pulse);
  }

  if (rig.bodyBasePositions) {
    const pos = rig.bodyMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = rig.bodyBasePositions;
    const bendStrength = 0.085 + speedRatio * 0.085;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const rearFactor = THREE.MathUtils.clamp((0.8 - bz) / 2.2, 0, 1);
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
