/**
 * REAL BIKE SIMULATOR — Realistic Motorcycle Physics & Suspension Dynamics
 * Implements gradual torque-curve acceleration across 6 gears, aerodynamic drag,
 * rolling friction, progressive braking with nose dive, speed-scaled lean angle,
 * vertical spring-damper suspension travel, guardrail/obstacle deflection, and
 * robust anti-stuck collision response against cars, SUVs, buses, and trucks.
 */

import * as THREE from 'three';
import { getBikeModel, ROAD_CONFIG } from './config.js';

export class BikePhysics {
  constructor() {
    this.model = getBikeModel('apex_r1000');
    this.reset();
  }

  setModel(bikeId) {
    this.model = getBikeModel(bikeId);
  }

  reset() {
    this.x = ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane];
    this.z = 0;
    this.speedMs = 0;
    this.lateralVel = 0;
    this.heading = 0;
    this.leanAngle = 0;
    this.steerVisual = 0;
    this.pitchAngle = 0;

    // Vertical spring-damper suspension state
    this.suspensionOffset = 0;
    this.suspensionVel = 0;
    this.lastJointBucket = 0;

    this.gear = 1;
    this.rpm = 1450;
    this.shiftCooldown = 0;

    this.distanceKm = 0;
    this.topSpeedKmh = 0;
    this.nearMisses = 0;
    this.integrity = 100;
    this.crashCount = 0;
    this.crashShake = 0;
    this.impactCooldown = 0;
    this.nearMissToastTimer = 0;
    this.lastEvent = null; // 'impact' | 'near_miss' | 'scrape' | 'obstacle' | null
    this.lastImpactSide = 0;
  }

  shiftUp() {
    if (this.gear < 6 && this.shiftCooldown <= 0) {
      this.gear += 1;
      this.shiftCooldown = 0.22;
      this.rpm = Math.max(2400, this.rpm * 0.72);
      // Slight driveline kick on upshift
      this.suspensionVel -= 0.14;
    }
  }

  shiftDown() {
    if (this.gear > 1 && this.shiftCooldown <= 0) {
      this.gear -= 1;
      this.shiftCooldown = 0.22;
      this.rpm = Math.min(this.model.maxRpm, this.rpm * 1.24);
      this.suspensionVel += 0.1;
    }
  }

  _getTorqueFactor(rpm) {
    // Realistic inline-4 sportbike torque curve: soft low-end, peak midrange/top-end
    const r = Math.max(0, Math.min(1, rpm / this.model.maxRpm));
    if (r < 0.22) return 0.62 + r * 1.1;
    if (r < 0.78) return 0.86 + Math.sin(((r - 0.22) / 0.56) * Math.PI) * 0.24;
    return Math.max(0.55, 0.96 - ((r - 0.78) / 0.22) * 0.36);
  }

  update(input, dt, trafficList, obstacleList, settings, currentZone) {
    this.lastEvent = null;
    this.lastImpactSide = 0;
    if (this.shiftCooldown > 0) this.shiftCooldown -= dt;
    if (this.impactCooldown > 0) this.impactCooldown -= dt;
    if (this.crashShake > 0) this.crashShake = Math.max(0, this.crashShake - dt * 2.8);
    if (this.nearMissToastTimer > 0) this.nearMissToastTimer -= dt;

    // Realistic model speed limits (with slight aerodynamic tuck gain)
    const topSpeedMs = (this.model.topSpeedKmh / 3.6) * (input.tuck ? 1.04 : 1.0);
    const speedKmh = this.speedMs * 3.6;

    const accelInput = input.throttle ? 1 : 0;
    const brakeInput = input.brake ? 1 : 0;
    const handbrakeInput = input.handbrake ? 1 : 0;
    const tuckAero = input.tuck ? 0.84 : 1.0;

    // Longitudinal forces: gradual torque-driven accel, rolling friction, air drag, braking
    const mass = this.model.weightKg + 74; // bike + rider kg
    let netForce = 0;

    // Rolling tire resistance & internal driveline friction
    const rollingResistance = 0.022 * mass * 9.81;
    // Aerodynamic drag: 0.5 * rho * CdA * v^2
    const aeroDrag = 0.5 * 1.225 * (0.39 * tuckAero) * this.speedMs * this.speedMs;

    if (accelInput > 0) {
      const torqueMult = this._getTorqueFactor(this.rpm);
      const gearRatio = this.model.gearRatios[this.gear - 1] || 1.0;
      const baseThrust = 1780 * this.model.accelRate * torqueMult * (0.58 + 0.42 * (gearRatio / 2.58));
      // Soft rev-limiter taper right near top speed
      const speedLimitFactor = Math.max(0, 1.0 - Math.pow(Math.min(1, this.speedMs / topSpeedMs), 3.6));
      netForce += baseThrust * speedLimitFactor * (input.tuck ? 1.08 : 1.0);
    } else if (this.speedMs > 0.25) {
      // Engine braking proportional to gear & speed
      const engBrake = (240 + this.gear * 38) * (0.45 + Math.min(1, this.speedMs / 35));
      netForce -= engBrake;
    }

    if (brakeInput > 0) {
      // Strong progressive front+rear disc braking
      netForce -= 2650 * this.model.brakeRate;
    }
    if (handbrakeInput > 0) {
      netForce -= 1850;
    }

    if (this.speedMs > 0.05) {
      netForce -= rollingResistance + aeroDrag;
    }

    const accel = netForce / mass;
    const prevSpeed = this.speedMs;
    this.speedMs = THREE.MathUtils.clamp(this.speedMs + accel * dt, 0, topSpeedMs);
    const actualAccel = (this.speedMs - prevSpeed) / Math.max(0.001, dt);

    // 6-speed gearbox shifting
    if (settings.transmission === 'auto') {
      const ratio = speedKmh / (this.model.topSpeedKmh * 0.91);
      const targetGear = Math.max(1, Math.min(6, 1 + Math.floor(ratio * 6)));
      if (targetGear > this.gear && accelInput > 0 && this.shiftCooldown <= 0) {
        this.gear += 1;
        this.shiftCooldown = 0.26;
        this.suspensionVel -= 0.11;
      } else if (targetGear < this.gear && this.shiftCooldown <= 0) {
        this.gear = targetGear;
        this.shiftCooldown = 0.22;
      }
    }

    const gearMaxKmh = (this.model.topSpeedKmh / 6.0) * (this.gear * 1.12);
    const rpmFromSpeed = 1450 + Math.min(1, speedKmh / Math.max(32, gearMaxKmh)) * (this.model.maxRpm - 1800);
    const targetRpm = accelInput > 0 ? Math.min(this.model.maxRpm, rpmFromSpeed + 720) : Math.max(1450, rpmFromSpeed);
    this.rpm = THREE.MathUtils.damp(this.rpm, targetRpm, 8.5, dt);

    // Steering, lateral friction & speed-sensitive agility
    const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const sens = settings.steeringSensitivity || 1.0;
    const speedNorm = Math.min(1, this.speedMs / 20);
    const highSpeedStability = 1.0 - Math.min(0.46, Math.max(0, (speedKmh - 135) / 360));
    const maxLatSpeed = (11.0 * this.model.handling * sens) * (0.24 + 0.76 * speedNorm) * highSpeedStability;

    const targetLatVel = steerInput * maxLatSpeed;
    // Lateral tire grip damping feels heavier/smoother at high speed
    const gripResponse = steerInput !== 0 ? 7.6 : 9.4;
    this.lateralVel = THREE.MathUtils.damp(this.lateralVel, targetLatVel, gripResponse, dt);

    // Advance world position smoothly along highway (-Z is forward)
    this.x += this.lateralVel * dt;
    this.z -= this.speedMs * dt;

    // Track distance & top speed
    this.distanceKm += (this.speedMs * dt) / 1000;
    const newKmh = this.speedMs * 3.6;
    if (newKmh > this.topSpeedKmh) this.topSpeedKmh = newKmh;

    // Keep bike firmly inside highway guardrails & away from central median divider
    const outerLimit = ROAD_CONFIG.totalHalfWidth - 0.82;
    const medianLimit = ROAD_CONFIG.medianWidth * 0.5 + 0.56;

    if (this.x > outerLimit) {
      this.x = outerLimit;
      if (this.lateralVel > 1.2) {
        this.lateralVel = -this.lateralVel * 0.32;
        this.speedMs *= 0.90;
        this.crashShake = Math.max(this.crashShake, 0.38);
        this.suspensionVel -= 0.45;
        if (this.impactCooldown <= 0) {
          this.integrity = Math.max(0, this.integrity - 8);
          this.impactCooldown = 0.5;
        }
        this.lastEvent = 'scrape';
        this.lastImpactSide = 1;
      } else {
        this.lateralVel = 0;
      }
    } else if (this.x < medianLimit && this.x > -medianLimit) {
      const side = this.x >= 0 ? 1 : -1;
      this.x = side * medianLimit;
      if (side > 0 ? this.lateralVel < -1.2 : this.lateralVel > 1.2) {
        this.lateralVel = -this.lateralVel * 0.32;
        this.speedMs *= 0.91;
        this.crashShake = Math.max(this.crashShake, 0.34);
        this.suspensionVel -= 0.38;
        if (this.impactCooldown <= 0) {
          this.integrity = Math.max(0, this.integrity - 8);
          this.impactCooldown = 0.5;
        }
        this.lastEvent = 'scrape';
        this.lastImpactSide = -side;
      } else {
        this.lateralVel = side > 0 ? Math.max(0, this.lateralVel) : Math.min(0, this.lateralVel);
      }
    } else if (this.x < -outerLimit) {
      this.x = -outerLimit;
      if (this.lateralVel < -1.2) {
        this.lateralVel = -this.lateralVel * 0.32;
        this.speedMs *= 0.90;
        this.crashShake = Math.max(this.crashShake, 0.38);
        this.suspensionVel -= 0.45;
        if (this.impactCooldown <= 0) {
          this.integrity = Math.max(0, this.integrity - 8);
          this.impactCooldown = 0.5;
        }
        this.lastEvent = 'scrape';
        this.lastImpactSide = -1;
      } else {
        this.lateralVel = 0;
      }
    }

    // Visual roll/lean into corners (capped smoothly around 40°)
    const maxLeanRad = THREE.MathUtils.degToRad(40);
    const leanTarget = -THREE.MathUtils.clamp((this.lateralVel / 10.5) * maxLeanRad * (0.35 + 0.65 * speedNorm), -maxLeanRad, maxLeanRad);
    this.leanAngle = THREE.MathUtils.damp(this.leanAngle, leanTarget, 8.2, dt);

    // Subtle chassis yaw heading into lane change
    this.heading = THREE.MathUtils.damp(this.heading, -this.lateralVel * 0.022, 8.8, dt);

    // Handlebar steer angle
    const steerTarget = -steerInput * (speedKmh < 35 ? 0.24 : 0.085);
    this.steerVisual = THREE.MathUtils.damp(this.steerVisual, steerTarget, 9.8, dt);

    // Pitch weight transfer: nose dive on braking, subtle rear squat on acceleration
    const pitchTarget = THREE.MathUtils.clamp(actualAccel * 0.0062, -0.082, 0.072);
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, pitchTarget, 8.2, dt);

    // Real vertical spring-damper suspension physics
    // Subtle asphalt ripples + crisp bridge expansion joint thumps every 75m
    const roadRipple = Math.sin(this.z * 0.28) * 0.006 * speedNorm + Math.sin(this.z * 0.91) * 0.0035 * speedNorm;
    const isBridge = currentZone && currentZone.id === 'bridge';
    const jointInterval = isBridge ? 50 : 75;
    const jointBucket = Math.floor(-this.z / jointInterval);
    if (jointBucket !== this.lastJointBucket && this.speedMs > 8) {
      this.lastJointBucket = jointBucket;
      this.suspensionVel -= (isBridge ? 0.48 : 0.16) * Math.min(1, this.speedMs / 35);
    }

    // Weight compression under hard braking or cornering load
    const cornerLoad = -Math.abs(this.leanAngle) * 0.042;
    const targetSusp = roadRipple + cornerLoad + THREE.MathUtils.clamp(-Math.abs(brakeInput) * 0.032, -0.05, 0);
    const stiffness = 128;
    const damping = 14.5;
    const springForce = (targetSusp - this.suspensionOffset) * stiffness - this.suspensionVel * damping;
    this.suspensionVel += springForce * dt;
    this.suspensionOffset = THREE.MathUtils.clamp(this.suspensionOffset + this.suspensionVel * dt, -0.095, 0.065);

    // Anti-stuck collision response against AI traffic (cars, SUVs, buses, trucks)
    if (trafficList && trafficList.length > 0 && this.impactCooldown <= 0) {
      const bikeHW = 0.44;
      const bikeHL = 1.05;

      for (const veh of trafficList) {
        const dx = this.x - veh.mesh.position.x;
        const dz = this.z - veh.mesh.position.z;
        const absX = Math.abs(dx);
        const absZ = Math.abs(dz);
        const minX = veh.halfWidth + bikeHW;
        const minZ = veh.halfLength + bikeHL;

        if (absX < minX && absZ < minZ) {
          const penX = minX - absX;
          const penZ = minZ - absZ;

          if (penX < penZ) {
            // Glancing side swipe — deflect cleanly sideways off vehicle flank
            const pushDir = dx >= 0 ? 1 : -1;
            this.x = veh.mesh.position.x + pushDir * (minX + 0.28);
            this.lateralVel = pushDir * 7.2;
            this.speedMs = Math.max(6, this.speedMs * 0.72);
            this.lastImpactSide = -pushDir;
          } else {
            // Rear-end / head-on contact — push out longitudinally and deflect slightly
            const sideDir = dx >= 0 ? 1 : -1;
            this.z = veh.mesh.position.z + (dz >= 0 ? minZ + 0.65 : -(minZ + 0.65));
            this.x = THREE.MathUtils.clamp(
              this.x + sideDir * 0.55,
              -outerLimit,
              outerLimit
            );
            this.lateralVel = sideDir * 4.5;
            this.speedMs = Math.max(4, Math.min(this.speedMs * 0.34, Math.abs(veh.speedMs) * 0.75));
            this.lastImpactSide = sideDir;
          }

          this.crashShake = 1.0;
          this.suspensionVel -= 1.05;
          this.impactCooldown = 0.72;
          this.integrity = Math.max(0, this.integrity - 35);
          this.crashCount += 1;
          this.lastEvent = 'impact';
          break;
        }

        // Near miss reward at speed (> 90 km/h within 1.25m gap)
        if (!veh.nearMissCounted && speedKmh > 90 && absZ < minZ + 0.85 && absX >= minX && absX < minX + 1.28) {
          veh.nearMissCounted = true;
          this.nearMisses += 1;
          this.nearMissToastTimer = 1.5;
          this.lastEvent = 'near_miss';
        }
      }
    }

    // Roadside shoulder obstacle collisions (cones/safety drums)
    if (obstacleList && obstacleList.length > 0 && this.impactCooldown <= 0) {
      const bikeHW = 0.46;
      const bikeHL = 1.02;
      for (const obs of obstacleList) {
        const dx = this.x - obs.x;
        const dz = this.z - obs.z;
        const minX = obs.halfWidth + bikeHW;
        const minZ = obs.halfLength + bikeHL;
        if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
          const pushDir = dx >= 0 ? 1 : -1;
          this.x = obs.x + pushDir * (minX + 0.2);
          this.lateralVel = pushDir * 5.2;
          this.speedMs = Math.max(4, this.speedMs * 0.65);
          this.crashShake = 0.65;
          this.suspensionVel -= 0.72;
          this.impactCooldown = 0.52;
          this.integrity = Math.max(0, this.integrity - 20);
          this.crashCount += 1;
          this.lastEvent = 'obstacle';
          this.lastImpactSide = -pushDir;
          break;
        }
      }
    }
  }

  getVisualSnapshot() {
    return {
      x: this.x,
      z: this.z,
      speedMs: this.speedMs,
      speedKmh: this.speedMs * 3.6,
      heading: this.heading,
      leanAngle: this.leanAngle,
      steerVisual: this.steerVisual,
      pitchAngle: this.pitchAngle,
      suspensionOffset: this.suspensionOffset,
      gear: this.gear,
      rpm: this.rpm,
      distanceKm: this.distanceKm,
      topSpeedKmh: this.topSpeedKmh,
      nearMisses: this.nearMisses,
      integrity: this.integrity,
      crashCount: this.crashCount,
      crashShake: this.crashShake,
      nearMissActive: this.nearMissToastTimer > 0,
      lastEvent: this.lastEvent,
      lastImpactSide: this.lastImpactSide,
    };
  }
}
