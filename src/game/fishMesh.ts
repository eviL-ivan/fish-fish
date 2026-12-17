import * as THREE from "three";
import { getFishScalesBumpTexture } from "./textures";
import {
  ArmorId,
  FishCustomStyle,
  FishSkinConfig,
  FishSkinId,
  FishTattooId,
} from "./types";

export interface FishRig {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyBasePositions?: Float32Array;
  tailPivot: THREE.Group;
  tailBaseZ?: number;
  dorsalFin: THREE.Mesh;
  ventralFin?: THREE.Mesh;
  pelvicFins?: THREE.Mesh[];
  leftPectoral: THREE.Mesh;
  rightPectoral: THREE.Mesh;
  mouthMesh?: THREE.Object3D;
  whiskers?: THREE.Mesh[];
  anglerLantern?: THREE.Group;
  anglerBulb?: THREE.Mesh;
  anglerJaw?: THREE.Group;
  flutterParts?: THREE.Object3D[];
  pufferGroup?: THREE.Group;
  pufferSpines?: THREE.Mesh[];
  puffAmount?: number;
  auraGroup?: THREE.Group;
  auraRainbowMats?: THREE.MeshBasicMaterial[];
  evolutionGroup?: THREE.Group;
  evolutionTier?: number;
  armorGroup?: THREE.Group;
  armorId?: ArmorId;
  gillCovers?: THREE.Mesh[];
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
let sharedAnglerBump: THREE.CanvasTexture | null = null;

function getAnglerBumpTexture(): THREE.CanvasTexture {
  if (sharedAnglerBump) return sharedAnglerBump;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#707070";
  ctx.fillRect(0, 0, 256, 128);

  // Organic deep-sea gnarled skin folds and warty dermal spinules
  for (let i = 0; i < 140; i++) {
    const cx = (i * 53) % 256;
    const cy = (i * 31) % 128;
    const r = 3 + (i % 7) * 2.2;
    const g = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
    g.addColorStop(0, i % 3 === 0 ? "#e8e8e8" : "#3a3a3a");
    g.addColorStop(0.65, "#787878");
    g.addColorStop(1, "rgba(112,112,112,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(35,35,35,0.45)";
  ctx.lineWidth = 2;
  for (let y = 12; y < 120; y += 16) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin(x * 0.08 + y) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  sharedAnglerBump = tex;
  return tex;
}

/** Builds a razor-sharp tapered curved geometry along any 3D curve (for recurved angler fangs & tapered illicium rod) */
function createTaperedCurveGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, p);
    const r = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(u, 0.85));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      n.x = cos * N.x + sin * B.x;
      n.y = cos * N.y + sin * B.y;
      n.z = cos * N.z + sin * B.z;
      n.normalize();
      vertices.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z);
      uvs.push(u, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = stride * (i - 1) + (j - 1);
      const b = stride * i + (j - 1);
      const c = stride * i + j;
      const d = stride * (i - 1) + j;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getBodyGeometry(skinId: FishSkinId): THREE.BufferGeometry {
  const cached = bodyGeoCache.get(skinId);
  if (cached) return cached;

  // High-detail smooth geometry (34x24) for every single species!
  const geo = new THREE.SphereGeometry(1, 34, 24);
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
      lengthScale = 1.62;
      const headBroad = Math.pow(zNorm, 0.42);
      widthProfile =
        0.58 * Math.sin(headBroad * Math.PI) + 0.14 * Math.pow(zNorm, 2.2);
      heightProfile =
        0.34 * Math.sin(Math.pow(zNorm, 0.58) * Math.PI) + 0.05 * (1 - zNorm);
      const bellyFlat = y < 0 ? 0.78 : 1.05;
      yShift = -0.04 * zNorm;
      pos.setXYZ(
        i,
        x * (0.06 + widthProfile * 1.1) * (0.42 + 0.58 * poleFade),
        y * bellyFlat * (0.05 + heightProfile * 1.06) * (0.4 + 0.6 * poleFade) +
          yShift,
        z * lengthScale
      );
      continue;
    } else if (skinId === "angler") {
      // Iconic Humpback Blackdevil Anglerfish (Melanocetus johnsonii):
      // Massive globose hunched front head, steeply tapering slim muscular tail peduncle,
      // organic gnarled dermal bumps, and an indented gaping front mouth cavern!
      lengthScale = 1.24;
      const headCurve = Math.pow(zNorm, 0.34);
      const rearTaper = zNorm < 0.35 ? Math.pow(zNorm / 0.35, 0.72) : 1.0;
      widthProfile =
        (0.68 * Math.sin(headCurve * Math.PI) + 0.19 * Math.pow(zNorm, 1.5)) *
        (0.28 + 0.72 * rearTaper);
      heightProfile =
        (0.66 * Math.sin(headCurve * Math.PI) + 0.16 * Math.pow(zNorm, 1.35)) *
        (0.32 + 0.68 * rearTaper);

      // Hunched dorsal back + organic gnarled abyssal surface nodules
      const hump = Math.sin(Math.pow(zNorm, 0.65) * Math.PI) * 0.12;
      const gnarl =
        (Math.sin(x * 8.5 + z * 7.2) * Math.cos(y * 7.8 + z * 5.4) * 0.036 +
          Math.sin(z * 14.0 + y * 9.0) * 0.018) *
        (0.35 + 0.65 * zNorm);

      // Carve a deep oblique mouth cavity into the front face (+Z) so the overhanging brow & jaw read clearly!
      const inMouthY = y > -0.58 && y < 0.24 ? Math.cos(((y + 0.17) / 0.42) * Math.PI * 0.5) : 0;
      const inMouthX = Math.max(0, 1 - x * x * 1.15);
      const mouthIndent =
        zNorm > 0.68 ? Math.pow((zNorm - 0.68) / 0.32, 1.35) * inMouthY * inMouthX * 0.46 : 0;

      // Subtle sculpted supraorbital brow ridge above each eye
      const browBoost =
        zNorm > 0.64 && zNorm < 0.92 && y > 0.22 && y < 0.58 && Math.abs(x) > 0.25
          ? 0.075 * Math.sin(((zNorm - 0.64) / 0.28) * Math.PI)
          : 0;

      const rx =
        x * (0.04 + widthProfile * 1.06) * (0.42 + 0.58 * poleFade) +
        Math.sign(x) * (gnarl * 0.8 + browBoost);
      const ry =
        y * (0.05 + heightProfile * 1.04) * (0.42 + 0.58 * poleFade) +
        hump +
        gnarl +
        browBoost * 0.6;
      const rz = z * lengthScale - mouthIndent;
      pos.setXYZ(i, rx, ry, rz);
      continue;
    } else if (skinId === "hammerhead") {
      // Sleek muscular predator shark torso: long hydrodynamic hull tapering smoothly to tail
      lengthScale = 1.85;
      widthProfile =
        0.38 * Math.sin(Math.pow(zNorm, 0.58) * Math.PI) + 0.03 * (1 - zNorm);
      heightProfile =
        0.42 * Math.sin(Math.pow(zNorm, 0.55) * Math.PI) + 0.04 * (1 - zNorm);
      const bellyFlat = y < 0 ? 0.82 : 1.08;
      pos.setXYZ(
        i,
        x * (0.04 + widthProfile * 1.08) * (0.4 + 0.6 * poleFade),
        y * bellyFlat * (0.05 + heightProfile * 1.05) * (0.4 + 0.6 * poleFade) +
          0.03 * Math.sin(zNorm * Math.PI),
        z * lengthScale
      );
      continue;
    } else if (skinId === "puffer" || skinId === "royal_puffer") {
      // Silky sculpted adorable pufferfish body: round plump cheeks, soft creamy belly, gentle dainty taper to tail!
      const rearTaper = zNorm < 0.26 ? 0.56 + 0.44 * Math.pow(zNorm / 0.26, 0.72) : 1.0;
      const cheekFull = zNorm > 0.52 && zNorm < 0.88 ? 1.0 + 0.08 * Math.sin(((zNorm - 0.52) / 0.36) * Math.PI) : 1.0;
      const bellyCurve = y < 0 ? 1.05 : 0.96;
      const sx = x * 0.84 * rearTaper * cheekFull;
      const sy = y * 0.79 * rearTaper * bellyCurve;
      const sz = z * 0.98;
      pos.setXYZ(i, sx, sy, sz);
      continue;
    } else if (skinId === "swordfish") {
      // Ultra-sleek narrow hydrodynamic sailfish / swordfish bullet torso!
      lengthScale = 1.72;
      widthProfile =
        0.26 * Math.sin(Math.pow(zNorm, 0.6) * Math.PI) + 0.02 * (1 - zNorm);
      heightProfile =
        0.46 * Math.sin(Math.pow(zNorm, 0.58) * Math.PI) + 0.03 * (1 - zNorm);
      yShift = 0.02 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "seadragon") {
      // Graceful arched S-curved seahorse-dragon slender segmented body:
      // Gently raised arched chest/neck toward the head (+Z), elegant dip along mid-back, curling tail (-Z)!
      lengthScale = 1.65;
      widthProfile =
        0.22 * Math.sin(Math.pow(zNorm, 0.52) * Math.PI) + 0.05 * zNorm;
      heightProfile =
        0.34 * Math.sin(Math.pow(zNorm, 0.48) * Math.PI) + 0.07 * zNorm;
      const sCurveY =
        Math.sin((zNorm - 0.15) * Math.PI * 1.15) * 0.28 +
        (zNorm > 0.7 ? (zNorm - 0.7) * 0.55 : 0);
      pos.setXYZ(
        i,
        x * (0.04 + widthProfile * 1.05) * (0.48 + 0.52 * poleFade),
        y * (0.05 + heightProfile * 1.04) * (0.48 + 0.52 * poleFade) + sCurveY,
        z * lengthScale
      );
      continue;
    } else if (skinId === "lionfish") {
      // Compact regal striped reef predator with smooth rounded snout & tapered tail
      lengthScale = 1.24;
      const rearTaper = zNorm < 0.48 ? 0.25 + 0.75 * Math.pow(zNorm / 0.48, 0.75) : 1.0;
      const frontShape = zNorm > 0.7 ? 1.0 - 0.28 * Math.pow((zNorm - 0.7) / 0.3, 1.4) : 1.0;
      pos.setXYZ(
        i,
        x * 0.4 * rearTaper * frontShape,
        y * 0.62 * rearTaper * frontShape + 0.04 * Math.sin(zNorm * Math.PI),
        z * lengthScale
      );
      continue;
    } else if (skinId === "idol") {
      lengthScale = 1.18;
      const snoutPinch = zNorm > 0.78 ? Math.pow((zNorm - 0.78) / 0.22, 1.5) : 0;
      widthProfile =
        0.18 *
          Math.sin(Math.pow(zNorm, 0.8) * Math.PI) *
          (1 - snoutPinch * 0.55) +
        0.02;
      heightProfile =
        0.95 *
          Math.sin(Math.pow(zNorm, 0.58) * Math.PI) *
          (1 - snoutPinch * 0.68) +
        0.07;
      yShift = 0.08 * Math.sin(zNorm * Math.PI) - snoutPinch * 0.18;
      const extraSnout = snoutPinch * 0.42;
      pos.setXYZ(
        i,
        x * (0.03 + widthProfile * 1.05) * (0.4 + 0.6 * poleFade),
        y * (0.04 + heightProfile * 1.04) * (0.4 + 0.6 * poleFade) + yShift,
        z * lengthScale + extraSnout
      );
      continue;
    } else if (skinId === "emperor") {
      lengthScale = 1.14;
      widthProfile = 0.23 * Math.sin(Math.pow(zNorm, 0.76) * Math.PI) + 0.025;
      heightProfile = 0.88 * Math.sin(Math.pow(zNorm, 0.64) * Math.PI) + 0.07;
      yShift = 0.04 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "bluetang") {
      lengthScale = 1.24;
      widthProfile = 0.24 * Math.sin(Math.pow(zNorm, 0.72) * Math.PI) + 0.02;
      heightProfile = 0.68 * Math.sin(Math.pow(zNorm, 0.66) * Math.PI) + 0.04;
      yShift = 0.03 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "mandarin") {
      lengthScale = 1.38;
      widthProfile = 0.42 * Math.sin(Math.pow(zNorm, 0.54) * Math.PI) + 0.03;
      heightProfile = 0.46 * Math.sin(Math.pow(zNorm, 0.56) * Math.PI) + 0.05;
      yShift = -0.02 * Math.sin(zNorm * Math.PI);
    } else if (skinId === "neon") {
      lengthScale = 1.32;
      widthProfile = 0.23 * Math.sin(Math.pow(zNorm, 0.68) * Math.PI) + 0.02;
      heightProfile = 0.39 * Math.sin(Math.pow(zNorm, 0.7) * Math.PI) + 0.05;
      yShift = 0.02 * Math.sin(zNorm * Math.PI);
    } else {
      // Smooth, naturally rounded organic Clownfish silhouette (no pointy cone nose!)
      lengthScale = 1.22;
      const rearTaper = zNorm < 0.46 ? 0.22 + 0.78 * Math.pow(zNorm / 0.46, 0.75) : 1.0;
      const frontRound = zNorm > 0.72 ? 1.0 - 0.22 * Math.pow((zNorm - 0.72) / 0.28, 1.5) : 1.0;
      pos.setXYZ(
        i,
        x * 0.42 * rearTaper * frontRound,
        y * 0.62 * rearTaper * frontRound + 0.04 * Math.sin(zNorm * Math.PI),
        z * lengthScale
      );
      continue;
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
  if (skinId === "hammerhead") {
    // Asymmetric heterocercal Shark Tail: towering swept upper lobe, shorter lower lobe!
    s.moveTo(0, 0.06);
    s.quadraticCurveTo(-0.42, 0.92, -1.28, 1.25);
    s.quadraticCurveTo(-0.72, 0.48, -0.45, 0);
    s.quadraticCurveTo(-0.55, -0.35, -0.82, -0.68);
    s.quadraticCurveTo(-0.28, -0.42, 0, -0.06);
    s.closePath();
  } else if (skinId === "swordfish") {
    // Razor-sharp high-aspect-ratio crescent speed tail!
    s.moveTo(0, 0.04);
    s.quadraticCurveTo(-0.18, 0.78, -0.85, 1.28);
    s.quadraticCurveTo(-0.46, 0.35, -0.26, 0);
    s.quadraticCurveTo(-0.46, -0.35, -0.85, -1.28);
    s.quadraticCurveTo(-0.18, -0.78, 0, -0.04);
    s.closePath();
  } else if (skinId === "seadragon") {
    // Delicate curling leaf-tipped prehensile dragon tail!
    s.moveTo(0, 0.06);
    s.quadraticCurveTo(-0.55, 0.14, -1.12, -0.25);
    s.quadraticCurveTo(-1.35, -0.58, -0.95, -0.68);
    s.quadraticCurveTo(-0.85, -0.45, -1.0, -0.32);
    s.quadraticCurveTo(-0.45, -0.06, 0, -0.06);
    s.closePath();
  } else if (skinId === "puffer" || skinId === "royal_puffer") {
    // Graceful scalloped gossamer butterfly-fan tail!
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(-0.24, 0.52, -0.68, 0.44);
    s.quadraticCurveTo(-0.82, 0.22, -0.72, 0.08);
    s.quadraticCurveTo(-0.86, 0, -0.72, -0.08);
    s.quadraticCurveTo(-0.82, -0.22, -0.68, -0.44);
    s.quadraticCurveTo(-0.24, -0.52, 0, -0.08);
    s.closePath();
  } else if (skinId === "angler") {
    // Ragged, spiky, scalloped deep-sea abyssal tail fin with protruding bony ray tips!
    s.moveTo(0, 0.09);
    s.lineTo(-0.42, 0.42);
    s.lineTo(-0.98, 0.66);
    s.quadraticCurveTo(-0.74, 0.4, -0.78, 0.3);
    s.lineTo(-1.14, 0.28);
    s.quadraticCurveTo(-0.84, 0.1, -0.82, 0);
    s.lineTo(-1.14, -0.28);
    s.quadraticCurveTo(-0.74, -0.4, -0.78, -0.3);
    s.lineTo(-0.98, -0.66);
    s.lineTo(-0.42, -0.42);
    s.lineTo(0, -0.09);
    s.closePath();
  } else if (skinId === "catfish") {
    s.moveTo(0, 0.12);
    s.quadraticCurveTo(-0.35, 0.48, -0.88, 0.36);
    s.quadraticCurveTo(-1.05, 0, -0.88, -0.36);
    s.quadraticCurveTo(-0.35, -0.48, 0, -0.12);
    s.closePath();
  } else if (skinId === "neon") {
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(-0.28, 0.92, -1.35, 1.08);
    s.quadraticCurveTo(-1.62, 0.4, -1.48, 0);
    s.quadraticCurveTo(-1.62, -0.4, -1.35, -1.08);
    s.quadraticCurveTo(-0.28, -0.92, 0, -0.08);
    s.closePath();
  } else if (skinId === "bluetang") {
    s.moveTo(0, 0);
    s.quadraticCurveTo(-0.32, 0.62, -0.96, 0.78);
    s.quadraticCurveTo(-0.46, 0.16, -0.38, 0);
    s.quadraticCurveTo(-0.46, -0.16, -0.96, -0.78);
    s.quadraticCurveTo(-0.32, -0.62, 0, 0);
  } else if (skinId === "clownfish" || skinId === "lionfish") {
    s.moveTo(0, 0.1);
    s.quadraticCurveTo(-0.38, 0.58, -0.82, 0.48);
    s.quadraticCurveTo(-0.96, 0, -0.82, -0.48);
    s.quadraticCurveTo(-0.38, -0.58, 0, -0.1);
    s.closePath();
  } else if (skinId === "mandarin") {
    s.moveTo(0, 0.08);
    s.quadraticCurveTo(-0.42, 0.64, -1.02, 0.62);
    s.quadraticCurveTo(-1.12, 0, -1.02, -0.62);
    s.quadraticCurveTo(-0.42, -0.64, 0, -0.08);
    s.closePath();
  } else {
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
  if (skinId === "hammerhead") {
    // Iconic towering rigid triangular Shark Dorsal Fin + rear mini dorsal!
    s.moveTo(0.55, 0);
    s.quadraticCurveTo(0.18, 0.72, -0.18, 1.12);
    s.quadraticCurveTo(-0.15, 0.52, -0.38, 0.02);
    s.lineTo(-0.92, 0.02);
    s.lineTo(-1.08, 0.32);
    s.lineTo(-1.26, 0.02);
    s.lineTo(-1.2, -0.08);
    s.lineTo(0.48, -0.08);
    s.closePath();
  } else if (skinId === "swordfish") {
    // Magnificent huge spotted Sailfish Dorsal Sail running along entire back!
    s.moveTo(0.95, 0);
    s.quadraticCurveTo(0.65, 1.38, 0.12, 1.48);
    s.quadraticCurveTo(-0.52, 1.28, -1.25, 0.52);
    s.lineTo(-1.32, 0.02);
    s.lineTo(0.88, -0.08);
    s.closePath();
  } else if (skinId === "puffer" || skinId === "royal_puffer") {
    // Cute tiny fluttering rear dorsal fin
    s.moveTo(-0.1, 0);
    s.quadraticCurveTo(-0.28, 0.34, -0.52, 0.22);
    s.lineTo(-0.45, -0.04);
    s.closePath();
  } else if (skinId === "seadragon" || skinId === "lionfish") {
    // Minimal base crest (complex individual spines/leaves are added separately!)
    s.moveTo(0.25, 0);
    s.quadraticCurveTo(0, 0.25, -0.45, 0.18);
    s.lineTo(-0.4, -0.04);
    s.closePath();
  } else if (skinId === "angler") {
    // Tattered rear-set jagged deep-sea dorsal fin (Melanocetus places dorsal far back!)
    s.moveTo(0.08, 0);
    s.lineTo(-0.14, 0.56);
    s.lineTo(-0.24, 0.34);
    s.lineTo(-0.46, 0.62);
    s.lineTo(-0.54, 0.36);
    s.lineTo(-0.78, 0.52);
    s.lineTo(-0.86, 0.04);
    s.lineTo(0.05, -0.06);
    s.closePath();
  } else if (skinId === "catfish") {
    s.moveTo(0.45, 0);
    s.lineTo(0.22, 0.56);
    s.quadraticCurveTo(-0.08, 0.42, -0.22, 0.04);
    s.lineTo(-0.55, 0.04);
    s.quadraticCurveTo(-0.85, 0.24, -1.18, 0.06);
    s.lineTo(-1.12, -0.06);
    s.lineTo(0.42, -0.06);
    s.closePath();
  } else if (skinId === "idol") {
    s.moveTo(0.32, 0);
    s.quadraticCurveTo(0.18, 1.35, -1.65, 1.55);
    s.quadraticCurveTo(-0.72, 0.95, -0.58, 0.02);
    s.lineTo(0.28, -0.12);
    s.closePath();
  } else if (skinId === "neon") {
    s.moveTo(0.35, 0);
    s.quadraticCurveTo(0.05, 1.05, -1.18, 0.92);
    s.quadraticCurveTo(-1.05, 0.35, -0.78, -0.04);
    s.lineTo(0.3, -0.06);
    s.closePath();
  } else if (skinId === "mandarin") {
    s.moveTo(0.55, 0);
    s.lineTo(0.38, 0.88);
    s.lineTo(0.05, 0.28);
    s.quadraticCurveTo(-0.35, 0.62, -0.82, 0.42);
    s.lineTo(-0.74, -0.04);
    s.lineTo(0.5, -0.06);
    s.closePath();
  } else if (skinId === "emperor") {
    s.moveTo(0.45, 0);
    s.quadraticCurveTo(0.05, 0.72, -1.08, 0.82);
    s.quadraticCurveTo(-0.78, 0.28, -0.75, -0.08);
    s.lineTo(0.38, -0.1);
    s.closePath();
  } else {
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
  if (skinId === "angler") {
    // Tattered rear-set jagged anal fin (counter-clockwise non-crossing vertices for clean triangulation!)
    s.moveTo(0.05, 0.04);
    s.lineTo(-0.84, 0.04);
    s.lineTo(-0.76, -0.36);
    s.lineTo(-0.6, -0.2);
    s.lineTo(-0.48, -0.46);
    s.lineTo(-0.3, -0.22);
    s.lineTo(-0.14, -0.42);
    s.closePath();
  } else if (skinId === "catfish") {
    s.moveTo(0.15, 0);
    s.quadraticCurveTo(-0.45, -0.34, -1.25, -0.18);
    s.lineTo(-1.15, 0.05);
    s.lineTo(0.1, 0.05);
    s.closePath();
  } else if (skinId === "neon") {
    s.moveTo(0.32, 0);
    s.quadraticCurveTo(-0.18, -0.92, -1.15, -0.76);
    s.lineTo(-0.82, 0.05);
    s.closePath();
  } else if (skinId === "emperor" || skinId === "idol") {
    s.moveTo(0.22, 0);
    s.quadraticCurveTo(-0.1, -0.72, -0.95, -0.62);
    s.lineTo(-0.62, 0.06);
    s.closePath();
  } else if (skinId === "puffer" || skinId === "royal_puffer") {
    s.moveTo(-0.1, 0);
    s.quadraticCurveTo(-0.28, -0.28, -0.48, -0.16);
    s.lineTo(-0.42, 0.04);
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
  if (skinId === "hammerhead" || skinId === "swordfish") {
    // Long swept hydrodynamic predator scythe wings!
    shape.moveTo(0, 0.06);
    shape.quadraticCurveTo(0.45, 0.14, 1.15, -0.25);
    shape.quadraticCurveTo(0.65, -0.32, 0.12, -0.22);
    shape.closePath();
  } else if (skinId === "catfish" || skinId === "mandarin") {
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.24, 0.28, 0.68, 0.14);
    shape.quadraticCurveTo(0.72, -0.18, 0.3, -0.28);
    shape.quadraticCurveTo(0.08, -0.2, 0, 0);
  } else if (skinId === "angler") {
    // Ragged dark-translucent abyssal lobe pectoral fin with scalloped ray tips
    shape.moveTo(0, 0.04);
    shape.lineTo(0.32, 0.24);
    shape.lineTo(0.56, 0.16);
    shape.lineTo(0.42, 0.04);
    shape.lineTo(0.62, -0.04);
    shape.lineTo(0.42, -0.14);
    shape.lineTo(0.5, -0.26);
    shape.lineTo(0.18, -0.22);
    shape.closePath();
  } else if (skinId === "puffer" || skinId === "royal_puffer") {
    // Delicate translucent scalloped hummingbird-like fluttering pectoral wing!
    shape.moveTo(0, 0.04);
    shape.quadraticCurveTo(0.18, 0.32, 0.46, 0.18);
    shape.quadraticCurveTo(0.54, 0, 0.44, -0.18);
    shape.quadraticCurveTo(0.18, -0.28, 0, -0.06);
    shape.closePath();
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
const finTextureCache = new Map<string, THREE.CanvasTexture>();
const lightweightBodyMatCache = new Map<string, THREE.MeshStandardMaterial>();
const lightweightFinMatCache = new Map<string, THREE.MeshStandardMaterial>();
let lightweightEyeWhiteMat: THREE.MeshBasicMaterial | null = null;
let lightweightEyePupilMat: THREE.MeshBasicMaterial | null = null;

/** Generates a rich veined, translucent, species-trimmed fin CanvasTexture so no fin ever looks flat! */
function createFinTexture(skin: FishSkinConfig): THREE.CanvasTexture {
  const key = `fin-${skin.id}-${skin.finColor}-${skin.accent}`;
  const cached = finTextureCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const baseColor =
    skin.id === "angler"
      ? "#1a1233"
      : skin.id === "puffer"
        ? "#ffe6be"
        : skin.finColor;

  // Radial-like gradient from fin root to delicate tip
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, baseColor);
  g.addColorStop(0.65, skin.finColor);
  g.addColorStop(
    1,
    skin.id === "clownfish"
      ? "#141210"
      : skin.id === "angler"
        ? "#00f5d4"
        : skin.id === "bluetang"
          ? "#ffd60a"
          : skin.secondary
  );
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Species-specific fin markings
  if (skin.id === "swordfish") {
    // Electric-cyan sailfish spots across the towering sapphire sail!
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(56, 189, 248, 0.85)" : "rgba(10, 20, 60, 0.72)";
      ctx.beginPath();
      ctx.arc((i * 53) % w, (i * 37) % h, 6 + (i % 4) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skin.id === "lionfish") {
    // Dramatic crimson & pearl zebra barring on fins
    for (let y = 0; y < h; y += 28) {
      ctx.fillStyle = "rgba(130, 18, 36, 0.72)";
      ctx.fillRect(0, y, w, 12);
    }
  } else if (skin.id === "clownfish") {
    // Crisp dark rim trim along outer edge
    ctx.strokeStyle = "#11100e";
    ctx.lineWidth = 18;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  } else if (skin.id === "mandarin" || skin.id === "neon") {
    for (let y = 16; y < h; y += 24) {
      ctx.strokeStyle = "rgba(103, 232, 249, 0.65)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(w * 0.5, y + 14, w, y - 6);
      ctx.stroke();
    }
  }

  // Delicate organic radiating fin-rays (veins) for EVERY species!
  ctx.strokeStyle =
    skin.id === "angler"
      ? "rgba(0, 245, 212, 0.35)"
      : skin.id === "hammerhead"
        ? "rgba(15, 23, 42, 0.28)"
        : "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.quadraticCurveTo(w * 0.45, h * (0.1 + t * 0.8), w, t * h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  finTextureCache.set(key, tex);
  return tex;
}

function drawTattooAt(
  ctx: CanvasRenderingContext2D,
  tattoo: FishTattooId,
  cx: number,
  cy: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (tattoo === "anchor") {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -24, 9, 0, Math.PI * 2);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 24);
    ctx.moveTo(-16, -6);
    ctx.lineTo(16, -6);
    ctx.moveTo(-22, 10);
    ctx.quadraticCurveTo(0, 34, 22, 10);
    ctx.stroke();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (tattoo === "lightning") {
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -32);
    ctx.lineTo(-14, 2);
    ctx.lineTo(2, 2);
    ctx.lineTo(-8, 32);
    ctx.lineTo(16, -4);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tattoo === "stars") {
    const pts: [number, number, number][] = [
      [0, -4, 18],
      [-24, 14, 11],
      [22, -18, 10],
    ];
    for (const [sx, sy, sr] of pts) {
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#1e1b4b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? sr : sr * 0.45;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
        else ctx.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (tattoo === "tribal") {
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-34, 8);
    ctx.bezierCurveTo(-18, -28, 8, -24, 24, -4);
    ctx.bezierCurveTo(36, 10, 12, 26, -6, 10);
    ctx.bezierCurveTo(-18, 0, 2, -10, 10, 0);
    ctx.stroke();
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (tattoo === "skull") {
    // Pirate skull & crossbones tattoo!
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, -16);
    ctx.lineTo(22, 18);
    ctx.moveTo(22, -16);
    ctx.lineTo(-22, 18);
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -4, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-9, 8, 18, 10);
    ctx.strokeRect(-9, 8, 18, 10);
    ctx.fillStyle = "#090d16";
    ctx.beginPath();
    ctx.arc(-6, -4, 4, 0, Math.PI * 2);
    ctx.arc(6, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tattoo === "heart") {
    ctx.fillStyle = "#fb7185";
    ctx.strokeStyle = "#4c0519";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-28, -2, -24, -26, 0, -10);
    ctx.bezierCurveTo(24, -26, 28, -2, 0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function createFishTexture(
  skin: FishSkinConfig,
  customStyle?: FishCustomStyle
): THREE.CanvasTexture {
  const customColor = customStyle?.colorHex ?? "";
  const tattoo = customStyle?.tattoo ?? "none";
  const key = `${skin.id}-${skin.primary}-${skin.secondary}-${skin.accent}-${skin.pattern}-${customColor}-${tattoo}`;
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
  baseGrad.addColorStop(0.72, skin.primary);
  baseGrad.addColorStop(1, "#fff8f0");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 0.76;
  ctx.fillStyle = skin.primary;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  if (skin.pattern === "clown") {
    // Rich warm coral-orange Clownfish gradient + crisp symmetric black-rimmed white reef bands on BOTH flanks!
    const cg = ctx.createLinearGradient(0, 0, 0, h);
    cg.addColorStop(0, "#e84c12");
    cg.addColorStop(0.5, "#ff6b2b");
    cg.addColorStop(1, "#ff9e4f");
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, w, h);

    // Sphere UV wraps around equator (u=0.25 tail, u=0.75 nose): symmetric bands on left & right flanks!
    const bands = [
      { x: 52, bw: 32 },
      { x: 112, bw: 24 },
      { x: 186, bw: 34 },
      { x: 306, bw: 34 },
      { x: 382, bw: 24 },
      { x: 432, bw: 32 },
    ];
    for (const b of bands) {
      ctx.fillStyle = skin.accent;
      ctx.fillRect(b.x - 7, 0, b.bw + 14, h);
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(b.x, 0, b.bw, h);
    }
  } else if (skin.pattern === "lionfish") {
    // Dramatic zebra lionfish alternating crimson-mahogany, coral & cream vertical stripes!
    ctx.fillStyle = skin.secondary;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 34) {
      ctx.fillStyle = (x / 34) % 2 === 0 ? skin.primary : "#4a0e19";
      ctx.fillRect(x, 0, 17, h);
      ctx.fillStyle = skin.accent;
      ctx.fillRect(x + 17, 0, 4, h);
    }
  } else if (skin.pattern === "shark") {
    // Smooth metallic-slate predator shark countershading + crisp 5 gill slits!
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#334b5e");
    g.addColorStop(0.55, "#59758c");
    g.addColorStop(0.68, "#ddebf4");
    g.addColorStop(1, "#f4f9fc");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 5 crisp shark gill slits on flank
    ctx.strokeStyle = "#1a2836";
    ctx.lineWidth = 4;
    for (let s = 0; s < 5; s++) {
      const gx = 320 + s * 14;
      ctx.beginPath();
      ctx.moveTo(gx, 96);
      ctx.quadraticCurveTo(gx - 5, 128, gx, 160);
      ctx.stroke();
    }
  } else if (skin.pattern === "royal_puffer") {
    // Ethereal Royal Sapphire-Amethyst & Opalescent Pearl Fugu with luminous golden constellation rosettes!
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1e1b6e");
    g.addColorStop(0.32, "#2563eb");
    g.addColorStop(0.56, "#38bdf8");
    g.addColorStop(0.72, "#e0f2fe");
    g.addColorStop(1, "#fffafc");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft pastel violet-aqua watercolor waves across the back
    for (let i = 0; i < 16; i++) {
      const wx = (i * 41) % w;
      const wy = 24 + (i % 4) * 28;
      const wg = ctx.createRadialGradient(wx, wy, 3, wx, wy, 30);
      wg.addColorStop(0, i % 2 === 0 ? "rgba(192, 132, 252, 0.45)" : "rgba(103, 232, 249, 0.45)");
      wg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luminous golden-pearl & aqua ringed ocelli spots (jewel-like!)
    for (let i = 0; i < 42; i++) {
      const sx = (i * 63 + 18) % w;
      const sy = 16 + ((i * 29) % 128);
      const r = 4 + (i % 4) * 2.1;
      ctx.fillStyle = i % 3 === 0 ? "rgba(253, 224, 71, 0.85)" : "rgba(165, 243, 252, 0.85)";
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 255, 255, 0.7)" : "rgba(30, 58, 138, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    // Tiny sparkling starlight freckles
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc((i * 47) % w, 12 + ((i * 37) % 156), 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skin.pattern === "puffer") {
    // Gorgeous sunlit Peach-Honey & Creamy-Pearl Fugu with delicate watercolor amber rosettes & iridescent turquoise flecks!
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#e88d3a");
    g.addColorStop(0.32, "#f8be56");
    g.addColorStop(0.56, "#fde69b");
    g.addColorStop(0.7, "#fff9eb");
    g.addColorStop(1, "#ffffff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft warm apricot-coral dorsal marbling
    for (let i = 0; i < 18; i++) {
      const mx = (i * 43) % w;
      const my = 18 + (i % 4) * 24;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, 26);
      mg.addColorStop(0, "rgba(255, 138, 101, 0.42)");
      mg.addColorStop(1, "rgba(255, 138, 101, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate soft cinnamon-gold ocelli rosettes with creamy pearl centers (cute, painterly, never muddy!)
    for (let i = 0; i < 38; i++) {
      const sx = (i * 61 + 14) % w;
      const sy = 14 + ((i * 31) % 118);
      const r = 4.2 + (i % 4) * 2.1;
      const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
      sg.addColorStop(0, "rgba(255, 248, 225, 0.85)");
      sg.addColorStop(0.55, "rgba(180, 96, 36, 0.68)");
      sg.addColorStop(1, "rgba(180, 96, 36, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle shimmering aqua-pearl iridescent sparkles along upper flanks!
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(125, 249, 255, 0.65)" : "rgba(255, 255, 255, 0.78)";
      ctx.beginPath();
      ctx.arc((i * 53) % w, 16 + ((i * 23) % 130), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skin.pattern === "swordfish") {
    // Mirror-silver & deep royal cobalt sailfish with electric-cyan vertical racing bars!
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0a2463");
    g.addColorStop(0.38, "#1e56a0");
    g.addColorStop(0.55, "#b8dcff");
    g.addColorStop(1, "#f2f8ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Shimmering vertical sailfish electric-blue bars
    ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
    for (let x = 80; x < 420; x += 36) {
      ctx.fillRect(x, 38, 9, 128);
    }
  } else if (skin.pattern === "seadragon") {
    // Enchanted emerald-gold banded leafy seadragon armor rings!
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0f5c48");
    g.addColorStop(0.5, "#1b9a72");
    g.addColorStop(1, "#e9c46a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let x = 18; x < w; x += 28) {
      ctx.fillStyle = "rgba(245, 196, 81, 0.72)";
      ctx.fillRect(x, 0, 8, h);
      ctx.fillStyle = "rgba(100, 255, 218, 0.45)";
      ctx.fillRect(x + 9, 32, 4, h - 64);
    }
  } else if (skin.pattern === "catfish") {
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
        (i * 73) % w,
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
    ctx.fillStyle = skin.accent;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 126, w, 16);
    ctx.globalAlpha = 1;
  } else if (skin.pattern === "angler") {
    // Deep abyssal blackdevil obsidian-indigo skin with gnarled organic mottling & glowing lateral-line photophores!
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#090714");
    grad.addColorStop(0.42, "#15102b");
    grad.addColorStop(0.75, "#231a44");
    grad.addColorStop(1, "#18102d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Mottled dark abyssal bruises & dermal shadows
    for (let i = 0; i < 45; i++) {
      const bx = (i * 79) % w;
      const by = 14 + ((i * 47) % (h - 28));
      const br = 12 + (i % 5) * 8;
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      bg.addColorStop(
        0,
        i % 2 === 0 ? "rgba(6, 4, 15, 0.65)" : "rgba(74, 46, 128, 0.32)"
      );
      bg.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle crimson-shadow flush near front jaw rim
    const jawGlow = ctx.createLinearGradient(w * 0.78, 0, w, 0);
    jawGlow.addColorStop(0, "rgba(90, 12, 34, 0)");
    jawGlow.addColorStop(1, "rgba(72, 10, 28, 0.45)");
    ctx.fillStyle = jawGlow;
    ctx.fillRect(w * 0.78, 0, w * 0.22, h);

    // Graceful bioluminescent lateral-line photophore pores running along the flanks
    for (let i = 0; i < 26; i++) {
      const lx = 36 + i * 17;
      const ly = 112 + Math.sin(i * 0.42) * 26;
      const pGrad = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 6);
      pGrad.addColorStop(0, "rgba(126, 249, 255, 0.92)");
      pGrad.addColorStop(0.45, "rgba(0, 245, 212, 0.42)");
      pGrad.addColorStop(1, "rgba(0, 245, 212, 0)");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Secondary scattered abyssal bioluminescent freckles
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(0, 245, 212, 0.52)" : "rgba(167, 139, 250, 0.35)";
      ctx.beginPath();
      ctx.arc((i * 71) % w, 24 + ((i * 53) % 204), 1.6 + (i % 3), 0, Math.PI * 2);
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
      ctx.arc((i * 53) % w, 30 + ((i * 37) % 190), 2.5, 0, Math.PI * 2);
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

  if (
    skin.pattern !== "catfish" &&
    skin.pattern !== "shark" &&
    skin.pattern !== "angler" &&
    skin.pattern !== "puffer" &&
    skin.pattern !== "royal_puffer"
  ) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1.4;
    for (let y = 20; y < h - 14; y += 22) {
      for (let x = 14; x < w; x += 26) {
        ctx.beginPath();
        ctx.arc(x + ((y / 22) % 2) * 13, y, 11, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    }
  }

  // Custom Body Color Tint from Fish Studio Editor!
  if (customStyle?.colorHex) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = customStyle.colorHex;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = customStyle.colorHex;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(0, 0, w, h * 0.72);
    ctx.restore();
  }

  // Symmetric Custom Tattoo painted directly onto BOTH left & right fish flanks!
  if (tattoo !== "none") {
    drawTattooAt(ctx, tattoo, w * 0.04, h * 0.5);
    drawTattooAt(ctx, tattoo, w * 0.96, h * 0.5);
    drawTattooAt(ctx, tattoo, w * 0.5, h * 0.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, texture);
  return texture;
}

const CORE_ARCHETYPES = new Set<string>([
  "clownfish",
  "catfish",
  "angler",
  "lionfish",
  "hammerhead",
  "puffer",
  "royal_puffer",
  "swordfish",
  "seadragon",
  "bluetang",
  "mandarin",
  "emperor",
  "idol",
  "neon",
]);

function resolveArchetypeId(skin: FishSkinConfig): FishSkinId {
  if (CORE_ARCHETYPES.has(skin.id)) return skin.id;
  switch (skin.shape) {
    case "shark":
      return "hammerhead";
    case "swordfish":
      return "swordfish";
    case "puffer":
    case "royal_puffer":
      return "puffer";
    case "angler":
      return "angler";
    case "seadragon":
      return "seadragon";
    case "catfish":
      return "catfish";
    case "lionfish":
      return "lionfish";
    case "disc":
      return "emperor";
    case "veil":
      return "mandarin";
    default:
      return "clownfish";
  }
}

export function createFishRig(
  skin: FishSkinConfig,
  options?: {
    scale?: number;
    deformableBody?: boolean;
    customStyle?: FishCustomStyle;
    lightweight?: boolean;
  }
): FishRig {
  const scale = options?.scale ?? 1;
  const deformableBody = options?.deformableBody ?? false;
  const customStyle = options?.customStyle;
  const lightweight = options?.lightweight ?? false;
  const skinId = resolveArchetypeId(skin);
  const isHammerHead = skin.id === "hammerhead" || skin.id === "cyber_hammer";
  const isPredatorShark = skin.shape === "shark" && !isHammerHead;
  const isVeilTail = skin.shape === "veil";

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const texture = createFishTexture(skin, customStyle);
  const bodyGeo = deformableBody
    ? getBodyGeometry(skinId).clone()
    : getBodyGeometry(skinId);

  const isGlowing =
    skin.pattern === "neon" ||
    skin.pattern === "mandarin" ||
    skin.pattern === "angler" ||
    skin.pattern === "seadragon" ||
    skin.pattern === "royal_puffer";

  const isPufferSkin = skinId === "puffer" || skinId === "royal_puffer";
  let bodyMat: THREE.MeshStandardMaterial;
  let finMat: THREE.MeshStandardMaterial;

  if (lightweight) {
    const bKey = `lw-b-${skin.id}-${skin.primary}`;
    let cachedBody = lightweightBodyMatCache.get(bKey);
    if (!cachedBody) {
      cachedBody = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.28,
        metalness: 0.14,
        emissive: new THREE.Color(skin.emissive),
        emissiveIntensity: isGlowing ? 0.5 : 0.16,
      });
      lightweightBodyMatCache.set(bKey, cachedBody);
    }
    bodyMat = cachedBody;

    const fKey = `lw-f-${skin.id}-${skin.finColor}`;
    let cachedFin = lightweightFinMatCache.get(fKey);
    if (!cachedFin) {
      cachedFin = new THREE.MeshStandardMaterial({
        map: createFinTexture(skin),
        roughness: 0.3,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(skin.emissive),
        emissiveIntensity: isGlowing ? 0.55 : 0.16,
      });
      lightweightFinMatCache.set(fKey, cachedFin);
    }
    finMat = cachedFin;
  } else {
    const scaleBump = getFishScalesBumpTexture();
    // Glossy wet-scale MeshPhysicalMaterial with clearcoat sheen for realistic underwater fish light reflection!
    bodyMat = new THREE.MeshPhysicalMaterial({
      map: texture,
      bumpMap:
        skinId === "catfish" || skinId === "hammerhead" || isPufferSkin
          ? null
          : skinId === "angler"
            ? getAnglerBumpTexture()
            : scaleBump,
      bumpScale: skinId === "angler" ? 0.085 : 0.038,
      roughness:
        skinId === "hammerhead" || skinId === "swordfish"
          ? 0.16
          : isPufferSkin
            ? 0.19
            : skinId === "angler"
              ? 0.32
              : 0.24,
      metalness:
        skinId === "swordfish" || skinId === "hammerhead"
          ? 0.34
          : isPufferSkin
            ? 0.14
            : skinId === "angler"
              ? 0.18
              : 0.16,
      clearcoat: skinId === "angler" ? 0.35 : 0.78,
      clearcoatRoughness: 0.14,
      iridescence: skinId === "angler" || skinId === "catfish" ? 0.15 : 0.45,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [140, 420],
      emissive: new THREE.Color(
        customStyle?.glowBoost
          ? customStyle.colorHex ?? skin.accent
          : skinId === "angler"
            ? "#100a24"
            : skinId === "puffer"
              ? "#5c3410"
              : skin.emissive
      ),
      emissiveIntensity: customStyle?.glowBoost
        ? 0.72
        : skinId === "angler"
          ? 0.32
          : skinId === "puffer"
            ? 0.22
            : isGlowing
              ? 0.56
              : 0.15,
    });

    const finSkin = customStyle?.finColorHex
      ? { ...skin, finColor: customStyle.finColorHex, accent: customStyle.finColorHex }
      : skin;
    const finTexture = createFinTexture(finSkin);
    finMat = new THREE.MeshStandardMaterial({
      map: finTexture,
      color: new THREE.Color(
        customStyle?.finColorHex
          ? customStyle.finColorHex
          : skinId === "angler"
            ? "#64748b"
            : skinId === "puffer"
              ? "#fff5e4"
              : "#ffffff"
      ),
      roughness: isPufferSkin ? 0.18 : 0.26,
      metalness: skinId === "swordfish" || skinId === "hammerhead" ? 0.22 : 0.1,
      transparent: true,
      opacity:
        isPufferSkin
          ? 0.78
          : skinId === "angler"
            ? 0.82
            : skinId === "neon" || skinId === "lionfish" || skinId === "seadragon"
              ? 0.84
              : 0.92,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(
        customStyle?.glowBoost
          ? customStyle.finColorHex ?? customStyle.colorHex ?? skin.accent
          : skinId === "angler"
            ? "#103b4a"
            : skinId === "puffer"
              ? "#ffaa5c"
              : skin.emissive
      ),
      emissiveIntensity:
        skinId === "angler"
          ? 0.45
          : isPufferSkin
            ? 0.38
            : isGlowing
              ? 0.65
              : 0.16,
    });
  }

  const isPuffer = skinId === "puffer" || skinId === "royal_puffer";
  let pufferGroup: THREE.Group | undefined;
  let pufferSpines: THREE.Mesh[] | undefined;
  const bodyParent = isPuffer ? (pufferGroup = new THREE.Group()) : root;
  if (pufferGroup) root.add(pufferGroup);

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.receiveShadow = true;
  bodyParent.add(bodyMesh);

  let bodyBasePositions: Float32Array | undefined;
  if (deformableBody && !isPuffer) {
    const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
    bodyBasePositions = new Float32Array(pos.array.length);
    bodyBasePositions.set(pos.array as Float32Array);
  }

  const tailZ =
    skinId === "hammerhead"
      ? -1.72
      : skinId === "swordfish"
        ? -1.62
        : skinId === "seadragon"
          ? -1.55
          : skinId === "catfish"
            ? -1.48
            : isPuffer
              ? -0.92
              : skinId === "idol" || skinId === "emperor"
                ? -1.04
                : skinId === "mandarin"
                  ? -1.26
                  : -1.16;

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, skinId === "seadragon" ? -0.15 : 0, tailZ);
  const tailMesh = new THREE.Mesh(getTailGeometry(skinId), finMat);
  if (!lightweight) {
    // Subtle 3D fin-ray ribs on the tail fin
    const rayRibGeo = new THREE.CylinderGeometry(0.008, 0.014, 0.62, 5);
    for (const ang of [-0.36, 0, 0.36]) {
      const tRay = new THREE.Mesh(rayRibGeo, finMat);
      tRay.rotation.x = Math.PI / 2 + ang;
      tRay.position.set(0, -ang * 0.45, -0.32);
      tailPivot.add(tRay);
    }
  }
  tailPivot.add(tailMesh);
  root.add(tailPivot);

  const dorsalY =
    skinId === "idol" || skinId === "emperor"
      ? 0.68
      : isPuffer
        ? 0.62
        : skinId === "hammerhead" || skinId === "swordfish"
          ? 0.36
          : skinId === "catfish" || skinId === "seadragon"
            ? 0.26
            : skinId === "neon"
              ? 0.32
              : 0.44;
  const dorsalFin = new THREE.Mesh(getDorsalGeometry(skinId), finMat);
  dorsalFin.position.set(
    0,
    skinId === "angler" ? 0.38 : dorsalY,
    skinId === "angler" ? -0.32 : -0.05
  );
  // Sculpted 3D dorsal fin-ray ribs
  if (!lightweight && !isPuffer && skinId !== "lionfish" && skinId !== "seadragon") {
    const dRayGeo = new THREE.CylinderGeometry(0.007, 0.013, 0.46, 5);
    for (let r = 0; r < 3; r++) {
      const dRay = new THREE.Mesh(dRayGeo, finMat);
      dRay.rotation.x = -0.38 - r * 0.14;
      dRay.position.set(0, 0.22, 0.18 - r * 0.22);
      dorsalFin.add(dRay);
    }
  }
  root.add(dorsalFin);

  const ventralY =
    skinId === "idol" || skinId === "emperor"
      ? -0.58
      : isPuffer
        ? -0.62
        : skinId === "angler"
          ? -0.32
          : skinId === "catfish"
            ? -0.22
            : -0.34;
  const ventralFin = new THREE.Mesh(getVentralGeometry(skinId), finMat);
  ventralFin.position.set(0, ventralY, skinId === "angler" ? -0.34 : -0.18);
  root.add(ventralFin);

  const pecX =
    isPuffer
      ? 0.68
      : skinId === "angler"
        ? 0.58
        : skinId === "catfish"
          ? 0.44
          : skinId === "hammerhead"
            ? 0.34
            : skinId === "idol" || skinId === "emperor"
              ? 0.19
              : 0.28;
  const pecY =
    skinId === "hammerhead" ? -0.18 : skinId === "catfish" ? -0.12 : -0.1;
  const pecZ =
    skinId === "hammerhead"
      ? 0.58
      : skinId === "swordfish"
        ? 0.55
        : skinId === "catfish"
          ? 0.48
          : 0.24;

  const pecGeo = getPectoralGeometry(skinId);
  const leftPectoral = new THREE.Mesh(pecGeo, finMat);
  leftPectoral.position.set(pecX, pecY, pecZ);
  leftPectoral.rotation.set(
    skinId === "hammerhead" ? 0.35 : 0.15,
    skinId === "hammerhead" ? -0.2 : -0.65,
    skinId === "hammerhead" ? -0.28 : -0.22
  );
  root.add(leftPectoral);

  const rightPectoral = new THREE.Mesh(pecGeo, finMat);
  rightPectoral.position.set(-pecX, pecY, pecZ);
  rightPectoral.scale.x = -1;
  rightPectoral.rotation.set(
    skinId === "hammerhead" ? 0.35 : 0.15,
    skinId === "hammerhead" ? 0.2 : 0.65,
    skinId === "hammerhead" ? 0.28 : 0.22
  );
  root.add(rightPectoral);

  // =========================================================================
  // COMPLEX SPECIES-SPECIFIC 3D ANATOMY!
  // =========================================================================
  let whiskers: THREE.Mesh[] | undefined;
  let anglerLantern: THREE.Group | undefined;
  let anglerBulb: THREE.Mesh | undefined;
  let anglerJaw: THREE.Group | undefined;
  let mouthMesh: THREE.Object3D | undefined;
  const pelvicFins: THREE.Mesh[] = [];
  const flutterParts: THREE.Object3D[] = [];
  const gillCovers: THREE.Mesh[] = [];

  // Paired Ventral Pelvic Fins + Subtle Sculpted Gill Covers (Opercula) for anatomical realism!
  if (!lightweight && !isPuffer && skinId !== "seadragon") {
    const pelvicGeo = new THREE.ConeGeometry(0.11, 0.44, 5);
    pelvicGeo.scale(0.26, 1, 0.72);
    pelvicGeo.translate(0, -0.22, 0);
    for (const side of [-1, 1]) {
      const pelv = new THREE.Mesh(pelvicGeo, finMat);
      pelv.position.set(
        side * (skinId === "catfish" ? 0.22 : 0.14),
        skinId === "hammerhead" ? -0.34 : -0.32,
        skinId === "hammerhead" ? 0.12 : 0.28
      );
      pelv.rotation.set(0.68, 0, side * 0.35);
      root.add(pelv);
      pelvicFins.push(pelv);
    }

    // Sculpted subtle operculum gill-cover arc on each cheek (skipped on sharks which have 5 gill slits)
    if (skinId !== "hammerhead" && skinId !== "angler") {
      const gillMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(skin.primary).multiplyScalar(0.65),
        roughness: 0.32,
        metalness: 0.2,
      });
      const gillGeo = new THREE.TorusGeometry(0.24, 0.024, 6, 12, Math.PI * 0.72);
      for (const side of [-1, 1]) {
        const gill = new THREE.Mesh(gillGeo, gillMat);
        gill.position.set(
          side * (pecX * 0.92),
          0.02,
          pecZ + 0.26
        );
        gill.rotation.set(0, side * Math.PI * 0.52, side * 0.2);
        root.add(gill);
        gillCovers.push(gill);
      }
    }
  }

  // Graceful Flowing Veil-Tail Ribbon Streamers for Koi, Betta & Goldfish species!
  if (!lightweight && isVeilTail) {
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.08, -0.55),
      new THREE.Vector3(-0.05, 0.02, -1.15),
    ]);
    const ribbonGeo = createTaperedCurveGeometry(ribbonCurve, 12, 5, 0.085, 0.01);
    for (const [ry, rz] of [
      [0.24, -0.35],
      [-0.22, -0.35],
    ]) {
      const ribbon = new THREE.Mesh(ribbonGeo, finMat);
      ribbon.position.set(0, ry, rz);
      tailPivot.add(ribbon);
      flutterParts.push(ribbon);
    }
  }

  // Contoured Lips / Mouths for Reef Fish (animated breathing in animateFishRig!)
  if (
    !lightweight &&
    (skinId === "clownfish" ||
      skinId === "bluetang" ||
      skinId === "emperor" ||
      skinId === "idol" ||
      skinId === "mandarin" ||
      skinId === "neon")
  ) {
    const lipMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.secondary),
      roughness: 0.25,
      metalness: 0.12,
    });
    const mouthZ =
      skinId === "idol"
        ? 1.54
        : skinId === "mandarin"
          ? 1.38
          : skinId === "neon"
            ? 1.32
            : 1.22;
    const mouthY = skinId === "idol" ? -0.1 : -0.02;
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.032, 7, 14),
      lipMat
    );
    lip.scale.set(1.0, 0.72, 1.0);
    lip.position.set(0, mouthY, mouthZ);
    root.add(lip);
    mouthMesh = lip;
  }

  // Subtle Sculpted Nostrils near snout
  if (!lightweight && !isPuffer && skinId !== "angler") {
    const nostrilMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.primary).multiplyScalar(0.35),
      roughness: 0.6,
    });
    const nostrilZ =
      skinId === "hammerhead"
        ? 1.68
        : skinId === "swordfish"
          ? 1.52
          : skinId === "seadragon"
            ? 1.72
            : 1.08;
    const nostrilX = isHammerHead ? 0.56 : 0.1;
    const nostrilY = skinId === "hammerhead" ? 0.1 : 0.18;
    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), nostrilMat);
      nos.position.set(side * nostrilX, nostrilY, nostrilZ);
      root.add(nos);
    }
  }

  // Iconic Species Signatures for Reef Fish (Blue Tang Scalpel, Emperor Cheek Spine, Moorish Idol Whip!)
  if (skinId === "bluetang") {
    const scalpelMat = new THREE.MeshStandardMaterial({
      color: 0xffd60a,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.4,
    });
    for (const side of [-1, 1]) {
      const scalpel = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.34, 5),
        scalpelMat
      );
      scalpel.position.set(side * 0.14, 0, -0.96);
      scalpel.rotation.set(Math.PI / 2, 0, side * -0.18);
      root.add(scalpel);
    }
  }
  if (skinId === "emperor") {
    const cheekSpineMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    for (const side of [-1, 1]) {
      const sp = new THREE.Mesh(
        new THREE.ConeGeometry(0.035, 0.36, 5),
        cheekSpineMat
      );
      sp.position.set(side * 0.22, -0.22, 0.64);
      sp.rotation.set(-Math.PI * 0.42, 0, side * -0.22);
      root.add(sp);
    }
  }
  if (skinId === "idol") {
    // Gracefully sweeping tapered white-gold whip banner filament!
    const whipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, 0.15),
      new THREE.Vector3(0, 1.48, -0.35),
      new THREE.Vector3(0, 1.72, -1.25),
      new THREE.Vector3(0, 1.45, -2.25),
    ]);
    const whip = new THREE.Mesh(
      createTaperedCurveGeometry(whipCurve, 18, 6, 0.065, 0.008),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfef08a,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    root.add(whip);
    flutterParts.push(whip);
  }

  // 1. CATFISH: 6 Smooth Tapered Curved Barbels + Broad Sculpted Lip + Nostrils!
  if (!lightweight && skinId === "catfish") {
    whiskers = [];
    const whiskerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.accent),
      emissive: new THREE.Color("#4a3319"),
      emissiveIntensity: 0.25,
      roughness: 0.36,
    });
    const longCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.45, -0.05, 0.28),
      new THREE.Vector3(1.02, -0.14, -0.16),
      new THREE.Vector3(1.48, -0.2, -0.9),
    ]);
    const longWGeo = createTaperedCurveGeometry(longCurve, 16, 7, 0.052, 0.006);
    const shortCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.24, -0.15, 0.22),
      new THREE.Vector3(0.45, -0.38, 0.04),
    ]);
    const shortWGeo = createTaperedCurveGeometry(shortCurve, 10, 6, 0.036, 0.005);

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

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.055, 8, 16, Math.PI),
      whiskerMat
    );
    lip.position.set(0, -0.08, 1.54);
    lip.rotation.x = Math.PI / 2;
    root.add(lip);
  }

  // 2. ANGLERFISH (Melanocetus Blackdevil):
  //    Gaping crimson-black cavernous maw, massive hinged oblique underbite jaw with chin spine,
  //    26 curved translucent inward-hooked needle fangs, armored brow crests, dermal cirri,
  //    and a gnarled tapered bioluminescent illicium rod with multi-filament esca lantern!
  if (skinId === "angler") {
    const abyssalBoneMat = new THREE.MeshStandardMaterial({
      color: 0x130e26,
      bumpMap: getAnglerBumpTexture(),
      bumpScale: 0.06,
      roughness: 0.38,
      metalness: 0.16,
      emissive: 0x0c0720,
      emissiveIntensity: 0.25,
    });
    const innerMawMat = new THREE.MeshStandardMaterial({
      color: 0x22040f,
      emissive: 0x1a020b,
      emissiveIntensity: 0.3,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xeefaff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.92,
    });

    // Dark crimson-black recessed throat cavern right inside the open jaws
    const throatCavern = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 14),
      innerMawMat
    );
    throatCavern.scale.set(0.92, 0.72, 0.78);
    throatCavern.position.set(0, -0.05, 0.78);
    root.add(throatCavern);

    // Sculpted upper overhanging snout / gum arch
    const upperArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, -0.08, 0.64),
      new THREE.Vector3(-0.46, 0.14, 1.02),
      new THREE.Vector3(0, 0.24, 1.18),
      new THREE.Vector3(0.46, 0.14, 1.02),
      new THREE.Vector3(0.58, -0.08, 0.64),
    ]);
    const upperArch = new THREE.Mesh(
      new THREE.TubeGeometry(upperArchCurve, 18, 0.095, 8, false),
      abyssalBoneMat
    );
    root.add(upperArch);

    // Helper to build an authentic curved inward-hooked translucent needle fang
    const addCurvedFang = (
      parent: THREE.Object3D,
      origin: THREE.Vector3,
      tipDir: THREE.Vector3,
      length: number,
      baseRad: number,
      inwardHook: THREE.Vector3
    ) => {
      const mid = origin
        .clone()
        .addScaledVector(tipDir, length * 0.56)
        .addScaledVector(inwardHook, length * 0.12);
      const tip = origin
        .clone()
        .addScaledVector(tipDir, length)
        .addScaledVector(inwardHook, length * 0.42);
      const c = new THREE.CatmullRomCurve3([origin, mid, tip]);
      const geo = createTaperedCurveGeometry(c, 7, 5, baseRad, 0.004);
      parent.add(new THREE.Mesh(geo, fangMat));
    };

    // 12 uneven, recurved upper needle fangs hanging from the overhanging snout
    const upperFangParams: [number, number, number][] = [
      [0.14, 0.3, 0.032],
      [0.24, 0.42, 0.04],
      [0.34, 0.26, 0.028],
      [0.44, 0.36, 0.036],
      [0.56, 0.24, 0.026],
      [0.66, 0.34, 0.034],
      [0.76, 0.26, 0.028],
      [0.86, 0.38, 0.038],
      [0.29, 0.22, 0.024],
      [0.5, 0.32, 0.032],
      [0.71, 0.22, 0.024],
      [0.19, 0.2, 0.022],
    ];
    for (const [u, len, rad] of upperFangParams) {
      const pt = upperArchCurve.getPointAt(u);
      const inward = new THREE.Vector3(-pt.x * 0.55, 0.15, -0.75).normalize();
      const dir = new THREE.Vector3(-pt.x * 0.08, -1, 0.12).normalize();
      addCurvedFang(
        root,
        pt.clone().add(new THREE.Vector3(0, -0.04, 0.02)),
        dir,
        len,
        rad,
        inward
      );
    }

    // MASSIVE HINGED PROTRUDING OBLIQUE LOWER JAW (subtle breathing flex in animateFishRig!)
    anglerJaw = new THREE.Group();
    anglerJaw.position.set(0, -0.24, 0.62);

    const lowerArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.6, 0.12, 0.02),
      new THREE.Vector3(-0.54, -0.05, 0.46),
      new THREE.Vector3(-0.28, -0.02, 0.8),
      new THREE.Vector3(0, 0.08, 0.92),
      new THREE.Vector3(0.28, -0.02, 0.8),
      new THREE.Vector3(0.54, -0.05, 0.46),
      new THREE.Vector3(0.6, 0.12, 0.02),
    ]);
    const lowerMandible = new THREE.Mesh(
      new THREE.TubeGeometry(lowerArchCurve, 22, 0.13, 9, false),
      abyssalBoneMat
    );
    anglerJaw.add(lowerMandible);

    // Muscular floor of the lower jaw + iconic sharp symphysial chin spine!
    const jawFloor = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 14, 10),
      abyssalBoneMat
    );
    jawFloor.scale.set(0.95, 0.34, 1.05);
    jawFloor.position.set(0, -0.14, 0.44);
    jawFloor.rotation.x = -0.18;
    anglerJaw.add(jawFloor);

    const chinSpine = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.34, 6),
      abyssalBoneMat
    );
    chinSpine.position.set(0, -0.14, 0.96);
    chinSpine.rotation.x = Math.PI * 0.62;
    anglerJaw.add(chinSpine);

    // 14 iconic huge recurved lower-jaw fangs (longest savage canines near the front!)
    const lowerFangParams: [number, number, number][] = [
      [0.12, 0.28, 0.032],
      [0.2, 0.36, 0.038],
      [0.27, 0.25, 0.028],
      [0.34, 0.48, 0.044],
      [0.41, 0.34, 0.034],
      [0.47, 0.56, 0.048],
      [0.53, 0.54, 0.048],
      [0.59, 0.32, 0.034],
      [0.66, 0.48, 0.044],
      [0.73, 0.26, 0.028],
      [0.8, 0.38, 0.038],
      [0.88, 0.28, 0.032],
      [0.38, 0.22, 0.024],
      [0.62, 0.22, 0.024],
    ];
    for (const [u, len, rad] of lowerFangParams) {
      const pt = lowerArchCurve.getPointAt(u);
      const inward = new THREE.Vector3(-pt.x * 0.55, -0.12, -0.82).normalize();
      const dir = new THREE.Vector3(-pt.x * 0.08, 1, 0.14).normalize();
      addCurvedFang(
        anglerJaw,
        pt.clone().add(new THREE.Vector3(0, 0.05, 0.02)),
        dir,
        len,
        rad,
        inward
      );
    }

    // Subtle abyssal dermal cirri (fleshy skin tassels) hanging under the lower jaw
    const cirriMat = new THREE.MeshStandardMaterial({
      color: 0x3b2667,
      emissive: 0x164e63,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.82,
      roughness: 0.4,
    });
    for (const side of [-1, 1]) {
      for (let c = 0; c < 3; c++) {
        const cir = new THREE.Mesh(
          new THREE.ConeGeometry(0.032, 0.26 + c * 0.06, 5),
          cirriMat
        );
        cir.position.set(
          side * (0.24 + c * 0.18),
          -0.22,
          0.74 - c * 0.22
        );
        cir.rotation.set(Math.PI + 0.25, 0, side * 0.32);
        anglerJaw.add(cir);
        flutterParts.push(cir);
      }
    }
    root.add(anglerJaw);

    // Armored overhanging brow crests + jagged dorsal head spines
    for (const side of [-1, 1]) {
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.26, 0.48, 0.48),
        new THREE.Vector3(side * 0.48, 0.44, 0.8),
        new THREE.Vector3(side * 0.42, 0.34, 1.04),
      ]);
      const brow = new THREE.Mesh(
        createTaperedCurveGeometry(browCurve, 8, 6, 0.09, 0.035),
        abyssalBoneMat
      );
      root.add(brow);

      // Fierce tiny brow horn jutting back over each eye
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.28, 5),
        abyssalBoneMat
      );
      horn.position.set(side * 0.45, 0.48, 0.78);
      horn.rotation.set(-0.55, 0, side * -0.45);
      root.add(horn);
    }

    // 4 gnarled dorsal armor spikes running along the hunched spine
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(
        new THREE.ConeGeometry(0.055 - s * 0.008, 0.34 - s * 0.04, 5),
        abyssalBoneMat
      );
      sp.position.set(0, 0.64 - s * 0.09, 0.22 - s * 0.26);
      sp.rotation.x = -0.68 - s * 0.1;
      root.add(sp);
    }

    // ICONIC GNARLED TAPERED ILLICIUM ROD + MULTI-FILAMENT BIOLUMINESCENT ESCA LANTERN!
    anglerLantern = new THREE.Group();
    anglerLantern.position.set(0, 0.56, 0.56);

    // Fleshy base socket on forehead
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      abyssalBoneMat
    );
    socket.scale.set(0.9, 0.75, 1.2);
    anglerLantern.add(socket);

    const rodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.58, 0.28),
      new THREE.Vector3(0, 0.76, 0.84),
      new THREE.Vector3(0, 0.48, 1.34),
      new THREE.Vector3(0, 0.14, 1.48),
    ]);
    const rodGeo = createTaperedCurveGeometry(rodCurve, 20, 7, 0.058, 0.018);
    anglerLantern.add(new THREE.Mesh(rodGeo, abyssalBoneMat));

    // Esca Lantern Tip Group
    const escaPos = new THREE.Vector3(0, 0.06, 1.5);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xe6ffff,
      emissive: 0x00f5d4,
      emissiveIntensity: 3.2,
      roughness: 0.06,
    });
    anglerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), bulbMat);
    anglerBulb.scale.set(0.88, 1.22, 0.88);
    anglerBulb.position.copy(escaPos);

    // Translucent outer bioluminescent lantern shell
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.45,
      roughness: 0.12,
      side: THREE.DoubleSide,
    });
    const escaShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 14, 14),
      shellMat
    );
    escaShell.scale.set(0.92, 1.28, 0.92);
    escaShell.position.copy(escaPos);

    // 6 delicate glowing bioluminescent lure filaments fanning & dangling from the esca bulb!
    const filamentMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x00f5d4,
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
    });
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const fx = Math.cos(ang);
      const fz = Math.sin(ang);
      const filCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx * 0.06, -0.08, fz * 0.06),
        new THREE.Vector3(fx * 0.19, -0.22, fz * 0.19),
        new THREE.Vector3(fx * 0.12, -0.44 - (f % 2) * 0.1, fz * 0.12),
      ]);
      const fil = new THREE.Mesh(
        createTaperedCurveGeometry(filCurve, 8, 4, 0.014, 0.003),
        filamentMat
      );
      fil.position.copy(escaPos);
      anglerLantern.add(fil);
      flutterParts.push(fil);
    }

    // Dual layered volumetric glow halo
    const innerHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0x5efce8,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerHalo.position.copy(escaPos);

    const outerHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerHalo.position.copy(escaPos);

    anglerLantern.add(anglerBulb, escaShell, innerHalo, outerHalo);
    root.add(anglerLantern);
  }

  // 3. LIONFISH: 13 Curved Tapered Zebra Dorsal Plumes + 12 Fanned Wing Plumes + Translucent Webbing + Brow Feather Horns!
  if (!lightweight && skinId === "lionfish") {
    const spineRedMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0x5c0a16,
      emissiveIntensity: 0.3,
      roughness: 0.28,
    });
    const spineCreamMat = new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffb4a2,
      emissiveIntensity: 0.22,
      roughness: 0.22,
    });
    const plumeWebMat = new THREE.MeshStandardMaterial({
      color: 0xffd6cc,
      emissive: 0x9b1d30,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.3,
    });

    const dorsalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.65, -0.06),
      new THREE.Vector3(0, 1.38, -0.32),
    ]);
    const rayGeo = createTaperedCurveGeometry(dorsalCurve, 12, 6, 0.052, 0.008);
    const webGeo = new THREE.PlaneGeometry(0.16, 1.15);
    webGeo.translate(0, 0.58, -0.08);

    // 13 towering gracefully curved radiating dorsal crown plumes with delicate translucent webbing
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const zPos = 0.66 - t * 1.48;
      const lenScale = 0.72 + Math.sin(t * Math.PI) * 0.58;
      const spineGroup = new THREE.Group();
      const spine = new THREE.Mesh(
        rayGeo,
        i % 2 === 0 ? spineRedMat : spineCreamMat
      );
      const web = new THREE.Mesh(webGeo, plumeWebMat);
      web.rotation.y = Math.PI / 2;
      spineGroup.add(spine, web);
      spineGroup.scale.set(1, lenScale, 1);
      spineGroup.position.set((i % 2 === 0 ? 1 : -1) * 0.03, 0.42, zPos);
      spineGroup.rotation.set(-0.2 - t * 0.78, 0, (i % 2 === 0 ? 1 : -1) * 0.18);
      root.add(spineGroup);
      flutterParts.push(spineGroup);
    }

    // 12 grand gracefully arched wing-like pectoral feather plumes (6 per side!)
    const wingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.78, -0.1),
      new THREE.Vector3(0, 1.56, -0.36),
    ]);
    const wingRayGeo = createTaperedCurveGeometry(wingCurve, 12, 6, 0.058, 0.009);
    for (const side of [-1, 1]) {
      for (let r = 0; r < 6; r++) {
        const frac = r / 5;
        const plumeGroup = new THREE.Group();
        const ray = new THREE.Mesh(
          wingRayGeo,
          r % 2 === 0 ? spineCreamMat : spineRedMat
        );
        const wWeb = new THREE.Mesh(webGeo, plumeWebMat);
        plumeGroup.add(ray, wWeb);
        plumeGroup.scale.set(0.95, 0.72 + Math.sin(frac * Math.PI) * 0.48, 0.95);
        plumeGroup.position.set(
          side * 0.32,
          -0.02 + frac * 0.14,
          0.42 - frac * 0.26
        );
        plumeGroup.rotation.set(
          -0.22 - frac * 0.48,
          side * (-0.28 - frac * 0.24),
          side * (-1.12 - frac * 0.48)
        );
        root.add(plumeGroup);
        flutterParts.push(plumeGroup);
      }
      // Graceful curved brow plume above each eye + dainty chin barbel
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.08, 0.28, 0.08),
        new THREE.Vector3(side * 0.16, 0.54, -0.06),
      ]);
      const horn = new THREE.Mesh(
        createTaperedCurveGeometry(browCurve, 8, 5, 0.044, 0.008),
        spineRedMat
      );
      horn.position.set(side * 0.2, 0.36, 0.84);
      root.add(horn);
    }
  }

  // 4. SHARKS (Hammerhead cephalofoil vs Sleek Pointed Predator Snout + Toothed Shark Jaw + 5 Gill Slits!)
  if (skinId === "hammerhead") {
    const hammerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.primary),
      roughness: 0.2,
      metalness: 0.3,
    });
    const bellyJawMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.secondary),
      roughness: 0.32,
    });
    if (isHammerHead) {
      // Smooth sculpted aerodynamic cephalofoil (subdivided rounded ellipsoid hammer bar!)
      const foilGeo = new THREE.SphereGeometry(1, 28, 16);
      const fPos = foilGeo.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const fx = fPos.getX(i);
        const fy = fPos.getY(i);
        const fz = fPos.getZ(i);
        const sx = fx * 0.92;
        const sy = fy * 0.14 * (1 - Math.abs(fx) * 0.22);
        const sz = fz * 0.26 - Math.abs(fx) * 0.24;
        fPos.setXYZ(i, sx, sy, sz);
      }
      foilGeo.computeVertexNormals();
      const hammerFoil = new THREE.Mesh(foilGeo, hammerMat);
      hammerFoil.position.set(0, 0.05, 1.62);
      root.add(hammerFoil);
    } else if (isPredatorShark) {
      // Sleek muscular pointed predatory shark snout
      const snoutGeo = new THREE.ConeGeometry(0.32, 0.85, 14);
      snoutGeo.rotateX(Math.PI / 2);
      snoutGeo.scale(1.05, 0.72, 1.0);
      const snout = new THREE.Mesh(snoutGeo, hammerMat);
      snout.position.set(0, 0.04, 1.85);
      root.add(snout);
    }

    // Underslung Curved Shark Mouth + 10 Crisp White Triangular Predator Teeth!
    const mouthDark = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.055, 7, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x1e0914, roughness: 0.85 })
    );
    mouthDark.position.set(0, -0.18, 1.32);
    mouthDark.rotation.set(Math.PI / 2 + 0.12, 0, 0);
    root.add(mouthDark);
    mouthMesh = mouthDark;

    const sharkToothGeo = new THREE.ConeGeometry(0.026, 0.095, 4);
    const sharkToothMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.15,
    });
    for (let t = -4; t <= 4; t++) {
      const ang = (t / 4.5) * 1.15;
      const tooth = new THREE.Mesh(sharkToothGeo, sharkToothMat);
      tooth.position.set(
        Math.sin(ang) * 0.22,
        -0.21,
        1.32 + Math.cos(ang) * 0.21
      );
      tooth.rotation.x = Math.PI + 0.2;
      root.add(tooth);
    }

    // Smooth white chin plate beneath cephalofoil
    const chinPlate = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 8),
      bellyJawMat
    );
    chinPlate.scale.set(1.1, 0.35, 1.3);
    chinPlate.position.set(0, -0.22, 1.16);
    root.add(chinPlate);

    // 5 subtle 3D sculpted gill-slit ridges on each shark flank!
    const slitMat = new THREE.MeshStandardMaterial({
      color: 0x1a2836,
      roughness: 0.6,
    });
    for (const side of [-1, 1]) {
      for (let g = 0; g < 5; g++) {
        const slit = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.24 - g * 0.015, 0.024),
          slitMat
        );
        slit.position.set(side * 0.36, -0.02, 0.88 - g * 0.085);
        slit.rotation.z = side * 0.12;
        root.add(slit);
      }
    }
  }

  // 5. GORGEOUS PUFFERFISH & ROYAL FUGU: Pearlescent Jewel-Tipped Spines, Rosy Cheeks, Sculpted Heart Lips!
  if (isPuffer && pufferGroup) {
    pufferSpines = [];
    const isRoyal = skinId === "royal_puffer";
    const spineLen = isRoyal ? 0.34 : 0.28;
    const spineGeo = new THREE.ConeGeometry(isRoyal ? 0.034 : 0.03, spineLen, 7);
    spineGeo.translate(0, spineLen * 0.5, 0);
    const spineMat = new THREE.MeshStandardMaterial({
      color: isRoyal ? 0xe0f2fe : 0xfff8eb,
      emissive: isRoyal ? 0x38bdf8 : 0xffb775,
      emissiveIntensity: isRoyal ? 0.65 : 0.28,
      roughness: 0.18,
      metalness: 0.2,
    });
    const tipBeadGeo = new THREE.SphereGeometry(0.022, 6, 6);
    const tipBeadMat = new THREE.MeshStandardMaterial({
      color: isRoyal ? 0xfef08a : 0xffd166,
      emissive: isRoyal ? 0xfacc15 : 0xff8c42,
      emissiveIntensity: isRoyal ? 1.15 : 0.6,
      roughness: 0.12,
    });

    const count = 46;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const upVec = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const nx = Math.cos(theta) * rad;
      const nz = Math.sin(theta) * rad;
      // Leave generous clean adorable face around eyes, rosy cheeks & lips!
      if (nz > 0.58 && Math.abs(nx) < 0.68 && y > -0.35) continue;
      // Leave clean rear tail peduncle
      if (nz < -0.78) continue;

      const dir = new THREE.Vector3(nx, y, nz).normalize();
      const spine = new THREE.Mesh(spineGeo, spineMat);
      const bead = new THREE.Mesh(tipBeadGeo, tipBeadMat);
      bead.position.set(0, spineLen * 0.96, 0);
      spine.add(bead);

      // Seat firmly inside the silky round body surface
      spine.position.set(nx * 0.74, y * 0.7, nz * 0.85);
      spine.quaternion.setFromUnitVectors(upVec, dir);
      pufferGroup.add(spine);
      pufferSpines.push(spine);
    }

    // Adorable Soft Rosy Cheek Blushes beneath each jewel eye!
    const blushMat = new THREE.MeshStandardMaterial({
      color: isRoyal ? 0xf472b6 : 0xff758f,
      emissive: isRoyal ? 0xdb2777 : 0xff4d6d,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.62,
      roughness: 0.35,
    });
    const blushGeo = new THREE.SphereGeometry(0.14, 12, 10);
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.scale.set(0.45, 0.72, 1.15);
      blush.position.set(side * 0.54, 0.02, 0.7);
      pufferGroup.add(blush);
    }

    // Dainty Glossy Heart-Shaped Cute Lips!
    const lipMat = new THREE.MeshStandardMaterial({
      color: isRoyal ? 0x7dd3fc : 0xff8fab,
      emissive: isRoyal ? 0x0ea5e9 : 0xe11d48,
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.1,
    });
    const upperLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.044, 8, 16, Math.PI),
      lipMat
    );
    upperLip.position.set(0, -0.02, 0.96);
    upperLip.rotation.x = 0.15;
    const lowerLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.046, 8, 16, Math.PI),
      lipMat
    );
    lowerLip.position.set(0, -0.05, 0.96);
    lowerLip.rotation.z = Math.PI;
    lowerLip.rotation.x = -0.15;
    pufferGroup.add(upperLip, lowerLip);

    // Optional Royal Jewel Crown Crest on Royal Fugu!
    if (isRoyal) {
      const crestMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        metalness: 0.75,
        roughness: 0.18,
      });
      for (const offset of [-0.14, 0, 0.14]) {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(offset === 0 ? 0.11 : 0.08, 0),
          crestMat
        );
        gem.position.set(offset, 0.79 - Math.abs(offset) * 0.25, 0.36);
        pufferGroup.add(gem);
      }
    }
  }

  // 6. SWORDFISH / SAILFISH: Long Fluted Sword Bill + Lower Beak + Ribbed Sail + Trailing Pelvic Streamers + Caudal Keels!
  if (skinId === "swordfish") {
    const billMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.72,
    });
    const bill = new THREE.Mesh(
      new THREE.ConeGeometry(0.088, 1.85, 12),
      billMat
    );
    bill.scale.set(1.0, 1.0, 0.65);
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, 0.06, 2.52);
    root.add(bill);

    // Lower jaw beak completing the authentic sailfish profile
    const lowerBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.56, 8),
      billMat
    );
    lowerBeak.rotation.x = Math.PI / 2 + 0.08;
    lowerBeak.position.set(0, -0.06, 1.84);
    root.add(lowerBeak);

    // Iconic Long Trailing Sailfish Pelvic Streamer Ribbons beneath chest!
    const streamerMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, -0.35, -0.35),
      new THREE.Vector3(0.1, -0.48, -1.05),
    ]);
    const streamGeo = createTaperedCurveGeometry(streamCurve, 12, 5, 0.036, 0.006);
    for (const side of [-1, 1]) {
      const str = new THREE.Mesh(streamGeo, streamerMat);
      str.position.set(side * 0.1, -0.26, 0.62);
      if (side < 0) str.scale.x = -1;
      root.add(str);
      flutterParts.push(str);
    }

    // Horizontal hydrodynamic caudal stability keels on tail peduncle
    for (const side of [-1, 1]) {
      const keel = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.03, 0.45),
        billMat
      );
      keel.position.set(side * 0.14, 0, -1.32);
      root.add(keel);
    }

    // Sculpted dark-sapphire support ribs inside the towering dorsal sail
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x0a1c4a,
      roughness: 0.28,
    });
    for (let r = 0; r < 9; r++) {
      const t = r / 8;
      const h = 0.55 + Math.sin(t * Math.PI * 0.85 + 0.35) * 0.96;
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.026, h, 6),
        ribMat
      );
      rib.position.set(0, 0.36 + h * 0.45, 0.82 - t * 1.92);
      rib.rotation.x = -0.25 - t * 0.35;
      root.add(rib);
    }
  }

  // 7. LEAFY SEADRAGON: Sculpted Armored Body Ring Ridges + Twin Brow Crests + Flared Trumpet Snout + Clustered Botanical Leaf Bouquets!
  if (skinId === "seadragon") {
    const dragonHeadMat = new THREE.MeshStandardMaterial({
      color: 0x16805f,
      emissive: 0x0a3d2e,
      emissiveIntensity: 0.35,
      roughness: 0.28,
    });
    const snoutMat = new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0x7c5c12,
      emissiveIntensity: 0.32,
      roughness: 0.25,
      metalness: 0.25,
    });

    // Helper matching the exact S-curve centerline of getBodyGeometry("seadragon")
    const dragonCenterY = (z: number) => {
      const zn = THREE.MathUtils.clamp((z / 1.65 + 1) * 0.5, 0, 1);
      return (
        Math.sin((zn - 0.15) * Math.PI * 1.15) * 0.28 +
        (zn > 0.7 ? (zn - 0.7) * 0.55 : 0)
      );
    };

    // Sculpted raised golden-emerald armored exoskeleton body rings along the arched torso!
    for (let r = 0; r < 9; r++) {
      const rz = -1.15 + r * 0.29;
      const zn = (rz / 1.65 + 1) * 0.5;
      const wScale = 0.18 + 0.16 * Math.sin(zn * Math.PI);
      const hScale = 0.24 + 0.18 * Math.sin(zn * Math.PI);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.08, 6, 14),
        snoutMat
      );
      ring.scale.set(wScale, hScale, 0.28);
      ring.position.set(0, dragonCenterY(rz), rz);
      root.add(ring);
    }

    // Sculpted dragon head & twin crown crests seamlessly joining the arched neck at z = 1.48!
    const headY = dragonCenterY(1.48);
    const dragonHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      dragonHeadMat
    );
    dragonHead.scale.set(0.85, 0.94, 1.38);
    dragonHead.position.set(0, headY, 1.48);
    root.add(dragonHead);

    for (const side of [-1, 1]) {
      const crest = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.36, 5),
        snoutMat
      );
      crest.position.set(side * 0.1, headY + 0.22, 1.44);
      crest.rotation.set(-0.45, 0, side * -0.28);
      root.add(crest);
    }

    // Tubular trumpet snout with flared musical trumpet tip!
    const snout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.095, 0.78, 12),
      snoutMat
    );
    snout.rotation.x = Math.PI / 2 + 0.12;
    snout.position.set(0, headY - 0.04, 1.94);
    const snoutTip = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.022, 6, 12),
      snoutMat
    );
    snoutTip.position.set(0, headY - 0.09, 2.33);
    root.add(snout, snoutTip);

    // Sculpted solid botanical kelp-leaf frond (multi-blade cluster per stem for lush silhouette!)
    const leafGeo = new THREE.SphereGeometry(0.4, 10, 8);
    leafGeo.scale(0.085, 1.38, 0.46);
    leafGeo.translate(0, 0.52, 0);
    leafGeo.computeVertexNormals();

    const leafColors = [0x34d399, 0x64ffda, 0xf5c451, 0x10b981];
    const leafMats = leafColors.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.46,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          roughness: 0.26,
        })
    );

    const leafSpecs: [number, number, number, number, number, number][] = [
      [0, 0.18, 1.25, -0.35, 0, 0],
      [0.12, 0.2, 0.92, -0.28, 0.3, -0.45],
      [-0.12, 0.2, 0.92, -0.28, -0.3, 0.45],
      [0.14, 0.22, 0.48, -0.45, 0.4, -0.5],
      [-0.14, 0.22, 0.48, -0.45, -0.4, 0.5],
      [0, 0.26, 0.12, -0.52, 0, 0],
      [0.13, 0.22, -0.32, -0.62, 0.35, -0.55],
      [-0.13, 0.22, -0.32, -0.62, -0.35, 0.55],
      [0, 0.18, -0.78, -0.72, 0, 0],
      [0.12, -0.16, 0.72, 2.55, 0.25, -0.4],
      [-0.12, -0.16, 0.72, 2.55, -0.25, 0.4],
      [0.13, -0.22, 0.14, 2.68, 0.3, -0.45],
      [-0.13, -0.22, 0.14, 2.68, -0.3, 0.45],
      [0, -0.18, -0.48, 2.75, 0, 0],
      [0.08, -0.06, -1.15, -0.9, 0.3, -0.45],
      [-0.08, -0.06, -1.15, -0.9, -0.3, 0.45],
    ];

    leafSpecs.forEach(([lx, lyOff, lz, rx, ry, rz], idx) => {
      const cluster = new THREE.Group();
      const mainLeaf = new THREE.Mesh(leafGeo, leafMats[idx % leafMats.length]);
      const sideLeaf = new THREE.Mesh(
        leafGeo,
        leafMats[(idx + 2) % leafMats.length]
      );
      sideLeaf.scale.setScalar(0.68);
      sideLeaf.rotation.set(0.28, 0.42, 0.32);
      cluster.add(mainLeaf, sideLeaf);
      cluster.position.set(lx, dragonCenterY(lz) + lyOff, lz);
      cluster.rotation.set(rx, ry, rz);
      cluster.scale.setScalar(0.6 + (idx % 3) * 0.18);
      root.add(cluster);
      flutterParts.push(cluster);
    });
  }

  // Glossy Eyes positioned anatomically per species!
  if (!sharedEyeWhiteGeo) {
    sharedEyeWhiteGeo = new THREE.SphereGeometry(0.11, 10, 10);
  }
  if (!sharedEyePupilGeo) {
    sharedEyePupilGeo = new THREE.SphereGeometry(0.068, 8, 8);
  }

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color:
      skinId === "catfish" || skinId === "lionfish"
        ? 0xfef08a
        : skinId === "angler"
          ? 0x7ef9ff
          : skinId === "seadragon"
            ? 0x64ffda
            : 0xffffff,
    emissive:
      skinId === "angler" || skinId === "seadragon" ? 0x00e5ff : 0x000000,
    emissiveIntensity:
      skinId === "angler" || skinId === "seadragon" ? 0.65 : 0,
    roughness: 0.12,
    metalness: 0.08,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.04,
    metalness: 0.25,
  });

  // For Hammerhead, eyes sit on the outer tips of the hammer; predator sharks have eyes on head sides!
  const eyeX = isHammerHead
    ? 0.84
    : isPredatorShark
      ? 0.27
      : isPuffer
        ? 0.42
        : skinId === "angler"
          ? 0.46
          : skinId === "catfish"
            ? 0.34
            : skinId === "seadragon"
              ? 0.18
              : skin.shape === "disc" || skinId === "idol" || skinId === "emperor" || skinId === "bluetang"
                ? 0.148
                : 0.215;
  const eyeY = isHammerHead
    ? 0.06
    : isPredatorShark
      ? 0.14
      : skinId === "seadragon"
        ? 0.28
        : isPuffer
          ? 0.24
          : skinId === "angler"
            ? 0.3
            : skinId === "mandarin"
              ? 0.22
              : 0.15;
  const eyeZ = isHammerHead
    ? 1.4
    : isPredatorShark
      ? 1.48
      : skinId === "seadragon"
        ? 1.54
        : skinId === "swordfish"
          ? 1.24
          : skinId === "catfish"
            ? 1.12
            : isPuffer
              ? 0.68
              : skinId === "angler"
                ? 0.86
                : skinId === "idol"
                  ? 0.72
                  : 0.78;
  const eyeScale =
    isPuffer
      ? 1.72
      : skinId === "mandarin"
        ? 1.25
        : skinId === "angler"
          ? 0.96
          : skinId === "hammerhead"
            ? 0.95
            : 1.0;

  // Multi-Layered Expressive Jewel Eyes with Species Irises & Starlight Glints FOR ALL 44 FISH!
  if (lightweight) {
    if (!lightweightEyeWhiteMat) {
      lightweightEyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      lightweightEyePupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
    }
    for (const side of [-1, 1]) {
      const white = new THREE.Mesh(sharedEyeWhiteGeo, lightweightEyeWhiteMat);
      white.position.set(side * eyeX, eyeY, eyeZ);
      white.scale.setScalar(eyeScale);
      const pupil = new THREE.Mesh(sharedEyePupilGeo, lightweightEyePupilMat!);
      pupil.position.set(side * (eyeX + 0.056), eyeY, eyeZ + 0.056);
      pupil.scale.setScalar(eyeScale * 0.88);
      bodyParent.add(white, pupil);
    }
  } else {
    const irisHexBySkin: Partial<Record<FishSkinId, number>> = {
      clownfish: 0xf59e0b,
      catfish: 0xd97706,
      angler: 0x00f5d4,
      lionfish: 0xef4444,
      hammerhead: 0xfacc15,
      puffer: 0x2dd4bf,
      royal_puffer: 0xfacc15,
      swordfish: 0x38bdf8,
      seadragon: 0x34d399,
      bluetang: 0x2563eb,
      mandarin: 0x06b6d4,
      emperor: 0xfbbf24,
      idol: 0xf59e0b,
      neon: 0x22d3ee,
    };
    const irisCol = irisHexBySkin[skinId] ?? 0x38bdf8;
    const speciesIrisMat = new THREE.MeshStandardMaterial({
      color: irisCol,
      emissive: irisCol,
      emissiveIntensity: isPuffer || skinId === "angler" || skinId === "neon" ? 0.65 : 0.35,
      roughness: 0.08,
      metalness: 0.28,
    });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const socketRimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skin.primary).multiplyScalar(0.52),
      roughness: 0.35,
    });
    const socketRimGeo = new THREE.TorusGeometry(0.112, 0.022, 6, 14);
    const irisGeo = new THREE.SphereGeometry(0.086, 12, 10);
    const bigGlintGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const tinyGlintGeo = new THREE.SphereGeometry(0.013, 6, 6);

    const corneaGeo = new THREE.SphereGeometry(0.114, 12, 10);
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.02,
      clearcoat: 1.0,
      depthWrite: false,
    });

    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * eyeX, eyeY, eyeZ);
      eyeGroup.scale.setScalar(eyeScale);

      // Subtle sculpted orbital eye rim so eyes sit naturally nestled into the head
      const rim = new THREE.Mesh(socketRimGeo, socketRimMat);
      rim.rotation.y = side * Math.PI * 0.44;
      rim.position.set(-side * 0.015, 0, -0.008);

      const white = new THREE.Mesh(sharedEyeWhiteGeo, eyeWhiteMat);
      const iris = new THREE.Mesh(irisGeo, speciesIrisMat);
      iris.position.set(side * 0.034, 0.004, 0.038);

      const pupil = new THREE.Mesh(sharedEyePupilGeo, eyePupilMat);
      pupil.scale.setScalar(isPuffer ? 0.92 : 0.88);
      pupil.position.set(side * 0.056, 0.006, 0.056);

      const bigGlint = new THREE.Mesh(bigGlintGeo, glintMat);
      bigGlint.position.set(side * 0.086, 0.042, 0.086);

      const tinyGlint = new THREE.Mesh(tinyGlintGeo, glintMat);
      tinyGlint.position.set(side * 0.072, -0.022, 0.096);

      const cornea = new THREE.Mesh(corneaGeo, corneaMat);

      eyeGroup.add(rim, white, iris, pupil, bigGlint, tinyGlint, cornea);
      bodyParent.add(eyeGroup);
    }
  }

  // =========================================================================
  // FISH STUDIO CUSTOM 3D ACCESSORIES (HATS, EYEWEAR, BACK GEAR) & AURAS!
  // =========================================================================
  let auraGroup: THREE.Group | undefined;
  let auraRainbowMats: THREE.MeshBasicMaterial[] | undefined;

  if (customStyle) {
    const isRayBody =
      skin.id === "manta_ray" ||
      skin.id === "stingray_void" ||
      skin.id === "crystal_ray";
    const hatY = isPuffer
      ? 0.78
      : isRayBody
        ? 0.34
        : isPredatorShark
          ? 0.52
          : skinId === "idol" || skinId === "emperor"
            ? 0.84
            : skinId === "angler"
              ? 0.68
              : skinId === "seadragon"
                ? 0.52
                : skinId === "catfish"
                  ? 0.42
                  : skinId === "hammerhead"
                    ? 0.34
                    : 0.56;
    const hatZ = isRayBody
      ? 0.45
      : isPredatorShark
        ? 0.78
        : skinId === "hammerhead"
          ? 1.12
          : skinId === "seadragon"
            ? 1.46
            : skinId === "swordfish"
              ? 1.05
              : skinId === "catfish"
                ? 0.92
                : isPuffer
                  ? 0.36
                  : 0.55;

    // 1. 3D HATS
    if (customStyle.hat !== "none") {
      const hatGrp = new THREE.Group();
      hatGrp.position.set(0, hatY, hatZ);
      if (customStyle.hat === "crown") {
        const gold = new THREE.MeshStandardMaterial({
          color: 0xffd700,
          emissive: 0xd97706,
          emissiveIntensity: 0.55,
          metalness: 0.88,
          roughness: 0.16,
        });
        const velvet = new THREE.MeshStandardMaterial({
          color: 0x9f1239,
          roughness: 0.72,
        });
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.25, 0.22, 16),
          gold
        );
        const cushion = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
          velvet
        );
        cushion.position.y = 0.05;
        hatGrp.add(band, cushion);
        const gemCols = [0xf43f5e, 0x38bdf8, 0x34d399];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const pt = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 6), gold);
          pt.position.set(Math.cos(a) * 0.25, 0.19, Math.sin(a) * 0.25);
          const pearlTip = new THREE.Mesh(
            new THREE.SphereGeometry(0.036, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 })
          );
          pearlTip.position.set(Math.cos(a) * 0.25, 0.31, Math.sin(a) * 0.25);
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.052, 0),
            new THREE.MeshStandardMaterial({
              color: gemCols[i % gemCols.length],
              emissive: gemCols[i % gemCols.length],
              emissiveIntensity: 0.9,
            })
          );
          gem.position.set(Math.cos(a) * 0.28, 0.02, Math.sin(a) * 0.28);
          hatGrp.add(pt, pearlTip, gem);
        }
      } else if (customStyle.hat === "pirate_hat") {
        const darkMat = new THREE.MeshStandardMaterial({
          color: 0x18151f,
          roughness: 0.58,
        });
        const trimMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xa16207,
          emissiveIntensity: 0.35,
          metalness: 0.78,
        });
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.54, 0.56, 0.08, 3),
          darkMat
        );
        brim.rotation.y = Math.PI;
        const goldRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.028, 6, 3),
          trimMat
        );
        goldRim.rotation.x = Math.PI / 2;
        goldRim.position.y = 0.05;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
          darkMat
        );
        // Sculpted white skull badge + feather plume on pirate tricorn!
        const skullBadge = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
        );
        skullBadge.position.set(0, 0.14, 0.27);
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.07, 0.42, 6),
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0x881337,
            emissiveIntensity: 0.35,
          })
        );
        feather.position.set(0.24, 0.24, -0.04);
        feather.rotation.set(-0.3, 0, -0.55);
        hatGrp.add(brim, goldRim, dome, skullBadge, feather);
      } else if (customStyle.hat === "top_hat") {
        const blk = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.35,
        });
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.38, 0.05, 16),
          blk
        );
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.26, 0.23, 0.44, 14),
          blk
        );
        cyl.position.y = 0.24;
        const rib = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.24, 0.09, 14),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0x991b1b,
            emissiveIntensity: 0.4,
          })
        );
        rib.position.y = 0.09;
        hatGrp.add(brim, cyl, rib);
      } else if (customStyle.hat === "halo") {
        const haloRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.048, 10, 24),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        haloRing.rotation.x = Math.PI / 2;
        haloRing.position.y = 0.35;
        hatGrp.add(haloRing);
      } else if (customStyle.hat === "bow") {
        const pinkMat = new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xdb2777,
          emissiveIntensity: 0.45,
          roughness: 0.25,
        });
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), pinkMat);
        for (const side of [-1, 1]) {
          const loop = new THREE.Mesh(
            new THREE.ConeGeometry(0.16, 0.32, 8),
            pinkMat
          );
          loop.rotation.z = side * Math.PI * 0.45;
          loop.position.set(side * 0.16, 0.05, 0);
          hatGrp.add(loop);
        }
        hatGrp.add(knot);
      } else if (customStyle.hat === "diver_helmet") {
        const brass = new THREE.MeshStandardMaterial({
          color: 0xd97706,
          metalness: 0.85,
          roughness: 0.24,
        });
        const glass = new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.9,
          roughness: 0.08,
        });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), brass);
        dome.position.y = 0.2;
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.34, 0.14, 14),
          brass
        );
        collar.position.y = 0.02;
        const viewport = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), glass);
        viewport.position.set(0, 0.22, 0.31);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 16), brass);
        rim.position.set(0, 0.22, 0.3);
        hatGrp.add(dome, collar, viewport, rim);
      } else if (customStyle.hat === "coral_wreath") {
        const wreathBase = new THREE.Mesh(
          new THREE.TorusGeometry(0.33, 0.055, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 })
        );
        wreathBase.rotation.x = Math.PI / 2;
        wreathBase.position.y = 0.08;
        hatGrp.add(wreathBase);
        const flowerCols = [0xf472b6, 0xfacc15, 0x38bdf8, 0xfb7185];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const blossom = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.085, 0),
            new THREE.MeshStandardMaterial({
              color: flowerCols[i % flowerCols.length],
              emissive: flowerCols[i % flowerCols.length],
              emissiveIntensity: 0.65,
            })
          );
          blossom.position.set(Math.cos(a) * 0.33, 0.13, Math.sin(a) * 0.33);
          hatGrp.add(blossom);
        }
      } else if (customStyle.hat === "miner_helmet") {
        const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.3 });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), yellowMat);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.05, 14), yellowMat);
        const lamp = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10),
          new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
        );
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(0, 0.18, 0.32);
        hatGrp.add(dome, brim, lamp);
      } else if (customStyle.hat === "chef_hat") {
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.22, 14), whiteMat);
        band.position.y = 0.08;
        hatGrp.add(band);
        // Sculpted multi-puff pleated chef toque!
        const puffs: [number, number, number, number][] = [
          [0, 0.36, 0, 0.22],
          [0.14, 0.3, 0.08, 0.16],
          [-0.14, 0.3, 0.08, 0.16],
          [0.12, 0.3, -0.1, 0.16],
          [-0.12, 0.3, -0.1, 0.16],
        ];
        for (const [px, py, pz, pr] of puffs) {
          const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), whiteMat);
          p.position.set(px, py, pz);
          hatGrp.add(p);
        }
      } else if (customStyle.hat === "knight_helm") {
        const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.2 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
        const plumeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), steelMat);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 18), steelMat);
        rim.rotation.x = Math.PI / 2;
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), darkMat);
        visor.position.set(0, 0.1, 0.31);
        const crestCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.34, 0.18),
          new THREE.Vector3(0, 0.48, -0.04),
          new THREE.Vector3(0, 0.3, -0.34),
        ]);
        const crest = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 10, 0.068, 6, false), plumeMat);
        hatGrp.add(dome, rim, visor, crest);
      } else if (customStyle.hat === "sheriff_hat") {
        const leatherMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
        const starMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 16), leatherMat);
        brim.scale.set(1.0, 1.0, 1.25);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 12), leatherMat);
        crown.position.y = 0.16;
        const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), starMat);
        badge.position.set(0, 0.16, 0.26);
        hatGrp.add(brim, crown, badge);
      } else if (customStyle.hat === "royal_scarf") {
        // Properly wrapped around the fish's neck/gill collar (NOT floating on the head!)
        hatGrp.position.set(0, 0, hatZ - 0.18);
        const scarfMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.58 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 });
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.085, 10, 20), scarfMat);
        wrap.scale.set(0.85, 1.15, 1.0);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 8, 20), stripeMat);
        trim.scale.set(0.85, 1.15, 1.0);
        trim.position.z = 0.05;
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.32, -0.08, -0.05),
          new THREE.Vector3(0.44, -0.14, -0.45),
          new THREE.Vector3(0.38, -0.08, -0.82),
        ]);
        const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.075, 6, false), scarfMat);
        hatGrp.add(wrap, trim, tail);
      } else if (customStyle.hat === "wizard_hat") {
        const wizMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x3b0764, emissiveIntensity: 0.35, roughness: 0.45 });
        const goldMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.05, 16), wizMat);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 14), wizMat);
        cone.position.set(0, 0.38, -0.06);
        cone.rotation.x = -0.2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
        star.position.set(0, 0.28, 0.2);
        hatGrp.add(brim, cone, star);
      }
      bodyParent.add(hatGrp);
    }

    // 2. 3D EYEWEAR (Sleek Aviator Sunglasses / Monocle / Cyber Visor / Mining Goggles / Real 5-Point Star Glasses!)
    if (customStyle.eyewear !== "none") {
      const ewGrp = new THREE.Group();
      if (customStyle.eyewear === "sunglasses") {
        const lensMat = new THREE.MeshStandardMaterial({
          color: 0x090d16,
          roughness: 0.06,
          metalness: 0.92,
          side: THREE.DoubleSide,
        });
        const frameMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          metalness: 0.85,
          roughness: 0.2,
        });
        for (const side of [-1, 1]) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 18), frameMat);
          rim.rotation.y = Math.PI / 2;
          rim.scale.set(1.22, 0.92, 1);
          rim.position.set(side * (eyeX + 0.095), eyeY, eyeZ + 0.02);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.135, 16), lensMat);
          lens.rotation.y = Math.PI / 2;
          lens.scale.set(1.22, 0.92, 1);
          lens.position.set(side * (eyeX + 0.098), eyeY, eyeZ + 0.02);
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6), frameMat);
          arm.rotation.x = Math.PI / 2;
          arm.position.set(side * (eyeX + 0.09), eyeY + 0.02, eyeZ - 0.22);
          ewGrp.add(rim, lens, arm);
        }
        const bridge = new THREE.Mesh(new THREE.TorusGeometry(eyeX + 0.09, 0.018, 6, 16, Math.PI), frameMat);
        bridge.rotation.x = Math.PI / 2;
        bridge.position.set(0, eyeY + 0.04, eyeZ + 0.08);
        ewGrp.add(bridge);
      } else if (customStyle.eyewear === "monocle") {
        const goldFrame = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.025, 8, 18),
          new THREE.MeshStandardMaterial({
            color: 0xfcd34d,
            metalness: 0.85,
            roughness: 0.15,
          })
        );
        goldFrame.rotation.y = Math.PI / 2;
        goldFrame.position.set(eyeX + 0.11, eyeY, eyeZ + 0.02);
        const glass = new THREE.Mesh(
          new THREE.CircleGeometry(0.15, 14),
          new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
          })
        );
        glass.rotation.y = Math.PI / 2;
        glass.position.copy(goldFrame.position);
        ewGrp.add(goldFrame, glass);
      } else if (customStyle.eyewear === "cyber_visor") {
        const visorMat = new THREE.MeshStandardMaterial({
          color: 0x00f5d4,
          emissive: 0x00f5d4,
          emissiveIntensity: 1.5,
          transparent: true,
          opacity: 0.78,
          roughness: 0.1,
        });
        const visor = new THREE.Mesh(
          new THREE.CylinderGeometry(
            eyeX + 0.14,
            eyeX + 0.14,
            0.2,
            18,
            1,
            true,
            -Math.PI * 0.55,
            Math.PI * 1.1
          ),
          visorMat
        );
        visor.position.set(0, eyeY, eyeZ - 0.08);
        ewGrp.add(visor);
      } else if (customStyle.eyewear === "mining_goggles") {
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        const glassMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        for (const side of [-1, 1]) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), strapMat);
          rim.rotation.y = Math.PI / 2;
          rim.position.set(side * (eyeX + 0.09), eyeY, eyeZ + 0.03);
          const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), glassMat);
          lens.rotation.y = Math.PI / 2;
          lens.position.set(side * (eyeX + 0.1), eyeY, eyeZ + 0.03);
          ewGrp.add(rim, lens);
        }
      } else if (customStyle.eyewear === "star_glasses") {
        // Real sculpted 5-point star lenses!
        const starShape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 0.16 : 0.072;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        starShape.closePath();
        const starGeo = new THREE.ShapeGeometry(starShape);
        const starMat = new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xec4899,
          emissiveIntensity: 0.75,
          side: THREE.DoubleSide,
          roughness: 0.2,
        });
        for (const side of [-1, 1]) {
          const st = new THREE.Mesh(starGeo, starMat);
          st.rotation.y = Math.PI / 2;
          st.position.set(side * (eyeX + 0.105), eyeY, eyeZ + 0.02);
          ewGrp.add(st);
        }
      }
      bodyParent.add(ewGrp);
    }

    // 3. 3D BACK GEAR (Fairy Wings / Hero Cape / Bubble Jetpack)
    if (customStyle.backGear !== "none") {
      if (customStyle.backGear === "fairy_wings") {
        const upperWingMat = new THREE.MeshStandardMaterial({
          color: 0xf0abfc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.68,
          side: THREE.DoubleSide,
          roughness: 0.1,
        });
        const lowerWingMat = new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0xa855f7,
          emissiveIntensity: 0.78,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          roughness: 0.1,
        });
        const wGeo = new THREE.SphereGeometry(0.52, 14, 10);
        wGeo.scale(1.65, 0.07, 0.76);
        wGeo.translate(0.78, 0, 0);
        for (const side of [-1, 1]) {
          const wPair = new THREE.Group();
          wPair.position.set(side * 0.24, 0.34, -0.05);
          const upper = new THREE.Mesh(wGeo, upperWingMat);
          if (side < 0) upper.scale.x = -1;
          upper.rotation.set(-0.22, side * -0.32, side * 0.48);
          const lower = new THREE.Mesh(wGeo, lowerWingMat);
          lower.scale.set(side < 0 ? -0.72 : 0.72, 0.72, 0.72);
          lower.position.set(0, -0.14, -0.22);
          lower.rotation.set(-0.35, side * -0.48, side * 0.12);
          wPair.add(upper, lower);
          root.add(wPair);
          flutterParts.push(wPair);
        }
      } else if (customStyle.backGear === "hero_cape") {
        const cape = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.06, 1.35),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0x991b1b,
            emissiveIntensity: 0.35,
            roughness: 0.45,
          })
        );
        cape.position.set(0, 0.55, -0.45);
        cape.rotation.x = 0.24;
        root.add(cape);
        flutterParts.push(cape);
      } else if (customStyle.backGear === "jetpack") {
        const chrome = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.85,
          roughness: 0.18,
        });
        const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        for (const side of [-1, 1]) {
          const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10),
            chrome
          );
          tank.rotation.x = Math.PI / 2;
          tank.position.set(side * 0.22, 0.52, -0.15);
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.12, 0.42, 8),
            flameMat
          );
          flame.rotation.x = -Math.PI / 2;
          flame.position.set(side * 0.22, 0.52, -0.68);
          root.add(tank, flame);
        }
      } else if (customStyle.backGear === "shark_turbines") {
        const steel = new THREE.MeshStandardMaterial({
          color: 0x334155,
          metalness: 0.88,
          roughness: 0.2,
        });
        const neonRing = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
        for (const side of [-1, 1]) {
          const pod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.17, 0.13, 0.88, 12),
            steel
          );
          pod.rotation.x = Math.PI / 2;
          pod.position.set(side * 0.44, 0.35, -0.18);
          const intake = new THREE.Mesh(
            new THREE.TorusGeometry(0.16, 0.03, 8, 16),
            neonRing
          );
          intake.position.set(side * 0.44, 0.35, 0.26);
          const jet = new THREE.Mesh(
            new THREE.ConeGeometry(0.13, 0.52, 8),
            new THREE.MeshBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.8,
            })
          );
          jet.rotation.x = -Math.PI / 2;
          jet.position.set(side * 0.44, 0.35, -0.82);
          root.add(pod, intake, jet);
        }
      } else if (customStyle.backGear === "nautilus_shell") {
        const pearlMat = new THREE.MeshStandardMaterial({
          color: 0xfff1f2,
          emissive: 0xf472b6,
          emissiveIntensity: 0.25,
          roughness: 0.2,
          metalness: 0.25,
        });
        const stripeMat = new THREE.MeshStandardMaterial({
          color: 0xf97316,
          roughness: 0.32,
        });
        const shellGrp = new THREE.Group();
        shellGrp.position.set(0, 0.56, -0.14);
        const mainChamber = new THREE.Mesh(
          new THREE.TorusGeometry(0.28, 0.16, 12, 20),
          pearlMat
        );
        mainChamber.rotation.y = Math.PI / 2;
        const innerSpiral = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 8),
          stripeMat
        );
        shellGrp.add(mainChamber, innerSpiral);
        root.add(shellGrp);
      } else if (customStyle.backGear === "miner_pack") {
        const bag = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.34, 0.56),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 })
        );
        bag.position.set(0, 0.48, -0.22);
        const ore = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.16, 0),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x06b6d4, emissiveIntensity: 1.2 })
        );
        ore.position.set(0, 0.72, -0.22);
        root.add(bag, ore);
      } else if (customStyle.backGear === "merchant_chest") {
        const chest = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.34, 0.44),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
        );
        chest.position.set(0, 0.5, -0.2);
        const goldBand = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.1, 0.48),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
        );
        goldBand.position.set(0, 0.54, -0.2);
        root.add(chest, goldBand);
      }
    }

    // 4. ANIMATED 3D AURAS (Glowing Orbital Ring + 6 Sparkling Starlight Gems!)
    if (customStyle.aura !== "none") {
      auraGroup = new THREE.Group();
      const auraHex =
        customStyle.aura === "cyan_glow"
          ? 0x22d3ee
          : customStyle.aura === "gold_stars"
            ? 0xfacc15
            : customStyle.aura === "fire_ember"
              ? 0xf97316
              : customStyle.aura === "void_violet"
                ? 0xc084fc
                : customStyle.aura === "aurora"
                  ? 0x34d399
                  : customStyle.aura === "galaxy"
                    ? 0x818cf8
                    : 0xf472b6;
      const isRainbow = customStyle.aura === "rainbow";
      if (isRainbow) auraRainbowMats = [];

      const ringMat = new THREE.MeshBasicMaterial({
        color: auraHex,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      if (auraRainbowMats) auraRainbowMats.push(ringMat);
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.045, 8, 32),
        ringMat
      );
      auraRing.rotation.x = Math.PI / 2;
      auraGroup.add(auraRing);

      // Extra tilted twin ring for Aurora & Galaxy cosmic auras!
      if (customStyle.aura === "aurora" || customStyle.aura === "galaxy") {
        const secondRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.66, 0.036, 8, 32),
          new THREE.MeshBasicMaterial({
            color: customStyle.aura === "aurora" ? 0x38bdf8 : 0xf472b6,
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        secondRing.rotation.set(Math.PI * 0.32, 0.4, 0.25);
        auraGroup.add(secondRing);
      }

      const orbGeo = new THREE.OctahedronGeometry(0.13, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const orbMat = new THREE.MeshBasicMaterial({
          color: auraHex,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        if (auraRainbowMats) auraRainbowMats.push(orbMat);
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.set(
          Math.cos(a) * 1.52,
          Math.sin(a * 2) * 0.42,
          Math.sin(a) * 1.52
        );
        auraGroup.add(orb);
      }
      root.add(auraGroup);
    }

    // 5. UNIQUE BODY SHAPE & FIN PROPORTIONS (Fin Size + Body Plumpness!)
    const finScale = THREE.MathUtils.clamp(customStyle.finScale ?? 1.0, 0.75, 1.65);
    if (Math.abs(finScale - 1.0) > 0.01) {
      tailPivot.scale.multiplyScalar(finScale);
      dorsalFin.scale.multiplyScalar(finScale);
      if (ventralFin) ventralFin.scale.multiplyScalar(finScale);
      leftPectoral.scale.multiplyScalar(finScale);
      rightPectoral.scale.multiplyScalar(finScale);
    }
    const plump = THREE.MathUtils.clamp(customStyle.bodyPlumpness ?? 1.0, 0.8, 1.35);
    if (Math.abs(plump - 1.0) > 0.01) {
      bodyMesh.scale.x *= plump;
      bodyMesh.scale.y *= 0.5 + plump * 0.5;
    }
  }

  return {
    root,
    bodyMesh,
    bodyBasePositions,
    tailPivot,
    tailBaseZ: tailZ,
    dorsalFin,
    ventralFin,
    pelvicFins: pelvicFins.length > 0 ? pelvicFins : undefined,
    leftPectoral,
    rightPectoral,
    mouthMesh,
    whiskers,
    anglerLantern,
    anglerBulb,
    anglerJaw,
    flutterParts: flutterParts.length > 0 ? flutterParts : undefined,
    pufferGroup,
    pufferSpines,
    puffAmount: 0,
    auraGroup,
    auraRainbowMats,
    gillCovers: gillCovers.length > 0 ? gillCovers : undefined,
    swimPhase: Math.random() * Math.PI * 2,
    emissiveMaterials: [bodyMat, finMat],
  };
}

export function applyFishEvolutionVisuals(
  rig: FishRig,
  level: number,
  speedLevel: number,
  isChampion: boolean
): void {
  const targetTier = isChampion || level >= 7 ? 2 : level >= 3 || speedLevel >= 3 ? 1 : 0;
  if (rig.evolutionTier === targetTier) return;
  rig.evolutionTier = targetTier;

  if (rig.evolutionGroup) {
    rig.root.remove(rig.evolutionGroup);
    rig.evolutionGroup = undefined;
  }
  if (targetTier === 0) return;

  const evo = new THREE.Group();

  // Tier 1+: Bioluminescent fin-crest speed crystals along flanks
  const crystalMat = new THREE.MeshStandardMaterial({
    color: targetTier === 2 ? 0xfef08a : 0x67e8f9,
    emissive: targetTier === 2 ? 0xf59e0b : 0x06b6d4,
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.6,
  });

  const gemGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const gem = new THREE.Mesh(gemGeo, crystalMat);
    gem.scale.set(0.65, 1.35, 0.65);
    gem.position.set(Math.cos(a) * 1.18, Math.sin(a * 2) * 0.25 + 0.12, Math.sin(a) * 1.18);
    evo.add(gem);
  }

  // Tier 2: Legendary Ocean Guardian Crown Ring & Golden Star Motes!
  if (targetTier === 2) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const guardianRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.036, 8, 36),
      ringMat
    );
    guardianRing.rotation.x = Math.PI * 0.45;
    guardianRing.rotation.y = 0.25;
    evo.add(guardianRing);

    const innerArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.028, 8, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerArc.rotation.x = -Math.PI * 0.42;
    evo.add(innerArc);
  }

  rig.root.add(evo);
  rig.evolutionGroup = evo;
}

/** Equips visible 3D Battle Armor plates, pauldrons & glowing shield crests directly onto any fish! */
export function applyFishArmorVisuals(rig: FishRig, armorId: ArmorId): void {
  if (rig.armorId === armorId) return;
  rig.armorId = armorId;
  if (rig.armorGroup) {
    rig.root.remove(rig.armorGroup);
    rig.armorGroup = undefined;
  }
  if (armorId === "none") return;

  const grp = new THREE.Group();
  const palette: Record<
    Exclude<ArmorId, "none">,
    { main: number; trim: number; em: number; metal: number }
  > = {
    coral_plate: { main: 0xf472b6, trim: 0xfef08a, em: 0x9d174d, metal: 0.25 },
    iron_scale: { main: 0x94a3b8, trim: 0xe2e8f0, em: 0x1e293b, metal: 0.82 },
    shark_kevlar: { main: 0x0f172a, trim: 0x38bdf8, em: 0x0284c7, metal: 0.72 },
    poseidon_gold: { main: 0xfacc15, trim: 0xffffff, em: 0xd97706, metal: 0.92 },
    leviathan_crystal: { main: 0xa855f7, trim: 0x22d3ee, em: 0x9333ea, metal: 0.88 },
  };
  const pal = palette[armorId];
  const plateMat = new THREE.MeshStandardMaterial({
    color: pal.main,
    emissive: pal.em,
    emissiveIntensity: armorId === "leviathan_crystal" ? 0.9 : 0.35,
    metalness: pal.metal,
    roughness: 0.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    emissive: pal.trim,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.15,
  });

  // Sculpted dorsal saddle breastplate + twin armored flank pauldrons + brow crest!
  const dorsalPlate = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    plateMat
  );
  dorsalPlate.scale.set(0.76, 0.55, 1.38);
  dorsalPlate.position.set(0, 0.24, 0.12);
  grp.add(dorsalPlate);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.42, 0.72),
      plateMat
    );
    pauldron.position.set(side * 0.38, 0.04, 0.28);
    pauldron.rotation.z = side * 0.22;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, 0.76), trimMat);
    rib.position.set(side * 0.39, 0.12, 0.28);
    grp.add(pauldron, rib);
  }

  // Front forehead armored brow-helm ridge
  const brow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 14, Math.PI), trimMat);
  brow.rotation.x = Math.PI * 0.22;
  brow.position.set(0, 0.26, 0.72);
  grp.add(brow);

  // Energy Shield Hex-Ring for Poseidon Gold & Leviathan Crystal!
  if (armorId === "poseidon_gold" || armorId === "leviathan_crystal") {
    const crest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      trimMat
    );
    crest.position.set(0, 0.62, 0.45);
    grp.add(crest);
  }

  rig.root.add(grp);
  rig.armorGroup = grp;
}

export function animateFishRig(
  rig: FishRig,
  dt: number,
  speedRatio: number,
  turnAmount = 0,
  forcePuff = 0
): void {
  const freq = 5.4 + speedRatio * 11.5;
  rig.swimPhase += dt * freq;

  const wagAmp = 0.28 + speedRatio * 0.36;
  const wave = Math.sin(rig.swimPhase);
  const waveLag = Math.sin(rig.swimPhase - 0.85);
  const breathe = Math.sin(rig.swimPhase * 0.38);

  rig.tailPivot.rotation.y = wave * wagAmp - turnAmount * 0.42;
  rig.dorsalFin.rotation.z = waveLag * 0.14 - turnAmount * 0.12;

  const pecWave = Math.sin(rig.swimPhase * 0.75);
  rig.leftPectoral.rotation.y = -0.68 + pecWave * 0.3 + breathe * 0.06;
  rig.rightPectoral.rotation.y = 0.68 - pecWave * 0.3 - breathe * 0.06;
  rig.leftPectoral.rotation.z = -0.18 + Math.cos(rig.swimPhase * 0.75) * 0.12;
  rig.rightPectoral.rotation.z = 0.18 - Math.cos(rig.swimPhase * 0.75) * 0.12;

  if (rig.whiskers) {
    for (let i = 0; i < rig.whiskers.length; i++) {
      rig.whiskers[i].rotation.y =
        Math.sin(rig.swimPhase * 0.65 + i * 0.9) * 0.12;
      rig.whiskers[i].rotation.z = Math.cos(rig.swimPhase * 0.55 + i) * 0.08;
    }
  }

  if (rig.anglerLantern) {
    rig.anglerLantern.rotation.x = Math.sin(rig.swimPhase * 0.65) * 0.12;
    rig.anglerLantern.rotation.z = Math.cos(rig.swimPhase * 0.5) * 0.09;
  }
  if (rig.anglerBulb) {
    const pulse = 1 + Math.sin(rig.swimPhase * 0.85) * 0.15;
    rig.anglerBulb.scale.set(0.88 * pulse, 1.22 * pulse, 0.88 * pulse);
  }
  if (rig.anglerJaw) {
    // Subtle menacing abyssal jaw breathing / chomp rhythm
    rig.anglerJaw.rotation.x = 0.05 + Math.sin(rig.swimPhase * 0.45) * 0.085;
  }

  // Graceful cascading wave for Lionfish crown/plumes & Leafy Seadragon kelp leaves!
  if (rig.flutterParts) {
    for (let i = 0; i < rig.flutterParts.length; i++) {
      const p = rig.flutterParts[i];
      p.rotation.y += Math.sin(rig.swimPhase * 0.6 + i * 0.65) * 0.008;
    }
  }

  // Dynamic Pufferfish / Fugu Inflation on Boost, Proximity Scare, or Preview Pulse!
  if (rig.pufferGroup && rig.pufferSpines) {
    const targetPuff = Math.max(forcePuff, speedRatio > 0.92 ? 1 : 0);
    rig.puffAmount = THREE.MathUtils.lerp(
      rig.puffAmount ?? 0,
      targetPuff,
      Math.min(1, dt * 7.5)
    );
    const puffScale = 1 + rig.puffAmount * 0.56;
    rig.pufferGroup.scale.set(
      puffScale,
      puffScale,
      1 + rig.puffAmount * 0.42
    );
    const spineScale = 1 + rig.puffAmount * 0.95;
    for (const sp of rig.pufferSpines) {
      sp.scale.set(1 + rig.puffAmount * 0.2, spineScale, 1 + rig.puffAmount * 0.2);
    }
  }

  if (rig.auraGroup) {
    rig.auraGroup.rotation.y += dt * 1.35;
    rig.auraGroup.rotation.z = Math.sin(rig.swimPhase * 0.35) * 0.22;
    if (rig.auraRainbowMats) {
      const hue = (rig.swimPhase * 0.05) % 1;
      rig.auraRainbowMats.forEach((m, idx) => {
        m.color.setHSL((hue + idx * 0.14) % 1, 0.92, 0.62);
      });
    }
  }

  if (rig.evolutionGroup) {
    rig.evolutionGroup.rotation.y -= dt * (1.1 + speedRatio * 1.4);
    rig.evolutionGroup.position.y = Math.sin(rig.swimPhase * 0.4) * 0.08;
  }

  // Live gentle gill-cover & mouth breathing synchronization + pelvic/ventral fin balance!
  if (rig.gillCovers) {
    const gillPulse = 1 + Math.sin(rig.swimPhase * 0.48) * 0.14;
    for (const g of rig.gillCovers) {
      g.scale.set(gillPulse, 1, gillPulse);
    }
  }
  if (rig.mouthMesh) {
    rig.mouthMesh.scale.y = 0.78 + Math.sin(rig.swimPhase * 0.48 - 0.6) * 0.26;
  }
  if (rig.ventralFin) {
    rig.ventralFin.rotation.z = Math.sin(rig.swimPhase - 0.9) * 0.16;
  }
  if (rig.pelvicFins) {
    for (let i = 0; i < rig.pelvicFins.length; i++) {
      rig.pelvicFins[i].rotation.x =
        0.68 + Math.sin(rig.swimPhase * 0.75 + i * 0.5) * 0.18;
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

    // Seamless spine-to-tail joint lock so tail NEVER separates on sharp turns or boosts!
    const tbz = rig.tailBaseZ ?? -1.16;
    const tailRear = THREE.MathUtils.clamp((0.8 - tbz) / 2.2, 0, 1);
    rig.tailPivot.position.x =
      Math.sin(rig.swimPhase - tbz * 2.15) *
        bendStrength *
        tailRear *
        tailRear -
      turnAmount * 0.19 * tailRear * tailRear;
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
    id: "puffer",
    name: "Малыш-фугу",
    title: "",
    subtitle: "",
    shape: "puffer",
    primary: "#e9b949",
    secondary: "#fff6d6",
    accent: "#7c4a1e",
    finColor: "#fde68a",
    emissive: "#4d3507",
    pattern: "puffer",
    swatch: ["#e9b949", "#fff6d6", "#7c4a1e"],
    startRegionId: "lagoon",
    startRegionName: "",
    startPos: [0, 10, 0],
    stats: { speed: 3, stamina: 4, sonar: 3, glow: 2 },
    storyTitle: "",
    storyText: "",
    conditionNote: "",
  },
];
