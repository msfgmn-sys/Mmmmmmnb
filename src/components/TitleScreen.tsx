import React from 'react';
import { Map, Wrench, Settings, Play } from 'lucide-react';
import { EconomyState } from '../game/types';
import { GOVERNORATE_BY_ID } from '../data/egyptMap';

interface TitleScreenProps {
  economy: EconomyState;
  onStart: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  economy,
  onStart,
  onOpenMap,
  onOpenGarage,
  onOpenSettings,
}) => {
  const currentGov = GOVERNORATE_BY_ID[economy.currentGovId]?.nameAr ?? 'القاهرة';

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(8,11,18,0.12) 0%, rgba(8,11,18,0.45) 45%, rgba(8,11,18,0.88) 100%)',
      }}
    >
      {/* Top minimal bar */}
      <div className="flex items-center justify-between text-xs md:text-sm text-amber-200/90 pointer-events-auto">
        <div className="flex items-center gap-3 font-medium">
          <span>{economy.companyName}</span>
          <span aria-hidden="true">·</span>
          <span>المحافظة الحالية: {currentGov}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num font-bold text-amber-400">
            {Math.round(economy.moneyEgp).toLocaleString('en-US')} ج.م
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="الإعدادات"
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111827]/90 border border-white/15 text-slate-100 hover:border-amber-400/60 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-amber-400" />
          <span>الإعدادات</span>
        </button>
      </div>

      {/* Right-aligned Title Lockup leaving left/center 3D Mercedes Microbus stage unobstructed */}
      <div className="max-w-lg ms-0 me-auto md:ms-0 flex flex-col gap-5 pointer-events-auto">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            {/* Bespoke SVG Egyptian Crest & Mercedes Star Icon */}
            <svg
              viewBox="0 0 72 72"
              className="w-16 h-16 shrink-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="egyptGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="55%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              <rect x="60" y="10" width="7" height="16" fill="#dc2626" rx="1" />
              <rect x="60" y="28" width="7" height="16" fill="#f8fafc" rx="1" />
              <rect x="60" y="46" width="7" height="16" fill="#111827" rx="1" />
              <circle cx="30" cy="36" r="24" fill="rgba(15,23,42,0.85)" stroke="url(#egyptGold)" strokeWidth="3" />
              <path
                d="M30 12 L30 36 L50 48 M30 36 L10 48"
                stroke="url(#egyptGold)"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>

            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                حياة الميكروباص في مصر
              </h1>
              <div className="text-sm md:text-base font-bold text-amber-400 font-display-num tracking-wider mt-0.5 drop-shadow">
                EGYPT MICROBUS LIFE 2027
              </div>
            </div>
          </div>

          <p className="text-sm md:text-base text-slate-200/95 leading-relaxed max-w-md drop-shadow">
            انطلق بسيارة مرسيدس سبرينتر عبر 27 محافظة مصرية، احمل الركاب بين المواقف، زوّد الوقود، طوّر سيارتك وأسّس شركة النقل الخاصة بك.
          </p>
        </div>

        {/* Primary & Secondary Actions (<= 3 primary actions) */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="flex items-center gap-3 px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-base shadow-[0_6px_24px_rgba(245,158,11,0.4)] transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>ابدأ القيادة</span>
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#111827]/95 border border-white/15 hover:border-amber-400/60 text-slate-100 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Map className="w-4 h-4 text-amber-400" />
            <span>خريطة مصر (27 محافظة)</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#111827]/95 border border-white/15 hover:border-amber-400/60 text-slate-100 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>الجراج والشركة</span>
          </button>
        </div>
      </div>

      {/* Bottom flat control hint */}
      <div className="flex items-center justify-between text-xs text-slate-300/85 border-t border-white/10 pt-3">
        <span>
          التحكم: W/S أو الأسهم للقيادة · A/D للتوجيه · O لفتح الباب · C للكاميرا · Space فرامل يد · H للكلاكس
        </span>
        <span className="font-mono-num">
          الأسطول: {economy.fleet.length} · الرحلات المكتملة: {economy.completedTrips}
        </span>
      </div>
    </div>
  );
};
