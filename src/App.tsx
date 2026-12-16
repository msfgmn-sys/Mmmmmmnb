import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EGYPT_GOVERNORATES, GOVERNORATE_BY_ID } from './data/egyptMap';
import { audioEngine } from './game/audio';
import {
  advanceTripProgress,
  calculateFleetTripBonus,
  createInitialEconomy,
  createInitialVehicleState,
  createTrip,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  detectNearbyZone,
  performMaintenance,
  purchaseFleetBus,
  refuelVehicle,
  shiftGearDown,
  shiftGearUp,
  stepVehiclePhysics,
} from './game/simulation';
import {
  ActiveTrip,
  CameraMode,
  EconomyState,
  GameScreenState,
  GameSettings,
  HudSnapshot,
  VehicleCustomization,
  VehicleState,
} from './game/types';
import { mountEgyptWorld, WorldController } from './three/egyptWorld';
import { TitleScreen } from './components/TitleScreen';
import { DrivingHUD } from './components/DrivingHUD';
import { EgyptMapModal } from './components/EgyptMapModal';
import { GarageModal } from './components/GarageModal';
import { SettingsModal, StationModal } from './components/StationAndSettingsModal';

const STORAGE_KEY = 'egypt_microbus_life_2027_save_v1';

interface SavedBundle {
  economy: EconomyState;
  customization: VehicleCustomization;
  settings: GameSettings;
}

function loadSavedBundle(): SavedBundle {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        economy: createInitialEconomy(),
        customization: DEFAULT_CUSTOMIZATION,
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedBundle>;
    return {
      economy: { ...createInitialEconomy(), ...(parsed.economy ?? {}) },
      customization: { ...DEFAULT_CUSTOMIZATION, ...(parsed.customization ?? {}) },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return {
      economy: createInitialEconomy(),
      customization: DEFAULT_CUSTOMIZATION,
      settings: DEFAULT_SETTINGS,
    };
  }
}

export default function App() {
  const initialBundle = useRef<SavedBundle>(loadSavedBundle());
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screen, setScreen] = useState<GameScreenState>(
    autostart ? 'playing' : 'title'
  );
  const [economy, setEconomy] = useState<EconomyState>(initialBundle.current.economy);
  const [customization, setCustomization] = useState<VehicleCustomization>(
    initialBundle.current.customization
  );
  const [settings, setSettings] = useState<GameSettings>(initialBundle.current.settings);
  const [activeTrip, setActiveTrip] = useState<ActiveTrip>(() =>
    createTrip(initialBundle.current.economy.currentGovId, 'giza', 6)
  );
  const [notification, setNotification] = useState<string | null>(null);

  // Mutable simulation refs so 60Hz loop never tears down WebGL or stutters React
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<WorldController | null>(null);
  const vehicleRef = useRef<VehicleState>(createInitialVehicleState());
  const screenRef = useRef<GameScreenState>(screen);
  const economyRef = useRef<EconomyState>(economy);
  const customRef = useRef<VehicleCustomization>(customization);
  const settingsRef = useRef<GameSettings>(settings);
  const tripRef = useRef<ActiveTrip>(activeTrip);
  const cameraModeRef = useRef<CameraMode>('chase');

  const keysHeld = useRef<Set<string>>(new Set());
  const touchInputRef = useRef({
    throttle: 0,
    brake: 0,
    steer: 0,
    clutch: false,
  });

  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot>(() => ({
    speedKmh: 0,
    rpm: 820,
    gear: '1',
    fuel: 82,
    engineTemp: 86,
    damage: 0,
    tireWear: 95,
    oilHealth: 94,
    handbrake: false,
    doorsOpen: false,
    headlightsOn: false,
    wipersOn: false,
    cameraMode: 'chase',
    laneOffset: 2.2,
    worldZ: 0,
    nearbyZone: { type: 'none', label: '', distanceM: 999 },
    timeOfDay: initialBundle.current.settings.timeOfDay,
  }));

  const notifyTimerRef = useRef<number>(0);
  const showToast = useCallback((msg: string) => {
    setNotification(msg);
    window.clearTimeout(notifyTimerRef.current);
    notifyTimerRef.current = window.setTimeout(() => setNotification(null), 3800);
  }, []);

  // Keep refs & document.body.dataset.state synced
  useEffect(() => {
    screenRef.current = screen;
    document.body.dataset.state =
      screen === 'title'
        ? 'title'
        : screen === 'paused'
        ? 'paused'
        : 'playing';
  }, [screen]);

  useEffect(() => {
    economyRef.current = economy;
  }, [economy]);

  useEffect(() => {
    customRef.current = customization;
  }, [customization]);

  useEffect(() => {
    settingsRef.current = settings;
    audioEngine.setMuted(settings.soundMuted);
  }, [settings]);

  useEffect(() => {
    tripRef.current = activeTrip;
  }, [activeTrip]);

  // Persist progression to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ economy, customization, settings })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [economy, customization, settings]);

  const startGame = useCallback(() => {
    audioEngine.init();
    (document.activeElement as HTMLElement | null)?.blur?.();
    setScreen('playing');
  }, []);

  const toggleDoor = useCallback(() => {
    const nextOpen = !vehicleRef.current.doorsOpen;
    vehicleRef.current = { ...vehicleRef.current, doorsOpen: nextOpen };
    audioEngine.playDoorPneumatic(nextOpen);
  }, []);

  const toggleHeadlights = useCallback(() => {
    vehicleRef.current = {
      ...vehicleRef.current,
      headlightsOn: !vehicleRef.current.headlightsOn,
    };
  }, []);

  const toggleWipers = useCallback(() => {
    vehicleRef.current = {
      ...vehicleRef.current,
      wipersOn: !vehicleRef.current.wipersOn,
    };
  }, []);

  const toggleHandbrake = useCallback(() => {
    vehicleRef.current = {
      ...vehicleRef.current,
      handbrake: !vehicleRef.current.handbrake,
    };
    audioEngine.playGearClick();
  }, []);

  const cycleCamera = useCallback(() => {
    const order: CameraMode[] = ['chase', 'cockpit', 'hood', 'orbit'];
    const nextIdx = (order.indexOf(cameraModeRef.current) + 1) % order.length;
    cameraModeRef.current = order[nextIdx];
  }, []);

  const handleShiftUp = useCallback(() => {
    vehicleRef.current = {
      ...vehicleRef.current,
      gear: shiftGearUp(vehicleRef.current.gear),
    };
    audioEngine.playGearClick();
  }, []);

  const handleShiftDown = useCallback(() => {
    vehicleRef.current = {
      ...vehicleRef.current,
      gear: shiftGearDown(vehicleRef.current.gear),
    };
    audioEngine.playGearClick();
  }, []);

  const handleHonk = useCallback(() => {
    audioEngine.playHorn();
  }, []);

  // Mount Three.js World ONCE and drive the simulation loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const world = mountEgyptWorld(
      host,
      customRef.current,
      settingsRef.current,
      (dmg) => {
        vehicleRef.current = {
          ...vehicleRef.current,
          damage: Math.min(100, vehicleRef.current.damage + dmg),
          speedKmh: vehicleRef.current.speedKmh * 0.45,
        };
        showToast('انتبه! اصطدام مروري — توجه لأقرب ورشة صيانة');
      }
    );
    worldRef.current = world;

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const stepLoop = (now: number) => {
      rafId = requestAnimationFrame(stepLoop);
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const curScreen = screenRef.current;
      const curSettings = settingsRef.current;
      const curTrip = tripRef.current;
      const curCustom = customRef.current;
      const curGov =
        GOVERNORATE_BY_ID[economyRef.current.currentGovId] ?? EGYPT_GOVERNORATES[0];

      if (curScreen === 'playing') {
        // Combine keyboard + touch inputs
        const keys = keysHeld.current;
        const kThrottle =
          keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
        const kBrake =
          keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
        const kLeft = keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0;
        const kRight = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
        const kClutch = keys.has('ShiftLeft') || keys.has('ShiftRight');

        const v = vehicleRef.current;
        v.throttle = Math.max(kThrottle, touchInputRef.current.throttle);
        v.brake = Math.max(kBrake, touchInputRef.current.brake);
        v.steerInput =
          kLeft + kRight !== 0 ? kLeft + kRight : touchInputRef.current.steer;
        v.clutchEngaged = kClutch || touchInputRef.current.clutch;

        const stepped = stepVehiclePhysics(v, {
          dt,
          transmission: curSettings.transmission,
          engineLevel: curCustom.engineLevel,
          roadType: curTrip.roadType,
          weather: curSettings.weather,
        });
        vehicleRef.current = stepped;

        // Auto day-night progression (gentle, ~1 game hour per 25 real seconds)
        if (curSettings.autoDayNight) {
          curSettings.timeOfDay = (curSettings.timeOfDay + dt * 0.04) % 24;
        }

        // Trip & Passenger progression
        const tripResult = advanceTripProgress(curTrip, stepped, dt);
        if (
          tripResult.boardedNow > 0 ||
          tripResult.disembarkedNow > 0 ||
          tripResult.completedNow ||
          Math.abs(tripResult.trip.drivenKm - curTrip.drivenKm) > 0.02
        ) {
          tripRef.current = tripResult.trip;
        }

        if (tripResult.boardedNow > 0) {
          audioEngine.playCoinChime();
          showToast(`صعد ${tripResult.boardedNow} ركاب جدد إلى الميكروباص`);
        }

        if (tripResult.earnedEgp > 0) {
          const fleetBonus = tripResult.completedNow
            ? calculateFleetTripBonus(economyRef.current)
            : 0;
          const totalReward = tripResult.earnedEgp + fleetBonus;
          audioEngine.playCoinChime();

          setEconomy((prev) => {
            const destId = tripResult.trip.toGovId;
            const unlocked = prev.unlockedGovIds.includes(destId)
              ? prev.unlockedGovIds
              : [...prev.unlockedGovIds, destId];
            return {
              ...prev,
              moneyEgp: prev.moneyEgp + totalReward,
              completedTrips: tripResult.completedNow
                ? prev.completedTrips + 1
                : prev.completedTrips,
              totalKmDriven:
                prev.totalKmDriven +
                (tripResult.completedNow ? tripResult.trip.totalDistanceKm : 0),
              totalPassengersCarried:
                prev.totalPassengersCarried +
                (tripResult.completedNow
                  ? tripResult.trip.passengersBoardedTotal
                  : tripResult.disembarkedNow),
              currentGovId: tripResult.completedNow ? destId : prev.currentGovId,
              unlockedGovIds: unlocked,
            };
          });

          if (tripResult.completedNow) {
            const destGov = GOVERNORATE_BY_ID[tripResult.trip.toGovId];
            const returnGovId = tripResult.trip.fromGovId;
            showToast(
              `وصلت إلى ${destGov?.nameAr ?? 'الوجهة'}! الأرباح +${totalReward} ج.م`
            );
            // Automatically prepare return line trip so driving continues seamlessly
            const nextReturn = createTrip(tripResult.trip.toGovId, returnGovId, 5);
            tripRef.current = nextReturn;
            setActiveTrip(nextReturn);
          }
        }

        audioEngine.updateEngine(stepped.rpm, true, stepped.speedKmh);
      } else {
        audioEngine.updateEngine(820, false, 0);
      }

      // Render 3D scene
      world.updateFromState(
        vehicleRef.current,
        curSettings,
        curCustom,
        cameraModeRef.current,
        curGov.biome,
        curScreen === 'title',
        dt
      );

      // Sync React HUD at <= 10Hz to keep UI crisp without stalling 60Hz loop
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const v = vehicleRef.current;
        setActiveTrip({ ...tripRef.current });
        setHudSnapshot({
          speedKmh: v.speedKmh,
          rpm: v.rpm,
          gear: v.gear,
          fuel: v.fuel,
          engineTemp: v.engineTemp,
          damage: v.damage,
          tireWear: v.tireWear,
          oilHealth: v.oilHealth,
          handbrake: v.handbrake,
          doorsOpen: v.doorsOpen,
          headlightsOn: v.headlightsOn,
          wipersOn: v.wipersOn,
          cameraMode: cameraModeRef.current,
          laneOffset: v.laneOffset,
          worldZ: v.worldZ,
          nearbyZone: detectNearbyZone(v.worldZ),
          timeOfDay: settingsRef.current.timeOfDay,
        });
      }
    };

    rafId = requestAnimationFrame(stepLoop);

    return () => {
      cancelAnimationFrame(rafId);
      world.dispose();
    };
  }, [showToast]);

  // Global keyboard & focus-loss release listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const cur = screenRef.current;
      if (cur === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (cur === 'playing') setScreen('paused');
        else if (cur !== 'title') setScreen('playing');
        return;
      }

      if (cur !== 'playing') return;

      keysHeld.current.add(e.code);

      if (e.code === 'Space') {
        e.preventDefault();
        toggleHandbrake();
      } else if (e.code === 'KeyO') {
        toggleDoor();
      } else if (e.code === 'KeyL') {
        toggleHeadlights();
      } else if (e.code === 'KeyK') {
        toggleWipers();
      } else if (e.code === 'KeyC') {
        cycleCamera();
      } else if (e.code === 'KeyH') {
        handleHonk();
      } else if (e.code === 'KeyE') {
        handleShiftUp();
      } else if (e.code === 'KeyQ') {
        handleShiftDown();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.current.delete(e.code);
    };

    const clearHeld = () => {
      keysHeld.current.clear();
      touchInputRef.current = { throttle: 0, brake: 0, steer: 0, clutch: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [
    cycleCamera,
    handleHonk,
    handleShiftDown,
    handleShiftUp,
    startGame,
    toggleDoor,
    toggleHandbrake,
    toggleHeadlights,
    toggleWipers,
  ]);

  // Modal Handlers
  const handleSelectTrip = (toGovId: string) => {
    const newTrip = createTrip(economy.currentGovId, toGovId, 6);
    tripRef.current = newTrip;
    setActiveTrip(newTrip);
    // If selecting current governorate, move directly into its local streets
    if (toGovId === economy.currentGovId) {
      showToast(`تجول حر داخل محافظة ${GOVERNORATE_BY_ID[toGovId]?.nameAr}`);
    } else {
      setEconomy((prev) => ({
        ...prev,
        moneyEgp: Math.max(0, prev.moneyEgp - newTrip.tollPaidEgp),
      }));
      showToast(
        `انطلقت رحلة جديدة إلى ${GOVERNORATE_BY_ID[toGovId]?.nameAr} (رسوم بوابة ${newTrip.tollPaidEgp} ج.م)`
      );
    }
    setScreen('playing');
  };

  const handleUpdateCustomization = (next: VehicleCustomization, costEgp: number) => {
    if (economy.moneyEgp < costEgp) return false;
    setEconomy((prev) => ({ ...prev, moneyEgp: prev.moneyEgp - costEgp }));
    setCustomization(next);
    audioEngine.playCoinChime();
    return true;
  };

  const handlePurchaseBus = (idx: number) => {
    const res = purchaseFleetBus(economy, idx);
    if (!res.success) return false;
    setEconomy(res.economy);
    audioEngine.playCoinChime();
    return true;
  };

  const handleRefuel = (percent: number) => {
    const res = refuelVehicle(vehicleRef.current, economy, percent);
    if (res.addedPercent <= 0) {
      showToast('الرصيد لا يكفي أو التانك ممتلئ بالفعل');
      return;
    }
    vehicleRef.current = res.vehicle;
    setEconomy(res.economy);
    audioEngine.playCoinChime();
    showToast(`تم التزود بالوقود (-${res.costEgp} ج.م)`);
  };

  const handleMaintenance = (service: 'repair' | 'tires' | 'oil') => {
    const res = performMaintenance(vehicleRef.current, economy, service);
    if (!res.success) {
      showToast('المركبة سليمة أو الرصيد غير كافٍ');
      return;
    }
    vehicleRef.current = res.vehicle;
    setEconomy(res.economy);
    audioEngine.playGearClick();
    showToast(`تمت الصيانة بنجاح (-${res.costEgp} ج.م)`);
  };

  const handleResetSave = () => {
    localStorage.removeItem(STORAGE_KEY);
    const freshEcon = createInitialEconomy();
    const freshTrip = createTrip('cairo', 'giza', 6);
    vehicleRef.current = createInitialVehicleState();
    tripRef.current = freshTrip;
    setEconomy(freshEcon);
    setCustomization(DEFAULT_CUSTOMIZATION);
    setSettings(DEFAULT_SETTINGS);
    setActiveTrip(freshTrip);
    setScreen('title');
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#06080d]">
      {/* 16:9 Landscape Viewport */}
      <div className="landscape-stage" data-testid="game-stage">
        {/* Isolated WebGL Host Container */}
        <div
          ref={canvasHostRef}
          data-testid="three-canvas-host"
          className="absolute inset-0 w-full h-full"
        />

        {/* Title Screen */}
        {screen === 'title' && (
          <TitleScreen
            economy={economy}
            onStart={startGame}
            onOpenMap={() => setScreen('map')}
            onOpenGarage={() => setScreen('garage')}
            onOpenSettings={() => setScreen('settings')}
          />
        )}

        {/* Active Gameplay HUD */}
        {screen === 'playing' && (
          <DrivingHUD
            hud={hudSnapshot}
            trip={activeTrip}
            economy={economy}
            settings={settings}
            notification={notification}
            onOpenMap={() => setScreen('map')}
            onOpenGarage={() => setScreen('garage')}
            onOpenStation={() => setScreen('station')}
            onOpenSettings={() => setScreen('settings')}
            onPause={() => setScreen('paused')}
            onToggleDoor={toggleDoor}
            onToggleHeadlights={toggleHeadlights}
            onToggleWipers={toggleWipers}
            onToggleHandbrake={toggleHandbrake}
            onCycleCamera={cycleCamera}
            onHonk={handleHonk}
            onShiftUp={handleShiftUp}
            onShiftDown={handleShiftDown}
            onToggleMute={() =>
              setSettings((s) => ({ ...s, soundMuted: !s.soundMuted }))
            }
            onTouchInput={(patch) => {
              touchInputRef.current = { ...touchInputRef.current, ...patch };
            }}
          />
        )}

        {/* Pause Modal */}
        {screen === 'paused' && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(5, 8, 15, 0.82)' }}
          >
            <div className="w-full max-w-md bg-[#0f172a] border border-white/15 rounded-2xl p-6 text-center space-y-5 shadow-2xl">
              <h2 className="text-2xl font-extrabold text-white">تم إيقاف القيادة مؤقتاً</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900 rounded-xl p-3 border border-white/10">
                  <div className="text-slate-400">الرصيد الحالي</div>
                  <div className="text-base font-bold text-amber-400 font-mono-num mt-1">
                    {Math.round(economy.moneyEgp)} ج.م
                  </div>
                </div>
                <div className="bg-slate-900 rounded-xl p-3 border border-white/10">
                  <div className="text-slate-400">الرحلات المكتملة</div>
                  <div className="text-base font-bold text-emerald-400 font-mono-num mt-1">
                    {economy.completedTrips}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setScreen('playing')}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  استكمال القيادة
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('map')}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer"
                >
                  خريطة المحافظات
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('title')}
                  className="w-full py-3 rounded-xl bg-slate-900 border border-white/15 hover:bg-slate-800 text-slate-300 font-bold text-sm cursor-pointer"
                >
                  الشاشة الرئيسية
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Egypt 27-Governorates Map */}
        {screen === 'map' && (
          <EgyptMapModal
            currentGovId={economy.currentGovId}
            activeDestinationId={activeTrip.toGovId}
            onSelectTrip={handleSelectTrip}
            onClose={() =>
              setScreen(document.body.dataset.state === 'title' ? 'title' : 'playing')
            }
          />
        )}

        {/* Garage & Transport Company Fleet Modal */}
        {screen === 'garage' && (
          <GarageModal
            customization={customization}
            economy={economy}
            onUpdateCustomization={handleUpdateCustomization}
            onPurchaseBus={handlePurchaseBus}
            onRenameCompany={(name) =>
              setEconomy((prev) => ({ ...prev, companyName: name }))
            }
            onClose={() =>
              setScreen(document.body.dataset.state === 'title' ? 'title' : 'playing')
            }
          />
        )}

        {/* Gas Station & Workshop Modal */}
        {screen === 'station' && (
          <StationModal
            vehicle={vehicleRef.current}
            economy={economy}
            onRefuel={handleRefuel}
            onMaintenance={handleMaintenance}
            onClose={() => setScreen('playing')}
          />
        )}

        {/* Graphics / Weather / Controls Settings Modal */}
        {screen === 'settings' && (
          <SettingsModal
            settings={settings}
            onChange={setSettings}
            onResetSave={handleResetSave}
            onClose={() =>
              setScreen(document.body.dataset.state === 'title' ? 'title' : 'playing')
            }
          />
        )}

        {/* Landscape Orientation Hint on Portrait Phones */}
        <div
          className="portrait-warning fixed inset-0 z-50 flex-col items-center justify-center p-6 text-center gap-3"
          style={{ backgroundColor: 'rgba(6, 8, 13, 0.96)' }}
        >
          <p className="text-lg font-extrabold text-amber-400">
            يرجى تدوير الهاتف للوضع الأفقي (Landscape 16:9)
          </p>
          <p className="text-xs text-slate-300 max-w-xs">
            تم تصميم لعبة Egypt Microbus Life 2027 للعب بالعرض الكامل لتجربة قيادة واقعية.
          </p>
        </div>
      </div>
    </div>
  );
}
