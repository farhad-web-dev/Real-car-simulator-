/**
 * REAL BIKE SIMULATOR — Endless 6-Lane Highway World (City, Bridge, Mountain Pass, Coastal)
 * Features biome-varied recycled chunks, suspension bridge with stay cables & bay water,
 * alpine cliff embankments, roadside obstacles, lane-based AI traffic (sedans, SUVs,
 * buses, trucks) with safe following spacing and spinning wheels.
 */

import * as THREE from 'three';
import { HIGHWAY_ZONES, ROAD_CONFIG, TIME_PRESETS, TRAFFIC_TYPES } from './config.js';
import {
  createBuildingFacadeSet,
  createContactShadowTexture,
  createGlowTexture,
  createGroundTexture,
  createHighwaySignTexture,
  createHighwayTextures,
  createRockTexture,
  createShowroomPlatformTexture,
  createWaterTexture,
} from './textures.js';

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class HighwayWorld {
  constructor(scene, maxAniso = 8) {
    this.scene = scene;
    this.maxAniso = maxAniso;
    this.chunks = [];
    this.trafficPool = [];
    this.activeTraffic = [];
    this.activeObstacles = [];
    this.buildingMaterials = [];
    this.contactShadowTex = createContactShadowTexture();
    this.glowTex = createGlowTexture('rgba(255,248,225,0.9)', 'rgba(255,230,170,0)');

    this.fogScale = 1.0;
    this.lightState = null;
    this.lightTarget = null;
    this.coinPool = [];
    this.coinSpin = 0;
    this.checkpointActive = false;
    this.checkpointZ = -280;

    this._buildSkyDome();
    this._buildLightingRig();
    this._buildSharedMaterials();
    this._buildMountainRing();
    this._buildHighwayChunks();
    this._buildShowroomPlatform();
    this._buildTrafficPool(24);
    this._buildCoinPool(18);
    this._buildCheckpointArch();
  }

  _buildSkyDome() {
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#244b7a') },
      uMidColor: { value: new THREE.Color('#7aa0be') },
      uHorizonColor: { value: new THREE.Color('#f2c191') },
      uSunDir: { value: new THREE.Vector3(-0.4, 0.25, -0.88).normalize() },
      uSunColor: { value: new THREE.Color('#fff4dc') },
      uStarsOpacity: { value: 0.0 },
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uStarsOpacity;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
          col = mix(col, uTopColor, smoothstep(0.20, 0.85, h));

          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 12.0) * 0.28;
          col += uSunColor * smoothstep(0.9965, 0.9991, sunDot) * 1.15;

          if (uStarsOpacity > 0.01 && dir.y > 0.06) {
            vec2 grid = floor(dir.xz / max(0.15, dir.y) * 110.0);
            float n = hash(grid);
            if (n > 0.992) {
              float tw = 0.6 + 0.4 * fract(n * 73.1);
              col += vec3(0.85, 0.91, 1.0) * uStarsOpacity * tw * smoothstep(0.06, 0.35, dir.y);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(780, 32, 20), skyMat);
    this.scene.add(this.skyDome);

    this.cloudGroup = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xfff1e0,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      fog: false,
    });
    const rand = seededRand(901);
    for (let i = 0; i < 22; i++) {
      const puff = new THREE.Group();
      const clusterCount = 2 + Math.floor(rand() * 3);
      for (let c = 0; c < clusterCount; c++) {
        const w = 36 + rand() * 58;
        const h = 4 + rand() * 6;
        const d = 22 + rand() * 32;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.cloudMat);
        mesh.position.set((c - 1) * 24, rand() * 3, (rand() - 0.5) * 14);
        puff.add(mesh);
      }
      const angle = (i / 22) * Math.PI * 2;
      const dist = 260 + rand() * 240;
      puff.position.set(Math.cos(angle) * dist, 128 + rand() * 48, Math.sin(angle) * dist);
      puff.lookAt(0, puff.position.y, 0);
      this.cloudGroup.add(puff);
    }
    this.scene.add(this.cloudGroup);
  }

  _buildLightingRig() {
    this.hemiLight = new THREE.HemisphereLight(0x98c1e6, 0x594a3c, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe0b2, 2.55);
    this.sunLight.position.set(-40, 48, -60);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 175;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9fc5f8, 0.72);
    this.rimLight.position.set(42, 28, 35);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);
  }

  _buildSharedMaterials() {
    const roadTex = createHighwayTextures(this.maxAniso);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: roadTex.map,
      roughnessMap: roadTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    });

    const groundTex = createGroundTexture(this.maxAniso);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.95,
      metalness: 0.0,
    });

    this.waterTex = createWaterTexture(this.maxAniso);
    this.waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x3b82b6,
      roughness: 0.16,
      metalness: 0.45,
    });

    const rockTex = createRockTexture(this.maxAniso);
    this.rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      roughness: 0.92,
      metalness: 0.04,
    });

    this.concreteMat = new THREE.MeshStandardMaterial({
      color: 0x8a8f96,
      roughness: 0.85,
      metalness: 0.05,
    });

    this.bridgeSteelMat = new THREE.MeshStandardMaterial({
      color: 0xbac3cd,
      roughness: 0.36,
      metalness: 0.76,
    });

    this.bridgeCableMat = new THREE.MeshStandardMaterial({
      color: 0xd1d8e0,
      roughness: 0.3,
      metalness: 0.86,
    });

    this.guardrailMat = new THREE.MeshStandardMaterial({
      color: 0x9aa3ad,
      roughness: 0.42,
      metalness: 0.78,
    });

    this.poleMat = new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.48,
      metalness: 0.72,
    });

    this.bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      emissive: 0xffd280,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });

    this.lampGlowMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffd596,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.roofMat = new THREE.MeshStandardMaterial({
      color: 0x343a44,
      roughness: 0.82,
      metalness: 0.15,
    });

    this.coneMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.55,
      metalness: 0.05,
    });

    this.coneStripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfff1d6,
      emissiveIntensity: 0.15,
      roughness: 0.35,
    });

    this.jointMat = new THREE.MeshStandardMaterial({
      color: 0x262a31,
      roughness: 0.7,
      metalness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    for (let i = 0; i < 5; i++) {
      const f = createBuildingFacadeSet(i, this.maxAniso);
      const mat = new THREE.MeshStandardMaterial({
        map: f.map,
        emissiveMap: f.emissiveMap,
        emissive: new THREE.Color(0xffdfa8),
        emissiveIntensity: 0.14,
        roughness: 0.56 - (i % 2) * 0.18,
        metalness: i % 2 === 0 ? 0.34 : 0.12,
      });
      this.buildingMaterials.push(mat);
    }

    this.trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.94, metalness: 0.0 });
    this.foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });

    this.signGantryLabels = [
      ['DOWNTOWN', 'Financial District · 6 Lanes', '2 KM'],
      ['BAYSIDE BRIDGE', 'Harbor Crossing · 110 KM/H', '4 KM'],
      ['NORTH RIDGE', 'Mountain Pass · Scenic Loop', '7 KM'],
      ['COASTAL HWY', 'Ocean Overlook · Route 1', '10 KM'],
    ];
  }

  _buildMountainRing() {
    this.mountainGroup = new THREE.Group();
    const rand = seededRand(5150);

    const segments = 96;
    const rings = 4;
    const innerR = 305;
    const outerR = 620;

    const positions = [];
    const colors = [];
    const indices = [];
    const tmpCol = new THREE.Color();
    const lowCol = new THREE.Color(0x3a493c);
    const midCol = new THREE.Color(0x4b5563);
    const peakCol = new THREE.Color(0xcfd8e3);

    for (let r = 0; r <= rings; r++) {
      const tR = r / rings;
      const rad = THREE.MathUtils.lerp(innerR, outerR, tR);
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;

        const ridge =
          Math.sin(theta * 5.0 + 0.8) * 0.45 +
          Math.sin(theta * 11.0 + 2.1) * 0.30 +
          Math.cos(theta * 19.0 - 0.5) * 0.18 +
          0.55;
        const peakShape = Math.sin(tR * Math.PI);
        const zClear = Math.min(1, Math.abs(x) / 105 + 0.25);
        const h = r === 0 || r === rings ? -4 : Math.max(2, ridge * peakShape * 124 * zClear + rand() * 8);

        positions.push(x, h, z);
        const elev = Math.max(0, Math.min(1, h / 98));
        if (elev < 0.45) {
          tmpCol.copy(lowCol).lerp(midCol, elev / 0.45);
        } else {
          tmpCol.copy(midCol).lerp(peakCol, Math.min(1, (elev - 0.45) / 0.48));
        }
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }

    for (let r = 0; r < rings; r++) {
      for (let i = 0; i < segments; i++) {
        const a = r * (segments + 1) + i;
        const b = a + segments + 1;
        const c = a + 1;
        const d = b + 1;
        indices.push(a, c, b);
        indices.push(c, d, b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.04,
      flatShading: true,
    });

    this.mountainGroup.add(new THREE.Mesh(geo, mat));
    this.scene.add(this.mountainGroup);
  }

  _buildHighwayChunks() {
    const chunkLen = ROAD_CONFIG.chunkLength;
    const roadW = ROAD_CONFIG.totalHalfWidth * 2;
    const rand = seededRand(2026);

    const roadGeo = new THREE.PlaneGeometry(roadW, chunkLen);
    roadGeo.rotateX(-Math.PI / 2);

    const vergeGeo = new THREE.PlaneGeometry(340, chunkLen);
    vergeGeo.rotateX(-Math.PI / 2);

    const waterGeo = new THREE.PlaneGeometry(720, chunkLen);
    waterGeo.rotateX(-Math.PI / 2);

    const sidewalkGeo = new THREE.BoxGeometry(5.0, 0.22, chunkLen);
    const medianBarrierGeo = new THREE.BoxGeometry(0.62, 0.92, chunkLen);
    const railBeamGeo = new THREE.BoxGeometry(0.14, 0.34, chunkLen);
    const postGeo = new THREE.BoxGeometry(0.12, 0.85, 0.12);
    const refGeo = new THREE.BoxGeometry(0.68, 0.12, 0.25);
    const refMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const jointGeo = new THREE.PlaneGeometry(roadW - 1.2, 0.42);
    jointGeo.rotateX(-Math.PI / 2);

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 2.8, 7);
    trunkGeo.translate(0, 1.4, 0);
    const pineCrownGeo = new THREE.ConeGeometry(1.75, 5.4, 7);
    pineCrownGeo.translate(0, 4.7, 0);
    const leafCrownGeo = new THREE.IcosahedronGeometry(1.9, 1);
    leafCrownGeo.translate(0, 4.1, 0);

    const rockGeo = new THREE.DodecahedronGeometry(2.6, 0);

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < ROAD_CONFIG.chunkCount; i++) {
      const zone = HIGHWAY_ZONES[i % HIGHWAY_ZONES.length];
      const chunk = new THREE.Group();
      // Place chunk 0 centered around z=0, extending forward along -Z
      const zCenter = chunkLen * 0.25 - i * chunkLen;
      chunk.position.set(0, 0, zCenter);
      chunk.userData = { zone, obstacles: [], index: i };

      // 6-lane asphalt highway deck
      const road = new THREE.Mesh(roadGeo, this.roadMat);
      road.receiveShadow = true;
      road.castShadow = false;
      chunk.add(road);

      // Central concrete Jersey barrier & amber reflectors
      const median = new THREE.Mesh(medianBarrierGeo, this.concreteMat);
      median.position.set(0, 0.46, 0);
      median.receiveShadow = true;
      chunk.add(median);

      for (let rz = -chunkLen * 0.5 + 8; rz < chunkLen * 0.5; rz += 15) {
        const rf = new THREE.Mesh(refGeo, refMat);
        rf.position.set(0, 0.72, rz);
        chunk.add(rf);
      }

      // Guardrails & steel posts along outer highway flanks
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(railBeamGeo, this.guardrailMat);
        rail.position.set(s * (roadW * 0.5 + 0.16), 0.62, 0);
        chunk.add(rail);

        for (let pz = -chunkLen * 0.5 + 5; pz < chunkLen * 0.5; pz += 10) {
          const post = new THREE.Mesh(postGeo, this.poleMat);
          post.position.set(s * (roadW * 0.5 + 0.30), 0.42, pz);
          chunk.add(post);
        }
      }

      // Highway lamp posts every 30m
      for (let lz = -chunkLen * 0.5 + 15; lz < chunkLen * 0.5; lz += 30) {
        for (const s of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.2, 8), this.poleMat);
          pole.position.set(s * (roadW * 0.5 + 1.15), 4.6, lz);
          chunk.add(pole);

          const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.16), this.poleMat);
          arm.position.set(s * (roadW * 0.5 - 0.45), 9.15, lz);
          chunk.add(arm);

          const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.34), this.bulbMat);
          fixture.position.set(s * (roadW * 0.5 - 1.8), 9.02, lz);
          chunk.add(fixture);

          const glow = new THREE.Sprite(this.lampGlowMat);
          glow.position.set(s * (roadW * 0.5 - 1.8), 8.65, lz);
          glow.scale.set(5.2, 3.6, 1);
          chunk.add(glow);
        }
      }

      // Overhead directional gantry sign at the start of every zone pair
      if (i % 2 === 0) {
        const signData = this.signGantryLabels[Math.floor(i / 2) % this.signGantryLabels.length];
        const gantry = this._createGantry(roadW + 3.6, signData);
        gantry.position.set(0, 0, -24);
        chunk.add(gantry);
      }

      // Zone-specific scenery & structures
      if (zone.id === 'bridge') {
        this._populateBridgeChunk(chunk, chunkLen, roadW, waterGeo, jointGeo);
      } else {
        // Solid ground verges flanking the road
        const groundL = new THREE.Mesh(vergeGeo, this.groundMat);
        groundL.position.set(-(roadW * 0.5 + 170), -0.06, 0);
        groundL.receiveShadow = true;
        chunk.add(groundL);

        const groundR = new THREE.Mesh(vergeGeo, this.groundMat);
        groundR.position.set(roadW * 0.5 + 170, -0.06, 0);
        groundR.receiveShadow = true;
        chunk.add(groundR);

        if (zone.id === 'city') {
          this._populateCityChunk(chunk, chunkLen, roadW, sidewalkGeo, rand);
        } else if (zone.id === 'mountain') {
          this._populateMountainChunk(chunk, chunkLen, roadW, rockGeo, rand);
        } else {
          this._populateCoastalChunk(chunk, chunkLen, roadW, sidewalkGeo, rand);
        }
      }

      // Roadside shoulder safety cones/drums (outside driving lanes, physical obstacle!)
      if (i % 2 === 1 && zone.id !== 'bridge') {
        const side = i % 4 === 1 ? 1 : -1;
        const ox = side * (ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth + 1.05);
        for (let k = -1; k <= 1; k++) {
          const oz = k * 7.5 + (rand() - 0.5) * 1.2;
          const drum = this._createRoadDrum();
          drum.position.set(ox, 0, oz);
          chunk.add(drum);
          chunk.userData.obstacles.push({ localX: ox, localZ: oz, halfW: 0.42, halfL: 0.42 });
        }
      }

      // Instanced trees for non-bridge zones
      if (zone.id !== 'bridge') {
        this._populateTrees(chunk, chunkLen, roadW, zone.id, trunkGeo, pineCrownGeo, leafCrownGeo, dummy, tmpColor, rand);
      }

      this.scene.add(chunk);
      this.chunks.push(chunk);
    }
  }

  _populateBridgeChunk(chunk, chunkLen, roadW, waterGeo, jointGeo) {
    // Deep shimmering bay water beneath bridge deck
    const water = new THREE.Mesh(waterGeo, this.waterMat);
    water.position.set(0, -11.5, 0);
    water.receiveShadow = true;
    chunk.add(water);

    // Concrete deck underside fascia girders
    const deckBox = new THREE.Mesh(new THREE.BoxGeometry(roadW + 1.6, 2.2, chunkLen), this.concreteMat);
    deckBox.position.set(0, -1.14, 0);
    chunk.add(deckBox);

    // Support piers descending into the water
    for (const pz of [-chunkLen * 0.32, chunkLen * 0.32]) {
      for (const s of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 13.0, 4.4), this.concreteMat);
        pier.position.set(s * (roadW * 0.36), -7.2, pz);
        chunk.add(pier);
      }
    }

    // Bridge expansion joints (matches suspension thump cadence in main.js)
    for (const jz of [-chunkLen * 0.5 + 1.2, 0, chunkLen * 0.5 - 1.2]) {
      const joint = new THREE.Mesh(jointGeo, this.jointMat);
      joint.position.set(0, 0.015, jz);
      chunk.add(joint);
    }

    // Steel truss side railings along the bridge edge
    for (const s of [-1, 1]) {
      const x = s * (roadW * 0.5 + 0.72);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, chunkLen), this.bridgeSteelMat);
      topRail.position.set(x, 1.48, 0);
      chunk.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, chunkLen), this.bridgeSteelMat);
      midRail.position.set(x, 0.96, 0);
      chunk.add(midRail);

      for (let kz = -chunkLen * 0.5 + 6; kz < chunkLen * 0.5; kz += 12) {
        const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.55, 0.26), this.bridgeSteelMat);
        stanchion.position.set(x, 0.75, kz);
        chunk.add(stanchion);
      }
    }

    // Iconic Cable-Stayed Suspension Pylon Tower + fanning stay cables at chunk center
    const towerZ = 0;
    const towerH = 44;
    const towerX = roadW * 0.5 + 1.9;

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.2, towerH + 14, 2.8), this.bridgeSteelMat);
      leg.position.set(s * towerX, towerH * 0.5 - 7, towerZ);
      chunk.add(leg);

      // Fanning stay cables to bridge deck (4 forward, 4 back)
      for (let c = 1; c <= 4; c++) {
        const anchorY = 18 + c * 6.2;
        const deckZ = c * 15.5;
        for (const dir of [-1, 1]) {
          const p0 = new THREE.Vector3(s * towerX, anchorY, towerZ);
          const p1 = new THREE.Vector3(s * (roadW * 0.5 + 0.8), 1.1, towerZ + dir * deckZ);
          const dist = p0.distanceTo(p1);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, dist, 6), this.bridgeCableMat);
          cable.position.copy(p0).lerp(p1, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
          chunk.add(cable);
        }
      }
    }

    // Upper & mid cross-bracing portals tying both pylons across the highway
    for (const by of [18.5, 36.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(towerX * 2 + 2.2, 1.9, 2.4), this.bridgeSteelMat);
      beam.position.set(0, by, towerZ);
      chunk.add(beam);
    }
  }

  _populateCityChunk(chunk, chunkLen, roadW, sidewalkGeo, rand) {
    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(sidewalkGeo, this.concreteMat);
      sw.position.set(s * (roadW * 0.5 + 2.6), 0.08, 0);
      sw.receiveShadow = true;
      chunk.add(sw);

      let bz = -chunkLen * 0.5 + 14;
      while (bz < chunkLen * 0.5 - 14) {
        if (rand() < 0.18) {
          bz += 20 + rand() * 12;
          continue;
        }
        const bw = 16 + rand() * 18;
        const bd = 16 + rand() * 20;
        const bh = 24 + rand() * 58 + (rand() > 0.65 ? 36 : 0);
        const bx = s * (roadW * 0.5 + 22 + rand() * 32);
        const bGroup = this._createBuilding(bw, bh, bd, Math.floor(rand() * 5), rand);
        bGroup.position.set(bx, 0, bz);
        chunk.add(bGroup);

        if (rand() > 0.2) {
          const tower = this._createBuilding(20 + rand() * 24, 38 + rand() * 92, 20 + rand() * 24, Math.floor(rand() * 5), rand);
          tower.position.set(s * (roadW * 0.5 + 68 + rand() * 54), 0, bz + (rand() - 0.5) * 16);
          chunk.add(tower);
        }
        bz += bd + 8 + rand() * 9;
      }
    }
  }

  _populateMountainChunk(chunk, chunkLen, roadW, rockGeo, rand) {
    // Low stone retaining walls framing mountain road shoulders
    const wallGeo = new THREE.BoxGeometry(1.4, 2.6, chunkLen);
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, this.rockMat);
      wall.position.set(s * (roadW * 0.5 + 3.4), 1.2, 0);
      chunk.add(wall);

      // Layered dramatic alpine rock cliffs rising along both flanks
      for (let z = -chunkLen * 0.5 + 16; z < chunkLen * 0.5; z += 24) {
        const w = 24 + rand() * 20;
        const h = 18 + rand() * 28;
        const d = 28 + rand() * 16;
        const cliff = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.rockMat);
        cliff.position.set(s * (roadW * 0.5 + 18 + rand() * 14), h * 0.42 - 1, z);
        cliff.rotation.y = (rand() - 0.5) * 0.35;
        cliff.rotation.z = s * (0.08 + rand() * 0.14);
        chunk.add(cliff);

        // Secondary taller peak behind cliff face
        const peak = new THREE.Mesh(new THREE.ConeGeometry(26 + rand() * 18, 46 + rand() * 38, 6), this.rockMat);
        peak.position.set(s * (roadW * 0.5 + 56 + rand() * 38), 20 + rand() * 14, z + (rand() - 0.5) * 16);
        peak.rotation.y = rand() * Math.PI;
        chunk.add(peak);

        // Roadside boulders
        const b = new THREE.Mesh(rockGeo, this.rockMat);
        const sc = 0.65 + rand() * 0.9;
        b.scale.set(sc * 1.2, sc * 0.72, sc);
        b.position.set(s * (roadW * 0.5 + 6.5 + rand() * 6), 0.7 * sc, z + (rand() - 0.5) * 14);
        b.rotation.set(rand(), rand(), rand());
        chunk.add(b);
      }
    }
  }

  _populateCoastalChunk(chunk, chunkLen, roadW, sidewalkGeo, rand) {
    // Open coastal feel: water bay vista far to the left (-X), rolling low buildings far to the right (+X)
    const seaGeo = new THREE.PlaneGeometry(360, chunkLen);
    seaGeo.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(seaGeo, this.waterMat);
    sea.position.set(-(roadW * 0.5 + 215), -1.8, 0);
    chunk.add(sea);

    const sw = new THREE.Mesh(sidewalkGeo, this.concreteMat);
    sw.position.set(roadW * 0.5 + 2.6, 0.08, 0);
    chunk.add(sw);

    for (let bz = -chunkLen * 0.5 + 22; bz < chunkLen * 0.5 - 20; bz += 42 + rand() * 22) {
      const b = this._createBuilding(16 + rand() * 12, 12 + rand() * 24, 18 + rand() * 12, Math.floor(rand() * 5), rand);
      b.position.set(roadW * 0.5 + 32 + rand() * 34, 0, bz);
      chunk.add(b);
    }
  }

  _populateTrees(chunk, chunkLen, roadW, zoneId, trunkGeo, pineCrownGeo, leafCrownGeo, dummy, tmpColor, rand) {
    const countPerSide = zoneId === 'mountain' ? 24 : 14;
    const treePositions = [];
    for (const s of [-1, 1]) {
      // Keep coastal ocean side lighter on trees
      if (zoneId === 'coastal' && s === -1) {
        for (let t = 0; t < 6; t++) {
          treePositions.push({
            x: s * (roadW * 0.5 + 8 + rand() * 14),
            z: (rand() - 0.5) * (chunkLen - 10),
            isPine: true,
            scale: 0.72 + rand() * 0.4,
            rot: rand() * Math.PI * 2,
          });
        }
        continue;
      }
      for (let t = 0; t < countPerSide; t++) {
        const tx = s * (roadW * 0.5 + 6.5 + rand() * 18 + (zoneId === 'mountain' ? rand() * 26 : 0));
        const tz = (rand() - 0.5) * (chunkLen - 8);
        treePositions.push({
          x: tx,
          z: tz,
          isPine: zoneId === 'mountain' ? rand() > 0.15 : rand() > 0.45,
          scale: 0.78 + rand() * 0.56,
          rot: rand() * Math.PI * 2,
        });
      }
    }

    const pineList = treePositions.filter((p) => p.isPine);
    const leafList = treePositions.filter((p) => !p.isPine);

    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.trunkMat, treePositions.length);
    treePositions.forEach((p, idx) => {
      dummy.position.set(p.x, -0.05, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    chunk.add(trunkInst);

    if (pineList.length > 0) {
      const pineInst = new THREE.InstancedMesh(pineCrownGeo, this.foliageMat, pineList.length);
      pineList.forEach((p, idx) => {
        dummy.position.set(p.x, -0.05, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        pineInst.setMatrixAt(idx, dummy.matrix);
        tmpColor.setHSL(0.32 + (rand() - 0.5) * 0.04, 0.34 + rand() * 0.14, 0.22 + rand() * 0.1);
        pineInst.setColorAt(idx, tmpColor);
      });
      pineInst.instanceMatrix.needsUpdate = true;
      if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
      pineInst.computeBoundingSphere();
      chunk.add(pineInst);
    }

    if (leafList.length > 0) {
      const leafInst = new THREE.InstancedMesh(leafCrownGeo, this.foliageMat, leafList.length);
      leafList.forEach((p, idx) => {
        dummy.position.set(p.x, -0.05, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.set(p.scale * (0.9 + rand() * 0.25), p.scale * (0.85 + rand() * 0.3), p.scale);
        dummy.updateMatrix();
        leafInst.setMatrixAt(idx, dummy.matrix);
        tmpColor.setHSL(0.26 + (rand() - 0.5) * 0.07, 0.38 + rand() * 0.16, 0.29 + rand() * 0.11);
        leafInst.setColorAt(idx, tmpColor);
      });
      leafInst.instanceMatrix.needsUpdate = true;
      if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
      leafInst.computeBoundingSphere();
      chunk.add(leafInst);
    }
  }

  _createRoadDrum() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 12), this.poleMat);
    base.position.y = 0.06;
    g.add(base);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.92, 12), this.coneMat);
    body.position.y = 0.52;
    g.add(body);

    for (const sy of [0.34, 0.62, 0.84]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.27, 0.1, 12), this.coneStripeMat);
      band.position.y = sy;
      g.add(band);
    }
    return g;
  }

  _createBuilding(width, height, depth, variant, rand) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.buildingMaterials[variant]);
    body.position.y = height * 0.5;
    body.receiveShadow = true;
    group.add(body);

    const podiumH = Math.min(6.5, height * 0.22);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, podiumH, depth + 1.4), this.concreteMat);
    podium.position.y = podiumH * 0.5;
    group.add(podium);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 3.2, depth * 0.68), this.roofMat);
    cap.position.y = height + 1.6;
    group.add(cap);

    if (height > 48 && rand() > 0.38) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 12, 6), this.guardrailMat);
      spire.position.y = height + 9;
      group.add(spire);
    }
    return group;
  }

  _createGantry(spanWidth, [primary, sub, dist]) {
    const g = new THREE.Group();
    const half = spanWidth * 0.5;

    for (const s of [-1, 1]) {
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 8.8, 10), this.guardrailMat);
      upright.position.set(s * half, 4.4, 0);
      g.add(upright);
    }

    const truss = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.6, 0.72, 0.64), this.poleMat);
    truss.position.set(0, 8.4, 0);
    g.add(truss);

    const signTex = createHighwaySignTexture(primary, sub, dist, this.maxAniso);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.38, metalness: 0.12 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(11.8, 2.9, 0.18), [
      this.poleMat,
      this.poleMat,
      this.poleMat,
      this.poleMat,
      signMat,
      this.poleMat,
    ]);
    board.position.set(6.5, 8.2, 0.44);
    g.add(board);
    return g;
  }

  _buildShowroomPlatform() {
    const tex = createShowroomPlatformTexture(this.maxAniso);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.showroomDisc = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.8), mat);
    this.showroomDisc.rotation.x = -Math.PI / 2;
    this.showroomDisc.position.set(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0.018, 0);
    this.scene.add(this.showroomDisc);
  }

  _createTrafficVehicle(colorHex, type = 'sedan') {
    const spec = TRAFFIC_TYPES[type] || TRAFFIC_TYPES.sedan;
    const g = new THREE.Group();
    const isBus = type === 'bus';
    const isTruck = type === 'box';
    const isSuv = type === 'suv';

    const bodyW = spec.width;
    const bodyL = spec.length;
    const lowerH = spec.lowerH;

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      metalness: isTruck || isBus ? 0.24 : 0.56,
      roughness: isTruck || isBus ? 0.44 : 0.28,
      clearcoat: isTruck || isBus ? 0.35 : 0.75,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x182230, metalness: 0.85, roughness: 0.12 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.85 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0xbec5cf, metalness: 0.85, roughness: 0.26 });
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xff2222,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });

    // Contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(bodyW + 0.55, bodyL + 0.75),
      new THREE.MeshBasicMaterial({ map: this.contactShadowTex, transparent: true, opacity: 0.5, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    g.add(shadow);

    const wheels = [];
    const wheelR = spec.wheelR;
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.3, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const addWheelPair = (zPos) => {
      for (const sx of [-1, 1]) {
        const wg = new THREE.Group();
        wg.position.set(sx * (bodyW * 0.47), wheelR, zPos);
        wg.add(new THREE.Mesh(wheelGeo, wheelMat));
        wg.add(new THREE.Mesh(rimGeo, hubMat));
        g.add(wg);
        wheels.push(wg);
      }
    };

    if (isBus) {
      // Modern coach / city bus
      const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 1.38, bodyL), paintMat);
      lower.position.y = 0.44 + 0.69;
      lower.castShadow = true;
      g.add(lower);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.16, bodyL - 0.1), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
      stripe.position.y = 1.25;
      g.add(stripe);

      const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.04, 1.02, bodyL - 0.35), glassMat);
      upperGlass.position.y = 2.34;
      g.add(upperGlass);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.06, 0.32, bodyL - 0.12), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.42 }));
      roof.position.y = 3.0;
      g.add(roof);

      // Rooftop HVAC pods
      for (const az of [-2.2, 1.8]) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 1.65), this.concreteMat);
        pod.position.set(0, 3.24, az);
        g.add(pod);
      }

      addWheelPair(-bodyL * 0.32);
      addWheelPair(bodyL * 0.24);
      addWheelPair(bodyL * 0.38);
    } else if (isTruck) {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.1, lowerH, bodyL), paintMat);
      chassis.position.y = 0.38 + lowerH * 0.5;
      chassis.castShadow = true;
      g.add(chassis);

      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.08, 2.35, bodyL * 0.72),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.1 })
      );
      cargo.position.set(0, 2.08, 0.78);
      cargo.castShadow = true;
      g.add(cargo);

      const cab = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.06, 1.12, 1.62), paintMat);
      cab.position.set(0, 1.62, -bodyL * 0.5 + 0.92);
      g.add(cab);

      const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.16, 0.62, 0.08), glassMat);
      wind.position.set(0, 1.72, -bodyL * 0.5 + 0.12);
      g.add(wind);

      addWheelPair(-bodyL * 0.34);
      addWheelPair(bodyL * 0.22);
      addWheelPair(bodyL * 0.36);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, lowerH, bodyL), paintMat);
      lower.position.y = 0.34 + lowerH * 0.5;
      lower.castShadow = true;
      lower.receiveShadow = true;
      g.add(lower);

      const cabL = isSuv ? bodyL * 0.62 : bodyL * 0.5;
      const cabH = isSuv ? 0.68 : 0.52;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, cabH, cabL), paintMat);
      cab.position.set(0, 0.34 + lowerH + cabH * 0.48, isSuv ? 0.25 : 0.12);
      cab.castShadow = true;
      g.add(cab);

      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.88, cabH * 0.78, cabL * 0.94), glassMat);
      glassBand.position.copy(cab.position);
      g.add(glassBand);

      addWheelPair(-bodyL * 0.31);
      addWheelPair(bodyL * 0.31);
    }

    // Headlights (-Z front) & dynamic brake taillights (+Z rear)
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff5da });
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.08), headMat);
      hl.position.set(sx * (bodyW * 0.34), isBus ? 0.88 : 0.72, -bodyL * 0.5 - 0.02);
      g.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), tailMat);
      tl.position.set(sx * (bodyW * 0.34), isBus ? 0.96 : 0.76, bodyL * 0.5 + 0.02);
      g.add(tl);
    }

    return {
      mesh: g,
      type,
      wheels,
      wheelR,
      tailMat,
      halfWidth: bodyW * 0.5,
      halfLength: bodyL * 0.5,
      laneIndex: 4,
      desiredSpeedMs: 22,
      speedMs: 22,
      active: false,
      nearMissCounted: false,
    };
  }

  _buildTrafficPool(count) {
    const carColors = [0xd6dde6, 0x3b4859, 0x991b1b, 0x1e3a8a, 0x1f2937, 0x4b5563, 0xb45309, 0x065f46];
    const busColors = [0x1d4ed8, 0xe5e7eb, 0x0f766e, 0xd97706];
    const pattern = ['sedan', 'suv', 'sedan', 'box', 'sedan', 'bus'];

    for (let i = 0; i < count; i++) {
      const type = pattern[i % pattern.length];
      const color = type === 'bus' ? busColors[i % busColors.length] : carColors[i % carColors.length];
      const veh = this._createTrafficVehicle(color, type);
      veh.mesh.visible = false;
      this.scene.add(veh.mesh);
      this.trafficPool.push(veh);
    }
  }

  _pickLaneForVehicle(type, idx, oncoming) {
    // Heavy vehicles stick mostly to outer & middle lanes; fast sedans use inner/middle
    if (type === 'bus' || type === 'box') {
      return oncoming ? (idx % 2 === 0 ? 0 : 1) : (idx % 2 === 0 ? 5 : 4);
    }
    return oncoming ? idx % 3 : 3 + (idx % 3);
  }

  resetTraffic(playerZ, density = 'normal') {
    const targetCount = density === 'off' ? 0 : density === 'light' ? 8 : density === 'normal' ? 16 : 22;
    const rand = seededRand(Math.floor(Math.random() * 9999) + 1);

    this.trafficPool.forEach((veh, idx) => {
      if (idx < targetCount) {
        const oncoming = idx % 2 === 0;
        const laneIndex = this._pickLaneForVehicle(veh.type, idx, oncoming);
        const spec = TRAFFIC_TYPES[veh.type];
        const cruise = spec.cruiseMin + rand() * (spec.cruiseMax - spec.cruiseMin);

        veh.laneIndex = laneIndex;
        veh.desiredSpeedMs = oncoming ? -cruise : cruise;
        veh.speedMs = veh.desiredSpeedMs;
        veh.mesh.position.set(ROAD_CONFIG.laneCenters[laneIndex], 0, playerZ - 68 - idx * 32 - rand() * 14);
        veh.mesh.rotation.y = oncoming ? Math.PI : 0;
        veh.active = true;
        veh.nearMissCounted = false;
        veh.mesh.visible = true;
      } else {
        veh.active = false;
        veh.mesh.visible = false;
      }
    });
  }

  _buildCoinPool(count) {
    const coinGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.11, 20);
    coinGeo.rotateX(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.44, 0.055, 8, 22);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.2,
    });
    this.coinRimMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      metalness: 0.95,
      roughness: 0.16,
    });
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(coinGeo, this.coinMat);
      const rim = new THREE.Mesh(rimGeo, this.coinRimMat);
      g.add(body);
      g.add(rim);
      g.visible = false;
      this.scene.add(g);
      this.coinPool.push({ mesh: g, active: false, x: 0, z: 0 });
    }
  }

  _buildCheckpointArch() {
    this.checkpointGroup = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.5,
    });
    const gateMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const laneSpan = ROAD_CONFIG.carriagewayWidth + 1.2;
    const midX = ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth * 0.5;

    for (const sx of [-laneSpan * 0.5, laneSpan * 0.5]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 8.6, 0.65), pillarMat);
      pylon.position.set(midX + sx, 4.3, 0);
      this.checkpointGroup.add(pylon);
    }

    const bar = new THREE.Mesh(new THREE.BoxGeometry(laneSpan + 0.9, 0.85, 0.72), pillarMat);
    bar.position.set(midX, 8.35, 0);
    this.checkpointGroup.add(bar);

    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(laneSpan - 0.6, 7.9), gateMat);
    curtain.position.set(midX, 3.95, 0);
    this.checkpointGroup.add(curtain);

    this.checkpointGroup.visible = false;
    this.scene.add(this.checkpointGroup);
  }

  resetChunks(playerZ = 0) {
    const chunkLen = ROAD_CONFIG.chunkLength;
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunks[i].position.z = playerZ + chunkLen * 0.25 - i * chunkLen;
    }
  }

  resetCoins(playerZ) {
    // Spawn crisp aligned lines of 3 spinning coins across forward lanes
    const lanes = [3, 4, 5];
    const groups = Math.floor(this.coinPool.length / 3);
    for (let g = 0; g < groups; g++) {
      const lane = lanes[(g + 1) % lanes.length];
      const baseZ = playerZ - 58 - g * 68;
      for (let k = 0; k < 3; k++) {
        const coin = this.coinPool[g * 3 + k];
        coin.x = ROAD_CONFIG.laneCenters[lane];
        coin.z = baseZ - k * 7.2;
        coin.active = true;
        coin.mesh.position.set(coin.x, 1.05, coin.z);
        coin.mesh.visible = true;
      }
    }
    this.nextCoinGroupZ = playerZ - 58 - groups * 68;
  }

  setCheckpoint(active, z = -280) {
    this.checkpointActive = active;
    this.checkpointZ = z;
    this.checkpointGroup.visible = active;
    if (active) {
      this.checkpointGroup.position.set(0, 0, z);
    }
  }

  collectCoins(playerX, playerZ) {
    let collected = 0;
    for (let i = 0; i < this.coinPool.length; i++) {
      const c = this.coinPool[i];
      if (!c.active) continue;
      if (Math.abs(playerX - c.x) < 1.38 && Math.abs(playerZ - c.z) < 1.85) {
        c.active = false;
        c.mesh.visible = false;
        collected++;
      }
    }
    return collected;
  }

  applyTimeOfDay(presetKey, fogScale = 1.0, instant = false) {
    const p = TIME_PRESETS[presetKey] || TIME_PRESETS.golden;
    this.currentTime = presetKey;
    this.fogScale = fogScale;

    this.lightTarget = {
      skyTop: new THREE.Color(p.skyTop),
      skyMid: new THREE.Color(p.skyMid),
      skyHorizon: new THREE.Color(p.skyHorizon),
      fogColor: new THREE.Color(p.fogColor),
      fogDensity: p.fogDensity * fogScale,
      sunColor: new THREE.Color(p.sunColor),
      sunIntensity: p.sunIntensity,
      sunDir: new THREE.Vector3(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize(),
      sunOffset: new THREE.Vector3(
        Math.sign(p.sunPos[0]) * 38,
        Math.max(28, p.sunPos[1] * 0.65),
        Math.sign(p.sunPos[2]) * 48
      ),
      hemiSky: new THREE.Color(p.hemiSky),
      hemiGround: new THREE.Color(p.hemiGround),
      hemiIntensity: p.hemiIntensity,
      rimColor: new THREE.Color(p.rimColor),
      rimIntensity: p.rimIntensity,
      exposure: p.exposure,
      envIntensity: p.envIntensity,
      streetLightsOn: p.streetLightsOn,
      windowGlow: p.windowGlow,
      starsOpacity: p.starsOpacity,
      cloudColor: new THREE.Color(p.cloudColor),
      cloudOpacity: p.cloudOpacity,
      sunDiscColor: new THREE.Color(p.sunDiscColor),
      waterColor: new THREE.Color(p.waterColor),
      nightFactor: p.nightFactor,
    };

    if (!this.lightState || instant) {
      this.lightState = {
        skyTop: this.lightTarget.skyTop.clone(),
        skyMid: this.lightTarget.skyMid.clone(),
        skyHorizon: this.lightTarget.skyHorizon.clone(),
        fogColor: this.lightTarget.fogColor.clone(),
        fogDensity: this.lightTarget.fogDensity,
        sunColor: this.lightTarget.sunColor.clone(),
        sunIntensity: this.lightTarget.sunIntensity,
        sunDir: this.lightTarget.sunDir.clone(),
        sunOffset: this.lightTarget.sunOffset.clone(),
        hemiSky: this.lightTarget.hemiSky.clone(),
        hemiGround: this.lightTarget.hemiGround.clone(),
        hemiIntensity: this.lightTarget.hemiIntensity,
        rimColor: this.lightTarget.rimColor.clone(),
        rimIntensity: this.lightTarget.rimIntensity,
        exposure: this.lightTarget.exposure,
        envIntensity: this.lightTarget.envIntensity,
        streetLightsOn: this.lightTarget.streetLightsOn,
        windowGlow: this.lightTarget.windowGlow,
        starsOpacity: this.lightTarget.starsOpacity,
        cloudColor: this.lightTarget.cloudColor.clone(),
        cloudOpacity: this.lightTarget.cloudOpacity,
        sunDiscColor: this.lightTarget.sunDiscColor.clone(),
        waterColor: this.lightTarget.waterColor.clone(),
        nightFactor: this.lightTarget.nightFactor,
      };
      this._pushLightState();
    }

    return p;
  }

  _pushLightState() {
    const s = this.lightState;
    if (!s) return;

    this.skyUniforms.uTopColor.value.copy(s.skyTop);
    this.skyUniforms.uMidColor.value.copy(s.skyMid);
    this.skyUniforms.uHorizonColor.value.copy(s.skyHorizon);
    this.skyUniforms.uSunDir.value.copy(s.sunDir).normalize();
    this.skyUniforms.uSunColor.value.copy(s.sunDiscColor);
    this.skyUniforms.uStarsOpacity.value = s.starsOpacity;

    this.cloudMat.color.copy(s.cloudColor);
    this.cloudMat.opacity = s.cloudOpacity;
    this.waterMat.color.copy(s.waterColor);

    if (!this.scene.background || !this.scene.background.isColor) {
      this.scene.background = s.fogColor.clone();
    } else {
      this.scene.background.copy(s.fogColor);
    }
    if (!this.scene.fog) {
      this.scene.fog = new THREE.FogExp2(s.fogColor.getHex(), s.fogDensity);
    } else {
      this.scene.fog.color.copy(s.fogColor);
      this.scene.fog.density = s.fogDensity;
    }

    this.hemiLight.color.copy(s.hemiSky);
    this.hemiLight.groundColor.copy(s.hemiGround);
    this.hemiLight.intensity = s.hemiIntensity;

    this.sunLight.color.copy(s.sunColor);
    this.sunLight.intensity = s.sunIntensity;
    this.sunOffset = s.sunOffset;

    this.rimLight.color.copy(s.rimColor);
    this.rimLight.intensity = s.rimIntensity;

    this.buildingMaterials.forEach((m) => {
      m.emissiveIntensity = s.windowGlow;
    });

    this.bulbMat.emissiveIntensity = 0.12 + s.streetLightsOn * 2.55;
    this.lampGlowMat.opacity = s.streetLightsOn * 0.72;
  }

  setShowroomVisible(visible, x = ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], z = 0) {
    this.showroomDisc.visible = visible;
    this.showroomDisc.position.set(x, 0.018, z);
  }

  getZoneAtZ(z) {
    const chunkLen = ROAD_CONFIG.chunkLength;
    for (const chunk of this.chunks) {
      if (Math.abs(chunk.position.z - z) <= chunkLen * 0.5) {
        return chunk.userData.zone;
      }
    }
    return HIGHWAY_ZONES[0];
  }

  update(playerZ, dt, density = 'normal', allowTraffic = true) {
    const chunkLen = ROAD_CONFIG.chunkLength;
    const totalSpan = ROAD_CONFIG.chunkCount * chunkLen;

    // Recycle highway chunks seamlessly behind and ahead of player (while-loop prevents gaps on large resets)
    for (const chunk of this.chunks) {
      while (chunk.position.z > playerZ + chunkLen * 1.45) {
        chunk.position.z -= totalSpan;
      }
      while (chunk.position.z < playerZ - totalSpan + chunkLen * 1.45) {
        chunk.position.z += totalSpan;
      }
    }

    // Subtle river/ocean texture scroll for live water sparkle
    this.waterTex.offset.y += dt * 0.018;
    this.waterTex.offset.x += dt * 0.008;

    this.skyDome.position.set(0, 0, playerZ);
    this.cloudGroup.position.set(0, 0, playerZ);
    this.cloudGroup.rotation.y += dt * 0.0028;
    this.mountainGroup.position.set(0, 0, playerZ);

    // Smoothly interpolate day / golden / sunset / night environment lighting
    if (this.lightState && this.lightTarget) {
      const k = 1 - Math.exp(-dt * 1.4);
      const s = this.lightState;
      const t = this.lightTarget;
      s.skyTop.lerp(t.skyTop, k);
      s.skyMid.lerp(t.skyMid, k);
      s.skyHorizon.lerp(t.skyHorizon, k);
      s.fogColor.lerp(t.fogColor, k);
      s.fogDensity = THREE.MathUtils.lerp(s.fogDensity, t.fogDensity, k);
      s.sunColor.lerp(t.sunColor, k);
      s.sunIntensity = THREE.MathUtils.lerp(s.sunIntensity, t.sunIntensity, k);
      s.sunDir.lerp(t.sunDir, k).normalize();
      s.sunOffset.lerp(t.sunOffset, k);
      s.hemiSky.lerp(t.hemiSky, k);
      s.hemiGround.lerp(t.hemiGround, k);
      s.hemiIntensity = THREE.MathUtils.lerp(s.hemiIntensity, t.hemiIntensity, k);
      s.rimColor.lerp(t.rimColor, k);
      s.rimIntensity = THREE.MathUtils.lerp(s.rimIntensity, t.rimIntensity, k);
      s.exposure = THREE.MathUtils.lerp(s.exposure, t.exposure, k);
      s.envIntensity = THREE.MathUtils.lerp(s.envIntensity, t.envIntensity, k);
      s.streetLightsOn = THREE.MathUtils.lerp(s.streetLightsOn, t.streetLightsOn, k);
      s.windowGlow = THREE.MathUtils.lerp(s.windowGlow, t.windowGlow, k);
      s.starsOpacity = THREE.MathUtils.lerp(s.starsOpacity, t.starsOpacity, k);
      s.cloudColor.lerp(t.cloudColor, k);
      s.cloudOpacity = THREE.MathUtils.lerp(s.cloudOpacity, t.cloudOpacity, k);
      s.sunDiscColor.lerp(t.sunDiscColor, k);
      s.waterColor.lerp(t.waterColor, k);
      s.nightFactor = THREE.MathUtils.lerp(s.nightFactor, t.nightFactor, k);
      this._pushLightState();
    }

    // Spin and recycle collectible coins in clean groups of 3 ahead along highway
    if (allowTraffic) {
      this.coinSpin += dt * 3.1;
      const lanes = [3, 4, 5];
      const groups = Math.floor(this.coinPool.length / 3);
      if (this.nextCoinGroupZ === undefined) this.nextCoinGroupZ = playerZ - 160;
      for (let g = 0; g < groups; g++) {
        const i0 = g * 3;
        const allPastOrCollected =
          (!this.coinPool[i0].active || this.coinPool[i0].z > playerZ + 18) &&
          (!this.coinPool[i0 + 1].active || this.coinPool[i0 + 1].z > playerZ + 18) &&
          (!this.coinPool[i0 + 2].active || this.coinPool[i0 + 2].z > playerZ + 18);
        if (allPastOrCollected) {
          const lane = lanes[(g + Math.floor(Math.random() * 3)) % lanes.length];
          const baseZ = Math.min(this.nextCoinGroupZ, playerZ - 135) - (Math.random() * 18);
          this.nextCoinGroupZ = baseZ - 68;
          for (let k = 0; k < 3; k++) {
            const c = this.coinPool[i0 + k];
            c.x = ROAD_CONFIG.laneCenters[lane];
            c.z = baseZ - k * 7.2;
            c.active = true;
            c.mesh.visible = true;
          }
        }
        for (let k = 0; k < 3; k++) {
          const c = this.coinPool[i0 + k];
          if (c.active) {
            c.mesh.position.set(c.x, 1.05 + Math.sin(this.coinSpin + i0 + k) * 0.14, c.z);
            c.mesh.rotation.y = this.coinSpin + (i0 + k) * 0.4;
          }
        }
      }
    } else {
      for (let i = 0; i < this.coinPool.length; i++) {
        this.coinPool[i].mesh.visible = false;
      }
    }

    if (this.sunOffset) {
      this.sunLight.position.set(this.sunOffset.x, this.sunOffset.y, playerZ + this.sunOffset.z);
      this.sunLight.target.position.set(0, 0, playerZ - 6);
      this.rimLight.position.set(-this.sunOffset.x * 0.6, 22, playerZ + 28);
      this.rimLight.target.position.set(0, 0, playerZ);
    }

    // Refresh active roadside obstacles near player
    this.activeObstacles.length = 0;
    for (const chunk of this.chunks) {
      const dz = Math.abs(chunk.position.z - playerZ);
      if (dz < chunkLen * 1.2 && chunk.userData.obstacles.length > 0) {
        for (const o of chunk.userData.obstacles) {
          this.activeObstacles.push({
            x: o.localX,
            z: chunk.position.z + o.localZ,
            halfWidth: o.halfW,
            halfLength: o.halfL,
          });
        }
      }
    }

    // Update lane-based AI traffic with safe spacing & speed matching
    const targetCount = !allowTraffic || density === 'off' ? 0 : density === 'light' ? 8 : density === 'normal' ? 16 : 22;
    this.activeTraffic.length = 0;

    for (let idx = 0; idx < this.trafficPool.length; idx++) {
      const veh = this.trafficPool[idx];
      if (idx >= targetCount) {
        veh.active = false;
        veh.mesh.visible = false;
        continue;
      }
      if (!veh.active) {
        const oncoming = idx % 2 === 0;
        const laneIndex = this._pickLaneForVehicle(veh.type, idx, oncoming);
        const spec = TRAFFIC_TYPES[veh.type];
        const cruise = spec.cruiseMin + Math.random() * (spec.cruiseMax - spec.cruiseMin);
        veh.laneIndex = laneIndex;
        veh.desiredSpeedMs = oncoming ? -cruise : cruise;
        veh.speedMs = veh.desiredSpeedMs;
        veh.mesh.position.set(ROAD_CONFIG.laneCenters[laneIndex], 0, playerZ - 160 - Math.random() * 260);
        veh.mesh.rotation.y = oncoming ? Math.PI : 0;
        veh.active = true;
        veh.nearMissCounted = false;
        veh.mesh.visible = true;
      }
      this.activeTraffic.push(veh);
    }

    // Safe following distance check within same lane
    for (let i = 0; i < this.activeTraffic.length; i++) {
      const a = this.activeTraffic[i];
      const isForward = a.laneIndex >= ROAD_CONFIG.lanesPerSide;
      let targetSpeed = a.desiredSpeedMs;
      let braking = false;

      for (let j = 0; j < this.activeTraffic.length; j++) {
        if (i === j) continue;
        const b = this.activeTraffic[j];
        if (b.laneIndex !== a.laneIndex) continue;

        // Forward vehicles travel along -Z (ahead means b.z < a.z)
        // Oncoming vehicles travel along +Z (ahead means b.z > a.z)
        const aheadGap = isForward
          ? (a.mesh.position.z - a.halfLength) - (b.mesh.position.z + b.halfLength)
          : (b.mesh.position.z - b.halfLength) - (a.mesh.position.z + a.halfLength);

        if (aheadGap > -2 && aheadGap < 24) {
          const safeDist = 11.5;
          if (aheadGap < safeDist) {
            targetSpeed = b.speedMs * 0.85;
            braking = true;
          } else {
            // Smoothly blend down toward lead vehicle's speed
            const blend = (aheadGap - safeDist) / (24 - safeDist);
            const leadMatch = isForward ? Math.min(a.desiredSpeedMs, b.speedMs) : Math.max(a.desiredSpeedMs, b.speedMs);
            targetSpeed = THREE.MathUtils.lerp(leadMatch, a.desiredSpeedMs, blend);
            if (Math.abs(targetSpeed) < Math.abs(a.desiredSpeedMs) - 1.5) braking = true;
          }
        }
      }

      a.speedMs = THREE.MathUtils.damp(a.speedMs, targetSpeed, 3.8, dt);
      a.mesh.position.z -= a.speedMs * dt;
      a.tailMat.emissiveIntensity = braking ? 3.1 : 0.75;

      // Rotate vehicle wheels matching road speed
      const wRot = (Math.abs(a.speedMs) / a.wheelR) * dt;
      for (let w = 0; w < a.wheels.length; w++) {
        a.wheels[w].rotation.x -= wRot;
      }

      // Recycle vehicles cleanly ahead with spacing verification
      if (a.mesh.position.z > playerZ + 56 || a.mesh.position.z < playerZ - 520) {
        const spawnZ = playerZ - 260 - Math.random() * 210;
        let clear = true;
        for (const other of this.activeTraffic) {
          if (other !== a && other.laneIndex === a.laneIndex) {
            const minClear = a.halfLength + other.halfLength + 18;
            if (Math.abs(other.mesh.position.z - spawnZ) < minClear) {
              clear = false;
              break;
            }
          }
        }
        if (clear) {
          const spec = TRAFFIC_TYPES[a.type];
          const cruise = spec.cruiseMin + Math.random() * (spec.cruiseMax - spec.cruiseMin);
          a.desiredSpeedMs = isForward ? cruise : -cruise;
          a.speedMs = a.desiredSpeedMs;
          a.mesh.position.set(ROAD_CONFIG.laneCenters[a.laneIndex], 0, spawnZ);
          a.nearMissCounted = false;
        }
      }
    }
  }

  getActiveTraffic() {
    return this.activeTraffic;
  }

  getActiveObstacles() {
    return this.activeObstacles;
  }
}
