import React from 'react';
import { Fuel, Wrench, X, Sun, CloudRain, Monitor } from 'lucide-react';
import {
  EconomyState,
  GameSettings,
  GraphicsQuality,
  TransmissionMode,
  VehicleState,
  WeatherType,
} from '../game/types';

interface StationModalProps {
  vehicle: VehicleState;
  economy: EconomyState;
  onRefuel: (percent: number) => void;
  onMaintenance: (service: 'repair' | 'tires' | 'oil') => void;
  onClose: () => void;
}

export const StationModal: React.FC<StationModalProps> = ({
  vehicle,
  economy,
  onRefuel,
  onMaintenance,
  onClose,
}) => {
  const repairCost = Math.max(80, Math.round(vehicle.damage * 14));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.88)' }}
    >
      <div className="w-full max-w-2xl bg-[#0f172a] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Fuel className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold text-white">
              محطة وقود النيل وورشة الصيانة
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-num font-bold text-amber-400 text-sm">
              {Math.round(economy.moneyEgp).toLocaleString('en-US')} ج.م
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المحطة"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Fueling Section */}
          <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">التزود بالوقود (سولار / بنزين 92)</span>
              <span className="font-mono-num text-sm font-bold text-amber-300">
                المستوى الحالي: {Math.round(vehicle.fuel)}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${vehicle.fuel}%` }}
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => onRefuel(25)}
                disabled={vehicle.fuel >= 99}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                تفويل +25% (~220 ج.م)
              </button>
              <button
                type="button"
                onClick={() => onRefuel(100)}
                disabled={vehicle.fuel >= 99}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                تفويل التانك بالكامل
              </button>
            </div>
          </div>

          {/* Maintenance Workshop */}
          <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>ورشة الصيانة والإطارات والزيوت</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-400">حالة الهيكل</div>
                  <div className="text-base font-bold text-white font-mono-num mt-0.5">
                    تلف {Math.round(vehicle.damage)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onMaintenance('repair')}
                  disabled={vehicle.damage <= 0.5 || economy.moneyEgp < repairCost}
                  className="py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  إصلاح ({repairCost} ج.م)
                </button>
              </div>

              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-400">سلامة الإطارات</div>
                  <div className="text-base font-bold text-white font-mono-num mt-0.5">
                    {Math.round(vehicle.tireWear)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onMaintenance('tires')}
                  disabled={vehicle.tireWear >= 98 || economy.moneyEgp < 650}
                  className="py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  تغيير إطارات (650 ج.م)
                </button>
              </div>

              <div className="bg-slate-950/70 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-400">صلاحية زيت المحرك</div>
                  <div className="text-base font-bold text-white font-mono-num mt-0.5">
                    {Math.round(vehicle.oilHealth)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onMaintenance('oil')}
                  disabled={vehicle.oilHealth >= 98 || economy.moneyEgp < 320}
                  className="py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  تغيير زيت (320 ج.م)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onResetSave,
  onClose,
}) => {
  const update = (patch: Partial<GameSettings>) => onChange({ ...settings, ...patch });

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.88)' }}
    >
      <div className="w-full max-w-2xl bg-[#0f172a] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Monitor className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-extrabold text-white">
              إعدادات الجرافيك والطقس والتحكم
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scroll">
          {/* Graphics Quality */}
          <div>
            <div className="text-xs font-bold text-slate-300 mb-2">
              جودة الرسومات والأداء (مناسب لجميع الأجهزة)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'low', label: 'منخفضة (سلسة)' },
                  { id: 'medium', label: 'متوسطة (متوازنة)' },
                  { id: 'high', label: 'فائقة (ظلال كاملة)' },
                ] as Array<{ id: GraphicsQuality; label: string }>
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => update({ graphicsQuality: q.id })}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    settings.graphicsQuality === q.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Transmission & Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">ناقل الحركة (الفتيس)</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'auto', label: 'أوتوماتيك' },
                    { id: 'manual', label: 'مانيوال + دبرياج' },
                  ] as Array<{ id: TransmissionMode; label: string }>
                ).map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => update({ transmission: tr.id })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      settings.transmission === tr.id
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/10 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">أزرار اللمس وعجلة القيادة</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => update({ showTouchControls: !settings.showTouchControls })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    settings.showTouchControls
                      ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border-white/10 bg-slate-900 text-slate-300'
                  }`}
                >
                  {settings.showTouchControls ? 'مفعّلة على الشاشة' : 'مخفية (للكمبيوتر)'}
                </button>
                <button
                  type="button"
                  onClick={() => update({ soundMuted: !settings.soundMuted })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    !settings.soundMuted
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-rose-400 bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {settings.soundMuted ? 'الصوت مكتوم' : 'الصوت مفعّل'}
                </button>
              </div>
            </div>
          </div>

          {/* Day / Night Cycle */}
          <div className="bg-slate-900/70 border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Sun className="w-4 h-4 text-amber-400" />
                <span>الوقت من اليوم (دورة ليل ونهار)</span>
              </div>
              <button
                type="button"
                onClick={() => update({ autoDayNight: !settings.autoDayNight })}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  settings.autoDayNight
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {settings.autoDayNight ? 'تقدم تلقائي للوقت' : 'وقت ثابت'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.5}
              value={settings.timeOfDay}
              onChange={(e) => update({ timeOfDay: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-num">
              <span>منتصف الليل 00:00</span>
              <span>الظهيرة 12:00</span>
              <span>الغروب 18:00</span>
            </div>
          </div>

          {/* Weather */}
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 mb-2">
              <CloudRain className="w-4 h-4 text-sky-400" />
              <span>حالة الطقس</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'clear', label: 'صافي' },
                  { id: 'fog', label: 'شبورة' },
                  { id: 'sandstorm', label: 'عاصفة رملية' },
                  { id: 'rain', label: 'مطر خفيف' },
                ] as Array<{ id: WeatherType; label: string }>
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => update({ weather: w.id })}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    settings.weather === w.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border-white/10 bg-slate-900 text-slate-300'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex justify-between items-center">
            <button
              type="button"
              onClick={onResetSave}
              className="px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs font-bold hover:bg-rose-500/25 cursor-pointer"
            >
              بدء مسيرة جديدة (إعادة ضبط الحفظ)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              تم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
