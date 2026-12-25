/**
 * REAL BIKE SIMULATOR — DOM UI Controller
 * Manages Start Screen (with Mission Selector), Garage Preview/Unlock Dock,
 * Settings Modal, Pause Overlay, Game Over / Mission Complete Screen,
 * In-Game Speedometer/Mission/Coin HUD, and Multi-Pointer Controls.
 */

import {
  BIKE_MODELS,
  CAMERA_MODES,
  formatDistance,
  formatSpeed,
  getBikeModel,
  getDistanceLabel,
  getSpeedLabel,
  MISSIONS,
  PAINT_PRESETS,
  RIM_PRESETS,
  TIME_PRESETS,
  VISOR_PRESETS,
} from './config.js';

export class GameUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.garageTab = 'model';
    this.dockCollapsed = false;
    this.lastSpeedStr = '';
    this.lastGearStr = '';
    this.lastRpmStr = '';
    this.lastDistStr = '';
    this.lastCoinsStr = '';
    this.lastScoreStr = '';
    this.lastZoneStr = '';
    this.lastMissionName = '';
    this.lastMissionStat = '';
    this.toastTimer = 0;

    this.el = {
      menu: document.getElementById('screen-menu'),
      garage: document.getElementById('screen-garage'),
      settings: document.getElementById('screen-settings'),
      hud: document.getElementById('screen-hud'),
      pause: document.getElementById('screen-pause'),
      gameover: document.getElementById('screen-gameover'),
      loading: document.getElementById('screen-loading'),
      loadingFill: document.getElementById('loading-fill'),
      loadingStatus: document.getElementById('loading-status'),
      fallback: document.getElementById('webgl-fallback'),
      fallbackMsg: document.getElementById('fallback-message'),

      menuCoins: document.getElementById('menu-coins'),
      menuMissions: document.getElementById('menu-mission-list'),
      recBestScore: document.getElementById('rec-best-score'),
      recTop: document.getElementById('rec-top-speed'),
      recDist: document.getElementById('rec-total-dist'),

      garageName: document.getElementById('garage-bike-name'),
      garageMeta: document.getElementById('garage-bike-meta'),
      garageCoins: document.getElementById('garage-coins'),
      garageAction: document.getElementById('btn-garage-action'),
      garageStatusNote: document.getElementById('garage-status-note'),
      garageDesc: document.getElementById('garage-bike-desc'),
      garageOptions: document.getElementById('garage-options'),
      garageDockWrap: document.getElementById('garage-dock-wrap'),
      garageToggle: document.getElementById('btn-garage-toggle'),
      specPowerFill: document.getElementById('spec-power-fill'),
      specPowerVal: document.getElementById('spec-power-val'),
      specSpeedFill: document.getElementById('spec-speed-fill'),
      specSpeedVal: document.getElementById('spec-speed-val'),
      specHandFill: document.getElementById('spec-handling-fill'),
      specHandVal: document.getElementById('spec-handling-val'),
      specWeightFill: document.getElementById('spec-weight-fill'),
      specWeightVal: document.getElementById('spec-weight-val'),

      hudZone: document.getElementById('hud-zone'),
      hudDist: document.getElementById('hud-dist'),
      hudCoins: document.getElementById('hud-coins'),
      hudScore: document.getElementById('hud-score'),
      hudMissionName: document.getElementById('hud-mission-name'),
      hudMissionStat: document.getElementById('hud-mission-stat'),
      hudMissionFill: document.getElementById('hud-mission-fill'),
      hudIntegrityFill: document.getElementById('hud-integrity-fill'),
      hudSpeed: document.getElementById('hud-speed'),
      hudGear: document.getElementById('hud-gear'),
      hudRpm: document.getElementById('hud-rpm'),
      hudToast: document.getElementById('hud-toast'),
      hudHint: document.getElementById('hud-controls-hint'),
      hudManualHint: document.getElementById('hud-manual-hint'),
      tachoFill: document.getElementById('tacho-fill'),
      btnHudCam: document.getElementById('btn-hud-cam'),
      btnHudTime: document.getElementById('btn-hud-time'),
      btnHudLights: document.getElementById('btn-hud-lights'),
      btnHudPad: document.getElementById('btn-hud-pad'),
      btnHudMute: document.getElementById('btn-hud-mute'),
      btnHudFs: document.getElementById('btn-hud-fs'),
      btnMenuFs: document.getElementById('btn-menu-fs'),
      touchControls: document.getElementById('touch-controls'),

      pauseDist: document.getElementById('pause-dist'),
      pauseScore: document.getElementById('pause-score'),
      pauseTop: document.getElementById('pause-top'),

      goKicker: document.getElementById('go-kicker'),
      goTitle: document.getElementById('go-title'),
      goReason: document.getElementById('go-reason'),
      goScore: document.getElementById('go-score'),
      goBestScore: document.getElementById('go-best-score'),
      goCoins: document.getElementById('go-coins'),
      goDist: document.getElementById('go-dist'),
      btnGoNext: document.getElementById('btn-go-next'),

      setVolume: document.getElementById('set-volume'),
      setVolumeVal: document.getElementById('set-volume-val'),
      setSens: document.getElementById('set-sensitivity'),
      setSensVal: document.getElementById('set-sensitivity-val'),
      setFov: document.getElementById('set-fov'),
      setFovVal: document.getElementById('set-fov-val'),
      setCycleBtn: document.getElementById('set-cycle-toggle'),
      setMuteBtn: document.getElementById('set-mute-toggle'),
      setHintBtn: document.getElementById('set-hint-toggle'),
    };

    this._bindEvents();
  }

  _bindEvents() {
    // Menu
    document.getElementById('btn-play').addEventListener('click', () => this.cb.onStart());
    document.getElementById('btn-garage').addEventListener('click', () => this.cb.onOpenGarage());
    document.getElementById('btn-settings').addEventListener('click', () => this.cb.onOpenSettings());
    if (this.el.btnMenuFs) this.el.btnMenuFs.addEventListener('click', () => this.cb.onToggleFullscreen());

    // Garage
    document.getElementById('btn-garage-back').addEventListener('click', () => this.cb.onBackToMenu());
    this.el.garageAction.addEventListener('click', () => this.cb.onGaragePrimaryAction());
    document.getElementById('btn-garage-rev').addEventListener('click', () => this.cb.onRevPreview());

    this.el.garageToggle.addEventListener('click', () => {
      this.dockCollapsed = !this.dockCollapsed;
      this.el.garageDockWrap.classList.toggle('collapsed', this.dockCollapsed);
      this.el.garageToggle.textContent = this.dockCollapsed ? 'Show Controls' : 'Hide Controls';
      this.el.garageToggle.setAttribute('aria-expanded', String(!this.dockCollapsed));
    });

    document.querySelectorAll('.dock-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.garageTab = btn.dataset.tab;
        document.querySelectorAll('.dock-tab').forEach((t) => t.classList.toggle('active', t === btn));
        this.cb.onRefreshGarage();
      });
    });

    // Settings
    document.getElementById('btn-settings-close').addEventListener('click', () => this.cb.onCloseSettings());
    document.getElementById('btn-settings-done').addEventListener('click', () => this.cb.onCloseSettings());
    document.getElementById('btn-reset-defaults').addEventListener('click', () => this.cb.onResetDefaults());

    const bindSeg = (containerId, key) => {
      const container = document.getElementById(containerId);
      container.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onSettingChange(key, btn.dataset.value));
      });
    };
    bindSeg('set-time', 'timeOfDay');
    bindSeg('set-graphics', 'graphics');
    bindSeg('set-traffic', 'trafficDensity');
    bindSeg('set-transmission', 'transmission');
    bindSeg('set-unit', 'speedUnit');

    this.el.setCycleBtn.addEventListener('click', () => this.cb.onToggleAutoCycle());
    this.el.setMuteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.el.setHintBtn.addEventListener('click', () => this.cb.onToggleHints());

    this.el.setVolume.addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.el.setVolumeVal.textContent = `${e.target.value}%`;
      this.cb.onSettingChange('masterVolume', v);
    });

    this.el.setSens.addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.el.setSensVal.textContent = `${v.toFixed(1)}x`;
      this.cb.onSettingChange('steeringSensitivity', v);
    });

    this.el.setFov.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      this.el.setFovVal.textContent = `${v}°`;
      this.cb.onSettingChange('baseFov', v);
    });

    // HUD buttons
    this.el.btnHudCam.addEventListener('click', () => this.cb.onCycleCamera());
    this.el.btnHudTime.addEventListener('click', () => this.cb.onCycleTimeOfDay());
    this.el.btnHudLights.addEventListener('click', () => this.cb.onToggleLights());
    this.el.btnHudPad.addEventListener('click', () => {
      const hidden = this.el.touchControls.classList.toggle('pad-hidden');
      this.el.btnHudPad.classList.toggle('active', !hidden);
      this.el.btnHudPad.textContent = hidden ? 'Pad Off' : 'Controls';
    });
    this.el.btnHudMute.addEventListener('click', () => this.cb.onToggleMute());
    if (this.el.btnHudFs) this.el.btnHudFs.addEventListener('click', () => this.cb.onToggleFullscreen());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.cb.onPause());

    // Pause menu
    document.getElementById('btn-pause-resume').addEventListener('click', () => this.cb.onResume());
    document.getElementById('btn-pause-restart').addEventListener('click', () => this.cb.onRestart());
    document.getElementById('btn-pause-garage').addEventListener('click', () => this.cb.onOpenGarage());
    document.getElementById('btn-pause-settings').addEventListener('click', () => this.cb.onOpenSettings());
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.cb.onBackToMenu());

    // Game Over / Mission Complete actions
    this.el.btnGoNext.addEventListener('click', () => this.cb.onNextMission());
    document.getElementById('btn-go-retry').addEventListener('click', () => this.cb.onRestart());
    document.getElementById('btn-go-garage').addEventListener('click', () => this.cb.onOpenGarage());
    document.getElementById('btn-go-menu').addEventListener('click', () => this.cb.onBackToMenu());

    // Continuous-hold touch & mouse controls with pointer capture & safe release
    const releaseAllBtns = () => {
      document.querySelectorAll('#touch-controls button').forEach((b) => {
        b.classList.remove('pressed');
        const c = b.dataset.ctrl;
        if (c && c !== 'horn') this.cb.onTouchControl(c, false);
      });
    };

    document.querySelectorAll('#touch-controls button').forEach((btn) => {
      const ctrl = btn.dataset.ctrl;
      const activePointers = new Set();

      const updatePressed = () => {
        const isDown = activePointers.size > 0;
        btn.classList.toggle('pressed', isDown);
        if (ctrl !== 'horn') this.cb.onTouchControl(ctrl, isDown);
      };

      const onDown = (e) => {
        e.preventDefault();
        activePointers.add(e.pointerId);
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        if (ctrl === 'horn') {
          btn.classList.add('pressed');
          this.cb.onHorn();
        } else {
          updatePressed();
        }
      };

      const onUp = (e) => {
        activePointers.delete(e.pointerId);
        try {
          if (btn.hasPointerCapture && btn.hasPointerCapture(e.pointerId)) {
            btn.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        if (ctrl === 'horn') {
          if (activePointers.size === 0) btn.classList.remove('pressed');
        } else {
          updatePressed();
        }
      };

      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onUp);
      btn.addEventListener('lostpointercapture', onUp);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      btn.addEventListener('dragstart', (e) => e.preventDefault());
    });

    window.addEventListener('blur', releaseAllBtns);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseAllBtns();
    });
  }

  showFallback(msg) {
    if (msg && this.el.fallbackMsg) this.el.fallbackMsg.textContent = msg;
    this.hideLoading();
    this.el.fallback.classList.remove('hidden');
  }

  setLoading(pct, text) {
    if (this.el.loadingFill) this.el.loadingFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    if (text && this.el.loadingStatus) this.el.loadingStatus.textContent = text;
  }

  hideLoading() {
    if (!this.el.loading) return;
    this.el.loading.classList.add('fade-out');
    window.setTimeout(() => this.el.loading?.classList.add('hidden'), 360);
  }

  updateFullscreenState(isFs, supported = true) {
    if (this.el.btnHudFs) {
      this.el.btnHudFs.classList.toggle('hidden', !supported);
      this.el.btnHudFs.classList.toggle('active', isFs);
      this.el.btnHudFs.textContent = isFs ? 'Exit' : 'Full';
    }
    if (this.el.btnMenuFs) {
      this.el.btnMenuFs.classList.toggle('hidden', !supported);
      this.el.btnMenuFs.textContent = isFs ? 'Exit Full' : 'Fullscreen';
    }
  }

  setMode(mode, settingsOpen = false) {
    this.el.menu.classList.toggle('hidden', mode !== 'menu');
    this.el.garage.classList.toggle('hidden', mode !== 'garage');
    this.el.hud.classList.toggle('hidden', mode !== 'playing');
    this.el.pause.classList.toggle('hidden', mode !== 'paused');
    this.el.gameover.classList.toggle('hidden', mode !== 'gameover');
    this.el.settings.classList.toggle('hidden', !settingsOpen);
  }

  showToast(text, durationSec = 1.4, isPositive = true) {
    if (!this.el.hudToast) return;
    this.el.hudToast.textContent = text;
    this.el.hudToast.classList.toggle('toast-good', isPositive);
    this.el.hudToast.classList.remove('hidden');
    this.toastTimer = durationSec;
  }

  tickToast(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.el.hudToast.classList.add('hidden');
    }
  }

  updateUnits(unit) {
    const sl = getSpeedLabel(unit);
    const dl = getDistanceLabel(unit);
    document.querySelectorAll('.unit-speed').forEach((n) => (n.textContent = sl));
    document.querySelectorAll('.unit-dist').forEach((n) => (n.textContent = dl));
    this.lastSpeedStr = '';
    this.lastDistStr = '';
    this.lastMissionStat = '';
  }

  updateRecords(records, progress, unit) {
    this.el.recBestScore.textContent = Math.floor(records.bestScore || 0).toLocaleString();
    this.el.recTop.textContent = String(formatSpeed(records.topSpeedKmh, unit));
    this.el.recDist.textContent = formatDistance(records.totalDistanceKm, unit);
    this.el.menuCoins.textContent = String(progress.coins);
    this.el.garageCoins.textContent = String(progress.coins);
  }

  renderMissions(progress) {
    const wrap = this.el.menuMissions;
    wrap.innerHTML = '';
    MISSIONS.forEach((m) => {
      const done = progress.completedMissions.includes(m.id);
      const selected = progress.selectedMissionId === m.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mission-card${selected ? ' active' : ''}${done ? ' completed' : ''}`;
      btn.innerHTML = `
        <span class="mc-title">${m.name}${done ? ' ✓' : ''}</span>
        <span class="mc-meta">${m.targetLabel}${m.rewardCoins > 0 ? ` · +${m.rewardCoins}c` : ''}</span>
      `;
      btn.addEventListener('click', () => this.cb.onSelectMission(m.id));
      wrap.appendChild(btn);
    });
  }

  syncSettings(settings) {
    this.updateUnits(settings.speedUnit);

    const markSeg = (containerId, value) => {
      document.querySelectorAll(`#${containerId} button`).forEach((b) => {
        b.classList.toggle('active', b.dataset.value === value);
      });
    };
    markSeg('set-time', settings.timeOfDay);
    markSeg('set-graphics', settings.graphics);
    markSeg('set-traffic', settings.trafficDensity);
    markSeg('set-transmission', settings.transmission);
    markSeg('set-unit', settings.speedUnit);

    const volPct = Math.round(settings.masterVolume * 100);
    this.el.setVolume.value = String(volPct);
    this.el.setVolumeVal.textContent = `${volPct}%`;

    const sensPct = Math.round(settings.steeringSensitivity * 100);
    this.el.setSens.value = String(sensPct);
    this.el.setSensVal.textContent = `${settings.steeringSensitivity.toFixed(1)}x`;

    this.el.setFov.value = String(settings.baseFov);
    this.el.setFovVal.textContent = `${settings.baseFov}°`;

    this.el.setCycleBtn.textContent = settings.autoDayNight ? 'Auto Cycle On' : 'Manual';
    this.el.setCycleBtn.classList.toggle('active', !!settings.autoDayNight);

    this.el.setMuteBtn.textContent = settings.muted ? 'Muted' : 'Sound On';
    this.el.setMuteBtn.classList.toggle('active', settings.muted);
    this.el.btnHudMute.textContent = settings.muted ? 'Muted' : 'Audio';
    this.el.btnHudMute.classList.toggle('active', settings.muted);

    this.el.setHintBtn.textContent = settings.showControlsHint ? 'Hints On' : 'Hints Off';
    this.el.setHintBtn.classList.toggle('active', settings.showControlsHint);
    this.el.hudHint.classList.toggle('hidden', !settings.showControlsHint);
    this.el.hudManualHint.classList.toggle('hidden', settings.transmission !== 'manual');

    const timePreset = TIME_PRESETS[settings.timeOfDay] || TIME_PRESETS.golden;
    this.el.btnHudTime.textContent = settings.autoDayNight ? 'Cycle: On' : timePreset.label;
    this.el.btnHudTime.classList.toggle('active', settings.timeOfDay === 'night' || settings.autoDayNight);
  }

  renderGarage(customization, progress, previewBikeId, unit, statusMessage = '') {
    const activeBikeId = previewBikeId || customization.bikeId;
    const model = getBikeModel(activeBikeId);
    const unlocked = progress.unlockedBikes.includes(model.id);
    const equipped = customization.bikeId === model.id;
    const canAfford = progress.coins >= model.price;

    this.el.garageName.textContent = model.name;
    this.el.garageMeta.textContent = `${model.category} · ${model.displacement} · ${model.horsepower} HP`;
    this.el.garageCoins.textContent = String(progress.coins);
    this.el.garageDesc.textContent = model.description;

    this.el.specPowerFill.style.width = `${model.specPower}%`;
    this.el.specPowerVal.textContent = `${model.horsepower} HP`;
    this.el.specSpeedFill.style.width = `${model.specSpeed}%`;
    this.el.specSpeedVal.textContent = `${formatSpeed(model.topSpeedKmh, unit)} ${getSpeedLabel(unit)}`;
    this.el.specHandFill.style.width = `${model.specHandling}%`;
    this.el.specHandVal.textContent = `${model.specHandling}%`;
    const weightBar = Math.max(20, Math.min(100, (1 - (model.weightKg - 165) / 45) * 100));
    this.el.specWeightFill.style.width = `${weightBar}%`;
    this.el.specWeightVal.textContent = `${model.weightKg} KG`;

    // Primary top-right button adapts cleanly: Unlock / Select / Ride Now
    if (!unlocked) {
      this.el.garageAction.textContent = `Unlock (${model.price})`;
      this.el.garageAction.disabled = false;
      this.el.garageAction.classList.toggle('btn-locked', !canAfford);
      this.el.garageStatusNote.textContent =
        statusMessage || (canAfford ? `Ready to unlock for ${model.price} coins` : `Need ${model.price - progress.coins} more coins to unlock`);
    } else if (!equipped) {
      this.el.garageAction.textContent = 'Select & Ride';
      this.el.garageAction.disabled = false;
      this.el.garageAction.classList.remove('btn-locked');
      this.el.garageStatusNote.textContent = statusMessage || 'Owned · Tap to ride this bike';
    } else {
      this.el.garageAction.textContent = 'Ride Now';
      this.el.garageAction.disabled = false;
      this.el.garageAction.classList.remove('btn-locked');
      this.el.garageStatusNote.textContent = statusMessage || 'Drag to inspect bike';
    }

    const wrap = this.el.garageOptions;
    wrap.innerHTML = '';

    if (this.garageTab === 'model') {
      BIKE_MODELS.forEach((b) => {
        const isOwned = progress.unlockedBikes.includes(b.id);
        const isPreview = activeBikeId === b.id;
        const isEq = customization.bikeId === b.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `option-card bike-card${isPreview ? ' active' : ''}${!isOwned ? ' locked' : ''}`;
        const tag = isEq ? 'Equipped' : isOwned ? 'Owned' : `${b.price} Coins`;
        btn.innerHTML = `<span class="bk-name">${b.name}</span><span class="bk-tag">${tag}</span>`;
        btn.addEventListener('click', () => this.cb.onPreviewBike(b.id));
        wrap.appendChild(btn);
      });
    } else if (this.garageTab === 'paint') {
      PAINT_PRESETS.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `option-card${customization.paintId === p.id ? ' active' : ''}`;
        const sw = document.createElement('span');
        sw.className = 'option-swatch';
        sw.style.background = p.primary;
        btn.appendChild(sw);
        btn.appendChild(document.createTextNode(p.name));
        btn.addEventListener('click', () => this.cb.onCustomize('paintId', p.id));
        wrap.appendChild(btn);
      });
    } else if (this.garageTab === 'rims') {
      RIM_PRESETS.forEach((r) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `option-card${customization.rimId === r.id ? ' active' : ''}`;
        const sw = document.createElement('span');
        sw.className = 'option-swatch';
        sw.style.background = r.color;
        btn.appendChild(sw);
        btn.appendChild(document.createTextNode(r.name));
        btn.addEventListener('click', () => this.cb.onCustomize('rimId', r.id));
        wrap.appendChild(btn);
      });
    } else if (this.garageTab === 'visor') {
      VISOR_PRESETS.forEach((v) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `option-card${customization.visorId === v.id ? ' active' : ''}`;
        const sw = document.createElement('span');
        sw.className = 'option-swatch';
        sw.style.background = v.color;
        btn.appendChild(sw);
        btn.appendChild(document.createTextNode(v.name));
        btn.addEventListener('click', () => this.cb.onCustomize('visorId', v.id));
        wrap.appendChild(btn);
      });
    }
  }

  updateHudButtons(cameraIndex, headlightsOn) {
    const cam = CAMERA_MODES[cameraIndex] || CAMERA_MODES[0];
    this.el.btnHudCam.textContent = `Cam: ${cam.label}`;
    this.el.btnHudLights.classList.toggle('active', headlightsOn);
  }

  showGameOver({ victory, title, reason, score, bestScore, coinsEarned, distanceKm, unit, hasNextMission }) {
    this.el.goKicker.textContent = victory ? 'Mission Complete' : 'Run Ended';
    this.el.goKicker.classList.toggle('kicker-good', victory);
    this.el.goTitle.textContent = title;
    this.el.goReason.textContent = reason;
    this.el.goScore.textContent = Math.floor(score).toLocaleString();
    this.el.goBestScore.textContent = Math.floor(bestScore).toLocaleString();
    this.el.goCoins.textContent = `+${Math.floor(coinsEarned)}`;
    this.el.goDist.textContent = `${formatDistance(distanceKm, unit)} ${getDistanceLabel(unit)}`;
    this.el.btnGoNext.classList.toggle('hidden', !(victory && hasNextMission));
  }

  updateHudTelemetry(snap, model, unit, zone, hudExtra) {
    if (zone && zone.label && zone.label !== this.lastZoneStr) {
      this.lastZoneStr = zone.label;
      if (this.el.hudZone) this.el.hudZone.textContent = zone.label;
    }

    const speedStr = String(formatSpeed(snap.speedKmh, unit));
    if (speedStr !== this.lastSpeedStr) {
      this.lastSpeedStr = speedStr;
      this.el.hudSpeed.textContent = speedStr;
    }

    const gearStr = String(snap.gear);
    if (gearStr !== this.lastGearStr) {
      this.lastGearStr = gearStr;
      this.el.hudGear.textContent = gearStr;
    }

    const rpmRounded = Math.round(snap.rpm / 50) * 50;
    const rpmStr = `${rpmRounded.toLocaleString()} RPM`;
    if (rpmStr !== this.lastRpmStr) {
      this.lastRpmStr = rpmStr;
      this.el.hudRpm.textContent = rpmStr;
    }

    const ratio = Math.max(0, Math.min(1, snap.rpm / model.maxRpm));
    this.el.tachoFill.style.strokeDashoffset = String(276 * (1 - ratio));
    this.el.tachoFill.classList.toggle('redline', snap.rpm >= model.redlineRpm);

    const distStr = formatDistance(snap.distanceKm, unit);
    if (distStr !== this.lastDistStr) {
      this.lastDistStr = distStr;
      this.el.hudDist.textContent = distStr;
      this.el.pauseDist.textContent = distStr;
    }

    this.el.pauseTop.textContent = String(formatSpeed(snap.topSpeedKmh, unit));

    if (hudExtra) {
      const coinsStr = String(hudExtra.totalCoins);
      if (coinsStr !== this.lastCoinsStr) {
        this.lastCoinsStr = coinsStr;
        this.el.hudCoins.textContent = coinsStr;
      }

      const scoreStr = Math.floor(hudExtra.runScore).toLocaleString();
      if (scoreStr !== this.lastScoreStr) {
        this.lastScoreStr = scoreStr;
        this.el.hudScore.textContent = scoreStr;
        this.el.pauseScore.textContent = scoreStr;
      }

      if (hudExtra.missionName !== this.lastMissionName) {
        this.lastMissionName = hudExtra.missionName;
        this.el.hudMissionName.textContent = hudExtra.missionName;
      }
      if (hudExtra.missionStat !== this.lastMissionStat) {
        this.lastMissionStat = hudExtra.missionStat;
        this.el.hudMissionStat.textContent = hudExtra.missionStat;
      }
      this.el.hudMissionFill.style.width = `${Math.max(0, Math.min(100, hudExtra.missionPct * 100))}%`;
    }

    const integrityPct = Math.max(0, Math.min(100, snap.integrity));
    this.el.hudIntegrityFill.style.width = `${integrityPct}%`;
    this.el.hudIntegrityFill.classList.toggle('low', integrityPct <= 35);

    this.el.hudHint.classList.toggle('dim', snap.speedKmh > 60);
  }
}
