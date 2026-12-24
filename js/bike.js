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
      
