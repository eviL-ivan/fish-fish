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

export function getBackdropTexture(url: string): THREE.Texture {
  const key = `backdrop:${url}`;
  const existing = cache.get(key);
  if (existing) return existing;
  if (!sharedLoader) sharedLoader = new THREE.TextureLoader();
  const tex = sharedLoader.load(url);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function getRopeNetTexture(): THREE.Texture {
  const key = "rope-net";
  const existing = cache.get(key);
  if (existing) return existing;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const step = 32;
  ctx.lineCap = "round";

  const drawDiamondLines = (color: string, width: number, offsetX = 0, offsetY = 0) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let d = -size; d <= size * 2; d += step) {
      ctx.beginPath();
      ctx.moveTo(d + offsetX, offsetY);
      ctx.lineTo(d + size + offsetX, size + offsetY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(d + offsetX, offsetY);
      ctx.lineTo(d - size + offsetX, size + offsetY);
      ctx.stroke();
    }
  };

  // Soft shadow strand + thick hemp/nylon rope + sunlit top highlight
  drawDiamondLines("rgba(18, 28, 36, 0.55)", 6, 1.5, 2);
  drawDiamondLines("#c8b282", 4.2, 0, 0);
  drawDiamondLines("rgba(255, 248, 224, 0.55)", 1.5, -0.8, -1);

  // Knotted intersections for authentic fishing-net look
  for (let y = 0; y <= size; y += step / 2) {
    const rowShift = ((Math.round(y / (step / 2)) % 2) * step) / 2;
    for (let x = rowShift; x <= size; x += step) {
      ctx.fillStyle = "#5c4a2e";
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e7d4a8";
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function getAquariumGravelTextures(
  palette: "atac" | "petshop" | "home"
): { map: THREE.Texture; bumpMap: THREE.Texture } {
  const keyM = `gravel-${palette}-m`;
  const keyB = `gravel-${palette}-b`;
  if (cache.has(keyM) && cache.has(keyB)) {
    return { map: cache.get(keyM)!, bumpMap: cache.get(keyB)! };
  }

  const size = 512;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  const palettes = {
    atac: {
      base: "#475569",
      stones: ["#94a3b8", "#cbd5e1", "#e2e8f0", "#64748b", "#d6d3d1", "#78716c"],
    },
    petshop: {
      base: "#1e3a5f",
      stones: ["#22d3ee", "#f472b6", "#fde047", "#c084fc", "#f8fafc", "#34d399", "#fb7185"],
    },
    home: {
      base: "#b48a4e",
      stones: ["#f5d08a", "#e9c46a", "#d4a373", "#faedcd", "#cdb4db", "#93c5fd", "#fca5a5"],
    },
  };
  const cfg = palettes[palette];

  ctxM.fillStyle = cfg.base;
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#2b2b2b";
  ctxB.fillRect(0, 0, size, size);

  // Deterministic PRNG so texture looks rich & crisp on every load
  let seed = palette === "atac" ? 101 : palette === "petshop" ? 202 : 303;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 660; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 6 + rand() * 12;
    const ry = 5 + rand() * 9;
    const rot = rand() * Math.PI;
    const col = cfg.stones[Math.floor(rand() * cfg.stones.length)];
    const isMarble = palette !== "atac" && i % 9 === 0;

    // Wrap across seamless tile edges
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + rx < 0 || px - rx > size || py + ry < 0 || py - ry > size) continue;

        ctxM.save();
        ctxM.translate(px, py);
        ctxM.rotate(rot);
        ctxM.fillStyle = "rgba(8, 12, 24, 0.34)";
        ctxM.beginPath();
        ctxM.ellipse(1.5, 2, rx + 1, ry + 1, 0, 0, Math.PI * 2);
        ctxM.fill();

        const grad = ctxM.createRadialGradient(-rx * 0.28, -ry * 0.28, 1, 0, 0, Math.max(rx, ry));
        grad.addColorStop(0, isMarble ? "#ffffff" : col);
        grad.addColorStop(0.55, col);
        grad.addColorStop(1, "rgba(15, 23, 42, 0.55)");
        ctxM.fillStyle = grad;
        ctxM.beginPath();
        ctxM.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxM.fill();

        if (isMarble) {
          ctxM.fillStyle = "rgba(255, 255, 255, 0.8)";
          ctxM.beginPath();
          ctxM.ellipse(-rx * 0.32, -ry * 0.32, rx * 0.28, ry * 0.18, -0.4, 0, Math.PI * 2);
          ctxM.fill();
        }
        ctxM.restore();

        ctxB.save();
        ctxB.translate(px, py);
        ctxB.rotate(rot);
        const bGrad = ctxB.createRadialGradient(-rx * 0.2, -ry * 0.2, 1, 0, 0, Math.max(rx, ry));
        bGrad.addColorStop(0, "#f5f5f5");
        bGrad.addColorStop(0.75, "#9c9c9c");
        bGrad.addColorStop(1, "#2a2a2a");
        ctxB.fillStyle = bGrad;
        ctxB.beginPath();
        ctxB.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxB.fill();
        ctxB.restore();
      }
    }
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 3);

  cache.set(keyM, map);
  cache.set(keyB, bumpMap);
  return { map, bumpMap };
}

export function getAtacSupermarketBackdropTexture(): THREE.Texture {
  const key = "atac-supermarket-backdrop";
  const existing = cache.get(key);
  if (existing) return existing;

  const w = 1024;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);

  // Bright warm supermarket interior wall-to-ceiling gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
  wallGrad.addColorStop(0, "#14532d");
  wallGrad.addColorStop(0.18, "#dcfce7");
  wallGrad.addColorStop(0.66, "#f0fdf4");
  wallGrad.addColorStop(0.68, "#cbd5e1");
  wallGrad.addColorStop(1, "#94a3b8");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  // Store ceiling & perspective glowing fluorescent light panels
  ctx.fillStyle = "#166534";
  ctx.fillRect(0, 0, w, 74);
  for (let i = 0; i < 6; i++) {
    const lx = 70 + i * 165;
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(lx - 10, 14, 118, 28);
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(lx, 18, 98, 18);
  }

  // Green & Yellow Valance Banner ("АТАК • СВЕЖИЙ УЛОВ")
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 74, w, 46);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 114, w, 8);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("АТАК  •  СВЕЖИЙ УЛОВ  •  АКЦИЯ  •  СУПЕРМАРКЕТ", w / 2, 95);

  // Glossy perspective tile supermarket floor
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 345, w, h - 345);
  ctx.clip();
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 345, w, h - 345);
  ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
  ctx.lineWidth = 2;
  for (let x = -400; x <= w + 400; x += 90) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + (x - w / 2) * 0.28, 345);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 355; y < h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Perspective Grocery Aisles Left, Center-Deep, and Right with stocked shelves
  const productColors = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#06b6d4",
    "#3b82f6",
    "#a855f7",
    "#ec4899",
  ];
  const drawAisleUnit = (ax: number, aw: number, topY: number, botY: number) => {
    ctx.fillStyle = "#334155";
    ctx.fillRect(ax, topY, aw, botY - topY);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(ax + 6, topY + 6, aw - 12, botY - topY - 12);

    const tiers = 5;
    const tierH = (botY - topY - 22) / tiers;
    for (let t = 0; t < tiers; t++) {
      const sy = topY + 14 + t * tierH;
      // Back shadow inside shelf
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(ax + 8, sy, aw - 16, tierH - 6);

      // Products along the shelf
      let px = ax + 14;
      let idx = t * 7;
      while (px < ax + aw - 28) {
        const pw = 14 + ((idx * 13) % 14);
        const ph = Math.min(tierH - 12, 16 + ((idx * 11) % 16));
        ctx.fillStyle = productColors[(idx + t) % productColors.length];
        ctx.fillRect(px, sy + tierH - 8 - ph, pw, ph);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(px + 2, sy + tierH - 6 - ph, pw - 4, 4);
        px += pw + 4;
        idx++;
      }

      // Shelf edge lip & bright yellow sale price tags
      ctx.fillStyle = "#475569";
      ctx.fillRect(ax + 6, sy + tierH - 8, aw - 12, 6);
      for (let tx = ax + 24; tx < ax + aw - 32; tx += 64) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(tx, sy + tierH - 8, 22, 9);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(tx + 2, sy + tierH - 6, 10, 4);
      }
    }
  };

  drawAisleUnit(24, 245, 136, 355);
  drawAisleUnit(295, 185, 152, 348);
  drawAisleUnit(545, 185, 152, 348);
  drawAisleUnit(755, 245, 136, 355);

  // Overhead Hanging Aisle Number / Department Signs
  for (const hx of [145, 385, 635, 875]) {
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 24, 120);
    ctx.lineTo(hx - 24, 138);
    ctx.moveTo(hx + 24, 120);
    ctx.lineTo(hx + 24, 138);
    ctx.stroke();

    ctx.fillStyle = "#16a34a";
    ctx.fillRect(hx - 44, 138, 88, 26);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2;
    ctx.strokeRect(hx - 44, 138, 88, 26);
  }

  // Soft depth haze behind center glass view
  const haze = ctx.createRadialGradient(w / 2, h * 0.52, 40, w / 2, h * 0.52, 420);
  haze.addColorStop(0, "rgba(236, 253, 245, 0.22)");
  haze.addColorStop(1, "rgba(20, 83, 45, 0.14)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 120, w, h - 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
