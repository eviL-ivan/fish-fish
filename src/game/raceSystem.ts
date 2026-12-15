import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig } from "./fishMesh";
import {
  FishSkinConfig,
  FishSkinId,
  PLAYER_SKINS,
  RacerStanding,
  RaceStatus,
} from "./types";
import { getTerrainHeight } from "./worldBuilder";

interface RaceGate {
  index: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  group: THREE.Group;
  innerRing: THREE.Mesh;
  outerRing: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  outerMaterial: THREE.MeshBasicMaterial;
}

interface RivalRacer {
  id: string;
  name: string;
  color: string;
  rig: FishRig;
  curveU: number; // 0..1 progress along circuit
  baseSpeed: number; // world units per second
  currentSpeed: number;
  lateralOffset: number;
  verticalOffset: number;
  wobblePhase: number;
  finished: boolean;
  finishTime: number | null;
  trailPositions: THREE.Vector3[];
  trailLine: THREE.Line;
}

const RIVAL_ROSTER: {
  id: string;
  name: string;
  skinId: FishSkinId;
  baseSpeed: number;
  color: string;
}[] = [
  {
    id: "rival-lightning",
    name: "Молния",
    skinId: "swordfish",
    baseSpeed: 23.6,
    color: "#38bdf8",
  },
  {
    id: "rival-spark",
    name: "Искра",
    skinId: "mandarin",
    baseSpeed: 21.8,
    color: "#ff9f1c",
  },
  {
    id: "rival-phantom",
    name: "Молот",
    skinId: "hammerhead",
    baseSpeed: 24.2,
    color: "#94a3b8",
  },
  {
    id: "rival-comet",
    name: "Комета",
    skinId: "lionfish",
    baseSpeed: 21.2,
    color: "#fb7185",
  },
  {
    id: "rival-flash",
    name: "Вспышка",
    skinId: "neon",
    baseSpeed: 22.5,
    color: "#ff3cac",
  },
];

const _pos = new THREE.Vector3();
const _nextPos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();

export class RaceManager {
  private scene: THREE.Scene;
  private raceGroup = new THREE.Group();
  private curve: THREE.CatmullRomCurve3;
  private courseLength: number;
  private gates: RaceGate[] = [];
  private rivals: RivalRacer[] = [];
  private guideParticles: THREE.Points;
  private guidePositions: Float32Array;
  private arrowMesh: THREE.Group;

  public status: RaceStatus = "idle";
  public countdown = 3;
  private lastCountdownInt = 4;
  public currentGateIndex = 0;
  public elapsedTime = 0;
  public bestTime: number | null = null;
  public playerFinished = false;
  public playerFinishTime: number | null = null;
  public standings: RacerStanding[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.raceGroup.visible = false;
    scene.add(this.raceGroup);

    // Load best time from localStorage safely
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("coral_race_best");
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed) && parsed > 5) {
          this.bestTime = parsed;
        }
      }
    }

    // Scenic 12-waypoint 3D loop winding through reef arches, canyons & sunlit crest
    const rawWaypoints: [number, number, number][] = [
      [0, 6.5, -6], // Start line facing arch 1
      [0, 6.0, -28], // Gate 1: through North Sunken Arch
      [22, 11.5, -42], // Gate 2: swoop up over coral ridge
      [48, 15.5, -24], // Gate 3: sunlit upper current
      [44, 6.5, 10], // Gate 4: dive through East Sunken Arch
      [52, 8.0, 38], // Gate 5: outer kelp canyon
      [26, 13.0, 56], // Gate 6: sweeping reef curve
      [4, 7.2, 50], // Gate 7: through South Sunken Arch
      [-24, 12.5, 44], // Gate 8: glowing anemone rise
      [-42, 6.8, 16], // Gate 9: through West Sunken Arch
      [-46, 14.5, -18], // Gate 10: high manta terrace
      [-22, 10.0, -34], // Gate 11: final chicane back to central lagoon
    ];

    const points = rawWaypoints.map(([x, yOff, z]) => {
      const ground = getTerrainHeight(x, z);
      return new THREE.Vector3(x, Math.max(ground + 4.5, yOff), z);
    });

    this.curve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.5);
    this.courseLength = this.curve.getLength();

    // Build 12 Race Gates along the curve (gate 0 is at u = 1/12, gate 11 is Finish at u = 0/1)
    const gateCount = 12;
    const innerGeo = new THREE.TorusGeometry(4.4, 0.24, 12, 40);
    const outerGeo = new THREE.TorusGeometry(5.15, 0.1, 8, 40);
    const finGeo = new THREE.ConeGeometry(0.45, 1.2, 6);

    for (let i = 0; i < gateCount; i++) {
      const u = ((i + 1) / gateCount) % 1;
      const pos = this.curve.getPointAt(u);
      const tangent = this.curve.getTangentAt(u).normalize();

      const group = new THREE.Group();
      group.position.copy(pos);
      group.lookAt(pos.clone().add(tangent));

      const isFinish = i === gateCount - 1;
      const material = new THREE.MeshStandardMaterial({
        color: isFinish ? 0xffd60a : 0x00f5d4,
        emissive: isFinish ? 0xffaa00 : 0x00d9ff,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        transparent: true,
        opacity: 0.9,
      });

      const outerMaterial = new THREE.MeshBasicMaterial({
        color: isFinish ? 0xfff3b0 : 0x7ef9ff,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const innerRing = new THREE.Mesh(innerGeo, material);
      const outerRing = new THREE.Mesh(outerGeo, outerMaterial);
      group.add(innerRing, outerRing);

      // Four directional chevron spikes around ring
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2;
        const cone = new THREE.Mesh(finGeo, material);
        cone.position.set(Math.cos(ang) * 4.4, Math.sin(ang) * 4.4, 0.3);
        cone.rotation.z = ang + Math.PI / 2;
        group.add(cone);
      }

      this.raceGroup.add(group);
      this.gates.push({
        index: i,
        position: pos,
        tangent,
        group,
        innerRing,
        outerRing,
        material,
        outerMaterial,
      });
    }

    // Build shimmering guiding current beads along the whole track
    const beadCount = 180;
    this.guidePositions = new Float32Array(beadCount * 3);
    for (let i = 0; i < beadCount; i++) {
      const p = this.curve.getPointAt(i / beadCount);
      this.guidePositions[i * 3] = p.x;
      this.guidePositions[i * 3 + 1] = p.y;
      this.guidePositions[i * 3 + 2] = p.z;
    }
    const guideGeo = new THREE.BufferGeometry();
    guideGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.guidePositions, 3)
    );
    const guideMat = new THREE.PointsMaterial({
      color: 0xffe66d,
      size: 0.48,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.guideParticles = new THREE.Points(guideGeo, guideMat);
    this.raceGroup.add(this.guideParticles);

    // Floating 3D directional arrow guiding player toward the next gate
    this.arrowMesh = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xffd60a,
      emissive: 0xffaa00,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      transparent: true,
      opacity: 0.92,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 8), arrowMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.35;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.55, 8),
      arrowMat
    );
    stem.rotation.x = Math.PI / 2;
    stem.position.z = -0.25;
    this.arrowMesh.add(cone, stem);
    this.raceGroup.add(this.arrowMesh);

    // Spawn 5 distinct Rival Racer Fish with glowing slipstream trails
    RIVAL_ROSTER.forEach((info, idx) => {
      const skin: FishSkinConfig =
        PLAYER_SKINS.find((s) => s.id === info.skinId) ?? PLAYER_SKINS[0];
      const rig = createFishRig(skin, { scale: 1.05 });
      this.raceGroup.add(rig.root);

      const trailLen = 22;
      const trailPositions = Array.from(
        { length: trailLen },
        () => new THREE.Vector3()
      );
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPositions);
      const trailMat = new THREE.LineBasicMaterial({
        color: info.color,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      this.raceGroup.add(trailLine);

      this.rivals.push({
        id: info.id,
        name: info.name,
        color: info.color,
        rig,
        curveU: 0,
        baseSpeed: info.baseSpeed,
        currentSpeed: info.baseSpeed,
        lateralOffset: (idx - 2) * 2.1,
        verticalOffset: ((idx % 2) - 0.5) * 1.4,
        wobblePhase: idx * 1.35,
        finished: false,
        finishTime: null,
        trailPositions,
        trailLine,
      });
    });
  }

  public getStartPose(): { position: THREE.Vector3; yaw: number; pitch: number } {
    const startPos = this.curve.getPointAt(0);
    const tangent = this.curve.getTangentAt(0).normalize();
    const yaw = Math.atan2(tangent.x, tangent.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(tangent.y, -0.6, 0.6));
    return { position: startPos.clone(), yaw, pitch };
  }

  public startRace(): { position: THREE.Vector3; yaw: number; pitch: number } {
    this.status = "countdown";
    this.countdown = 3.2;
    this.lastCountdownInt = 4;
    this.currentGateIndex = 0;
    this.elapsedTime = 0;
    this.playerFinished = false;
    this.playerFinishTime = null;
    this.raceGroup.visible = true;

    const startPose = this.getStartPose();
    const tangent = this.curve.getTangentAt(0).normalize();
    _right.crossVectors(tangent, _up).normalize();

    // Line up rivals beside player on the starting grid
    const gridSlots: [number, number][] = [
      [-3.4, 0.6],
      [3.4, 0.6],
      [-5.6, -1.2],
      [5.6, -1.2],
      [0, 2.5],
    ];

    this.rivals.forEach((r, idx) => {
      r.curveU = 0;
      r.currentSpeed = 0;
      r.finished = false;
      r.finishTime = null;
      const [lat, vert] = gridSlots[idx];
      r.lateralOffset = lat;
      r.verticalOffset = vert;

      const pos = startPose.position
        .clone()
        .addScaledVector(_right, lat)
        .add(new THREE.Vector3(0, vert, 0));
      r.rig.root.position.copy(pos);

      _nextPos.copy(pos).add(tangent);
      _lookMat.lookAt(_nextPos, pos, _up);
      r.rig.root.quaternion.setFromRotationMatrix(_lookMat);

      for (const tp of r.trailPositions) {
        tp.copy(pos);
      }
      r.trailLine.geometry.setFromPoints(r.trailPositions);
    });

    this.updateGateVisuals(0);
    this.computeStandings(startPose.position);
    return startPose;
  }

  public stopRace(): void {
    this.status = "idle";
    this.raceGroup.visible = false;
  }

  public getTotalGates(): number {
    return this.gates.length;
  }

  public getActiveGateCoords(): { x: number; z: number } | null {
    if (this.status !== "racing" && this.status !== "countdown") return null;
    const g = this.gates[this.currentGateIndex];
    return g ? { x: g.position.x, z: g.position.z } : null;
  }

  public getPlayerPositionPlace(): number {
    const me = this.standings.find((s) => s.isPlayer);
    return me ? me.place : 1;
  }

  private updateGateVisuals(time: number): void {
    const total = this.gates.length;
    for (let i = 0; i < total; i++) {
      const g = this.gates[i];
      const isActive = i === this.currentGateIndex && !this.playerFinished;
      const isNext = i === (this.currentGateIndex + 1) % total && !this.playerFinished;
      const isFinish = i === total - 1;

      if (isActive) {
        g.group.visible = true;
        g.material.color.setHex(isFinish ? 0xffe66d : 0xffd60a);
        g.material.emissive.setHex(isFinish ? 0xff9f1c : 0xffaa00);
        g.material.emissiveIntensity = 1.9 + Math.sin(time * 7) * 0.45;
        g.material.opacity = 0.98;
        g.outerMaterial.color.setHex(0xffe66d);
        g.outerMaterial.opacity = 0.82;
        g.outerRing.rotation.z = time * 1.9;
        const pulse = 1.08 + Math.sin(time * 5.5) * 0.07;
        g.group.scale.setScalar(pulse);
      } else if (isNext) {
        g.group.visible = true;
        g.material.color.setHex(0x00f5d4);
        g.material.emissive.setHex(0x00b4d8);
        g.material.emissiveIntensity = 0.85;
        g.material.opacity = 0.7;
        g.outerMaterial.color.setHex(0x7ef9ff);
        g.outerMaterial.opacity = 0.3;
        g.group.scale.setScalar(0.95);
      } else {
        g.group.visible = true;
        g.material.color.setHex(0x38bdf8);
        g.material.emissive.setHex(0x0284c7);
        g.material.emissiveIntensity = 0.3;
        g.material.opacity = 0.22;
        g.outerMaterial.color.setHex(0x7ef9ff);
        g.outerMaterial.opacity = 0.08;
        g.group.scale.setScalar(0.85);
      }
    }
  }

  private computeStandings(playerPos: THREE.Vector3): void {
    const totalGates = this.gates.length;
    let playerProgress = 1;
    if (!this.playerFinished) {
      const targetGate = this.gates[this.currentGateIndex];
      const prevGatePos =
        this.currentGateIndex === 0
          ? this.curve.getPointAt(0)
          : this.gates[this.currentGateIndex - 1].position;
      const segLen = Math.max(1, prevGatePos.distanceTo(targetGate.position));
      const distRemaining = playerPos.distanceTo(targetGate.position);
      const frac = THREE.MathUtils.clamp(1 - distRemaining / segLen, 0, 0.99);
      playerProgress = (this.currentGateIndex + frac) / totalGates;
    }

    const entries: RacerStanding[] = [
      {
        id: "player",
        name: "Вы",
        isPlayer: true,
        place: 1,
        finished: this.playerFinished,
        finishTime: this.playerFinishTime,
        progress: playerProgress,
        color: "#ffe66d",
      },
      ...this.rivals.map((r) => ({
        id: r.id,
        name: r.name,
        isPlayer: false,
        place: 1,
        finished: r.finished,
        finishTime: r.finishTime,
        progress: r.finished ? 1 : r.curveU,
        color: r.color,
      })),
    ];

    entries.sort((a, b) => {
      if (a.finished && b.finished) {
        return (a.finishTime ?? 999) - (b.finishTime ?? 999);
      }
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });

    entries.forEach((e, idx) => {
      e.place = idx + 1;
    });
    this.standings = entries;
  }

  public update(
    time: number,
    dt: number,
    playerPos: THREE.Vector3
  ): {
    countdownTick: number | null; // 3, 2, 1, or 0 for GO!
    gatePassed: boolean;
    raceFinished: boolean;
    playerWon: boolean;
  } {
    let countdownTick: number | null = null;
    let gatePassed = false;
    let raceFinished = false;
    let playerWon = false;

    if (this.status === "idle") {
      return { countdownTick, gatePassed, raceFinished, playerWon };
    }

    // Animate glowing current beads flowing forward along track
    const beadCount = this.guidePositions.length / 3;
    const flowOffset = (time * 0.045) % 1;
    for (let i = 0; i < beadCount; i++) {
      const u = (i / beadCount + flowOffset) % 1;
      this.curve.getPointAt(u, _pos);
      this.guidePositions[i * 3] = _pos.x;
      this.guidePositions[i * 3 + 1] = _pos.y + Math.sin(time * 3 + i) * 0.18;
      this.guidePositions[i * 3 + 2] = _pos.z;
    }
    this.guideParticles.geometry.attributes.position.needsUpdate = true;

    // Update 3D guidance arrow above player pointing straight to active gate
    if (!this.playerFinished && this.gates[this.currentGateIndex]) {
      this.arrowMesh.visible = true;
      this.arrowMesh.position.set(playerPos.x, playerPos.y + 2.25, playerPos.z);
      this.arrowMesh.lookAt(this.gates[this.currentGateIndex].position);
    } else {
      this.arrowMesh.visible = false;
    }

    this.updateGateVisuals(time);

    if (this.status === "countdown") {
      this.countdown -= dt;
      const ceilVal = Math.max(0, Math.ceil(this.countdown));
      if (ceilVal < this.lastCountdownInt && ceilVal >= 1 && ceilVal <= 3) {
        this.lastCountdownInt = ceilVal;
        countdownTick = ceilVal;
      }

      // Idle fin animations at starting grid
      for (const r of this.rivals) {
        animateFishRig(r.rig, dt, 0.35);
      }

      if (this.countdown <= 0) {
        this.status = "racing";
        this.countdown = 0;
        countdownTick = 0; // GO!
      }
      return { countdownTick, gatePassed, raceFinished, playerWon };
    }

    // Racing or post-finish cool-down
    if (this.status === "racing") {
      this.elapsedTime += dt;
    }

    // Check player passing current gate
    if (this.status === "racing" && !this.playerFinished) {
      const gate = this.gates[this.currentGateIndex];
      if (playerPos.distanceTo(gate.position) < 6.4) {
        gatePassed = true;
        this.currentGateIndex++;
        if (this.currentGateIndex >= this.gates.length) {
          this.playerFinished = true;
          this.playerFinishTime = this.elapsedTime;
          this.status = "finished";
          raceFinished = true;

          if (this.bestTime === null || this.elapsedTime < this.bestTime) {
            this.bestTime = this.elapsedTime;
            if (typeof window !== "undefined") {
              window.localStorage.setItem(
                "coral_race_best",
                this.bestTime.toFixed(2)
              );
            }
          }
        }
      }
    }

    // Compute player progress for subtle exciting pack rubber-banding
    const playerProg = this.playerFinished
      ? 1
      : this.currentGateIndex / this.gates.length;

    // Advance AI rival racers along the 3D circuit
    for (const r of this.rivals) {
      if (!r.finished) {
        // Organic speed surges + gentle pack tension so races feel super close & fun!
        const surge = 1 + Math.sin(time * 1.45 + r.wobblePhase) * 0.14;
        const gap = playerProg - r.curveU;
        const rubberBand = THREE.MathUtils.clamp(1 + gap * 0.42, 0.86, 1.18);
        const targetSpeed = r.baseSpeed * surge * rubberBand;
        r.currentSpeed = THREE.MathUtils.lerp(r.currentSpeed, targetSpeed, dt * 2.5);

        r.curveU += (r.currentSpeed * dt) / this.courseLength;
        if (r.curveU >= 1) {
          r.finished = true;
          r.finishTime = this.elapsedTime;
          r.curveU = r.curveU % 1;
        }
      } else {
        // Cool-down victory lap at calm speed
        r.currentSpeed = THREE.MathUtils.lerp(r.currentSpeed, 11, dt * 1.5);
        r.curveU = (r.curveU + (r.currentSpeed * dt) / this.courseLength) % 1;
      }

      const u = THREE.MathUtils.clamp(r.curveU, 0, 0.9999);
      this.curve.getPointAt(u, _pos);
      this.curve.getTangentAt(u, _tangent).normalize();
      _right.crossVectors(_tangent, _up).normalize();

      const weaveX =
        Math.sin(time * 1.1 + r.wobblePhase) * 2.1 + r.lateralOffset * 0.35;
      const weaveY =
        Math.cos(time * 0.9 + r.wobblePhase * 1.3) * 1.1 +
        r.verticalOffset * 0.3;

      _pos.addScaledVector(_right, weaveX);
      _pos.y += weaveY;

      const minY = getTerrainHeight(_pos.x, _pos.z) + 2.2;
      if (_pos.y < minY) _pos.y = minY;

      // Orient fish smoothly along movement delta
      _nextPos.subVectors(_pos, r.rig.root.position);
      if (_nextPos.lengthSq() > 0.0001) {
        _nextPos.normalize().add(_pos);
        _lookMat.lookAt(_nextPos, _pos, _up);
        _targetQuat.setFromRotationMatrix(_lookMat);
        r.rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 8));
      }

      r.rig.root.position.copy(_pos);
      animateFishRig(r.rig, dt, THREE.MathUtils.clamp(r.currentSpeed / 18, 0.4, 1.5));

      // Shift slipstream trail
      for (let t = r.trailPositions.length - 1; t > 0; t--) {
        r.trailPositions[t].copy(r.trailPositions[t - 1]);
      }
      r.trailPositions[0].copy(_pos);
      r.trailLine.geometry.setFromPoints(r.trailPositions);
    }

    this.computeStandings(playerPos);
    if (raceFinished) {
      playerWon = this.getPlayerPositionPlace() === 1;
    }

    return { countdownTick, gatePassed, raceFinished, playerWon };
  }
}
