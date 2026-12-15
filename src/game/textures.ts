import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

export function getSandTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cache.has("sand-map") && cache.has("sand-bump")) {
    return {
      map: cache.get("sand-map")!,
      bumpMap: cache.get("sand-bump")!,
    };
  }

  const size = 512;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  // Warm sunlit ocean sand base
  ctxM.fillStyle = "#d9c29c";
  ctxM.fillRect(0, 0, size, size);

  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, size, size);

  // Sculpted underwater sand ripples (periodic so they tile seamlessly)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x += 2) {
      const nx = (x / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      const wave =
        Math.sin(ny * 10 + Math.sin(nx * 2) * 1.6) * 0.5 +
        Math.sin(ny * 20 - nx * 2) * 0.18;

      const shade = Math.floor(128 + wave * 65);
      ctxB.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctxB.fillRect(x, y, 2, 1);

      const r = Math.min(255, Math.max(0, Math.floor(216 + wave * 18)));
      const g = Math.min(255, Math.max(0, Math.floor(193 + wave * 17)));
      const b = Math.min(255, Math.max(0, Math.floor(153 + wave * 15)));
      ctxM.fillStyle = `rgb(${r},${g},${b})`;
      ctxM.fillRect(x, y, 2, 1);
    }
  }

  // Fine sand grains & tiny coral shell flecks
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.8 + 0.4;
    const bright = Math.random() > 0.5;
    ctxM.fillStyle = bright
      ? "rgba(255, 246, 224, 0.35)"
      : "rgba(145, 118, 86, 0.25)";
    ctxM.fillRect(x, y, r, r);

    ctxB.fillStyle = bright ? "rgba(210,210,210,0.35)" : "rgba(65,65,65,0.35)";
    ctxB.fillRect(x, y, r, r);
  }

  // Occasional colorful shell/pebble speckles
  const shellColors = ["#f4dcd6", "#c6d8d3", "#e8c4a2", "#9bb5b0"];
  for (let i = 0; i < 240; i++) {
    ctxM.fillStyle = shellColors[i % shellColors.length];
    ctxM.beginPath();
    ctxM.ellipse(
      Math.random() * size,
      Math.random() * size,
      1.5 + Math.random() * 2.5,
      1 + Math.random() * 1.5,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctxM.fill();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 14);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(14, 14);

  cache.set("sand-map", map);
  cache.set("sand-bump", bumpMap);
  return { map, bumpMap };
}

export function getRockTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cache.has("rock-map") && cache.has("rock-bump")) {
    return {
      map: cache.get("rock-map")!,
      bumpMap: cache.get("rock-bump")!,
    };
  }

  const size = 256;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  ctxM.fillStyle = "#3f5866";
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#7a7a7a";
  ctxB.fillRect(0, 0, size, size);

  // Layered underwater limestone strata + sea moss
  for (let i = 0; i < 42; i++) {
    const y = Math.random() * size;
    const h = 6 + Math.random() * 24;
    const colors = [
      "rgba(70, 96, 108, 0.5)",
      "rgba(42, 66, 78, 0.55)",
      "rgba(56, 110, 98, 0.35)",
      "rgba(96, 118, 122, 0.35)",
    ];
    ctxM.fillStyle = colors[i % colors.length];
    ctxM.fillRect(0, y, size, h);

    const bVal = 90 + Math.floor(Math.random() * 90);
    ctxB.fillStyle = `rgba(${bVal},${bVal},${bVal},0.45)`;
    ctxB.fillRect(0, y, size, h);
  }

  // Porous reef pits and barnacle dots
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 1 + Math.random() * 4.5;
    const isDark = Math.random() > 0.42;
    ctxM.fillStyle = isDark
      ? "rgba(22, 36, 46, 0.32)"
      : "rgba(118, 165, 148, 0.28)";
    ctxM.beginPath();
    ctxM.arc(x, y, rad, 0, Math.PI * 2);
    ctxM.fill();

    ctxB.fillStyle = isDark ? "rgba(30,30,30,0.45)" : "rgba(225,225,225,0.4)";
    ctxB.beginPath();
    ctxB.arc(x, y, rad, 0, Math.PI * 2);
    ctxB.fill();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  cache.set("rock-map", map);
  cache.set("rock-bump", bumpMap);
  return { map, bumpMap };
}

export function getBrainCoralTextures(
  baseHex: string,
  ridgeHex: string
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cache.has("ruins-m") && cache.has("ruins-b")) {
    return {
      map: cache.get("ruins-m")!,
      bumpMap: cache.get("ruins-b")!,
    };
  }

  const size = 256;
  const [cMap, ctxM] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);

  ctxM.fillStyle = "#799194";
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#b5b5b5";
  ctxB.fillRect(0, 0, size, size);

  // Carved stone blocks
  const rows = 8;
  const rowH = size / rows;
  ctxM.strokeStyle = "#3c5259";
  ctxM.lineWidth = 3;
  ctxB.strokeStyle = "#262626";
  ctxB.lineWidth = 4;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 32;
    for (let x = -32; x < size + 32; x += 64) {
      const tint = 112 + Math.floor(Math.random() * 28);
      ctxM.fillStyle = `rgb(${tint}, ${tint + 18}, ${tint + 20})`;
      ctxM.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
      ctxM.strokeRect(x + offset, y, 64, rowH);
      ctxB.strokeRect(x + offset, y, 64, rowH);
    }
  }

  // Turquoise sea moss patches & glowing ancient runes hint
  for (let i = 0; i < 60; i++) {
    ctxM.fillStyle = "rgba(45, 155, 132, 0.25)";
    ctxM.beginPath();
    ctxM.arc(
      Math.random() * size,
      Math.random() * size,
      6 + Math.random() * 14,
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

  cache.set("ruins-m", map);
  cache.set("ruins-b", bumpMap);
  return { map, bumpMap };
}

export function getKelpTexture(): THREE.CanvasTexture {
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

export function getMantaTexture(): THREE.CanvasTexture {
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
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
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

export function getSeagrassTexture(): THREE.CanvasTexture {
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

export function getWhaleTexture(): THREE.CanvasTexture {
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
