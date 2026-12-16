import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();
let sharedLoader: THREE.TextureLoader | null = null;

function loadPaintedTexture(
  url: string,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.Texture {
  const key = `img:${url}:${repeatX}:${repeatY}:${isColor}`;
  const existing = cache.get(key);
  if (existing) return existing;
  if (!sharedLoader) sharedLoader = new THREE.TextureLoader();
  const tex = sharedLoader.load(url);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function getFishScalesBumpTexture(): THREE.Texture {
  return loadPaintedTexture("/textures/fish-scales.jpg", 3, 2, false);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

export function getSandTextures(): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  return {
    map: loadPaintedTexture("/textures/seabed-sand.jpg", 14, 14, true),
    bumpMap: loadPaintedTexture("/textures/seabed-sand.jpg", 14, 14, false),
  };
}

export function getRockTextures(): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  return {
    map: loadPaintedTexture("/textures/reef-rock.jpg", 2, 2, true),
    bumpMap: loadPaintedTexture("/textures/reef-rock.jpg", 2, 2, false),
  };
}

export function getBrainCoralTextures(
  baseHex: string,
  ridgeHex: string
): { map: THREE.Texture; bumpMap: THREE.Texture } {
  const key = `brain-${baseHex}-${ridgeHex}`;
  if (cache.has(key + "-m") && cache.has(key + "-b")) {
    return {
      map: cache.get(key + "-m")!,
      bumpMap: cache.get(key + "-b")!,
    };
  }

  const size = 256;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  ctxM.fillStyle = baseHex;
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#303030";
  ctxB.fillRect(0, 0, size, size);

  // Wavy labyrinth ridges typical of brain coral
  ctxM.strokeStyle = ridgeHex;
  ctxM.lineWidth = 7;
  ctxM.lineCap = "round";

  ctxB.strokeStyle = "#e8e8e8";
  ctxB.lineWidth = 8;
  ctxB.lineCap = "round";

  for (let row = 0; row < 16; row++) {
    const baseY = (row + 0.5) * (size / 16);
    ctxM.beginPath();
    ctxB.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const y =
        baseY +
        Math.sin((x / size) * Math.PI * 6 + row * 1.4) * 7 +
        Math.cos((x / size) * Math.PI * 10 - row) * 3;
      if (x === 0) {
        ctxM.moveTo(x, y);
        ctxB.moveTo(x, y);
      } else {
        ctxM.lineTo(x, y);
        ctxB.lineTo(x, y);
      }
    }
    ctxM.stroke();
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  cache.set(key + "-m", map);
  cache.set(key + "-b", bumpMap);
  return { map, bumpMap };
}

export function getRuinsTexture(): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  return {
    map: loadPaintedTexture("/textures/atlantis-ruins.jpg", 2, 2, true),
    bumpMap: loadPaintedTexture("/textures/atlantis-ruins.jpg", 2, 2, false),
  };
}

export function getKelpTexture(): THREE.Texture {
  if (cache.has("kelp")) return cache.get("kelp")!;
  const [canvas, ctx] = makeCanvas(64, 256);

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#0b4f3a");
  grad.addColorStop(0.5, "#198754");
  grad.addColorStop(1, "#52d681");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  // Leaf veins
  ctx.strokeStyle = "rgba(180, 255, 200, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(32, 256);
  ctx.stroke();

  for (let y = 16; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(6, y - 12);
    ctx.moveTo(32, y);
    ctx.lineTo(58, y - 12);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("kelp", tex);
  return tex;
}

export function getMantaTexture(): THREE.Texture {
  if (cache.has("manta")) return cache.get("manta")!;
  const [canvas, ctx] = makeCanvas(256, 256);

  const grad = ctx.createRadialGradient(128, 128, 15, 128, 128, 135);
  grad.addColorStop(0, "#102845");
  grad.addColorStop(0.6, "#1b4965");
  grad.addColorStop(1, "#2c6e91");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Iconic pale shoulder chevron markings
  ctx.fillStyle = "rgba(215, 240, 255, 0.38)";
  ctx.beginPath();
  ctx.ellipse(85, 92, 34, 18, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(171, 92, 34, 18, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dorsal spots
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = "rgba(180, 230, 255, 0.22)";
    ctx.beginPath();
    ctx.arc(
      30 + Math.random() * 196,
      30 + Math.random() * 196,
      1.5 + Math.random() * 3.2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("manta", tex);
  return tex;
}

export function getWoodPlankTextures(): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  if (cache.has("wood-m") && cache.has("wood-b")) {
    return { map: cache.get("wood-m")!, bumpMap: cache.get("wood-b")! };
  }

  const size = 256;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  ctxM.fillStyle = "#4d3624";
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#909090";
  ctxB.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const tone = 62 + Math.floor(Math.random() * 24);
    ctxM.fillStyle = `rgb(${tone + 18}, ${tone}, ${Math.max(20, tone - 18)})`;
    ctxM.fillRect(0, y + 2, size, ph - 4);

    // Wood grain lines
    ctxM.strokeStyle = "rgba(32, 20, 12, 0.35)";
    ctxM.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      const gy = y + 6 + g * 6;
      ctxM.beginPath();
      ctxM.moveTo(0, gy);
      ctxM.bezierCurveTo(size * 0.3, gy + 3, size * 0.7, gy - 3, size, gy);
      ctxM.stroke();
    }

    // Plank seam
    ctxM.fillStyle = "#1f140c";
    ctxM.fillRect(0, y, size, 3);
    ctxB.fillStyle = "#222222";
    ctxB.fillRect(0, y, size, 4);
  }

  // Underwater moss & barnacles on sunken ship hull
  for (let i = 0; i < 45; i++) {
    ctxM.fillStyle = "rgba(38, 122, 98, 0.28)";
    ctxM.beginPath();
    ctxM.arc(
      Math.random() * size,
      Math.random() * size,
      5 + Math.random() * 14,
      0,
      Math.PI * 2
    );
    ctxM.fill();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  cache.set("wood-m", map);
  cache.set("wood-b", bumpMap);
  return { map, bumpMap };
}

export function getSeagrassTexture(): THREE.Texture {
  if (cache.has("seagrass")) return cache.get("seagrass")!;
  const [canvas, ctx] = makeCanvas(64, 128);
  ctx.clearRect(0, 0, 64, 128);

  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, "#0a5c44");
  grad.addColorStop(0.55, "#1db978");
  grad.addColorStop(1, "#80ffdb");
  ctx.fillStyle = grad;

  // Tapered organic sea blade
  ctx.beginPath();
  ctx.moveTo(16, 128);
  ctx.quadraticCurveTo(10, 64, 32, 2);
  ctx.quadraticCurveTo(54, 64, 48, 128);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("seagrass", tex);
  return tex;
}

export function getWhaleTexture(): THREE.Texture {
  if (cache.has("whale")) return cache.get("whale")!;
  const [canvas, ctx] = makeCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#173753");
  grad.addColorStop(0.62, "#24557a");
  grad.addColorStop(1, "#79b4d4");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Mottled ocean whale spots
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = "rgba(180, 225, 250, 0.16)";
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 88,
      3 + Math.random() * 7,
      2 + Math.random() * 4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Ventral throat pleats
  ctx.strokeStyle = "rgba(25, 65, 95, 0.35)";
  ctx.lineWidth = 2;
  for (let y = 92; y < 126; y += 6) {
    ctx.beginPath();
    ctx.moveTo(120, y);
    ctx.lineTo(252, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("whale", tex);
  return tex;
}
