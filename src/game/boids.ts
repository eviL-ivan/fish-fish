import * as THREE from "three";
import { animateFishRig, createFishRig, FishRig, NPC_SPECIES } from "./fishMesh";
import { getTerrainHeight, WATER_SURFACE_Y, WORLD_RADIUS } from "./worldBuilder";

interface BoidFish {
  rig: FishRig;
  speciesIndex: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  maxSpeed: number;
  followingPlayer: boolean;
  requestingJoin: boolean;
  requestTimer: number;
  followTimer: number;
  scaredTimer: number;
  homeCenter: THREE.Vector3;
}

const _diff = new THREE.Vector3();
const _sep = new THREE.Vector3();
const _align = new THREE.Vector3();
const _coh = new THREE.Vector3();
const _steer = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _lookMatrix = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);

export class FishSchoolManager {
  private boids: BoidFish[] = [];
  private flockCount = 0;
  private pendingJoinCount = 0;

  constructor(scene: THREE.Scene, count = 132) {
    // Regional species habitat clusters across the giant 10x ocean!
    const regionAnchors: [number, number][] = [
      [-108, 44], // Lagoon
      [162, -38], // Shipwreck Bay
      [-385, -180], // Citadel
      [-288, 235], // Kelp Forest (Catfish!)
      [355, -202], // Colosseum
      [278, 288], // Geyser Valley
      [-40, -385], // Abyssal Trench (Anglers & Neon!)
    ];

    for (let i = 0; i < count; i++) {
      const anchorIdx = i % regionAnchors.length;
      const speciesIndex = i % NPC_SPECIES.length;
      const skin = NPC_SPECIES[speciesIndex];
      const scale = 0.62 + (i % 5) * 0.095;
      const rig = createFishRig(skin, { scale });

      const [cx, cz] = regionAnchors[anchorIdx];
      const x = cx + (Math.random() - 0.5) * 68;
      const z = cz + (Math.random() - 0.5) * 68;
      const floor = getTerrainHeight(x, z);
      const y = Math.min(
        WATER_SURFACE_Y - 5,
        floor + 4.5 + Math.random() * 18
      );

      rig.root.position.set(x, y, z);
      scene.add(rig.root);

      const heading = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 3.8;

      this.boids.push({
        rig,
        speciesIndex,
        position: rig.root.position,
        velocity: new THREE.Vector3(
          Math.cos(heading) * speed,
          (Math.random() - 0.5) * 1.2,
          Math.sin(heading) * speed
        ),
        maxSpeed: 9.0 + Math.random() * 3.2,
        followingPlayer: false, // Player starts SOLO!
        requestingJoin: false,
        requestTimer: 0,
        followTimer: 0,
        scaredTimer: 0,
        homeCenter: new THREE.Vector3(cx, y, cz),
      });
    }
  }

  // Invites nearby wild fish to ask to join your flock (does NOT force-glue them if you want solo!)
  public inviteNearbyFish(playerPos: THREE.Vector3, radius = 48): number {
    let asking = 0;
    for (const b of this.boids) {
      if (b.followingPlayer) continue;
      if (b.position.distanceTo(playerPos) < radius) {
        b.requestingJoin = true;
        b.requestTimer = 14;
        b.scaredTimer = 0;
        asking++;
      }
    }
    return asking;
  }

  // Player accepts waiting fish into their flock!
  public acceptPendingFlock(): number {
    let joined = 0;
    for (const b of this.boids) {
      if (b.requestingJoin && !b.followingPlayer) {
        b.requestingJoin = false;
        b.followingPlayer = true;
        b.followTimer = 90;
        joined++;
      }
    }
    return joined;
  }

  // Force-summon (used by Merchant's Ocean Horn item)
  public forceRecruitNearPlayer(playerPos: THREE.Vector3, radius = 95): number {
    let joined = 0;
    for (const b of this.boids) {
      if (b.position.distanceTo(playerPos) < radius) {
        if (!b.followingPlayer) joined++;
        b.followingPlayer = true;
        b.requestingJoin = false;
        b.followTimer = 95;
      }
    }
    return joined;
  }

  // Player chooses to dismiss flock and swim solo!
  public releaseFlock(): number {
    let released = 0;
    for (const b of this.boids) {
      if (b.followingPlayer || b.requestingJoin) {
        if (b.followingPlayer) released++;
        b.followingPlayer = false;
        b.requestingJoin = false;
        b.requestTimer = 0;
        b.followTimer = 0;
      }
    }
    return released;
  }

  public scatterNearPlayer(playerPos: THREE.Vector3, radius = 14): void {
    for (const b of this.boids) {
      const d = b.position.distanceTo(playerPos);
      if (d < radius && !b.followingPlayer) {
        b.scaredTimer = 2.4;
        b.requestingJoin = false;
        _diff.subVectors(b.position, playerPos).normalize();
        b.velocity.addScaledVector(_diff, 15);
      }
    }
  }

  public getFlockCount(): number {
    return this.flockCount;
  }

  public getPendingJoinCount(): number {
    return this.pendingJoinCount;
  }

  public setNightGlow(nightMix: number): void {
    for (const b of this.boids) {
      const intensity = THREE.MathUtils.lerp(0.24, 0.82, nightMix);
      for (const mat of b.rig.emissiveMaterials) {
        mat.emissiveIntensity = intensity;
      }
    }
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    isPlayerBoosting: boolean,
    isStarted: boolean
  ): void {
    const boids = this.boids;
    const len = boids.length;
    let followers = 0;
    let pending = 0;

    for (let i = 0; i < len; i++) {
      const b = boids[i];
      if (b.scaredTimer > 0) b.scaredTimer -= dt;

      const distToPlayer = b.position.distanceTo(playerPos);

      // Curious nearby fish politely ASK to join your flock (never auto-gluing!)
      if (
        isStarted &&
        !isPlayerBoosting &&
        !b.followingPlayer &&
        !b.requestingJoin &&
        distToPlayer < 10.5 &&
        b.scaredTimer <= 0
      ) {
        b.requestingJoin = true;
        b.requestTimer = 10;
      }

      if (b.requestingJoin) {
        b.requestTimer -= dt;
        if (b.requestTimer <= 0 || distToPlayer > 45) {
          b.requestingJoin = false;
        } else {
          pending++;
        }
      }

      if (b.followingPlayer) {
        b.followTimer -= dt;
        if (b.followTimer <= 0 || distToPlayer > 95) {
          b.followingPlayer = false;
        } else {
          followers++;
        }
      }

      _sep.set(0, 0, 0);
      _align.set(0, 0, 0);
      _coh.set(0, 0, 0);
      let sepCount = 0;
      let neighborCount = 0;

      for (let j = 0; j < len; j++) {
        if (i === j) continue;
        const other = boids[j];
        const dx = b.position.x - other.position.x;
        const dy = b.position.y - other.position.y;
        const dz = b.position.z - other.position.z;
        const dSq = dx * dx + dy * dy + dz * dz;

        if (dSq > 196 || dSq < 0.0001) continue;

        const d = Math.sqrt(dSq);
        if (d < 3.6) {
          const inv = (3.6 - d) / (d * 3.6);
          _sep.x += dx * inv;
          _sep.y += dy * inv;
          _sep.z += dz * inv;
          sepCount++;
        }

        const sameGroup =
          other.speciesIndex === b.speciesIndex ||
          (b.followingPlayer && other.followingPlayer);
        if (sameGroup && d < 13.5) {
          _align.add(other.velocity);
          _coh.add(other.position);
          neighborCount++;
        }
      }

      _steer.set(0, 0, 0);
      if (sepCount > 0) _steer.addScaledVector(_sep, 14.5);
      if (neighborCount > 0) {
        _align.divideScalar(neighborCount);
        _steer.addScaledVector(_align.sub(b.velocity), 1.35);
        _coh.divideScalar(neighborCount).sub(b.position);
        _steer.addScaledVector(_coh, 0.52);
      }

      if (b.followingPlayer) {
        _diff.copy(playerPos);
        if (playerVel.lengthSq() > 1) {
          _diff.addScaledVector(playerVel, -0.35);
        }
        _diff.sub(b.position);
        const d = _diff.length();
        if (d > 4.6) {
          _steer.addScaledVector(_diff.normalize(), 15.0);
        } else if (d < 2.8) {
          _steer.addScaledVector(_diff.normalize(), -10.0);
        }
        _steer.addScaledVector(
          _lookTarget.subVectors(playerVel, b.velocity),
          1.25
        );
      } else if (b.requestingJoin) {
        // Circle curiously at a respectful distance waiting for your decision!
        _diff.subVectors(playerPos, b.position);
        const d = _diff.length();
        if (d > 8.5) {
          _steer.addScaledVector(_diff.normalize(), 7.5);
        } else if (d < 5.5) {
          _steer.addScaledVector(_diff.normalize(), -6.0);
        }
      } else {
        // Soft habitat tether so every ocean region keeps its local fish life
        _diff.subVectors(b.homeCenter, b.position);
        if (_diff.lengthSq() > 4200) {
          _steer.addScaledVector(_diff.normalize(), 4.2);
        }
        if (distToPlayer < 8.5 && isPlayerBoosting) {
          _diff.subVectors(b.position, playerPos).normalize();
          _steer.addScaledVector(_diff, 22);
          b.scaredTimer = 1.6;
        }
      }

      const horizDist = Math.hypot(b.position.x, b.position.z);
      if (horizDist > WORLD_RADIUS - 28) {
        const pull = (horizDist - (WORLD_RADIUS - 28)) * 0.9;
        _steer.x -= (b.position.x / horizDist) * pull;
        _steer.z -= (b.position.z / horizDist) * pull;
      }

      const floorY = getTerrainHeight(b.position.x, b.position.z) + 2.6;
      if (b.position.y < floorY) {
        _steer.y += (floorY - b.position.y) * 9.5;
      } else if (b.position.y > WATER_SURFACE_Y - 4.0) {
        _steer.y -= (b.position.y - (WATER_SURFACE_Y - 4.0)) * 8.5;
      }

      _steer.y += Math.sin(b.rig.swimPhase * 0.25 + i) * 0.6;
      b.velocity.addScaledVector(_steer, dt);

      const speedLimit = b.followingPlayer
        ? Math.max(b.maxSpeed, playerVel.length() * 1.18)
        : b.scaredTimer > 0
          ? b.maxSpeed * 1.7
          : b.maxSpeed;
      const speed = b.velocity.length();
      if (speed > speedLimit) {
        b.velocity.multiplyScalar(speedLimit / speed);
      } else if (speed < 3.2 && speed > 0.001) {
        b.velocity.multiplyScalar(3.2 / speed);
      }

      b.position.addScaledVector(b.velocity, dt);

      if (speed > 0.2) {
        _lookTarget.copy(b.position).add(b.velocity);
        _lookMatrix.lookAt(_lookTarget, b.position, _up);
        _targetQuat.setFromRotationMatrix(_lookMatrix);
        b.rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 6.5));
      }

      animateFishRig(b.rig, dt, THREE.MathUtils.clamp(speed / 14, 0.15, 1.4));
    }

    this.flockCount = followers;
    this.pendingJoinCount = pending;
  }
}
