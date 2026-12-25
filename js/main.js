/**
 * REAL BIKE SIMULATOR — Main Entry Point & Game Loop
 * Coordinates SportBike (3 visually distinct models), HighwayWorld (coins, checkpoints,
 * smooth day/night transitions), BikePhysics (integrity, suspension, anti-stuck collisions),
 * BikeAudio (bike-specific engine synth, chimes, impacts), Camera rig, Missions, and UI.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BikeAudio } from './audio.js';
import { SportBike } from './bike.js';
import {
  CAMERA_MODES,
  DEFAULT_SETTINGS,
  formatDistance,
  getBikeModel,
  getDistanceLabel,
  getMission,
  GRAPHICS_PRESETS,
  loadSavedState,
  MISSIONS,
  ROAD_CONFIG,
  saveState,
  TIME_ORDER,
} from './config.js';
import { BikePhysics } from './physics.js';
import { GameUI } from './ui.js';
import { HighwayWorld } from './world.js';

const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camCurLook = new THREE.Vector3();
const _cockpitWorldPos = new THREE.Vector3();

function detectSoftwareWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

class RealBikeSimulator {
  constructor() {
    this.saved = loadSavedState();
    this.mode = 'menu'; // 'menu' | 'garage' | 'playing' | 'paused' | 'gameover'
    this.previousMode = 'menu';
    this.settingsOpen = false;
    this.cameraIndex = 0;
    this.headlightsOn = true;
    this.nightFactor = 0.1;
    this.previewBikeId = this.saved.customization.bikeId;
    this.garageStatusMessage = '';

    // Run economy & mission state
    this.runScore = 0;
    this.runCoinsEarned = 0;
    this.distanceCoinBucket = 0;
    this.missionElapsedSec = 0;
    this.missionTimeLeft = 0;
    this.checkpointsPassed = 0;
    this.nextCheckpointZ = -280;
    this.autoCycleTimer = 0;
    this.lastNearMissCount = 0;

    // Input state
    this.keys = {
      throttle: false,
      brake: false,
      left: false,
      right: false,
      tuck: false,
      handbrake: false,
    };
    this.touchInput = {
      throttle: false,
      brake: false,
      left: false,
      right: false,
    };

    // Orbit camera state for Garage & Start Screen showcase
    this.orbitYaw = 0.68;
    this.orbitPitch = 0.24;
    this.orbitDist = 4.35;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this.menuAngle = 0.58;
    this.revPreviewTimer = 0;
    this.revPreviewRpm = 1450;
    this.camCurRoll = 0;
    this.camTransitionTimer = 0;
    this.camLookInitialized = false;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth <= 820;
    this.frameId = 0;
    this.disposed = false;
    this.contextLost = false;
    this.lastRecordSaveTime = 0;

    this.audio = new BikeAudio();
    this.audio.setVolume(this.saved.settings.masterVolume, this.saved.settings.muted);

    this.physics = new BikePhysics();
    this.physics.setModel(this.saved.customization.bikeId);

    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onOpenGarage: () => this.openGarage(),
      onBackToMenu: () => this.openMenu(),
      onOpenSettings: () => this.openSettings(),
      onCloseSettings: () => this.closeSettings(),
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startGame(),
      onNextMission: () => this.startNextMission(),
      onSelectMission: (id) => this.selectMission(id),
      onCycleCamera: () => this.cycleCamera(),
      onCycleTimeOfDay: () => this.cycleTimeOfDay(),
      onToggleAutoCycle: () => this.toggleAutoCycle(),
      onToggleLights: () => this.toggleHeadlights(),
      onToggleMute: () => this.toggleMute(),
      onToggleFullscreen: () => this.toggleFullscreen(),
      onToggleHints: () => this.toggleHints(),
      onRevPreview: () => this.triggerGarageRev(),
      onRefreshGarage: () => this._refreshGarage(),
      onPreviewBike: (bikeId) => this.previewBike(bikeId),
      onGaragePrimaryAction: () => this.handleGaragePrimaryAction(),
      onCustomize: (key, val) => this.updateCustomization(key, val),
      onSettingChange: (key, val) => this.updateSetting(key, val),
      onResetDefaults: () => this.resetDefaults(),
      onTouchControl: (ctrl, active) => {
        this.audio.unlock();
        this.touchInput[ctrl] = active;
      },
      onHorn: () => {
        this.audio.playHorn();
      },
    });

    try {
      this.ui.setLoading(18, 'Initializing WebGL renderer...');
      if (!this._initRenderer()) {
        this.ui.showFallback('WebGL 3D graphics could not be initialized in this browser. Enable hardware acceleration or try Chrome, Safari, Edge, or Firefox.');
        return;
      }

      this.ui.setLoading(45, 'Building 3D highway & bikes...');
      this._initScene();
      this.ui.setLoading(78, 'Preparing controls & audio...');
      this._bindInputs();
      this._applySettings(true, true);
      this._applyCustomization(this.saved.customization.bikeId);
      this._syncUI();
      this.ui.updateFullscreenState(this._isFullscreen(), this._canFullscreen());
      this.ui.setLoading(100, 'Ready to ride!');
      this.ui.hideLoading();
      this.clock = new THREE.Clock();
      this._startLoop();
    } catch (err) {
      console.error('Initialization failed:', err);
      this.ui?.showFallback(`Init error: ${err?.message || err}`);
      return;
    }
  }

  _initRenderer() {
    this.container = document.getElementById('canvas-container');
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return false;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;

    const gfx = GRAPHICS_PRESETS[this.saved.settings.graphics] || GRAPHICS_PRESETS.high;
    const maxDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : gfx.maxPixelRatio);
    this.renderer.setPixelRatio(maxDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
    });

    return true;
  }

  _initScene() {
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      this.saved.settings.baseFov,
      window.innerWidth / window.innerHeight,
      0.12,
      920
    );
    this.camera.position.set(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane] + 3.2, 2.1, 4.4);
    this.camera.lookAt(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0.9, -0.2);

    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.world = new HighwayWorld(this.scene, maxAniso);

    this.bike = new SportBike(maxAniso);
    this.bike.root.position.set(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0, 0);
    this.bike.setShowroomMode(true);
    this.world.setShowroomVisible(true, ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0);
    this.scene.add(this.bike.root);

    this._initSparks();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  _initSparks() {
    this.sparkCount = 24;
    this.sparkData = [];
    const positions = new Float32Array(this.sparkCount * 3);
    for (let i = 0; i < this.sparkCount; i++) {
      this.sparkData.push({ life: 0, vx: 0, vy: 0, vz: 0 });
      positions[i * 3 + 1] = -99;
    }
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffc857,
      size: 0.22,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparkPoints = new THREE.Points(this.sparkGeo, mat);
    this.sparkPoints.frustumCulled = false;
    this.scene.add(this.sparkPoints);
  }

  _emitSparks(x, y, z, sideDir = 0, speedMs = 20) {
    const pos = this.sparkGeo.attributes.position.array;
    let emitted = 0;
    for (let i = 0; i < this.sparkCount && emitted < 12; i++) {
      const p = this.sparkData[i];
      if (p.life <= 0) {
        p.life = 0.25 + Math.random() * 0.28;
        p.vx = (sideDir * -3.5) + (Math.random() - 0.5) * 5.0;
        p.vy = 1.6 + Math.random() * 3.8;
        p.vz = speedMs * 0.28 + Math.random() * 6.0;
        pos[i * 3] = x + sideDir * 0.35;
        pos[i * 3 + 1] = y + Math.random() * 0.35;
        pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5;
        emitted++;
      }
    }
    this.sparkGeo.attributes.position.needsUpdate = true;
  }

  _updateSparks(dt) {
    if (!this.sparkGeo) return;
    const pos = this.sparkGeo.attributes.position.array;
    let anyActive = false;
    for (let i = 0; i < this.sparkCount; i++) {
      const p = this.sparkData[i];
      if (p.life > 0) {
        anyActive = true;
        p.life -= dt;
        p.vy -= 14.0 * dt;
        pos[i * 3] += p.vx * dt;
        pos[i * 3 + 1] = Math.max(0.03, pos[i * 3 + 1] + p.vy * dt);
        pos[i * 3 + 2] += p.vz * dt;
        if (p.life <= 0) pos[i * 3 + 1] = -99;
      }
    }
    if (anyActive) this.sparkGeo.attributes.position.needsUpdate = true;
  }

  _bindInputs() {
    window.addEventListener('resize', () => this._onResize());

    window.addEventListener('keydown', (e) => {
      if (e.repeat && ['KeyC', 'KeyL', 'KeyM', 'KeyH', 'KeyR', 'Escape', 'KeyP', 'KeyE', 'KeyQ', 'KeyN'].includes(e.code)) {
        return;
      }

      if (this.mode === 'playing') this.audio.unlock();

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.throttle = true;
          if (e.code === 'ArrowUp' && this.mode === 'playing') e.preventDefault();
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.brake = true;
          if (e.code === 'ArrowDown' && this.mode === 'playing') e.preventDefault();
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = true;
          if (e.code === 'ArrowLeft' && this.mode === 'playing') e.preventDefault();
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = true;
          if (e.code === 'ArrowRight' && this.mode === 'playing') e.preventDefault();
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.tuck = true;
          break;
        case 'Space':
          this.keys.handbrake = true;
          if (this.mode === 'playing') e.preventDefault();
          break;
        case 'KeyC':
          if (this.mode === 'playing') this.cycleCamera();
          break;
        case 'KeyL':
          if (this.mode === 'playing' || this.mode === 'garage') this.toggleHeadlights();
          break;
        case 'KeyN':
          if (this.mode === 'playing' || this.mode === 'garage') this.cycleTimeOfDay();
          break;
        case 'KeyH':
          if (this.mode === 'playing' || this.mode === 'garage') this.audio.playHorn();
          break;
        case 'KeyM':
          this.toggleMute();
          break;
        case 'KeyF':
          this.toggleFullscreen();
          break;
        case 'KeyR':
          if (this.mode === 'playing') this.resetRun();
          break;
        case 'KeyE':
          if (this.mode === 'playing' && this.saved.settings.transmission === 'manual') {
            this.physics.shiftUp();
          }
          break;
        case 'KeyQ':
          if (this.mode === 'playing' && this.saved.settings.transmission === 'manual') {
            this.physics.shiftDown();
          }
          break;
        case 'Escape':
        case 'KeyP':
          if (this.settingsOpen) {
            this.closeSettings();
          } else if (this.mode === 'playing') {
            this.pauseGame();
          } else if (this.mode === 'paused') {
            this.resumeGame();
          }
          break;
        default:
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.throttle = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.brake = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.tuck = false;
          break;
        case 'Space':
          this.keys.handbrake = false;
          break;
        default:
          break;
      }
    });

    window.addEventListener('blur', () => this._clearAllInputs());

    // Prevent mobile page scrolling / rubber-banding while actively riding
    document.addEventListener(
      'touchmove',
      (e) => {
        if (this.mode === 'playing' && !this.settingsOpen) e.preventDefault();
      },
      { passive: false }
    );

    document.addEventListener('fullscreenchange', () => {
      this.ui.updateFullscreenState(this._isFullscreen(), this._canFullscreen());
      this._onResize();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      this.ui.updateFullscreenState(this._isFullscreen(), this._canFullscreen());
      this._onResize();
    });

    // Pointer drag orbit in Garage mode
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      if (this.mode === 'garage') {
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        dom.setPointerCapture?.(e.pointerId);
      }
    });
    dom.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.mode !== 'garage') return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.orbitYaw -= dx * 0.008;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * 0.005, 0.07, 0.72);
    });
    dom.addEventListener('pointerup', () => {
      this.isDragging = false;
    });
    dom.addEventListener('wheel', (e) => {
      if (this.mode !== 'garage') return;
      this.orbitDist = THREE.MathUtils.clamp(this.orbitDist + e.deltaY * 0.003, 2.7, 7.0);
    }, { passive: true });
  }

  _onResize() {
    if (!this.renderer || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _applyCustomization(overrideBikeId = null) {
    const bikeId = overrideBikeId || this.saved.customization.bikeId;
    const model = getBikeModel(bikeId);
    this.bike.applyCustomization({
      ...this.saved.customization,
      bikeId,
    });
    this.audio.setEngineTone(model.engineTone);
    this.physics.setModel(this.saved.customization.bikeId);
    this._refreshGarage();
  }

  _refreshGarage() {
    this.ui.renderGarage(
      this.saved.customization,
      this.saved.progress,
      this.previewBikeId,
      this.saved.settings.speedUnit,
      this.garageStatusMessage
    );
  }

  _applySettings(initTimeLights = false, instantLighting = false) {
    const s = this.saved.settings;
    const gfx = GRAPHICS_PRESETS[s.graphics] || GRAPHICS_PRESETS.high;

    const maxDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : gfx.maxPixelRatio);
    this.renderer.setPixelRatio(maxDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && gfx.shadows;
    if (this.world.sunLight.shadow.mapSize.width !== gfx.shadowMapSize) {
      this.world.sunLight.shadow.mapSize.set(gfx.shadowMapSize, gfx.shadowMapSize);
      this.world.sunLight.shadow.map?.dispose();
      this.world.sunLight.shadow.map = null;
    }

    const timePreset = this.world.applyTimeOfDay(s.timeOfDay, gfx.fogScale, instantLighting);
    if (instantLighting) {
      this.renderer.toneMappingExposure = timePreset.exposure;
      this.scene.environmentIntensity = timePreset.envIntensity;
      this.nightFactor = timePreset.nightFactor;
    }

    if (initTimeLights || timePreset.headlightAuto) {
      this.headlightsOn = true;
    }
    this.bike.setHeadlights(this.headlightsOn, this.nightFactor);

    this.audio.setVolume(s.masterVolume, s.muted);
    this.ui.syncSettings(s);
    this.ui.updateRecords(this.saved.records, this.saved.progress, s.speedUnit);
    this.ui.updateHudButtons(this.cameraIndex, this.headlightsOn);
    this._refreshGarage();
  }

  _clearAllInputs() {
    Object.keys(this.keys).forEach((k) => (this.keys[k] = false));
    Object.keys(this.touchInput).forEach((k) => (this.touchInput[k] = false));
  }

  _syncUI() {
    this.ui.setMode(this.mode, this.settingsOpen);
    document.body.classList.toggle('is-playing', this.mode === 'playing');
    this.ui.updateHudButtons(this.cameraIndex, this.headlightsOn);
    this.ui.updateRecords(this.saved.records, this.saved.progress, this.saved.settings.speedUnit);
    this.ui.renderMissions(this.saved.progress);
  }

  // State Transitions
  openMenu() {
    this.audio.playClick();
    this._clearAllInputs();
    this._commitRunRecords();
    this.mode = 'menu';
    this.settingsOpen = false;
    this.previewBikeId = this.saved.customization.bikeId;
    this._applyCustomization(this.saved.customization.bikeId);
    this.physics.reset();
    this.bike.root.position.set(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0, 0);
    this.bike.root.rotation.set(0, 0, 0);
    this.bike.setShowroomMode(true);
    this.bike.setRiderVisible(true);
    this.world.resetChunks(0);
    this.world.setShowroomVisible(true, ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0);
    this.world.setCheckpoint(false);
    this.world.resetTraffic(0, 'off');
    this._syncUI();
  }

  openGarage() {
    this.audio.unlock();
    this.audio.playClick();
    this._clearAllInputs();
    this._commitRunRecords();
    this.mode = 'garage';
    this.settingsOpen = false;
    this.garageStatusMessage = '';
    this.previewBikeId = this.saved.customization.bikeId;
    this.orbitYaw = 0.72;
    this.orbitPitch = 0.22;
    this.orbitDist = 4.05;
    this.physics.reset();
    this.bike.root.position.set(ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0, 0);
    this.bike.root.rotation.set(0, 0, 0);
    this.bike.setShowroomMode(true);
    this.bike.setRiderVisible(true);
    this.world.resetChunks(0);
    this.world.setShowroomVisible(true, ROAD_CONFIG.laneCenters[ROAD_CONFIG.defaultPlayerLane], 0);
    this.world.setCheckpoint(false);
    this.world.resetTraffic(0, 'off');
    this._applyCustomization(this.previewBikeId);
    this._syncUI();
  }

  previewBike(bikeId) {
    this.audio.playClick();
    this.previewBikeId = bikeId;
    this.garageStatusMessage = '';
    if (this.saved.progress.unlockedBikes.includes(bikeId)) {
      this.saved.customization.bikeId = bikeId;
      saveState(this.saved);
    }
    this._applyCustomization(bikeId);
  }

  handleGaragePrimaryAction() {
    const model = getBikeModel(this.previewBikeId);
    const unlocked = this.saved.progress.unlockedBikes.includes(model.id);

    if (!unlocked) {
      if (this.saved.progress.coins >= model.price) {
        this.saved.progress.coins -= model.price;
        this.saved.progress.unlockedBikes.push(model.id);
        this.saved.customization.bikeId = model.id;
        this.garageStatusMessage = `${model.name} unlocked and equipped!`;
        this.audio.playUnlock();
        this.triggerGarageRev();
        saveState(this.saved);
        this._applyCustomization(model.id);
        this.ui.updateRecords(this.saved.records, this.saved.progress, this.saved.settings.speedUnit);
      } else {
        this.garageStatusMessage = `Not enough coins! Ride missions to earn ${model.price - this.saved.progress.coins} more.`;
        this.audio.playClick();
        this._refreshGarage();
      }
      return;
    }

    this.saved.customization.bikeId = model.id;
    saveState(this.saved);
    this._applyCustomization(model.id);
    this.startGame();
  }

  selectMission(missionId) {
    this.audio.playClick();
    this.saved.progress.selectedMissionId = missionId;
    saveState(this.saved);
    this.ui.renderMissions(this.saved.progress);
  }

  startNextMission() {
    const idx = MISSIONS.findIndex((m) => m.id === this.saved.progress.selectedMissionId);
    const next = MISSIONS[(idx + 1) % MISSIONS.length];
    this.saved.progress.selectedMissionId = next.id;
    saveState(this.saved);
    this.startGame();
  }

  startGame() {
    this.audio.unlock();
    this.audio.playClick();
    this._clearAllInputs();
    // Always equip an owned bike when entering play
    if (!this.saved.progress.unlockedBikes.includes(this.saved.customization.bikeId)) {
      this.saved.customization.bikeId = this.saved.progress.unlockedBikes[0];
    }
    this.previewBikeId = this.saved.customization.bikeId;
    this._applyCustomization(this.saved.customization.bikeId);

    this.mode = 'playing';
    this.settingsOpen = false;
    this.resetRun();
    this._syncUI();
  }

  resetRun() {
    const mission = getMission(this.saved.progress.selectedMissionId);
    this.physics.reset();
    this.bike.setShowroomMode(false);
    this.bike.setRiderVisible(CAMERA_MODES[this.cameraIndex].id !== 'cockpit');
    this.world.setShowroomVisible(false);
    this.bike.root.position.set(this.physics.x, 0, this.physics.z);
    this.bike.root.rotation.set(0, 0, 0);

    this.runScore = 0;
    this.runCoinsEarned = 0;
    this.distanceCoinBucket = 0;
    this.missionElapsedSec = 0;
    this.missionTimeLeft = mission.timeLimitSec || 0;
    this.checkpointsPassed = 0;
    this.lastNearMissCount = 0;

    const trafficMode = mission.trafficDensity || this.saved.settings.trafficDensity;
    this.world.resetChunks(this.physics.z);
    this.world.resetTraffic(this.physics.z, trafficMode);
    this.world.resetCoins(this.physics.z);

    if (mission.type === 'checkpoints') {
      this.nextCheckpointZ = this.physics.z - mission.checkpointIntervalM;
      this.world.setCheckpoint(true, this.nextCheckpointZ);
    } else {
      this.world.setCheckpoint(false);
    }

    if (Math.abs(this.camera.position.z - this.physics.z) > 25) {
      this.camLookInitialized = false;
      this.camTransitionTimer = 0;
    } else {
      this.camTransitionTimer = 0.45;
    }

    this.ui.showToast(mission.name, 1.8, true);
    this._pushHudUpdate(this.physics.getVisualSnapshot(), this.world.getZoneAtZ(this.physics.z));
  }

  _finishRun({ victory, title, reason }) {
    if (this.mode === 'gameover') return;
    this._clearAllInputs();

    const mission = getMission(this.saved.progress.selectedMissionId);
    if (victory && mission.rewardCoins > 0) {
      this.runCoinsEarned += mission.rewardCoins;
      this.saved.progress.coins += mission.rewardCoins;
      this.runScore += 1000;
      if (!this.saved.progress.completedMissions.includes(mission.id)) {
        this.saved.progress.completedMissions.push(mission.id);
      }
      this.audio.playMissionComplete();
    } else {
      this.audio.playGameOver();
    }

    const finalDist = this.physics.distanceKm;
    this._commitRunRecords();

    const idx = MISSIONS.findIndex((m) => m.id === mission.id);
    const hasNextMission = idx >= 0 && idx < MISSIONS.length - 1;

    this.ui.showGameOver({
      victory,
      title,
      reason,
      score: this.runScore,
      bestScore: this.saved.records.bestScore,
      coinsEarned: this.runCoinsEarned,
      distanceKm: finalDist,
      unit: this.saved.settings.speedUnit,
      hasNextMission,
    });

    this.mode = 'gameover';
    this._syncUI();
  }

  pauseGame() {
    if (this.mode !== 'playing') return;
    this.audio.playClick();
    this._clearAllInputs();
    this._commitRunRecords();
    this.mode = 'paused';
    this._syncUI();
  }

  resumeGame() {
    if (this.mode !== 'paused') return;
    this.audio.playClick();
    this.mode = 'playing';
    this.settingsOpen = false;
    this._syncUI();
  }

  openSettings() {
    this.audio.playClick();
    this.previousMode = this.mode;
    this.settingsOpen = true;
    this._syncUI();
  }

  closeSettings() {
    this.audio.playClick();
    this.settingsOpen = false;
    saveState(this.saved);
    this._syncUI();
  }

  cycleCamera() {
    this.audio.playClick();
    this.cameraIndex = (this.cameraIndex + 1) % CAMERA_MODES.length;
    this.camTransitionTimer = 0.55;
    this.bike.setRiderVisible(this.mode !== 'playing' || CAMERA_MODES[this.cameraIndex].id !== 'cockpit');
    this.ui.updateHudButtons(this.cameraIndex, this.headlightsOn);
  }

  cycleTimeOfDay() {
    this.audio.playClick();
    this.saved.settings.autoDayNight = false;
    const idx = TIME_ORDER.indexOf(this.saved.settings.timeOfDay);
    this.saved.settings.timeOfDay = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
    this._applySettings(false, false);
    saveState(this.saved);
  }

  toggleAutoCycle() {
    this.audio.playClick();
    this.saved.settings.autoDayNight = !this.saved.settings.autoDayNight;
    this.autoCycleTimer = 0;
    this._applySettings(false, false);
    saveState(this.saved);
  }

  toggleHeadlights() {
    this.audio.playClick();
    this.headlightsOn = !this.headlightsOn;
    this.bike.setHeadlights(this.headlightsOn, this.nightFactor);
    this.ui.updateHudButtons(this.cameraIndex, this.headlightsOn);
  }

  toggleMute() {
    this.saved.settings.muted = !this.saved.settings.muted;
    this.audio.setVolume(this.saved.settings.masterVolume, this.saved.settings.muted);
    this.ui.syncSettings(this.saved.settings);
    saveState(this.saved);
  }

  _canFullscreen() {
    const el = document.documentElement;
    return !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }

  _isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  toggleFullscreen() {
    this.audio.playClick();
    if (!this._canFullscreen()) return;
    try {
      if (this._isFullscreen()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        exit?.call(document)?.catch?.(() => {});
      } else {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        req?.call(el)?.catch?.(() => {});
      }
    } catch {
      // Ignore blocked fullscreen in restricted iframes
    }
  }

  toggleHints() {
    this.saved.settings.showControlsHint = !this.saved.settings.showControlsHint;
    this.ui.syncSettings(this.saved.settings);
    saveState(this.saved);
  }

  triggerGarageRev() {
    this.audio.triggerRevPreview();
    this.revPreviewTimer = 0.95;
  }

  updateCustomization(key, value) {
    this.audio.playClick();
    this.saved.customization[key] = value;
    this._applyCustomization(this.mode === 'garage' ? this.previewBikeId : this.saved.customization.bikeId);
    saveState(this.saved);
  }

  updateSetting(key, value) {
    this.audio.playClick();
    this.saved.settings[key] = value;
    if (key === 'timeOfDay') this.saved.settings.autoDayNight = false;
    this._applySettings(key === 'timeOfDay', false);
    saveState(this.saved);
  }

  resetDefaults() {
    this.audio.playClick();
    this.saved.settings = { ...DEFAULT_SETTINGS };
    this.saved.records = {
      topSpeedKmh: 0,
      totalDistanceKm: 0,
      bestRunKm: 0,
      nearMissBest: 0,
      bestScore: 0,
    };
    this._applySettings(true, false);
    saveState(this.saved);
  }

  _commitRunRecords() {
    const rec = this.saved.records;
    if (this.physics.topSpeedKmh > rec.topSpeedKmh) rec.topSpeedKmh = this.physics.topSpeedKmh;
    if (this.physics.distanceKm > rec.bestRunKm) rec.bestRunKm = this.physics.distanceKm;
    if (this.physics.nearMisses > rec.nearMissBest) rec.nearMissBest = this.physics.nearMisses;
    if (this.runScore > rec.bestScore) rec.bestScore = Math.floor(this.runScore);
    if (this.physics.distanceKm > 0.005) {
      rec.totalDistanceKm += this.physics.distanceKm;
      this.physics.distanceKm = 0;
    }
    saveState(this.saved);
  }

  _getMissionHudData(snap) {
    const m = getMission(this.saved.progress.selectedMissionId);
    const unit = this.saved.settings.speedUnit;
    const dl = getDistanceLabel(unit);

    if (m.type === 'distance') {
      const pct = snap.distanceKm / m.targetValue;
      return {
        missionName: m.name,
        missionStat: `${formatDistance(snap.distanceKm, unit)} / ${formatDistance(m.targetValue, unit)} ${dl}`,
        missionPct: pct,
      };
    }
    if (m.type === 'survival') {
      const left = Math.max(0, m.timeLimitSec - this.missionElapsedSec);
      return {
        missionName: m.name,
        missionStat: `${Math.ceil(left)}s left`,
        missionPct: this.missionElapsedSec / m.timeLimitSec,
      };
    }
    if (m.type === 'checkpoints') {
      return {
        missionName: m.name,
        missionStat: `${this.checkpointsPassed}/${m.targetValue} · ${Math.ceil(Math.max(0, this.missionTimeLeft))}s`,
        missionPct: this.checkpointsPassed / m.targetValue,
      };
    }
    if (m.type === 'timed') {
      return {
        missionName: m.name,
        missionStat: `${formatDistance(snap.distanceKm, unit)}/${formatDistance(m.targetValue, unit)} ${dl} · ${Math.ceil(Math.max(0, this.missionTimeLeft))}s`,
        missionPct: snap.distanceKm / m.targetValue,
      };
    }
    return {
      missionName: 'Free Ride',
      missionStat: `${snap.nearMisses} near misses`,
      missionPct: Math.min(1, snap.distanceKm / 5),
    };
  }

  _pushHudUpdate(snap, zone) {
    const mh = this._getMissionHudData(snap);
    this.ui.updateHudTelemetry(snap, this.physics.model, this.saved.settings.speedUnit, zone, {
      totalCoins: this.saved.progress.coins,
      runScore: this.runScore,
      ...mh,
    });
  }

  _updateCamera(dt, snap) {
    const baseFov = this.saved.settings.baseFov;
    const speedRatio = Math.min(1, snap.speedKmh / 300);

    if (this.mode === 'menu' || this.mode === 'gameover') {
      this.menuAngle += dt * 0.14;
      const r = 4.65;
      const cx = this.bike.root.position.x + Math.sin(this.menuAngle) * r + 0.95;
      const cz = this.bike.root.position.z + Math.cos(this.menuAngle) * r;
      _camTargetPos.set(cx, 1.55 + Math.sin(this.menuAngle * 0.7) * 0.12, cz);
      _camLookTarget.set(this.bike.root.position.x - 0.85, 0.88, this.bike.root.position.z - 0.15);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * dt));
      this.camera.lookAt(_camLookTarget);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 46, 5, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'garage') {
      const targetX = this.bike.root.position.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      const targetY = Math.max(0.45, 0.82 + Math.sin(this.orbitPitch) * this.orbitDist);
      const targetZ = this.bike.root.position.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      _camTargetPos.set(targetX, targetY, targetZ);
      _camLookTarget.set(this.bike.root.position.x, 0.78, this.bike.root.position.z);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(_camLookTarget);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 44, 5, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    const modeId = CAMERA_MODES[this.cameraIndex].id;
    const shake = snap.crashShake > 0 ? (Math.random() - 0.5) * 0.24 * snap.crashShake : 0;
    const vib = (speedRatio * speedRatio * 0.008) * (Math.random() - 0.5);
    const transitionActive = this.camTransitionTimer > 0;
    if (transitionActive) this.camTransitionTimer = Math.max(0, this.camTransitionTimer - dt);

    let targetRoll = snap.leanAngle * 0.14;
    let targetFov = baseFov + speedRatio * 13;
    let followXLambda = 8.5;
    let followYLambda = 7.5;
    let followZLambda = transitionActive ? 7.5 : 18.0;
    let lookLambda = transitionActive ? 7.5 : 14.0;

    if (modeId === 'cockpit') {
      this.bike.cockpitAnchor.getWorldPosition(_cockpitWorldPos);
      _camTargetPos.set(_cockpitWorldPos.x + shake, _cockpitWorldPos.y + vib, _cockpitWorldPos.z);
      _camLookTarget.set(snap.x - snap.leanAngle * 1.4, 0.96 + snap.pitchAngle * 4.5, snap.z - 28);
      targetRoll = snap.leanAngle * 0.52;
      targetFov = baseFov + 6 + speedRatio * 14;
      followXLambda = transitionActive ? 9.0 : 32.0;
      followYLambda = transitionActive ? 9.0 : 32.0;
      followZLambda = transitionActive ? 9.0 : 40.0;
    } else if (modeId === 'front') {
      _camTargetPos.set(snap.x + snap.leanAngle * 0.45 + shake, 1.44 + vib, snap.z - 4.35);
      _camLookTarget.set(snap.x, 0.88 + snap.suspensionOffset * 0.5, snap.z + 1.2);
      targetRoll = -snap.leanAngle * 0.08;
      targetFov = baseFov - 6 + speedRatio * 8;
      followXLambda = 8.0;
      followYLambda = 7.5;
    } else if (modeId === 'low') {
      _camTargetPos.set(snap.x + snap.leanAngle * 0.85 + shake, 1.08 + vib, snap.z + 4.1 + speedRatio * 0.45);
      _camLookTarget.set(snap.x * 0.92, 0.92, snap.z - 16);
      targetFov = baseFov + speedRatio * 18;
    } else {
      _camTargetPos.set(snap.x + snap.leanAngle * 0.85 + shake, 2.02 + vib, snap.z + 4.65 + speedRatio * 0.45);
      _camLookTarget.set(snap.x * 0.92, 0.95, snap.z - 14);
      targetFov = baseFov + speedRatio * 13;
    }

    if (!this.camLookInitialized) {
      _camCurLook.copy(_camLookTarget);
      this.camera.position.copy(_camTargetPos);
      this.camLookInitialized = true;
    } else {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, followXLambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, followYLambda, dt);
      this.camera.position.z = transitionActive
        ? THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, followZLambda, dt)
        : _camTargetPos.z;

      _camCurLook.x = THREE.MathUtils.damp(_camCurLook.x, _camLookTarget.x, lookLambda, dt);
      _camCurLook.y = THREE.MathUtils.damp(_camCurLook.y, _camLookTarget.y, lookLambda, dt);
      _camCurLook.z = transitionActive
        ? THREE.MathUtils.damp(_camCurLook.z, _camLookTarget.z, lookLambda, dt)
        : _camLookTarget.z;
    }

    this.camera.lookAt(_camCurLook);
    this.camCurRoll = THREE.MathUtils.damp(this.camCurRoll, targetRoll, 9.0, dt);
    this.camera.rotation.z += this.camCurRoll;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5.5, dt);
    this.camera.updateProjectionMatrix();
  }

  _step(dt) {
    if (this.contextLost || this.disposed) return;

    this.ui.tickToast(dt);

    // Sync smooth lighting transition into renderer exposure & bike headlights
    if (this.world.lightState) {
      this.renderer.toneMappingExposure = this.world.lightState.exposure;
      this.scene.environmentIntensity = this.world.lightState.envIntensity;
      this.nightFactor = this.world.lightState.nightFactor;
      this.bike.setHeadlights(this.headlightsOn, this.nightFactor);
    }

    // Automatic day -> golden -> sunset -> night cycling when enabled
    if (this.saved.settings.autoDayNight && this.mode === 'playing') {
      this.autoCycleTimer += dt;
      if (this.autoCycleTimer >= 24) {
        this.autoCycleTimer = 0;
        const idx = TIME_ORDER.indexOf(this.saved.settings.timeOfDay);
        this.saved.settings.timeOfDay = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
        const gfx = GRAPHICS_PRESETS[this.saved.settings.graphics] || GRAPHICS_PRESETS.high;
        const preset = this.world.applyTimeOfDay(this.saved.settings.timeOfDay, gfx.fogScale, false);
        if (preset.headlightAuto) this.headlightsOn = true;
        this.ui.syncSettings(this.saved.settings);
      }
    }

    const combinedInput = {
      throttle: this.keys.throttle || this.touchInput.throttle,
      brake: this.keys.brake || this.touchInput.brake,
      left: this.keys.left || this.touchInput.left,
      right: this.keys.right || this.touchInput.right,
      tuck: this.keys.tuck,
      handbrake: this.keys.handbrake,
    };

    if (this.mode === 'playing') {
      const mission = getMission(this.saved.progress.selectedMissionId);
      const trafficDensity = mission.trafficDensity || this.saved.settings.trafficDensity;
      const traffic = this.world.getActiveTraffic();
      const obstacles = this.world.getActiveObstacles();
      const zone = this.world.getZoneAtZ(this.physics.z);

      this.physics.update(combinedInput, dt, traffic, obstacles, this.saved.settings, zone);
      const snap = this.physics.getVisualSnapshot();

      // Continuous score based on speed & distance
      this.runScore += snap.speedMs * dt * 2.2;
      const distBucket = Math.floor(snap.distanceKm / 0.25);
      if (distBucket > this.distanceCoinBucket) {
        this.distanceCoinBucket = distBucket;
        this.saved.progress.coins += 10;
        this.runCoinsEarned += 10;
      }

      // Near miss bonus
      if (snap.nearMisses > this.lastNearMissCount) {
        this.lastNearMissCount = snap.nearMisses;
        this.saved.progress.coins += 10;
        this.runCoinsEarned += 10;
        this.runScore += 150;
        this.audio.playCoin();
        this.ui.showToast('Near Miss! +10 Coins', 1.25, true);
      }

      // Collectible highway coins
      const gotCoins = this.world.collectCoins(snap.x, snap.z);
      if (gotCoins > 0) {
        const gain = gotCoins * 15;
        this.saved.progress.coins += gain;
        this.runCoinsEarned += gain;
        this.runScore += gotCoins * 80;
        this.audio.playCoin();
        this.ui.showToast(`+${gain} Coins`, 0.9, true);
      }

      // Collision feedback
      if (snap.lastEvent === 'impact') {
        this.audio.playImpact(0.95);
        this._emitSparks(snap.x, 0.55, snap.z - 0.5, snap.lastImpactSide || 1, snap.speedMs);
        this.ui.showToast('Collision!', 0.9, false);
      } else if (snap.lastEvent === 'obstacle') {
        this.audio.playImpact(0.65);
        this._emitSparks(snap.x, 0.4, snap.z - 0.4, snap.lastImpactSide || 1, snap.speedMs);
      } else if (snap.lastEvent === 'scrape') {
        this.audio.playImpact(0.35);
        this._emitSparks(snap.x, 0.45, snap.z, snap.lastImpactSide || 1, snap.speedMs);
      }

      this._updateSparks(dt);

      // Update bike & world
      this.bike.root.position.set(snap.x, 0, snap.z);
      this.bike.root.rotation.y = snap.heading;
      this.bike.updateVisuals({
        speedMs: snap.speedMs,
        leanAngle: snap.leanAngle,
        steerVisual: snap.steerVisual,
        pitchAngle: snap.pitchAngle,
        suspensionOffset: snap.suspensionOffset,
        braking: combinedInput.brake || combinedInput.handbrake ? 1 : 0,
        tuck: combinedInput.tuck ? 1 : 0,
        rpm: snap.rpm,
        gear: snap.gear,
        unit: this.saved.settings.speedUnit,
        nightFactor: this.nightFactor,
        dt,
      });

      this.world.update(snap.z, dt, trafficDensity, true);
      this.audio.update({
        rpm: snap.rpm,
        maxRpm: this.physics.model.maxRpm,
        throttle: combinedInput.throttle ? 1 : 0,
        speedKmh: snap.speedKmh,
        braking: combinedInput.brake || combinedInput.handbrake ? 1 : 0,
        gear: snap.gear,
        active: true,
        dt,
      });

      this._pushHudUpdate(snap, zone);
      this._updateCamera(dt, snap);

      // Mission & Game-Over evaluation
      this.missionElapsedSec += dt;
      if (snap.integrity <= 0) {
        this._finishRun({
          victory: false,
          title: 'Game Over',
          reason: 'Your bike took too much damage in traffic.',
        });
        return;
      }

      if (mission.type === 'distance' && snap.distanceKm >= mission.targetValue) {
        this._finishRun({
          victory: true,
          title: 'Target Reached!',
          reason: `You completed ${mission.targetLabel} and earned a +${mission.rewardCoins} coin bonus.`,
        });
        return;
      }

      if (mission.type === 'survival' && this.missionElapsedSec >= mission.timeLimitSec) {
        this._finishRun({
          victory: true,
          title: 'Survived!',
          reason: `You survived heavy traffic for ${mission.timeLimitSec} seconds.`,
        });
        return;
      }

      if (mission.type === 'timed') {
        this.missionTimeLeft -= dt;
        if (snap.distanceKm >= mission.targetValue) {
          this._finishRun({
            victory: true,
            title: 'Time Trial Cleared!',
            reason: `Finished with ${Math.ceil(Math.max(0, this.missionTimeLeft))}s remaining.`,
          });
          return;
        }
        if (this.missionTimeLeft <= 0) {
          this._finishRun({
            victory: false,
            title: 'Time Up',
            reason: `You reached ${formatDistance(snap.distanceKm, this.saved.settings.speedUnit)} ${getDistanceLabel(this.saved.settings.speedUnit)} before the clock ran out.`,
          });
          return;
        }
      }

      if (mission.type === 'checkpoints') {
        this.missionTimeLeft -= dt;
        if (snap.z <= this.nextCheckpointZ) {
          this.checkpointsPassed += 1;
          this.missionTimeLeft += mission.checkpointBonusSec;
          this.saved.progress.coins += 20;
          this.runCoinsEarned += 20;
          this.runScore += 300;
          this.audio.playCheckpoint();
          if (this.checkpointsPassed >= mission.targetValue) {
            this.world.setCheckpoint(false);
            this._finishRun({
              victory: true,
              title: 'Checkpoints Cleared!',
              reason: `Passed all ${mission.targetValue} highway gates!`,
            });
            return;
          }
          this.nextCheckpointZ -= mission.checkpointIntervalM;
          this.world.setCheckpoint(true, this.nextCheckpointZ);
          this.ui.showToast(`Checkpoint ${this.checkpointsPassed}/${mission.targetValue} · +${mission.checkpointBonusSec}s`, 1.4, true);
        }
        if (this.missionTimeLeft <= 0) {
          this._finishRun({
            victory: false,
            title: 'Time Up',
            reason: `Passed ${this.checkpointsPassed} of ${mission.targetValue} checkpoints.`,
          });
          return;
        }
      }

      const now = performance.now();
      if (now - this.lastRecordSaveTime > 4000) {
        this.lastRecordSaveTime = now;
        const rec = this.saved.records;
        if (snap.topSpeedKmh > rec.topSpeedKmh) rec.topSpeedKmh = snap.topSpeedKmh;
        if (this.runScore > rec.bestScore) rec.bestScore = Math.floor(this.runScore);
        saveState(this.saved);
      }
    } else if (this.mode === 'menu' || this.mode === 'garage' || this.mode === 'gameover') {
      if (this.revPreviewTimer > 0) {
        this.revPreviewTimer = Math.max(0, this.revPreviewTimer - dt);
        this.revPreviewRpm = THREE.MathUtils.damp(
          this.revPreviewRpm,
          this.revPreviewTimer > 0.35 ? this.physics.model.maxRpm * 0.94 : 1450,
          12,
          dt
        );
      } else {
        this.revPreviewRpm = THREE.MathUtils.damp(this.revPreviewRpm, 1450, 8, dt);
      }

      const snap = this.physics.getVisualSnapshot();
      this.bike.updateVisuals({
        speedMs: 0,
        leanAngle: 0,
        steerVisual: 0.08,
        pitchAngle: 0,
        braking: 0,
        tuck: 0,
        rpm: this.revPreviewRpm,
        gear: 0,
        unit: this.saved.settings.speedUnit,
        nightFactor: this.nightFactor,
        dt,
      });
      this.world.update(0, dt * 0.4, 'off', false);
      this.audio.update({
        rpm: this.revPreviewRpm,
        maxRpm: this.physics.model.maxRpm,
        throttle: this.revPreviewTimer > 0.35 ? 1 : 0,
        speedKmh: 0,
        braking: 0,
        gear: 0,
        active: false,
        dt,
      });
      this._updateCamera(dt, snap);
    } else {
      this.audio.update({ active: false, dt });
    }

    this.renderer.render(this.scene, this.camera);
  }

  _afterDraw(cb) {
    const gl = this.renderer.getContext();
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  _startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this._step(dt);

      if (this.isSoftwareGl) {
        this._afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  dispose() {
    this.disposed = true;
    if (this.isSoftwareGl) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.sparkGeo?.dispose();
    this.sparkPoints?.material?.dispose();
    this.envRT?.dispose();
    this.renderer?.dispose();
  }
}

function bootSimulator() {
  try {
    window.__realBikeSim = new RealBikeSimulator();
  } catch (err) {
    console.error('Boot failed:', err);
    const status = document.getElementById('loading-status');
    if (status) status.textContent = `Error: ${err?.message || err}`;
  }
}

window.addEventListener('error', (e) => {
  const status = document.getElementById('loading-status');
  if (status && e.message) {
    const loc = e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : '';
    status.textContent = `Error: ${e.message}${loc}`;
  }
});

window.addEventListener('unhandledrejection', (e) => {
  const status = document.getElementById('loading-status');
  if (status && e.reason) status.textContent = `Error: ${e.reason?.message || e.reason}`;
});

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootSimulator, { once: true });
} else {
  bootSimulator();
}
