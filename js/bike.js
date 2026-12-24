/**
 * REAL BIKE SIMULATOR — Procedural 3D Sports Motorcycle & Articulated Rider
 * Composite multi-part geometry built with LatheGeometry, ExtrudeGeometry,
 * TubeGeometry, and PBR MeshPhysicalMaterial / MeshStandardMaterial.
 * Bike faces -Z with tire contact patch at y = 0.
 */

import * as THREE from 'three';
import { getBikeModel, getPaintPreset, getRimPreset, getVisorPreset } from './config.js';
import {
  createCarbonTexture,
  createContactShadowTexture,
  createDashboardDisplay,
  createGlowTexture,
  createLeatherTexture,
  createTireTreadTexture,
} from './textures.js';

export class SportBike {
  constructor(maxAniso = 8) {
    this.root = new THREE.Group();
    this.root.name = 'sport_bike_root';

    // Lean pivot stays at ground (y = 0) so tires remain planted during cornering
    this.leanGroup = new THREE.Group();
    this.root.add(this.leanGroup);

    // Pitch pivot around wheelbase center for braking dive / accel squat / wheelie
    this.pitchGroup = new THREE.Group();
    this.pitchGroup.position.set(0, 0.34, 0);
    this.leanGroup.add(this.pitchGroup);

    this.chassisGroup = new THREE.Group();
    this.chassisGroup.position.set(0, -0.34, 0);
    this.pitchGroup.add(this.chassisGroup);

    // Shared procedural textures
    this.carbonTex = createCarbonTexture(maxAniso);
    this.treadTex = createTireTreadTexture(maxAniso);
    this.leatherTex = createLeatherTexture(maxAniso);
    this.dashboard = createDashboardDisplay();
    this.glowTex = createGlowTexture('rgba(255,250,235,0.95)', 'rgba(255,235,190,0)');
    this.redGlowTex = createGlowTexture('rgba(255,60,60,0.95)', 'rgba(255,20,20,0)');

    // Customizable PBR materials
    this.mats = {
      paintPrimary: new THREE.MeshPhysicalMaterial({
        color: 0xc81d25,
        metalness: 0.62,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      paintSecondary: new THREE.MeshPhysicalMaterial({
        color: 0x1a1d24,
        metalness: 0.45,
        roughness: 0.32,
        clearcoat: 0.75,
        clearcoatRoughness: 0.14,
      }),
      paintAccent: new THREE.MeshStandardMaterial({
        color: 0xf3f4f6,
        metalness: 0.2,
        roughness: 0.28,
      }),
      carbon: new THREE.MeshPhysicalMaterial({
        map: this.carbonTex,
        metalness: 0.32,
        roughness: 0.36,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
      }),
      rim: new THREE.MeshPhysicalMaterial({
        color: 0xc89b3c,
        metalness: 0.9,
        roughness: 0.24,
        clearcoat: 0.45,
      }),
      tire: new THREE.MeshStandardMaterial({
        color: 0x1c1e22,
        bumpMap: this.treadTex,
        bumpScale: 0.012,
        roughness: 0.86,
        metalness: 0.04,
      }),
      rotor: new THREE.MeshStandardMaterial({
        color: 0xb0b7c2,
        metalness: 0.92,
        roughness: 0.28,
      }),
      caliper: new THREE.MeshStandardMaterial({
        color: 0xc89b3c,
        metalness: 0.72,
        roughness: 0.32,
      }),
      frameMetal: new THREE.MeshStandardMaterial({
        color: 0x2f353f,
        metalness: 0.82,
        roughness: 0.36,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.98,
        roughness: 0.08,
      }),
      goldFork: new THREE.MeshStandardMaterial({
        color: 0xc99c38,
        metalness: 0.92,
        roughness: 0.2,
      }),
      titanium: new THREE.MeshStandardMaterial({
        color: 0x8f8274,
        metalness: 0.88,
        roughness: 0.32,
      }),
      engineDark: new THREE.MeshStandardMaterial({
        color: 0x21252b,
        metalness: 0.68,
        roughness: 0.48,
      }),
      seatLeather: new THREE.MeshStandardMaterial({
        color: 0x1b1e24,
        map: this.leatherTex,
        roughness: 0.76,
        metalness: 0.05,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x141619,
        roughness: 0.92,
        metalness: 0.02,
      }),
      windscreen: new THREE.MeshPhysicalMaterial({
        color: 0x1b2430,
        metalness: 0.1,
        roughness: 0.06,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
      headlightLens: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff5db,
        emissiveIntensity: 1.6,
        roughness: 0.1,
        metalness: 0.2,
      }),
      drlStrip: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xe6f2ff,
        emissiveIntensity: 2.2,
        roughness: 0.1,
      }),
      tailLight: new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        emissive: 0xff1e24,
        emissiveIntensity: 1.25,
        roughness: 0.15,
      }),
      turnSignal: new THREE.MeshStandardMaterial({
        color: 0x92400e,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.15,
        roughness: 0.25,
      }),
      riderSuit: new THREE.MeshStandardMaterial({
        color: 0x1a1d24,
        map: this.leatherTex,
        roughness: 0.68,
        metalness: 0.08,
      }),
      riderAccent: new THREE.MeshStandardMaterial({
        color: 0xc81d25,
        roughness: 0.48,
        metalness: 0.18,
      }),
      helmetShell: new THREE.MeshPhysicalMaterial({
        color: 0xe9ecef,
        metalness: 0.42,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
      helmetVisor: new THREE.MeshPhysicalMaterial({
        color: 0xc28f2c,
        emissive: 0x221502,
        metalness: 0.96,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
      }),
      dashScreen: new THREE.MeshBasicMaterial({
        map: this.dashboard.texture,
      }),
    };

    this.frontWheelRadius = 0.315;
    this.rearWheelRadius = 0.325;
    this.headlightsOn = true;

    this._buildContactShadow();
    this._buildPaddockStand();
    this._buildRearWheelAndSwingarm();
    this._buildFrameAndEngine();
    this._buildExhaustSystem();
    this._buildBodyworkAndTank();
    this._buildSteeringAssembly();
    this._buildCockpitAndLights();
    this._buildRider();
    this._buildHeadlightBeams();

    // Subtle cockpit eye anchor inside rider/chassis space
    this.cockpitAnchor = new THREE.Object3D();
    this.cockpitAnchor.position.set(0, 1.18, -0.14);
    this.chassisGroup.add(this.cockpitAnchor);

    // Enable crisp shadows on hero bike parts
    this.chassisGroup.traverse((obj) => {
      if (obj.isMesh && !obj.userData.noShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    this.currentModel = getBikeModel('apex_r1000');
  }

  _buildContactShadow() {
    const tex = createContactShadowTexture();
    const geo = new THREE.PlaneGeometry(1.55, 2.75);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.contactShadow = new THREE.Mesh(geo, mat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.02, 0.02);
    this.contactShadow.userData.noShadow = true;
    this.root.add(this.contactShadow);
  }

  _buildPaddockStand() {
    // Sleek racing rear paddock stand shown only on Start Menu & Garage
    this.standGroup = new THREE.Group();
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, metalness: 0.72, roughness: 0.34 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xc81d25, metalness: 0.3, roughness: 0.45 });

    const sidePtsL = [
      new THREE.Vector3(-0.26, 0.32, 0.72),
      new THREE.Vector3(-0.26, 0.09, 0.85),
      new THREE.Vector3(-0.26, 0.09, 1.28),
      new THREE.Vector3(0.26, 0.09, 1.28),
      new THREE.Vector3(0.26, 0.09, 0.85),
      new THREE.Vector3(0.26, 0.32, 0.72),
    ];
    const curve = new THREE.CatmullRomCurve3(sidePtsL, false, 'catmullrom', 0.14);
    const bar = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.018, 10, false), tubeMat);
    bar.castShadow = true;
    this.standGroup.add(bar);

    for (const s of [-1, 1]) {
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 16), wheelMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(s * 0.28, 0.042, 0.94);
      this.standGroup.add(caster);
    }

    this.standGroup.visible = false;
    this.root.add(this.standGroup);
  }

  _createWheel(radius, width, dualRotor = false) {
    const group = new THREE.Group();

    // Sculpted tire profile using LatheGeometry around Y axis, then rotated so axle is X
    const rimR = radius * 0.66;
    const hw = width * 0.5;
    const profile = [
      new THREE.Vector2(rimR - 0.01, -hw * 0.82),
      new THREE.Vector2(rimR + 0.015, -hw * 0.92),
      new THREE.Vector2(radius * 0.84, -hw * 1.0),
      new THREE.Vector2(radius * 0.95, -hw * 0.72),
      new THREE.Vector2(radius * 0.995, -hw * 0.3),
      new THREE.Vector2(radius, 0),
      new THREE.Vector2(radius * 0.995, hw * 0.3),
      new THREE.Vector2(radius * 0.95, hw * 0.72),
      new THREE.Vector2(radius * 0.84, hw * 1.0),
      new THREE.Vector2(rimR + 0.015, hw * 0.92),
      new THREE.Vector2(rimR - 0.01, hw * 0.82),
    ];
    const tireGeo = new THREE.LatheGeometry(profile, 36);
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, this.mats.tire);
    group.add(tire);

    // Outer alloy rim barrel
    const rimOuterGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.78, 32, 1, true);
    rimOuterGeo.rotateZ(Math.PI / 2);
    const rimOuter = new THREE.Mesh(rimOuterGeo, this.mats.rim);
    group.add(rimOuter);

    // Rim lip rings on both sides
    for (const s of [-1, 1]) {
      const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.012, 10, 32), this.mats.rim);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = s * (width * 0.39);
      group.add(lip);
    }

    // Center wheel hub
    const hubGeo = new THREE.CylinderGeometry(0.068, 0.068, width * 0.68, 20);
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, this.mats.engineDark);
    group.add(hub);

    // Forged Y-spoke alloy pattern (5 pairs = 10 spokes)
    const spokeCount = 5;
    for (let i = 0; i < spokeCount; i++) {
      const baseAngle = (i / spokeCount) * Math.PI * 2;
      for (const fork of [-0.14, 0.14]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, rimR - 0.055, 0.018), this.mats.rim);
        const angle = baseAngle + fork;
        const dist = (rimR + 0.055) * 0.5;
        spoke.position.set(0, Math.cos(angle) * dist, Math.sin(angle) * dist);
        spoke.rotation.x = -(angle - fork * 0.5);
        group.add(spoke);
      }
    }

    // Floating brake rotors
    const rotorSides = dualRotor ? [-1, 1] : [1];
    for (const s of rotorSides) {
      const rotorR = dualRotor ? radius * 0.51 : radius * 0.38;
      const rotorGeo = new THREE.RingGeometry(rotorR * 0.68, rotorR, 28);
      rotorGeo.rotateY(Math.PI / 2);
      const rotor = new THREE.Mesh(rotorGeo, this.mats.rotor);
      rotor.material.side = THREE.DoubleSide;
      rotor.position.x = s * (width * 0.48 + 0.012);
      group.add(rotor);

      // Inner rotor carrier
      const carrierGeo = new THREE.CylinderGeometry(rotorR * 0.68, rotorR * 0.68, 0.009, 18);
      carrierGeo.rotateZ(Math.PI / 2);
      const carrier = new THREE.Mesh(carrierGeo, this.mats.engineDark);
      carrier.position.x = s * (width * 0.48 + 0.012);
      group.add(carrier);
    }

    // Rear sprocket on left side if single-rotor rear wheel
    if (!dualRotor) {
      const sprocketGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.014, 24);
      sprocketGeo.rotateZ(Math.PI / 2);
      const sprocket = new THREE.Mesh(sprocketGeo, this.mats.goldFork);
      sprocket.position.x = -(width * 0.5 + 0.02);
      group.add(sprocket);
    }

    return group;
  }

  _buildRearWheelAndSwingarm() {
    this.rearWheel = this._createWheel(this.rearWheelRadius, 0.21, false);
    this.rearWheel.position.set(0, this.rearWheelRadius, 0.72);
    this.chassisGroup.add(this.rearWheel);

    // Sculpted aluminum twin-spar rear swingarm
    for (const s of [-1, 1]) {
      const armShape = new THREE.Shape();
      armShape.moveTo(0, -0.045);
      armShape.lineTo(0.56, -0.03);
      armShape.lineTo(0.56, 0.032);
      armShape.lineTo(0.16, 0.068);
      armShape.lineTo(0, 0.048);
      armShape.closePath();

      const armGeo = new THREE.ExtrudeGeometry(armShape, {
        depth: 0.034,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      armGeo.rotateY(-Math.PI / 2);
      const arm = new THREE.Mesh(armGeo, this.mats.frameMetal);
      arm.position.set(s * 0.165 + 0.017, 0.34, 0.22);
      arm.rotation.x = 0.03;
      this.chassisGroup.add(arm);
    }

    // Rear monoshock spring
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 14), this.mats.paintPrimary);
    shock.position.set(0, 0.48, 0.32);
    shock.rotation.x = -0.35;
    this.chassisGroup.add(shock);

    // Rear hugger fender
    const huggerGeo = new THREE.CylinderGeometry(0.355, 0.355, 0.19, 18, 1, true, -0.3, 1.15);
    huggerGeo.rotateZ(Math.PI / 2);
    const hugger = new THREE.Mesh(huggerGeo, this.mats.carbon);
    hugger.material.side = THREE.DoubleSide;
    hugger.position.set(0, this.rearWheelRadius, 0.72);
    this.chassisGroup.add(hugger);

    // Drive chain on left side
    const chain = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.56), this.mats.engineDark);
    chain.position.set(-0.125, 0.39, 0.46);
    chain.rotation.x = 0.1;
    this.chassisGroup.add(chain);

    // Rear brake caliper
    const rearCaliper = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.068, 0.08), this.mats.caliper);
    rearCaliper.position.set(0.115, 0.42, 0.65);
    this.chassisGroup.add(rearCaliper);

    // Rear axle bolt
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 14), this.mats.chrome);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, this.rearWheelRadius, 0.72);
    this.chassisGroup.add(axle);
  }

  _buildFrameAndEngine() {
    // Central engine crankcase & cylinder bank
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.42), this.mats.engineDark);
    block.position.set(0, 0.44, 0.02);
    this.chassisGroup.add(block);

    const cylBank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.26), this.mats.frameMetal);
    cylBank.position.set(0, 0.58, -0.06);
    cylBank.rotation.x = -0.35;
    this.chassisGroup.add(cylBank);

    // Clutch & stator engine covers
    for (const s of [-1, 1]) {
      const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.042, 20), this.mats.engineDark);
      cover.rotation.z = Math.PI / 2;
      cover.position.set(s * 0.185, 0.43, 0.06);
      this.chassisGroup.add(cover);

      const boltRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 8, 16), this.mats.rotor);
      boltRing.rotation.y = Math.PI / 2;
      boltRing.position.set(s * 0.208, 0.43, 0.06);
      this.chassisGroup.add(boltRing);
    }

    // Twin-spar aluminum perimeter frame beams
    const sparShape = new THREE.Shape();
    sparShape.moveTo(-0.46, 0.79);
    sparShape.lineTo(-0.08, 0.75);
    sparShape.lineTo(0.24, 0.48);
    sparShape.lineTo(0.24, 0.36);
    sparShape.lineTo(0.14, 0.36);
    sparShape.lineTo(-0.10, 0.64);
    sparShape.lineTo(-0.45, 0.71);
    sparShape.closePath();

    const sparGeo = new THREE.ExtrudeGeometry(sparShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    sparGeo.rotateY(-Math.PI / 2);
    for (const s of [-1, 1]) {
      const spar = new THREE.Mesh(sparGeo, this.mats.frameMetal);
      spar.position.set(s * 0.18 + 0.016, 0, 0);
      this.chassisGroup.add(spar);
    }

    // Curved front radiator
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.26, 0.045), this.mats.engineDark);
    rad.position.set(0, 0.47, -0.34);
    rad.rotation.x = 0.28;
    this.chassisGroup.add(rad);

    // Rearset rider footpegs
    for (const s of [-1, 1]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 0.13), this.mats.frameMetal);
      bracket.position.set(s * 0.22, 0.39, 0.34);
      bracket.rotation.x = 0.45;
      this.chassisGroup.add(bracket);

      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.085, 10), this.mats.rotor);
      peg.rotation.z = Math.PI / 2;
      peg.position.set(s * 0.265, 0.36, 0.38);
      this.chassisGroup.add(peg);
    }
  }

  _buildExhaustSystem() {
    // 4-into-1 titanium exhaust headers curving under engine to right side muffler
    for (let i = 0; i < 4; i++) {
      const ox = -0.105 + i * 0.07;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, 0.56, -0.22),
        new THREE.Vector3(ox * 1.15, 0.36, -0.28),
        new THREE.Vector3(ox * 0.8 + 0.04, 0.23, -0.02),
        new THREE.Vector3(0.11, 0.24, 0.30),
      ]);
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.019, 8, false), this.mats.titanium);
      this.chassisGroup.add(pipe);
    }

    // Mid-pipe sweeping up to side-mount race can
    const midCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11, 0.24, 0.30),
      new THREE.Vector3(0.22, 0.28, 0.52),
      new THREE.Vector3(0.25, 0.42, 0.68),
    ]);
    const midPipe = new THREE.Mesh(new THREE.TubeGeometry(midCurve, 16, 0.032, 10, false), this.mats.titanium);
    this.chassisGroup.add(midPipe);

    // Swept carbon-tipped exhaust silencer
    const canGroup = new THREE.Group();
    canGroup.position.set(0.255, 0.49, 0.81);
    canGroup.rotation.x = Math.PI * 0.38;

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.38, 16), this.mats.titanium);
    canGroup.add(sleeve);

    const carbonCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.057, 0.085, 16), this.mats.carbon);
    carbonCap.position.y = 0.22;
    canGroup.add(carbonCap);

    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 14), this.mats.rubber);
    bore.position.y = 0.255;
    canGroup.add(bore);

    this.chassisGroup.add(canGroup);
  }

  _buildBodyworkAndTank() {
    this.bodyworkGroup = new THREE.Group();
    this.chassisGroup.add(this.bodyworkGroup);

    // Sculpted Fuel Tank
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.34, 0.78);
    tankShape.bezierCurveTo(-0.30, 0.99, -0.10, 1.07, 0.08, 1.03);
    tankShape.bezierCurveTo(0.22, 0.99, 0.28, 0.85, 0.30, 0.76);
    tankShape.lineTo(-0.32, 0.72);
    tankShape.closePath();

    const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.05,
      bevelSegments: 5,
    });
    tankGeo.center();
    tankGeo.rotateY(-Math.PI / 2);
    const tank = new THREE.Mesh(tankGeo, this.mats.paintPrimary);
    tank.position.set(0, 0.88, -0.02);
    this.bodyworkGroup.add(tank);

    // Secondary center tank stripe
    const tankStripe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.44), this.mats.paintSecondary);
    tankStripe.position.set(0, 1.055, -0.04);
    tankStripe.rotation.x = -0.14;
    this.bodyworkGroup.add(tankStripe);

    // Billet fuel filler cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 16), this.mats.rotor);
    cap.position.set(0, 1.072, -0.06);
    this.bodyworkGroup.add(cap);

    // Rider racing seat
    const seatShape = new THREE.Shape();
    seatShape.moveTo(0.18, 0.78);
    seatShape.lineTo(0.56, 0.76);
    seatShape.lineTo(0.59, 0.83);
    seatShape.lineTo(0.19, 0.84);
    seatShape.closePath();
    const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    seatGeo.center();
    seatGeo.rotateY(-Math.PI / 2);
    const seat = new THREE.Mesh(seatGeo, this.mats.seatLeather);
    seat.position.set(0, 0.79, 0.38);
    this.bodyworkGroup.add(seat);

    // Aggressive upswept tail section & rear seat cowl
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0.42, 0.75);
    tailShape.lineTo(0.58, 0.84);
    tailShape.bezierCurveTo(0.76, 0.96, 0.94, 1.02, 1.08, 1.01);
    tailShape.lineTo(0.98, 0.89);
    tailShape.lineTo(0.50, 0.72);
    tailShape.closePath();

    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    tailGeo.center();
    tailGeo.rotateY(-Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, this.mats.paintPrimary);
    tail.position.set(0, 0.90, 0.78);
    this.bodyworkGroup.add(tail);

    // Accent racing stripe on tail cowl
    const tailAccent = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.32), this.mats.paintAccent);
    tailAccent.position.set(0, 0.995, 0.82);
    tailAccent.rotation.x = -0.24;
    this.bodyworkGroup.add(tailAccent);

    // Under-tail license plate fender
    const fenderArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.022), this.mats.rubber);
    fenderArm.position.set(0, 0.76, 1.06);
    fenderArm.rotation.x = -0.52;
    this.bodyworkGroup.add(fenderArm);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.008), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    plate.position.set(0, 0.69, 1.12);
    plate.rotation.x = -0.48;
    this.bodyworkGroup.add(plate);

    // Sculpted side fairings (left & right aero panels)
    const fairingShape = new THREE.Shape();
    fairingShape.moveTo(-0.74, 0.76);
    fairingShape.bezierCurveTo(-0.62, 0.92, -0.38, 0.94, -0.22, 0.80);
    fairingShape.lineTo(-0.04, 0.52);
    fairingShape.lineTo(-0.16, 0.25);
    fairingShape.lineTo(-0.48, 0.27);
    fairingShape.bezierCurveTo(-0.66, 0.40, -0.74, 0.58, -0.74, 0.76);
    fairingShape.closePath();

    const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    fairingGeo.rotateY(-Math.PI / 2);

    this.winglets = [];
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(fairingGeo, this.mats.paintPrimary);
      side.position.set(s * 0.23 + 0.021, 0, 0);
      this.bodyworkGroup.add(side);

      // Contrast lower fairing graphic blade
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.46), this.mats.paintSecondary);
      blade.position.set(s * 0.272, 0.52, -0.34);
      blade.rotation.x = -0.45;
      this.bodyworkGroup.add(blade);

      // Crisp white accent stripe
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.52), this.mats.paintAccent);
      stripe.position.set(s * 0.28, 0.65, -0.38);
      stripe.rotation.x = -0.36;
      this.bodyworkGroup.add(stripe);

      // MotoGP-style carbon aero winglet
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.18), this.mats.carbon);
      wing.position.set(s * 0.29, 0.72, -0.60);
      wing.rotation.z = s * -0.18;
      wing.rotation.y = s * -0.14;
      wing.rotation.x = -0.22;
      this.bodyworkGroup.add(wing);
      this.winglets.push(wing);
    }

    // Belly pan lower cowl wrapping under exhaust
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.72), this.mats.paintSecondary);
    belly.position.set(0, 0.23, -0.10);
    this.bodyworkGroup.add(belly);

    // Track full-fairing parts so Strada 600 (naked streetfighter) can hide them cleanly
    this.fairedParts = [];
    this.superbikeParts = [];
    this.nakedParts = new THREE.Group();
    this.chassisGroup.add(this.nakedParts);

    // Move fairing blades/sides into fairedParts via tagging
    this.bodyworkGroup.children.forEach((child) => {
      if (child !== tank && child !== tankStripe && child !== cap && child !== seat && child !== tail && child !== tailAccent && child !== fenderArm && child !== plate) {
        this.fairedParts.push(child);
      }
    });

    // Aerodynamic front nose cowl
    const noseShape = new THREE.Shape();
    noseShape.moveTo(-0.24, 0.0);
    noseShape.lineTo(0.24, 0.0);
    noseShape.lineTo(0.19, 0.24);
    noseShape.lineTo(0.0, 0.32);
    noseShape.lineTo(-0.19, 0.24);
    noseShape.closePath();

    const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 4,
    });
    noseGeo.center();
    const nose = new THREE.Mesh(noseGeo, this.mats.paintPrimary);
    nose.position.set(0, 0.85, -0.64);
    nose.rotation.x = 0.56;
    this.bodyworkGroup.add(nose);

    // Central Ram-Air intake duct recess
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.08), this.mats.rubber);
    duct.position.set(0, 0.785, -0.845);
    this.bodyworkGroup.add(duct);

    // Double-bubble tinted windscreen
    const screenGeo = new THREE.CylinderGeometry(0.21, 0.24, 0.40, 20, 1, true, -0.95, 1.9);
    const windscreen = new THREE.Mesh(screenGeo, this.mats.windscreen);
    windscreen.material.side = THREE.DoubleSide;
    windscreen.position.set(0, 1.07, -0.58);
    windscreen.rotation.x = -0.86;
    windscreen.rotation.y = Math.PI;
    windscreen.userData.noShadow = true;
    this.bodyworkGroup.add(windscreen);

    // Wing mirrors on fairing stalks
    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.028), this.mats.carbon);
      stalk.position.set(s * 0.25, 1.08, -0.58);
      stalk.rotation.z = s * -0.52;
      this.bodyworkGroup.add(stalk);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.068, 0.048), this.mats.paintSecondary);
      housing.position.set(s * 0.34, 1.135, -0.58);
      housing.rotation.y = s * -0.22;
      this.bodyworkGroup.add(housing);

      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.052), this.mats.chrome);
      mirrorGlass.position.set(s * 0.34, 1.135, -0.554);
      mirrorGlass.rotation.y = s * -0.22;
      this.bodyworkGroup.add(mirrorGlass);
      this.fairedParts.push(stalk, housing, mirrorGlass);
    }

    // Track nose cowl, duct, and windscreen as faired parts
    this.fairedParts.push(nose, duct, windscreen);

    // 1. NAKED STREETFIGHTER parts (Strada 600) — exposed radiator shrouds, round twin-pod headlight, flyscreen
    const podHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.15, 18), this.mats.engineDark);
    podHousing.rotation.x = Math.PI / 2;
    podHousing.position.set(0, 0.86, -0.66);
    this.nakedParts.add(podHousing);

    const ringBezel = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 10, 24), this.mats.paintAccent);
    ringBezel.position.set(0, 0.86, -0.735);
    this.nakedParts.add(ringBezel);

    const roundLens = new THREE.Mesh(new THREE.CircleGeometry(0.106, 22), this.mats.headlightLens);
    roundLens.rotation.y = Math.PI;
    roundLens.position.set(0, 0.86, -0.736);
    this.nakedParts.add(roundLens);

    const flyScreen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.018), this.mats.carbon);
    flyScreen.position.set(0, 1.03, -0.62);
    flyScreen.rotation.x = -0.55;
    this.nakedParts.add(flyScreen);

    for (const s of [-1, 1]) {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.34), this.mats.paintPrimary);
      shroud.position.set(s * 0.21, 0.72, -0.34);
      shroud.rotation.x = 0.28;
      shroud.rotation.z = s * -0.14;
      this.nakedParts.add(shroud);

      const frameTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), this.mats.paintAccent);
      frameTube.position.set(s * 0.195, 0.62, -0.14);
      frameTube.rotation.x = 1.08;
      this.nakedParts.add(frameTube);

      const barMirrorStalk = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.12, 0.016), this.mats.engineDark);
      barMirrorStalk.position.set(s * 0.34, 1.03, -0.44);
      barMirrorStalk.rotation.z = s * -0.35;
      this.nakedParts.add(barMirrorStalk);

      const barMirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 16), this.mats.engineDark);
      barMirrorHead.rotation.x = Math.PI / 2;
      barMirrorHead.position.set(s * 0.39, 1.08, -0.44);
      this.nakedParts.add(barMirrorHead);
    }
    this.nakedParts.visible = false;

    // 2. SUPERBIKE flagship aero kit (Apex R1000) — bi-plane lower wings, tail spoiler, left-side twin tip
    for (const s of [-1, 1]) {
      const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.22), this.mats.carbon);
      lowerWing.position.set(s * 0.31, 0.60, -0.58);
      lowerWing.rotation.z = s * -0.22;
      lowerWing.rotation.x = -0.28;
      this.bodyworkGroup.add(lowerWing);
      this.superbikeParts.push(lowerWing);

      const wingEndplate = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.15, 0.20), this.mats.paintAccent);
      wingEndplate.position.set(s * 0.39, 0.66, -0.59);
      this.bodyworkGroup.add(wingEndplate);
      this.superbikeParts.push(wingEndplate);
    }
    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.11), this.mats.carbon);
    rearWing.position.set(0, 1.05, 0.96);
    rearWing.rotation.x = 0.24;
    this.bodyworkGroup.add(rearWing);
    this.superbikeParts.push(rearWing);

    const dualCan = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.36, 16), this.mats.titanium);
    dualCan.position.set(-0.255, 0.49, 0.81);
    dualCan.rotation.x = Math.PI * 0.38;
    this.bodyworkGroup.add(dualCan);
    this.superbikeParts.push(dualCan);
    this.superbikeParts.forEach((p) => { p.visible = false; });
  }

  _buildSteeringAssembly() {
    // Steering column pivots around steering head tube angled at 24° rake
    this.steeringPivot = new THREE.Group();
    this.steeringPivot.position.set(0, 0.80, -0.44);
    this.steeringPivot.rotation.x = 0.36; // fork rake angle
    this.chassisGroup.add(this.steeringPivot);

    // Inner counter-rotated group keeps handlebars/wheel properly aligned
    this.steerGroup = new THREE.Group();
    this.steeringPivot.add(this.steerGroup);

    // Top & bottom triple clamps (yokes)
    for (const hy of [0.10, -0.10]) {
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.10), this.mats.frameMetal);
      yoke.position.set(0, hy, -0.02);
      this.steerGroup.add(yoke);
    }

    // Inverted USD Golden Fork Tubes + Lower Chrome Stanchions
    for (const s of [-1, 1]) {
      const upperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.42, 16), this.mats.goldFork);
      upperTube.position.set(s * 0.118, -0.08, -0.03);
      this.steerGroup.add(upperTube);

      const lowerSlider = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.32, 14), this.mats.chrome);
      lowerSlider.position.set(s * 0.118, -0.40, -0.03);
      this.steerGroup.add(lowerSlider);

      // Fork foot & radial brake caliper
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 0.075), this.mats.frameMetal);
      foot.position.set(s * 0.118, -0.525, -0.03);
      this.steerGroup.add(foot);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.095, 0.075), this.mats.caliper);
      caliper.position.set(s * 0.11, -0.47, 0.09);
      this.steerGroup.add(caliper);
    }

    // Carbon front fender hugging front wheel
    const fenderGeo = new THREE.CylinderGeometry(0.345, 0.345, 0.14, 20, 1, true, -0.9, 1.85);
    fenderGeo.rotateZ(Math.PI / 2);
    const fender = new THREE.Mesh(fenderGeo, this.mats.carbon);
    fender.material.side = THREE.DoubleSide;
    fender.position.set(0, -0.52, -0.04);
    fender.rotation.x = -0.36;
    this.steerGroup.add(fender);

    // Front wheel placed directly along fork axis so it meets ground at y = 0
    this.frontWheel = this._createWheel(this.frontWheelRadius, 0.14, true);
    this.frontWheel.position.set(0, -0.52, -0.04);
    this.frontWheel.rotation.x = -0.36;
    this.steerGroup.add(this.frontWheel);

    // Front axle bolt
    const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.27, 14), this.mats.chrome);
    frontAxle.rotation.z = Math.PI / 2;
    frontAxle.position.set(0, -0.52, -0.04);
    this.steerGroup.add(frontAxle);

    // Clip-on sport handlebars, rubber grips, levers & brake fluid cup
    for (const s of [-1, 1]) {
      const barGroup = new THREE.Group();
      barGroup.position.set(s * 0.125, 0.11, 0.01);
      barGroup.rotation.y = s * -0.34;
      barGroup.rotation.z = s * -0.14;

      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.26, 12), this.mats.frameMetal);
      bar.rotation.z = Math.PI / 2;
      bar.position.x = s * 0.12;
      barGroup.add(bar);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), this.mats.rubber);
      grip.rotation.z = Math.PI / 2;
      grip.position.x = s * 0.19;
      barGroup.add(grip);

      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.016), this.mats.rotor);
      lever.position.set(s * 0.18, -0.004, -0.052);
      lever.rotation.y = s * 0.18;
      barGroup.add(lever);

      const barEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.025, 12), this.mats.paintPrimary);
      barEnd.rotation.z = Math.PI / 2;
      barEnd.position.x = s * 0.265;
      barGroup.add(barEnd);

      this.steerGroup.add(barGroup);
    }

    // Small brake fluid reservoir on right clip-on
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.04, 12), this.mats.windscreen);
    cup.position.set(0.20, 0.155, -0.05);
    this.steerGroup.add(cup);
  }

  _buildCockpitAndLights() {
    // Live TFT Digital Instrument Cluster behind windscreen
    const dashBezel = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.098, 0.024), this.mats.rubber);
    dashBezel.position.set(0, 0.995, -0.535);
    dashBezel.rotation.x = -0.46;
    this.chassisGroup.add(dashBezel);

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.168, 0.082), this.mats.dashScreen);
    screenMesh.position.set(0, 0.998, -0.522);
    screenMesh.rotation.x = -0.46;
    screenMesh.userData.noShadow = true;
    this.chassisGroup.add(screenMesh);

    // Twin angular LED headlights + DRL brow strips
    this.headlightSprites = [];
    this.sportHeadlightMeshes = [];
    for (const s of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.046, 0.03), this.mats.headlightLens);
      lens.position.set(s * 0.125, 0.805, -0.825);
      lens.rotation.y = s * -0.26;
      lens.rotation.z = s * 0.14;
      this.chassisGroup.add(lens);
      this.sportHeadlightMeshes.push(lens);

      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.02), this.mats.drlStrip);
      drl.position.set(s * 0.13, 0.842, -0.818);
      drl.rotation.y = s * -0.26;
      drl.rotation.z = s * 0.22;
      this.chassisGroup.add(drl);
      this.sportHeadlightMeshes.push(drl);

      const spriteMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xfff4d6,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glow = new THREE.Sprite(spriteMat);
      glow.position.set(s * 0.13, 0.805, -0.86);
      glow.scale.set(0.45, 0.35, 1);
      glow.userData.noShadow = true;
      this.chassisGroup.add(glow);
      this.headlightSprites.push(glow);
    }

    // Rear signature LED taillight + brake glow sprite
    const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.025), this.mats.tailLight);
    tailLed.position.set(0, 0.945, 1.045);
    tailLed.rotation.x = 0.22;
    this.chassisGroup.add(tailLed);

    const tailGlowMat = new THREE.SpriteMaterial({
      map: this.redGlowTex,
      color: 0xff2a2a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.tailGlowSprite = new THREE.Sprite(tailGlowMat);
    this.tailGlowSprite.position.set(0, 0.945, 1.08);
    this.tailGlowSprite.scale.set(0.55, 0.32, 1);
    this.tailGlowSprite.userData.noShadow = true;
    this.chassisGroup.add(this.tailGlowSprite);

    // Rear turn signal stalks
    for (const s of [-1, 1]) {
      const sig = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.026), this.mats.turnSignal);
      sig.position.set(s * 0.125, 0.77, 1.05);
      this.chassisGroup.add(sig);
    }
  }

  _buildHeadlightBeams() {
    // Dynamic SpotLight shining down the highway in Dusk/Night mode
    this.headlightSpot = new THREE.SpotLight(0xfff1d4, 0, 58, Math.PI * 0.24, 0.55, 1.2);
    this.headlightSpot.position.set(0, 0.84, -0.82);
    this.headlightSpot.target.position.set(0, -0.2, -26);
    this.headlightSpot.castShadow = false;
    this.chassisGroup.add(this.headlightSpot);
    this.chassisGroup.add(this.headlightSpot.target);

    // Subtle volumetric-like road beam cone for crisp night readability
    const coneGeo = new THREE.ConeGeometry(4.2, 20, 20, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, -10);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff3d1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.lightBeamMesh = new THREE.Mesh(coneGeo, coneMat);
    this.lightBeamMesh.position.set(0, 0.78, -0.85);
    this.lightBeamMesh.rotation.x = -0.05;
    this.lightBeamMesh.userData.noShadow = true;
    this.chassisGroup.add(this.lightBeamMesh);
  }

  _buildRider() {
    // Articulated sportbike rider leaning dynamically in turns & tucking at high speed
    this.riderRoot = new THREE.Group();
    this.riderRoot.position.set(0, 0.83, 0.34);
    this.chassisGroup.add(this.riderRoot);

    // Pelvis / hips seated on saddle
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.16, 0.24), this.mats.riderSuit);
    hips.position.set(0, 0.06, 0.04);
    this.riderRoot.add(hips);

    // Legs & boots gripping tank / resting on rearset pegs
    for (const s of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 6, 12), this.mats.riderSuit);
      thigh.position.set(s * 0.165, 0.02, -0.14);
      thigh.rotation.x = -Math.PI * 0.42;
      thigh.rotation.z = s * 0.12;
      this.riderRoot.add(thigh);

      const kneeSlider = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.088), this.mats.riderAccent);
      kneeSlider.position.set(s * 0.23, -0.04, -0.25);
      this.riderRoot.add(kneeSlider);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.28, 6, 12), this.mats.riderSuit);
      shin.position.set(s * 0.20, -0.22, -0.12);
      shin.rotation.x = Math.PI * 0.28;
      this.riderRoot.add(shin);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.08, 0.20), this.mats.rubber);
      boot.position.set(s * 0.24, -0.40, 0.02);
      boot.rotation.x = 0.15;
      this.riderRoot.add(boot);
    }

    // Upper torso group tilts forward for aerodynamic tuck & shifts laterally in leans
    this.riderTorso = new THREE.Group();
    this.riderTorso.position.set(0, 0.12, 0.0);
    this.riderRoot.add(this.riderTorso);

    // Racing leather chest & back
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 8, 14), this.mats.riderSuit);
    chest.scale.set(1.12, 1.0, 0.78);
    chest.position.set(0, 0.24, -0.18);
    chest.rotation.x = -0.92;
    this.riderTorso.add(chest);

    // Accent shoulder/chest aero hump
    const backHump = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 6, 12), this.mats.riderAccent);
    backHump.position.set(0, 0.34, -0.06);
    backHump.rotation.x = -0.96;
    this.riderTorso.add(backHump);

    // Arms reaching forward to clip-on handlebars
    for (const s of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), this.mats.riderAccent);
      shoulder.position.set(s * 0.20, 0.36, -0.32);
      this.riderTorso.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.20, 6, 10), this.mats.riderSuit);
      upperArm.position.set(s * 0.245, 0.26, -0.44);
      upperArm.rotation.x = -0.85;
      upperArm.rotation.z = s * -0.18;
      this.riderTorso.add(upperArm);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.20, 6, 10), this.mats.riderSuit);
      forearm.position.set(s * 0.255, 0.14, -0.58);
      forearm.rotation.x = -1.25;
      forearm.rotation.z = s * -0.10;
      this.riderTorso.add(forearm);

      const glove = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.085), this.mats.riderAccent);
      glove.position.set(s * 0.24, 0.08, -0.68);
      this.riderTorso.add(glove);
    }

    // Full-face aerodynamic racing helmet
    this.helmetGroup = new THREE.Group();
    this.helmetGroup.position.set(0, 0.50, -0.40);
    this.riderTorso.add(this.helmetGroup);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), this.mats.helmetShell);
    shell.scale.set(0.95, 1.0, 1.16);
    this.helmetGroup.add(shell);

    // Sculpted chin bar
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.095, 0.12), this.mats.helmetShell);
    chin.position.set(0, -0.068, -0.105);
    this.helmetGroup.add(chin);

    // Glossy iridium visor
    const visorGeo = new THREE.SphereGeometry(0.148, 18, 14, -Math.PI * 0.84, Math.PI * 0.68, Math.PI * 0.3, Math.PI * 0.32);
    const visor = new THREE.Mesh(visorGeo, this.mats.helmetVisor);
    visor.scale.set(0.95, 1.0, 1.16);
    visor.rotation.y = Math.PI * 0.5;
    this.helmetGroup.add(visor);

    // Rear helmet aero spoiler
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.095), this.mats.paintSecondary);
    spoiler.position.set(0, 0.055, 0.145);
    spoiler.rotation.x = 0.28;
    this.helmetGroup.add(spoiler);

    // Racing stripe across top of helmet
    const hStripe = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.015, 0.22), this.mats.riderAccent);
    hStripe.position.set(0, 0.142, 0.01);
    this.helmetGroup.add(hStripe);
  }

  applyCustomization({ bikeId, paintId, rimId, visorId }) {
    const model = getBikeModel(bikeId);
    const paint = getPaintPreset(paintId);
    const rim = getRimPreset(rimId);
    const visor = getVisorPreset(visorId);

    this.currentModel = model;

    this.mats.paintPrimary.color.set(paint.primary);
    this.mats.paintPrimary.metalness = paint.metalness;
    this.mats.paintPrimary.roughness = paint.roughness;
    this.mats.paintSecondary.color.set(paint.secondary);
    this.mats.paintAccent.color.set(paint.accent);
    this.mats.riderAccent.color.set(paint.primary);

    this.mats.rim.color.set(rim.color);
    this.mats.rim.metalness = rim.metalness;
    this.mats.rim.roughness = rim.roughness;
    this.mats.caliper.color.set(rim.id === 'matte_black' ? paint.primary : rim.color);

    this.mats.helmetVisor.color.set(visor.color);
    this.mats.helmetVisor.emissive.set(visor.emissive);
    this.mats.helmetVisor.roughness = visor.roughness;
    this.mats.helmetVisor.metalness = visor.metalness;

    // Distinct 3D silhouette & aero kit per motorcycle model
    const style = model.bodyStyle || 'supersport';
    const isNaked = style === 'naked';
    const isSuper = style === 'superbike';

    this.fairedParts.forEach((p) => {
      p.visible = !isNaked;
    });
    this.nakedParts.visible = isNaked;
    this.sportHeadlightMeshes.forEach((m) => {
      m.visible = !isNaked;
    });
    this.headlightSprites.forEach((sp, idx) => {
      if (isNaked) {
        sp.position.set(0, 0.86, -0.78);
        sp.scale.set(idx === 0 ? 0.56 : 0.01, idx === 0 ? 0.52 : 0.01, 1);
      } else {
        const s = idx === 0 ? -1 : 1;
        sp.position.set(s * 0.13, 0.805, -0.86);
        sp.scale.set(0.45, 0.35, 1);
      }
    });
    this.superbikeParts.forEach((p) => {
      p.visible = isSuper;
    });

    const wingScale = isSuper ? 1.2 : style === 'supersport' ? 0.88 : 0.0;
    this.winglets.forEach((w) => {
      w.visible = !isNaked && wingScale > 0.1;
      w.scale.set(wingScale, 1, wingScale);
    });

    // Subtle visual stance difference across the three bikes
    this.bodyworkGroup.scale.set(isSuper ? 1.07 : isNaked ? 0.94 : 0.99, 1, isSuper ? 1.03 : 1.0);
    this.rearWheel.scale.set(isSuper ? 1.12 : isNaked ? 0.94 : 1.02, 1, 1);
    this.riderBaseTuck = isNaked ? -0.14 : isSuper ? 0.06 : 0.0;
  }

  setShowroomMode(enabled) {
    this.standGroup.visible = enabled;
    // Slight lean-back upright stance when on paddock stand
    if (enabled) {
      this.leanGroup.rotation.z = 0;
      this.pitchGroup.rotation.x = 0;
      this.steerGroup.rotation.y = 0.08;
      this.riderRoot.visible = true;
    }
  }

  setRiderVisible(visible) {
    this.riderRoot.visible = visible;
  }

  setHeadlights(on, nightFactor = 0) {
    this.headlightsOn = on;
    this.mats.headlightLens.emissiveIntensity = on ? 2.4 : 0.25;
    this.mats.drlStrip.emissiveIntensity = on ? 2.8 : 0.9;
    this.headlightSprites.forEach((sp) => {
      sp.material.opacity = on ? 0.45 + nightFactor * 0.45 : 0.08;
    });

    if (this.headlightSpot) {
      this.headlightSpot.intensity = on ? 2.0 + nightFactor * 26.0 : 0.0;
    }
    if (this.lightBeamMesh) {
      this.lightBeamMesh.material.opacity = on ? nightFactor * 0.095 : 0.0;
    }
  }

  updateVisuals({
    speedMs = 0,
    leanAngle = 0,
    steerVisual = 0,
    pitchAngle = 0,
    suspensionOffset = 0,
    braking = 0,
    tuck = 0,
    rpm = 1400,
    gear = 1,
    unit = 'kmh',
    nightFactor = 0,
    dt = 0.016,
  }) {
    // Rotate wheels accurately based on forward velocity
    const frontDelta = (speedMs / this.frontWheelRadius) * dt;
    const rearDelta = (speedMs / this.rearWheelRadius) * dt;
    this.frontWheel.rotation.x -= frontDelta;
    this.rearWheel.rotation.x -= rearDelta;

    // Smooth lean, pitch, and vertical suspension travel (keeps bottom tire patch grounded at y = 0)
    this.leanGroup.rotation.z = leanAngle;
    this.pitchGroup.rotation.x = pitchAngle;
    this.pitchGroup.position.y = 0.34 + suspensionOffset;
    this.steerGroup.rotation.y = steerVisual;

    // Subtle rider articulation: leans into corner, upright on naked streetfighter, tucked on superbike
    const speedTuck = Math.min(1, Math.max(tuck, (speedMs * 3.6 - 110) / 160));
    const baseTuck = this.riderBaseTuck || 0;
    this.riderTorso.rotation.x = -(0.04 + Math.max(-0.14, baseTuck + speedTuck * 0.24));
    this.riderTorso.position.x = -leanAngle * 0.22;
    this.helmetGroup.rotation.x = Math.max(-0.06, baseTuck * 0.4 + speedTuck * 0.18);
    this.helmetGroup.rotation.z = leanAngle * 0.24;
    this.helmetGroup.rotation.y = steerVisual * 0.45;

    // Brake taillight intensity
    const brakeIntensity = 1.1 + braking * 3.8 + nightFactor * 0.8;
    this.mats.tailLight.emissiveIntensity = brakeIntensity;
    this.tailGlowSprite.material.opacity = 0.28 + braking * 0.56 + nightFactor * 0.16;
    this.tailGlowSprite.scale.setScalar(0.48 + braking * 0.28);

    // Subtle contact shadow offset with lean
    this.contactShadow.position.x = -leanAngle * 0.28;
    this.contactShadow.material.opacity = 0.54 - nightFactor * 0.22;

    // Update live TFT dashboard display
    this.dashboard.update({
      speedKmh: speedMs * 3.6,
      rpm,
      maxRpm: this.currentModel.maxRpm,
      redlineRpm: this.currentModel.redlineRpm,
      gear,
      unit,
      headlightsOn: this.headlightsOn,
    });
  }
}
