import React, { useRef, useState } from 'react';
import {
  Camera,
  DoorOpen,
  Fuel,
  Lightbulb,
  Map,
  Pause,
  Settings,
  Volume2,
  VolumeX,
  Wrench,
  CloudRain,
  Disc,
  Megaphone,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { GOVERNORATE_BY_ID } from '../data/egyptMap';
import {
  ActiveTrip,
  CameraMode,
  EconomyState,
  GameSettings,
  HudSnapshot,
} from '../game/types';

interface DrivingHUDProps {
  hud: HudSnapshot;
  trip: ActiveTrip;
  economy: EconomyState;
  settings: GameSettings;
  notification: string | null;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenStation: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onToggleDoor: () => void;
  onToggleHeadlights: () => void;
  onToggleWipers: () => void;
  onToggleHandbrake: () => void;
  onCycleCamera: () => void;
  onHonk: () => void;
  onShiftUp: () => void;
  onShiftDown: () => void;
  onToggleMute: () => void;
  onTouchInput: (patch: {
    throttle?: number;
    brake?: number;
    steer?: number;
    clutch?: boolean;
  }) => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  chase: 'خارجية',
  cockpit: 'المقصورة',
  hood: 'الكبوت',
  orbit: 'استعراض',
};

export const DrivingHUD: React.FC<DrivingHUDProps> = ({
  hud,
  trip,
  economy,
  settings,
  notification,
  onOpenMap,
  onOpenGarage,
  onOpenStation,
  onOpenSettings,
  onPause,
  onToggleDoor,
  onToggleHeadlights,
  onToggleWipers,
  onToggleHandbrake,
  onCycleCamera,
  onHonk,
  onShiftUp,
  onShiftDown,
  onToggleMute,
  onTouchInput,
}) => {
  const fromGov = GOVERNORATE_BY_ID[trip.fromGovId]?.nameAr ?? 'القاهرة';
  const toGov = GOVERNORATE_BY_ID[trip.toGovId]?.nameAr ?? 'الجيزة';
  const remainingKm = Math.max(0, trip.totalDistanceKm - trip.drivenKm);
  const progressPct = Math.min(
    100,
    Math.round((trip.drivenKm / Math.max(0.1, trip.totalDistanceKm)) * 100)
  );

  // Virtual Steering Wheel drag tracking
  const wheelRef = useRef<HTMLDivElement>(null);
  const [wheelVisualDeg, setWheelVisualDeg] = useState(0);
  const draggingWheel = useRef(false);

  const updateSteerFromPointer = (clientX: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    // Left screen = steer left (+1 in our right-handed world? Actually let's match A/Left = -1)
    const norm = Math.max(-1, Math.min(1, (clientX - cx) / (rect.width * 0.6)));
    setWheelVisualDeg(norm * 110);
    onTouchInput({ steer: norm });
  };

  // Minimap upcoming station / stop position relative to bus
  const modZ = ((hud.worldZ % 420) + 420) % 420;
  const distToStop = (140 - modZ + 420) % 420;
  const distToGas = (290 - modZ + 420) % 420;

  // Format time of day
  const hrs = Math.floor(hud.timeOfDay) % 24;
  const mins = Math.floor((hud.timeOfDay % 1) * 60);
  const timeStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Perimeter Clusters (Center 35%-65% stays clean except momentary zone prompt) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top Right (RTL Start): Economy, Active Trip, Passengers */}
        <div
          className="pointer-events-auto flex items-center gap-4 px-4 py-2.5 rounded-xl border border-white/12 shadow-lg"
          style={{ backgroundColor: 'rgba(11, 15, 23, 0.88)' }}
        >
          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400">الرصيد</span>
            <span className="text-lg md:text-xl font-bold text-amber-400 font-mono-num">
              {Math.round(economy.moneyEgp).toLocaleString('en-US')}{' '}
              <span className="text-xs font-normal text-amber-200">ج.م</span>
            </span>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400">
              خط السير · {trip.roadType}
            </span>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <span>{fromGov}</span>
              <span className="text-amber-400">←</span>
              <span>{toGov}</span>
              <span className="text-xs font-mono-num text-emerald-400">
                ({remainingKm.toFixed(1)} كم)
              </span>
            </div>
            <div className="w-40 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div className="flex flex-col items-center">
            <span className="text-[11px] text-slate-400">الركاب</span>
            <span className="text-base font-bold text-emerald-300 font-mono-num">
              {trip.passengers}/{trip.maxPassengers}
            </span>
          </div>
        </div>

        {/* Center Notification Toast / Zone Action Prompt (only when relevant) */}
        <div className="flex flex-col items-center gap-2 max-w-md">
          {hud.nearbyZone.type !== 'none' && (
            <div
              className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border border-amber-400/50 shadow-lg"
              style={{ backgroundColor: 'rgba(17, 24, 39, 0.92)' }}
            >
              <span className="text-sm font-bold text-amber-300">
                {hud.nearbyZone.label}
              </span>
              {hud.nearbyZone.type === 'gas_station' && (
                <button
                  type="button"
                  onClick={onOpenStation}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  دخول المحطة والورشة
                </button>
              )}
              {hud.nearbyZone.type === 'bus_stop' && (
                <span className="text-xs text-emerald-300">
                  {hud.doorsOpen && Math.abs(hud.speedKmh) < 4
                    ? 'جاري صعود الركاب...'
                    : 'قف وافتح الباب [O] لتحميل الركاب'}
                </span>
              )}
            </div>
          )}

          {notification && (
            <div
              className="px-4 py-1.5 rounded-lg border border-emerald-400/40 text-xs md:text-sm font-bold text-emerald-200 shadow"
              style={{ backgroundColor: 'rgba(6, 78, 59, 0.92)' }}
            >
              {notification}
            </div>
          )}
        </div>

        {/* Top Left (RTL End): Minimap + Utility Actions */}
        <div className="flex items-start gap-2.5">
          {/* Action Buttons */}
          <div
            className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-xl border border-white/12 shadow-lg"
            style={{ backgroundColor: 'rgba(11, 15, 23, 0.88)' }}
          >
            <button
              type="button"
              onClick={onOpenMap}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg hover:bg-white/10 text-xs font-bold text-slate-100 cursor-pointer"
              title="خريطة مصر"
            >
              <Map className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">الخريطة</span>
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg hover:bg-white/10 text-xs font-bold text-slate-100 cursor-pointer"
              title="الجراج والشركة"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">الجراج</span>
            </button>
            <button
              type="button"
              onClick={onOpenStation}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg hover:bg-white/10 text-xs font-bold text-slate-100 cursor-pointer"
              title="بنزين وصيانة"
            >
              <Fuel className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">المحطة</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="الإعدادات"
              className="p-2 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={settings.soundMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
            >
              {settings.soundMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="إيقاف مؤقت"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Live Road Minimap */}
          <div
            className="pointer-events-auto hidden sm:flex flex-col items-center p-2 rounded-xl border border-white/15 shadow-lg"
            style={{ backgroundColor: 'rgba(11, 15, 23, 0.9)' }}
          >
            <svg viewBox="0 0 80 80" className="w-16 h-16">
              <rect x="0" y="0" width="80" height="80" rx="10" fill="#0f172a" />
              {/* Asphalt band */}
              <rect x="24" y="0" width="32" height="80" fill="#334155" />
              <line x1="40" y1="0" x2="40" y2="80" stroke="#eab308" strokeWidth="1.5" strokeDasharray="4 4" />
              {/* Upcoming Bus Stop marker */}
              {distToStop < 180 && (
                <rect
                  x="50"
                  y={Math.max(4, 62 - (distToStop / 180) * 56)}
                  width="8"
                  height="8"
                  rx="2"
                  fill="#10b981"
                />
              )}
              {/* Upcoming Gas Station marker */}
              {distToGas < 180 && (
                <rect
                  x="50"
                  y={Math.max(4, 62 - (distToGas / 180) * 56)}
                  width="8"
                  height="8"
                  rx="2"
                  fill="#f59e0b"
                />
              )}
              {/* Player Microbus Arrow */}
              <polygon
                points={`${40 + hud.laneOffset * 2.1},58 ${35 + hud.laneOffset * 2.1},70 ${45 + hud.laneOffset * 2.1},70`}
                fill="#38bdf8"
              />
            </svg>
            <span className="text-[10px] font-mono-num text-slate-300 mt-0.5">
              {timeStr}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Corner Driving Clusters + Optional Touch Controls */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom Right (RTL Start): Instrument Telemetry + Microbus Action Switches */}
        <div className="flex items-end gap-3">
          <div
            className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-2xl border border-white/12 shadow-xl"
            style={{ backgroundColor: 'rgba(11, 15, 23, 0.9)' }}
          >
            {/* Speed & Gear */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <span className="text-3xl md:text-4xl font-bold leading-none text-white font-display-num">
                  {Math.round(Math.abs(hud.speedKmh))}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">كم/س</span>
              </div>

              <div className="flex flex-col items-center gap-1">
                {settings.transmission === 'manual' && (
                  <button
                    type="button"
                    onClick={onShiftUp}
                    aria-label="نقل لأعلى"
                    className="w-7 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/50 flex items-center justify-center font-display-num font-bold text-lg text-amber-400">
                  {hud.gear}
                </div>
                {settings.transmission === 'manual' && (
                  <button
                    type="button"
                    onClick={onShiftDown}
                    aria-label="نقل لأسفل"
                    className="w-7 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* RPM / Fuel / Temp / Damage */}
            <div className="flex flex-col gap-1.5 w-32 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">RPM</span>
                <span className="font-mono-num text-slate-200">
                  {Math.round(hud.rpm)}
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${hud.rpm > 3800 ? 'bg-rose-500' : 'bg-sky-400'}`}
                  style={{ width: `${Math.min(100, (hud.rpm / 4600) * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-0.5">
                <span className="text-slate-400">الوقود</span>
                <span
                  className={`font-mono-num font-bold ${
                    hud.fuel < 20 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {Math.round(hud.fuel)}%
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${hud.fuel < 20 ? 'bg-rose-500' : 'bg-amber-400'}`}
                  style={{ width: `${hud.fuel}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                <span className="font-mono-num">حرارة {Math.round(hud.engineTemp)}°</span>
                <span className="font-mono-num">تلف {Math.round(hud.damage)}%</span>
              </div>
            </div>
          </div>

          {/* Microbus Quick Action Switches */}
          <div
            className="pointer-events-auto grid grid-cols-3 gap-1.5 p-2 rounded-2xl border border-white/12 shadow-xl"
            style={{ backgroundColor: 'rgba(11, 15, 23, 0.9)' }}
          >
            <button
              type="button"
              onClick={onToggleDoor}
              className={`flex flex-col items-center justify-center px-2.5 py-2 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                hud.doorsOpen
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <DoorOpen className="w-4 h-4 mb-0.5" />
              <span>الباب</span>
            </button>

            <button
              type="button"
              onClick={onToggleHeadlights}
              className={`flex flex-col items-center justify-center px-2.5 py-2 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                hud.headlightsOn
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Lightbulb className="w-4 h-4 mb-0.5" />
              <span>أنوار</span>
            </button>

            <button
              type="button"
              onClick={onToggleHandbrake}
              className={`flex flex-col items-center justify-center px-2.5 py-2 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                hud.handbrake
                  ? 'bg-rose-500/30 text-rose-300 border border-rose-400/60'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Disc className="w-4 h-4 mb-0.5" />
              <span>فرامل يد</span>
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              className="flex flex-col items-center justify-center px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
            >
              <Camera className="w-4 h-4 mb-0.5 text-sky-400" />
              <span>{CAMERA_LABELS[hud.cameraMode]}</span>
            </button>

            <button
              type="button"
              onClick={onToggleWipers}
              className={`flex flex-col items-center justify-center px-2.5 py-2 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                hud.wipersOn
                  ? 'bg-sky-500/25 text-sky-300 border border-sky-400/50'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <CloudRain className="w-4 h-4 mb-0.5" />
              <span>مساحات</span>
            </button>

            <button
              type="button"
              onClick={onHonk}
              className="flex flex-col items-center justify-center px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-amber-500/25 text-amber-300 text-[10px] font-bold cursor-pointer"
            >
              <Megaphone className="w-4 h-4 mb-0.5" />
              <span>كلاكس</span>
            </button>
          </div>
        </div>

        {/* Bottom Left (RTL End): Touch Steering Wheel & Gas / Brake / Clutch Pedals */}
        {settings.showTouchControls && (
          <div className="pointer-events-auto flex items-end gap-3">
            {/* Pedals: Gas, Brake, Optional Clutch */}
            <div className="flex items-end gap-2">
              {settings.transmission === 'manual' && (
                <button
                  type="button"
                  onPointerDown={() => onTouchInput({ clutch: true })}
                  onPointerUp={() => onTouchInput({ clutch: false })}
                  onPointerLeave={() => onTouchInput({ clutch: false })}
                  className="w-12 h-16 rounded-xl bg-slate-900/90 border border-sky-400/40 active:bg-sky-500/30 text-xs font-bold text-sky-300 flex flex-col items-center justify-center cursor-pointer"
                >
                  <span>دبرياج</span>
                </button>
              )}
              <button
                type="button"
                onPointerDown={() => onTouchInput({ brake: 1 })}
                onPointerUp={() => onTouchInput({ brake: 0 })}
                onPointerLeave={() => onTouchInput({ brake: 0 })}
                className="w-14 h-20 rounded-xl bg-slate-900/90 border border-rose-500/50 active:bg-rose-500/35 text-xs font-bold text-rose-300 flex flex-col items-center justify-center cursor-pointer"
              >
                <span>فرامل</span>
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchInput({ throttle: 1 })}
                onPointerUp={() => onTouchInput({ throttle: 0 })}
                onPointerLeave={() => onTouchInput({ throttle: 0 })}
                className="w-16 h-24 rounded-xl bg-slate-900/90 border border-emerald-500/50 active:bg-emerald-500/35 text-sm font-extrabold text-emerald-300 flex flex-col items-center justify-center cursor-pointer"
              >
                <span>بنزين</span>
              </button>
            </div>

            {/* Interactive Touch Steering Wheel */}
            <div
              ref={wheelRef}
              role="slider"
              aria-label="عجلة القيادة"
              aria-valuemin={-1}
              aria-valuemax={1}
              aria-valuenow={Math.round(wheelVisualDeg / 110)}
              tabIndex={-1}
              onPointerDown={(e) => {
                draggingWheel.current = true;
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                updateSteerFromPointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (draggingWheel.current) updateSteerFromPointer(e.clientX);
              }}
              onPointerUp={() => {
                draggingWheel.current = false;
                setWheelVisualDeg(0);
                onTouchInput({ steer: 0 });
              }}
              onPointerCancel={() => {
                draggingWheel.current = false;
                setWheelVisualDeg(0);
                onTouchInput({ steer: 0 });
              }}
              className="w-24 h-24 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
              style={{
                backgroundColor: 'rgba(11, 15, 23, 0.86)',
                border: '2px solid rgba(255,255,255,0.16)',
              }}
            >
              <svg
                viewBox="0 0 100 100"
                className="w-20 h-20 transition-transform duration-75"
                style={{ transform: `rotate(${wheelVisualDeg}deg)` }}
              >
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <line x1="10" y1="50" x2="90" y2="50" stroke="#94a3b8" strokeWidth="7" />
                <line x1="50" y1="50" x2="50" y2="90" stroke="#94a3b8" strokeWidth="7" />
                <circle cx="50" cy="50" r="11" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
                <path
                  d="M50 42 L50 50 L57 54 M50 50 L43 54"
                  stroke="#f59e0b"
                  strokeWidth="2"
                  fill="none"
                />
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
