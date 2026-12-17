import * as THREE from "three";
import {
  getBrainCoralTextures,
  getKelpTexture,
  getMantaTexture,
  getRockTextures,
  getRuinsTexture,
  getSandTextures,
} from "./textures";

export const WORLD_RADIUS = 1800;
export const WATER_SURFACE_Y = 48;

export function getTerrainHeight(x: number, z: number): number {
  const dist = Math.sqrt(x * x + z * z);

  // Far outer ocean basin rim rising gently near distant horizon islands (1800m radius = 3.6km world!)
  const rimLift = Math.max(0, (dist - 1660) * 0.36);

  // Natural rolling sandy reefs & oceanic ridges
  const baseHills =
    Math.sin(x * 0.012) * Math.cos(z * 0.011) * 10.5 +
    Math.sin(x * 0.036 + z * 0.029) * 3.8 +
    Math.cos(x * 0.008 - z * 0.016) * 6.5 -
    12.0;

  // Northern Abyssal Trench centered at (-40, -395) plunging >130m
  const t1dx = (x + 40) / 155;
  const t1dz = (z + 395) / 68;
  const trench1 = -85 * Math.exp(-(t1dx * t1dx + t1dz * t1dz) * 1.35);

  // Secondary Western Canyon Rift
  const t2dx = (x + 360) / 64;
  const t2dz = (z - 35) / 105;
  const trench2 = -62 * Math.exp(-(t2dx * t2dx + t2dz * t2dz) * 1.5);

  // COLOSSAL MARIANA ABYSSAL RIFT (1000m+ deep oceanic abyss in outer NW/SW!)
  const m1dx = (x + 820) / 310;
  const m1dz = (z + 820) / 290;
  const mariana1 = -885 * Math.exp(-(m1dx * m1dx + m1dz * m1dz) * 1.15);

  // Eastern Hadal Trench (650m+ depth!)
  const m2dx = (x - 980) / 250;
  const m2dz = (z + 120) / 310;
  const mariana2 = -620 * Math.exp(-(m2dx * m2dx + m2dz * m2dz) * 1.2);

  // Outer deep continental shelf drop-off beyond 640m (gentle realistic ocean slope)
  const shelfDrop = Math.max(0, (dist - 640) * 0.11);

  // Scenic shallow plateaus around Central Lagoon, Fish Village, Forests, Mines & Outer Settlements
  const lagoonFlat = Math.exp(-(dist * dist) / (125 * 125));
  const portFlat = Math.exp(-((x + 760) ** 2 + (z - 180) ** 2) / (165 * 165));
  const frostFlat = Math.exp(-((x - 740) ** 2 + (z + 680) ** 2) / (165 * 165));
  const kingdomFlat = Math.exp(-((x - 680) ** 2 + (z - 620) ** 2) / (175 * 175));
  const emeraldFlat = Math.exp(-((x + 440) ** 2 + (z - 440) ** 2) / (145 * 145));
  const goldMineFlat = Math.exp(-((x - 460) ** 2 + (z - 320) ** 2) / (145 * 145));
  const resortFlat = Math.exp(-((x + 180) ** 2 + (z - 620) ** 2) / (145 * 145));
  const bambooFlat = Math.exp(-((x + 240) ** 2 + (z - 280) ** 2) / (125 * 125));
  const flatMix = Math.min(
    1,
    portFlat + frostFlat + kingdomFlat + emeraldFlat + goldMineFlat + resortFlat + bambooFlat
  );
  const settlementLift = flatMix * 36;

  const h =
    baseHills * (1 - lagoonFlat * 0.45) +
    trench1 +
    trench2 +
    mariana1 +
    mariana2 -
    shelfDrop * (1 - flatMix) +
    settlementLift +
    rimLift;

  return Math.max(-960, Math.min(WATER_SURFACE_Y + 14, h));
}

export interface ArchInfo {
  position: THREE.Vector3;
  rotationY: number;
  radius: number;
}

export interface WorldCollider {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

interface KelpStalk {
  mesh: THREE.Mesh;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  speed: number;
}

interface MantaEntity {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  orbitCenter: THREE.Vector3;
  orbitRadius: number;
  orbitSpeed: number;
  angle: number;
  baseY: number;
  phase: number;
}

interface JellyfishEntity {
  group: THREE.Group;
  bell: THREE.Mesh;
  tentacles: THREE.Mesh[];
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  material: THREE.MeshStandardMaterial;
}

interface RisingBubble {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  speed: number;
  wobblePhase: number;
  maxY: number;
}

interface CloudEntity {
  group: THREE.Group;
  speed: number;
  baseX: number;
  baseZ: number;
}

export interface UnderwaterWorld {
  arches: ArchInfo[];
  colliders: WorldCollider[];
  bioluminescentMaterials: THREE.MeshStandardMaterial[];
  sunBeamMaterials: THREE.MeshBasicMaterial[];
  causticsUniforms: {
    uTime: { value: number };
    uIntensity: { value: number };
    uColor: { value: THREE.Color };
  };
  surfaceUniforms: {
    uTime: { value: number };
    uNightMix: { value: number };
  };
  skyUniforms: {
    uNightMix: { value: number };
    uTime: { value: number };
  };
  update: (time: number, dt: number, nightMix: number, playerPos?: THREE.Vector3) => void;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildUnderwaterWorld(scene: THREE.Scene): UnderwaterWorld {
  const rand = mulberry32(421337);
  const colliders: WorldCollider[] = [];
  const bioluminescentMaterials: THREE.MeshStandardMaterial[] = [];
  const sunBeamMaterials: THREE.MeshBasicMaterial[] = [];
  const kelpStalks: KelpStalk[] = [];
  const mantas: MantaEntity[] = [];
  const jellies: JellyfishEntity[] = [];
  const bubbles: RisingBubble[] = [];
  const clouds: CloudEntity[] = [];

  // 0. SKY DOME + SUN/MOON + STARS + FLUFFY 3D CLOUDS ABOVE WATER!
  const skyUniforms = {
    uNightMix: { value: 0 },
    uTime: { value: 0 },
  };
  const skyGeo = new THREE.SphereGeometry(2650, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uNightMix;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float up = clamp(d.y, 0.0, 1.0);

        // Day tropical sky gradient
        vec3 dayHorizon = vec3(0.62, 0.92, 0.98);
        vec3 dayZenith = vec3(0.12, 0.56, 0.92);
        vec3 dayCol = mix(dayHorizon, dayZenith, pow(up, 0.55));

        // Glowing golden Sun
        vec3 sunDir = normalize(vec3(0.35, 0.72, 0.25));
        float sunDot = max(0.0, dot(d, sunDir));
        dayCol += vec3(1.0, 0.96, 0.78) * pow(sunDot, 48.0) * 1.4;
        dayCol += vec3(1.0, 0.9, 0.65) * pow(sunDot, 8.0) * 0.35;

        // Night starry sky gradient + Moon
        vec3 nightHorizon = vec3(0.04, 0.12, 0.28);
        vec3 nightZenith = vec3(0.01, 0.03, 0.12);
        vec3 nightCol = mix(nightHorizon, nightZenith, pow(up, 0.6));

        vec3 moonDir = normalize(vec3(-0.3, 0.68, -0.32));
        float moonDot = max(0.0, dot(d, moonDir));
        nightCol += vec3(0.85, 0.94, 1.0) * smoothstep(0.996, 0.9985, moonDot) * 1.3;
        nightCol += vec3(0.35, 0.58, 0.92) * pow(moonDot, 12.0) * 0.35;

        // Twinkling stars at night
        if (up > 0.05) {
          vec2 starUv = floor(d.xz / (d.y + 0.25) * 160.0);
          float s = hash(starUv);
          if (s > 0.993) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 3.0 + s * 100.0);
            nightCol += vec3(0.85, 0.95, 1.0) * twinkle * up;
          }
        }

        // Below horizon underwater abyss blend
        vec3 abyssCol = mix(vec3(0.04, 0.38, 0.55), vec3(0.01, 0.05, 0.14), uNightMix);
        vec3 skyFinal = mix(dayCol, nightCol, uNightMix);
        vec3 finalCol = mix(abyssCol, skyFinal, smoothstep(-0.08, 0.06, d.y));
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Fluffy 3D Clouds drifting across the sky (visible from underwater & when breaching!)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.45,
    roughness: 0.95,
    transparent: true,
    opacity: 0.9,
    fog: false,
  });
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 30; i++) {
    const grp = new THREE.Group();
    const puffs = 4 + Math.floor(rand() * 4);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 8 + rand() * 14;
      const sy = 4 + rand() * 5.5;
      const sz = 7 + rand() * 11;
      puff.scale.set(sx, sy, sz);
      puff.position.set(
        (p - puffs / 2) * 9 + (rand() - 0.5) * 6,
        (rand() - 0.5) * 3,
        (rand() - 0.5) * 8
      );
      grp.add(puff);
    }
    const cx = (rand() - 0.5) * 680;
    const cz = (rand() - 0.5) * 680;
    const cy = WATER_SURFACE_Y + 58 + rand() * 52;
    grp.position.set(cx, cy, cz);
    scene.add(grp);
    clouds.push({
      group: grp,
      speed: 2.2 + rand() * 3.5,
      baseX: cx,
      baseZ: cz,
    });
  }

  // 1. MASSIVE 10x Sculpted Sandy Seabed with deep trenches
  const sandTex = getSandTextures();
  sandTex.map.repeat.set(160, 160);
  sandTex.bumpMap.repeat.set(160, 160);

  const seabedGeo = new THREE.PlaneGeometry(3900, 3900, 190, 190);
  seabedGeo.rotateX(-Math.PI / 2);
  const posAttr = seabedGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const shallowCol = new THREE.Color("#f0dfc0");
  const midCol = new THREE.Color("#88b0b8");
  const abyssCol = new THREE.Color("#1f2d47");
  const islandCol = new THREE.Color("#4f7942");
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    // Vertex color shading by depth: sunlit sand -> blue-grey slopes -> dark basalt abyss!
    if (y > WATER_SURFACE_Y - 1) {
      tmpCol.copy(islandCol);
    } else if (y > -18) {
      const t = THREE.MathUtils.clamp((-y) / 24, 0, 1);
      tmpCol.copy(shallowCol).lerp(midCol, t * 0.45);
    } else {
      const t = THREE.MathUtils.clamp((-18 - y) / 48, 0, 1);
      tmpCol.copy(midCol).lerp(abyssCol, t);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  seabedGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  seabedGeo.computeVertexNormals();

  const seabedMat = new THREE.MeshStandardMaterial({
    map: sandTex.map,
    bumpMap: sandTex.bumpMap,
    bumpScale: 0.5,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
  });
  const seabed = new THREE.Mesh(seabedGeo, seabedMat);
  seabed.receiveShadow = true;
  scene.add(seabed);

  // 2. Animated Underwater Caustics Projection Mesh (fades naturally in deep dark trenches!)
  const causticsUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.5 },
    uColor: { value: new THREE.Color("#7df9ff") },
  };
  const causticsGeo = seabedGeo.clone();
  const cPos = causticsGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    cPos.setY(i, cPos.getY(i) + 0.14);
  }
  const causticsMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: causticsUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec3 vWorldPos;

      float causticPattern(vec2 uv, float t) {
        vec2 p = uv * 0.2;
        float v1 = sin(p.x * 3.2 + t * 1.15 + sin(p.y * 2.7 - t * 0.8));
        float v2 = sin(p.y * 3.5 - t * 0.95 + cos(p.x * 2.9 + t * 0.7));
        float v3 = sin((p.x + p.y) * 2.4 + t * 0.65);
        float c = abs(v1 + v2 + v3 * 0.6);
        return pow(max(0.0, 1.0 - c * 0.55), 3.4);
      }

      void main() {
        // Fade caustics cleanly as you go down into the deep dark abyssal trenches or above water
        float depthFade = smoothstep(-32.0, -4.0, vWorldPos.y) * (1.0 - smoothstep(45.0, 48.0, vWorldPos.y));
        float distFade = 1.0 - smoothstep(280.0, 560.0, length(vWorldPos.xz));
        if (depthFade <= 0.01) discard;

        float c1 = causticPattern(vWorldPos.xz, uTime);
        float c2 = causticPattern(vWorldPos.xz * 1.45 + vec2(17.3, -9.1), -uTime * 0.82);
        float pattern = clamp(c1 * 0.7 + c2 * 0.55, 0.0, 1.0);
        float alpha = pattern * uIntensity * depthFade * distFade;
        gl_FragColor = vec4(uColor * (0.75 + pattern * 0.65), alpha);
      }
    `,
  });
  scene.add(new THREE.Mesh(causticsGeo, causticsMat));

  // 3. Translucent Animated Ocean Water Surface (see sky, clouds & boats through it!)
  const surfaceUniforms = {
    uTime: { value: 0 },
    uNightMix: { value: 0 },
  };
  const surfaceGeo = new THREE.PlaneGeometry(4100, 4100, 110, 110);
  surfaceGeo.rotateX(-Math.PI / 2);
  const surfaceMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    uniforms: surfaceUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.09 + uTime * 1.4) * 0.55
                + cos(p.z * 0.11 - uTime * 1.15) * 0.5
                + sin((p.x + p.z) * 0.055 + uTime * 0.85) * 0.38;
        p.y += w;
        vWave = w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNightMix;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        // Multi-directional organic Gerstner-style wave shimmer (no harsh 1D zigzags!)
        vec2 uv1 = vWorldPos.xz * 0.065;
        vec2 uv2 = vWorldPos.xz * 0.115;
        float w1 = sin(uv1.x * 2.1 + uTime * 1.1 + cos(uv1.y * 1.9 - uTime * 0.8));
        float w2 = cos(uv2.y * 2.4 - uTime * 1.35 + sin(uv2.x * 2.2 + uTime * 0.9));
        float w3 = sin((uv1.x - uv1.y) * 2.8 + uTime * 0.75);
        float caustic = smoothstep(0.35, 1.0, 0.5 + 0.22 * (w1 + w2 + w3));
        float sparkle = pow(caustic, 3.6) * 0.55;

        // Soft Fresnel / Snell's Window effect: clearer sky overhead, silky turquoise shimmer toward horizon
        float viewDist = length(vWorldPos.xz - cameraPosition.xz);
        float horizonMix = smoothstep(35.0, 260.0, viewDist);

        vec3 zenithDay = vec3(0.24, 0.76, 0.92);
        vec3 horizonDay = vec3(0.06, 0.44, 0.66);
        vec3 dayCol = mix(zenithDay, horizonDay, horizonMix) + vec3(0.14, 0.24, 0.28) * (vWave * 0.25);
        dayCol += vec3(0.92, 0.99, 1.0) * sparkle;

        vec3 zenithNight = vec3(0.05, 0.18, 0.40);
        vec3 horizonNight = vec3(0.01, 0.07, 0.18);
        vec3 nightCol = mix(zenithNight, horizonNight, horizonMix);
        nightCol += vec3(0.55, 0.82, 1.0) * sparkle * 0.48;

        vec3 col = mix(dayCol, nightCol, uNightMix);
        float baseAlpha = mix(0.24, 0.52, horizonMix);
        float alpha = mix(baseAlpha, baseAlpha * 0.82, uNightMix) + sparkle * 0.22;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const waterSurface = new THREE.Mesh(surfaceGeo, surfaceMat);
  waterSurface.position.y = WATER_SURFACE_Y;
  scene.add(waterSurface);

  // 4. Volumetric Sunbeams (God Rays across the huge sunlit shallows)
  const rayGeo = new THREE.CylinderGeometry(2.6, 11.5, 56, 12, 1, true);
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + rand() * 0.4;
    const radius = 12 + rand() * 210;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xa6f7ff,
      transparent: true,
      opacity: 0.055 + rand() * 0.035,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    sunBeamMaterials.push(mat);

    const beam = new THREE.Mesh(rayGeo, mat);
    beam.position.set(
      Math.cos(angle) * radius,
      WATER_SURFACE_Y - 26,
      Math.sin(angle) * radius
    );
    beam.rotation.set(0.16 + rand() * 0.08, 0, -0.14 + rand() * 0.08);
    scene.add(beam);
  }

  // 5. Ancient Sunken Stone Arches (8 landmarks across the 10x map!)
  const ruinsTex = getRuinsTexture();
  const ruinsMat = new THREE.MeshStandardMaterial({
    map: ruinsTex.map,
    bumpMap: ruinsTex.bumpMap,
    bumpScale: 0.45,
    roughness: 0.82,
    metalness: 0.05,
  });

  const arches: ArchInfo[] = [
    { position: new THREE.Vector3(0, 0, -34), rotationY: 0.1, radius: 8.5 },
    { position: new THREE.Vector3(56, 0, 14), rotationY: -0.9, radius: 8.5 },
    { position: new THREE.Vector3(-54, 0, 18), rotationY: 0.85, radius: 8.5 },
    { position: new THREE.Vector3(6, 0, 62), rotationY: 0.25, radius: 9.0 },
    { position: new THREE.Vector3(240, 0, -105), rotationY: 0.6, radius: 10.5 },
    { position: new THREE.Vector3(-245, 0, -100), rotationY: -0.5, radius: 10.5 },
    { position: new THREE.Vector3(215, 0, 195), rotationY: 1.1, radius: 10.0 },
    { position: new THREE.Vector3(-225, 0, 175), rotationY: -1.0, radius: 10.0 },
  ];

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00f5d4,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  bioluminescentMaterials.push(runeMat);
  const crystalGeo = new THREE.OctahedronGeometry(0.85, 0);

  for (const arch of arches) {
    const groundY = getTerrainHeight(arch.position.x, arch.position.z);
    arch.position.y = groundY + arch.radius * 0.55;

    const archGroup = new THREE.Group();
    archGroup.position.set(arch.position.x, groundY - 0.8, arch.position.z);
    archGroup.rotation.y = arch.rotationY;

    const torusGeo = new THREE.TorusGeometry(
      arch.radius,
      1.7,
      10,
      24,
      Math.PI
    );
    const torus = new THREE.Mesh(torusGeo, ruinsMat);
    torus.position.y = 2.0;
    archGroup.add(torus);

    const pillarGeo = new THREE.CylinderGeometry(1.85, 2.3, 5.2, 10);
    const cosA = Math.cos(arch.rotationY);
    const sinA = Math.sin(arch.rotationY);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, ruinsMat);
      pillar.position.set(side * arch.radius, 1.8, 0);
      archGroup.add(pillar);

      // Register solid stone pillar colliders so fish swim THROUGH the arch, not through its stone legs!
      const lx = side * arch.radius;
      const wx = arch.position.x + lx * cosA;
      const wz = arch.position.z - lx * sinA;
      colliders.push({
        x: wx,
        y: groundY + 1.8,
        z: wz,
        rx: 2.35,
        ry: 3.4,
        rz: 2.35,
      });

      const crystal = new THREE.Mesh(crystalGeo, runeMat);
      crystal.position.set(side * (arch.radius - 0.1), 5.0, 1.5);
      archGroup.add(crystal);
    }

    scene.add(archGroup);
  }

  // 6. Textured Reef Rocks, Canyon Walls & Abyssal Basalt Spires (170 formations!)
  const rockTex = getRockTextures();
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.58,
    roughness: 0.86,
    metalness: 0.06,
  });

  const rockBaseGeo = new THREE.DodecahedronGeometry(1, 2);
  const rPos = rockBaseGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const n = 1 + 0.16 * Math.sin(vx * 4.1 + vy * 3.3) * Math.cos(vz * 4.5);
    rPos.setXYZ(i, vx * n, vy * n, vz * n);
  }
  rockBaseGeo.computeVertexNormals();

  for (let i = 0; i < 195; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 20 + Math.sqrt(rand()) * 485;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = getTerrainHeight(x, z);

    // Keep Expanded Fish Village & Grand Fairground (40, 122), Home Site (-18, 88) & Dungeon Portal (98, 178) clear of random boulders!
    if (Math.hypot(x - 40, z - 122) < 82) continue;
    if (Math.hypot(x + 18, z - 88) < 22) continue;
    if (Math.hypot(x - 98, z - 178) < 24) continue;

    const rock = new THREE.Mesh(rockBaseGeo, rockMat);
    const isDeep = y < -26;
    const sx = (isDeep ? 5.5 : 2.8) + rand() * 8.5;
    const sy = (isDeep ? 9.0 : 2.2) + rand() * 10.5;
    const sz = (isDeep ? 5.5 : 2.8) + rand() * 8.5;
    rock.scale.set(sx, sy, sz);
    const ryPos = y + sy * 0.25;
    rock.position.set(x, ryPos, z);
    rock.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    scene.add(rock);

    // Register solid 3D rock ellipsoid collider — fish cannot swim through rocks!
    colliders.push({
      x,
      y: ryPos,
      z,
      rx: sx * 0.92,
      ry: sy * 0.92,
      rz: sz * 0.92,
    });
  }

  // Deep Abyssal Trench Cave Overhangs & Glowing Giant Crystal Spires!
  const abyssCrystalColors = [0xa855f7, 0x00f5d4, 0x38bdf8, 0xff2a85];
  const abyssCrystalMats = abyssCrystalColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      metalness: 0.35,
    });
    bioluminescentMaterials.push(m);
    return m;
  });

  // Natural Stone Cave Bridges spanning across the elongated Northern Trench!
  const trenchBridgeCoords: [number, number, number][] = [
    [-110, -398, 0.2],
    [-40, -392, -0.15],
    [35, -396, 0.22],
    [-360, 18, 1.35],
    [-355, 65, 1.65],
  ];
  trenchBridgeCoords.forEach(([bx, bz, rotY], idx) => {
    const floorY = getTerrainHeight(bx, bz);
    const caveArch = new THREE.Mesh(
      new THREE.TorusGeometry(24, 4.8, 10, 20, Math.PI),
      rockMat
    );
    caveArch.position.set(bx, floorY + 2, bz);
    caveArch.rotation.y = rotY;
    scene.add(caveArch);

    // Glowing cave crystals hanging along the trench walls & floor
    for (let c = 0; c < 6; c++) {
      const mat = abyssCrystalMats[(idx + c) % abyssCrystalMats.length];
      const rad = 1.1 + rand() * 1.4;
      const h = 5.5 + rand() * 7.5;
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(rad, h, 6),
        mat
      );
      const ox = (rand() - 0.5) * 32;
      const oz = (rand() - 0.5) * 26;
      const cy = getTerrainHeight(bx + ox, bz + oz);
      spire.position.set(bx + ox, cy + 2.5, bz + oz);
      spire.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI, (rand() - 0.5) * 0.5);
      scene.add(spire);
      colliders.push({
        x: bx + ox,
        y: cy + 2.5,
        z: bz + oz,
        rx: rad * 0.9,
        ry: h * 0.48,
        rz: rad * 0.9,
      });
    }

    // Soft bioluminescent cavern glow (no extra PointLight to keep WebGL fragment shader lean!)
  });

  // 7. Abundant Multi-Textured Corals across the 10x Reef
  const brainPalettes: [string, string, string][] = [
    ["#d9467a", "#ff9ec4", "#6b1038"],
    ["#cc7a19", "#ffd166", "#5e3604"],
    ["#1d9a8c", "#7ef9ff", "#094d46"],
    ["#8338ec", "#d8b4fe", "#3c096c"],
  ];
  const brainGeo = new THREE.SphereGeometry(
    1,
    16,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.62
  );
  const brainMats = brainPalettes.map(([baseHex, ridgeHex, emisHex]) => {
    const tex = getBrainCoralTextures(baseHex, ridgeHex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 0.35,
      roughness: 0.62,
      emissive: new THREE.Color(emisHex),
      emissiveIntensity: 0.25,
    });
    bioluminescentMaterials.push(mat);
    return mat;
  });

  for (let i = 0; i < 110; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 12 + Math.sqrt(rand()) * 270;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = getTerrainHeight(x, z);
    if (y > WATER_SURFACE_Y - 4) continue;

    const brain = new THREE.Mesh(brainGeo, brainMats[i % brainMats.length]);
    const s = 1.4 + rand() * 3.0;
    brain.scale.set(s, s * (0.7 + rand() * 0.45), s);
    brain.position.set(x, y - 0.1, z);
    brain.rotation.y = rand() * Math.PI * 2;
    scene.add(brain);
  }

  // Staghorn Coral Clusters
  const stagColors = [
    { c: "#ff5d73", e: "#7a1426" },
    { c: "#ff9f1c", e: "#6e3d04" },
    { c: "#a855f7", e: "#4c1d95" },
    { c: "#2ec4b6", e: "#0c5952" },
    { c: "#ff70a6", e: "#6e183b" },
  ];
  const branchGeo = new THREE.CylinderGeometry(0.14, 0.3, 2.8, 6);
  branchGeo.translate(0, 1.4, 0);

  const stagMats = stagColors.map((p) => {
    const m = new THREE.MeshStandardMaterial({
      color: p.c,
      emissive: p.e,
      emissiveIntensity: 0.28,
      roughness: 0.55,
    });
    bioluminescentMaterials.push(m);
    return m;
  });

  for (let i = 0; i < 145; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 12 + Math.sqrt(rand()) * 275;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = getTerrainHeight(x, z);
    if (y > WATER_SURFACE_Y - 4) continue;

    const cluster = new THREE.Group();
    cluster.position.set(x, y - 0.2, z);
    const mat = stagMats[i % stagMats.length];
    const branches = 3 + Math.floor(rand() * 4);
    for (let b = 0; b < branches; b++) {
      const m = new THREE.Mesh(branchGeo, mat);
      const scale = 0.8 + rand() * 1.4;
      m.scale.set(scale, scale * (0.9 + rand() * 0.5), scale);
      m.rotation.set(
        (rand() - 0.5) * 0.9,
        (b / branches) * Math.PI * 2 + rand() * 0.5,
        (rand() - 0.5) * 0.9
      );
      cluster.add(m);
    }
    scene.add(cluster);
  }

  // Tube Sponges
  const tubeGeo = new THREE.CylinderGeometry(0.38, 0.28, 3.2, 9, 1, true);
  tubeGeo.translate(0, 1.6, 0);
  const tubeColors = ["#ffbe0b", "#fb5607", "#ff006e", "#3a86ff", "#06d6a0"];
  const tubeMats = tubeColors.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.24,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    bioluminescentMaterials.push(m);
    return m;
  });

  for (let i = 0; i < 85; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 14 + Math.sqrt(rand()) * 265;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = getTerrainHeight(x, z);
    if (y > WATER_SURFACE_Y - 4) continue;

    const grp = new THREE.Group();
    grp.position.set(x, y - 0.15, z);
    const mat = tubeMats[i % tubeMats.length];
    for (let t = 0; t < 3; t++) {
      const tube = new THREE.Mesh(tubeGeo, mat);
      const h = 0.75 + rand() * 1.25;
      tube.scale.set(0.8 + rand() * 0.6, h, 0.8 + rand() * 0.6);
      tube.position.set((rand() - 0.5) * 0.8, 0, (rand() - 0.5) * 0.8);
      tube.rotation.set((rand() - 0.5) * 0.32, 0, (rand() - 0.5) * 0.32);
      grp.add(tube);
    }
    scene.add(grp);
  }

  // 8. Towering Swaying Kelp Forests across the 10x Ocean!
  const kelpTex = getKelpTexture();
  const kelpMat = new THREE.MeshStandardMaterial({
    map: kelpTex,
    roughness: 0.65,
    side: THREE.DoubleSide,
    emissive: new THREE.Color("#073b2c"),
    emissiveIntensity: 0.2,
  });
  bioluminescentMaterials.push(kelpMat);

  const kelpGeo = new THREE.PlaneGeometry(1.35, 18, 2, 10);
  kelpGeo.translate(0, 9, 0);
  const kPos = kelpGeo.attributes.position;
  for (let i = 0; i < kPos.count; i++) {
    const ky = kPos.getY(i);
    const kx = kPos.getX(i);
    const twist = ky * 0.2;
    kPos.setX(i, kx * Math.cos(twist) + Math.sin(ky * 0.45) * 0.55);
    kPos.setZ(i, kx * Math.sin(twist));
  }
  kelpGeo.computeVertexNormals();

  const groveCenters = [
    new THREE.Vector2(-128, 35),
    new THREE.Vector2(-65, 72),
    new THREE.Vector2(-285, 225),
    new THREE.Vector2(-335, 265),
    new THREE.Vector2(-240, 285),
    new THREE.Vector2(185, -62),
    new THREE.Vector2(325, -185),
    new THREE.Vector2(-365, -155),
    new THREE.Vector2(255, 265),
    new THREE.Vector2(-165, 215),
  ];

  for (const center of groveCenters) {
    for (let k = 0; k < 28; k++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 34;
      const x = center.x + Math.cos(a) * r;
      const z = center.y + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      if (y > WATER_SURFACE_Y - 12) continue;

      const stalk = new THREE.Mesh(kelpGeo, kelpMat);
      const hScale = 0.7 + rand() * 1.45;
      stalk.scale.set(0.85 + rand() * 0.65, hScale, 1);
      stalk.position.set(x, y - 0.3, z);
      stalk.rotation.y = rand() * Math.PI * 2;
      scene.add(stalk);

      kelpStalks.push({
        mesh: stalk,
        baseRotX: (rand() - 0.5) * 0.1,
        baseRotZ: (rand() - 0.5) * 0.1,
        phase: rand() * Math.PI * 2,
        speed: 0.85 + rand() * 0.6,
      });
    }
  }

  // 9. Six Majestic Gliding Manta Rays across the ocean
  const mantaTex = getMantaTexture();
  const mantaMat = new THREE.MeshStandardMaterial({
    map: mantaTex,
    roughness: 0.32,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.4);
  wingShape.quadraticCurveTo(2.4, 0.7, 4.4, -0.35);
  wingShape.quadraticCurveTo(2.2, -1.0, 0, -1.7);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);
  const mantaTailGeo = new THREE.ConeGeometry(0.14, 4.2, 6);
  mantaTailGeo.rotateX(-Math.PI / 2);

  const mantaOrbits = [
    { c: new THREE.Vector3(0, 0, 0), r: 44, y: 24 },
    { c: new THREE.Vector3(0, 0, 0), r: 85, y: 31 },
    { c: new THREE.Vector3(145, 0, -45), r: 58, y: 27 },
    { c: new THREE.Vector3(-145, 0, -50), r: 62, y: 29 },
    { c: new THREE.Vector3(110, 0, 130), r: 55, y: 25 },
    { c: new THREE.Vector3(-120, 0, 120), r: 60, y: 28 },
  ];

  mantaOrbits.forEach((mo, i) => {
    const group = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, mantaMat);
    const rightWing = new THREE.Mesh(wingGeo, mantaMat);
    rightWing.scale.x = -1;
    const tail = new THREE.Mesh(mantaTailGeo, mantaMat);
    tail.position.set(0, 0, -3.5);
    group.add(leftWing, rightWing, tail);
    group.scale.setScalar(1.3 + (i % 3) * 0.35);
    scene.add(group);

    mantas.push({
      group,
      leftWing,
      rightWing,
      orbitCenter: mo.c,
      orbitRadius: mo.r,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.09 + (i % 3) * 0.025),
      angle: i * 1.1,
      baseY: mo.y,
      phase: i * 2.1,
    });
  });

  // 10. 30 Translucent Bioluminescent Jellyfish (including Giant Trench Jellies!)
  const bellGeo = new THREE.SphereGeometry(
    1.15,
    16,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.58
  );
  const tentacleGeo = new THREE.CylinderGeometry(0.035, 0.015, 3.6, 5);
  tentacleGeo.translate(0, -1.8, 0);
  const jellyColors = ["#ff4d9e", "#00f5d4", "#a855f7", "#38bdf8", "#facc15"];

  for (let i = 0; i < 30; i++) {
    const color = jellyColors[i % jellyColors.length];
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.66,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    bioluminescentMaterials.push(mat);

    const group = new THREE.Group();
    const bell = new THREE.Mesh(bellGeo, mat);
    group.add(bell);

    const tentacles: THREE.Mesh[] = [];
    for (let t = 0; t < 6; t++) {
      const ta = (t / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(tentacleGeo, mat);
      tent.position.set(Math.cos(ta) * 0.55, 0.1, Math.sin(ta) * 0.55);
      group.add(tent);
      tentacles.push(tent);
    }

    // Put 8 giant glowing jellyfish directly in the Deep Abyssal Trench!
    let x: number;
    let z: number;
    let scale: number;
    if (i < 8) {
      x = -40 + (rand() - 0.5) * 165;
      z = -395 + (rand() - 0.5) * 70;
      scale = 1.7 + rand() * 1.25;
    } else {
      const angle = rand() * Math.PI * 2;
      const dist = 24 + Math.sqrt(rand()) * 420;
      x = Math.cos(angle) * dist;
      z = Math.sin(angle) * dist;
      scale = 0.85 + rand() * 0.9;
    }
    const y = getTerrainHeight(x, z) + 10 + rand() * 20;
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    scene.add(group);

    jellies.push({
      group,
      bell,
      tentacles,
      basePos: new THREE.Vector3(x, y, z),
      phase: rand() * Math.PI * 2,
      speed: 1.3 + rand() * 0.8,
      material: mat,
    });
  }

  // 11. Floating Plankton / Marine Snow across the vast ocean
  const planktonCount = 2200;
  const pPositions = new Float32Array(planktonCount * 3);
  const pColors = new Float32Array(planktonCount * 3);
  const palette = [
    new THREE.Color("#b8fbff"),
    new THREE.Color("#fff3b0"),
    new THREE.Color("#72efdd"),
    new THREE.Color("#c084fc"),
  ];

  for (let i = 0; i < planktonCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 320;
    pPositions[i * 3] = Math.cos(a) * r;
    pPositions[i * 3 + 1] = -45 + rand() * (WATER_SURFACE_Y + 42);
    pPositions[i * 3 + 2] = Math.sin(a) * r;

    const col = palette[i % palette.length];
    pColors[i * 3] = col.r;
    pColors[i * 3 + 1] = col.g;
    pColors[i * 3 + 2] = col.b;
  }
  const planktonGeo = new THREE.BufferGeometry();
  planktonGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
  planktonGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
  const planktonPoints = new THREE.Points(
    planktonGeo,
    new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(planktonPoints);

  // 12. Rising Bubble Streams
  const bubbleGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xdffbff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.55,
    roughness: 0.08,
  });

  const vents: THREE.Vector3[] = [];
  for (let v = 0; v < 24; v++) {
    const a = (v / 24) * Math.PI * 2 + 0.3;
    const r = 18 + rand() * 235;
    const vx = Math.cos(a) * r;
    const vz = Math.sin(a) * r;
    vents.push(new THREE.Vector3(vx, getTerrainHeight(vx, vz) + 0.6, vz));
  }

  for (let i = 0; i < 180; i++) {
    const vent = vents[i % vents.length];
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    mesh.scale.setScalar(0.6 + rand() * 1.5);
    const startY = vent.y + rand() * Math.max(8, WATER_SURFACE_Y - vent.y);
    mesh.position.set(
      vent.x + (rand() - 0.5) * 2.0,
      startY,
      vent.z + (rand() - 0.5) * 2.0
    );
    scene.add(mesh);

    bubbles.push({
      mesh,
      origin: vent.clone(),
      speed: 2.5 + rand() * 2.8,
      wobblePhase: rand() * Math.PI * 2,
      maxY: WATER_SURFACE_Y - 0.4,
    });
  }

  let kelpTick = 0;

  return {
    arches,
    colliders,
    bioluminescentMaterials,
    sunBeamMaterials,
    causticsUniforms,
    surfaceUniforms,
    skyUniforms,
    update(time: number, dt: number, nightMix: number, playerPos?: THREE.Vector3) {
      skyUniforms.uNightMix.value = nightMix;
      skyUniforms.uTime.value = time;

      // Drift fluffy clouds lazily across the sky
      cloudMat.color.setRGB(
        THREE.MathUtils.lerp(1.0, 0.32, nightMix),
        THREE.MathUtils.lerp(1.0, 0.4, nightMix),
        THREE.MathUtils.lerp(1.0, 0.58, nightMix)
      );
      for (const c of clouds) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 360) {
          c.group.position.x = -360;
        }
      }

      causticsUniforms.uTime.value = time;
      causticsUniforms.uIntensity.value = THREE.MathUtils.lerp(
        0.52,
        0.22,
        nightMix
      );
      causticsUniforms.uColor.value.setRGB(
        THREE.MathUtils.lerp(0.49, 0.16, nightMix),
        THREE.MathUtils.lerp(0.97, 0.72, nightMix),
        THREE.MathUtils.lerp(1.0, 0.95, nightMix)
      );

      surfaceUniforms.uTime.value = time;
      surfaceUniforms.uNightMix.value = nightMix;

      for (let i = 0; i < sunBeamMaterials.length; i++) {
        const baseOp = 0.055 + (i % 3) * 0.015;
        sunBeamMaterials[i].opacity =
          baseOp *
          (0.82 + 0.18 * Math.sin(time * 0.7 + i)) *
          (1 - nightMix * 0.8);
      }

      const glowTarget = THREE.MathUtils.lerp(0.26, 1.15, nightMix);
      for (const m of bioluminescentMaterials) {
        m.emissiveIntensity = glowTarget;
      }

      if ((kelpTick++ & 1) === 0) {
        const px = playerPos ? playerPos.x : 0;
        const pz = playerPos ? playerPos.z : 0;
        const cullDistSq = 200 * 200;
        for (let i = 0; i < kelpStalks.length; i++) {
          const k = kelpStalks[i];
          if (playerPos) {
            const dx = k.mesh.position.x - px;
            const dz = k.mesh.position.z - pz;
            if (dx * dx + dz * dz > cullDistSq) continue;
          }
          k.mesh.rotation.x =
            k.baseRotX + Math.sin(time * k.speed + k.phase) * 0.14;
          k.mesh.rotation.z =
            k.baseRotZ + Math.cos(time * k.speed * 0.8 + k.phase) * 0.12;
        }
      }

      for (const m of mantas) {
        m.angle += dt * m.orbitSpeed;
        const x = m.orbitCenter.x + Math.cos(m.angle) * m.orbitRadius;
        const z = m.orbitCenter.z + Math.sin(m.angle) * m.orbitRadius;
        const y = m.baseY + Math.sin(time * 0.55 + m.phase) * 2.5;
        m.group.position.set(x, y, z);

        const dir = Math.sign(m.orbitSpeed);
        const tx = -Math.sin(m.angle) * dir;
        const tz = Math.cos(m.angle) * dir;
        m.group.rotation.y = Math.atan2(tx, tz);
        m.group.rotation.z = -0.14 * dir;

        const flap = Math.sin(time * 2.1 + m.phase) * 0.34;
        m.leftWing.rotation.z = flap;
        m.rightWing.rotation.z = -flap;
      }

      for (const j of jellies) {
        const pulse = Math.sin(time * j.speed + j.phase);
        const squeeze = 1 + pulse * 0.16;
        j.bell.scale.set(squeeze, 1 - pulse * 0.14, squeeze);
        j.group.position.y =
          j.basePos.y + Math.sin(time * 0.65 + j.phase) * 2.6;
        j.group.position.x =
          j.basePos.x + Math.cos(time * 0.35 + j.phase) * 1.6;
        j.material.emissiveIntensity = THREE.MathUtils.lerp(0.7, 1.55, nightMix);

        for (let t = 0; t < j.tentacles.length; t++) {
          j.tentacles[t].rotation.x =
            Math.sin(time * 2.2 + j.phase + t) * 0.22;
          j.tentacles[t].rotation.z =
            Math.cos(time * 1.9 + j.phase + t * 0.7) * 0.2;
        }
      }

      planktonPoints.rotation.y = time * 0.008;

      for (const b of bubbles) {
        b.mesh.position.y += b.speed * dt;
        b.mesh.position.x += Math.sin(time * 2.5 + b.wobblePhase) * 0.35 * dt;
        b.mesh.position.z += Math.cos(time * 2.1 + b.wobblePhase) * 0.35 * dt;
        if (b.mesh.position.y > b.maxY) {
          b.mesh.position.set(
            b.origin.x + (Math.random() - 0.5) * 1.6,
            b.origin.y,
            b.origin.z + (Math.random() - 0.5) * 1.6
          );
        }
      }
    },
  };
}
