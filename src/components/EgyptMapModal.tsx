import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Search, X, Landmark, Building2 } from 'lucide-react';
import { EGYPT_GOVERNORATES, GOVERNORATE_BY_ID } from '../data/egyptMap';
import { EgyptRegion, Governorate } from '../game/types';

interface EgyptMapModalProps {
  currentGovId: string;
  activeDestinationId: string;
  onSelectTrip: (toGovId: string) => void;
  onClose: () => void;
}

const REGIONS: Array<'الكل' | EgyptRegion> = [
  'الكل',
  'القاهرة الكبرى',
  'الدلتا',
  'القناة وسيناء',
  'الصعيد',
  'البحر الأحمر',
  'الصحراء الغربية',
];

export const EgyptMapModal: React.FC<EgyptMapModalProps> = ({
  currentGovId,
  activeDestinationId,
  onSelectTrip,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(activeDestinationId || 'giza');
  const [regionFilter, setRegionFilter] = useState<'الكل' | EgyptRegion>('الكل');
  const [query, setQuery] = useState('');

  const filteredGovs = useMemo(() => {
    return EGYPT_GOVERNORATES.filter((g) => {
      if (regionFilter !== 'الكل' && g.region !== regionFilter) return false;
      if (query.trim()) {
        const q = query.trim();
        return (
          g.nameAr.includes(q) ||
          g.cities.some((c) => c.includes(q)) ||
          g.landmarks.some((l) => l.includes(q))
        );
      }
      return true;
    });
  }, [regionFilter, query]);

  const currentGov: Governorate = GOVERNORATE_BY_ID[currentGovId] ?? EGYPT_GOVERNORATES[0];
  const selectedGov: Governorate = GOVERNORATE_BY_ID[selectedId] ?? EGYPT_GOVERNORATES[1];

  const directLink = currentGov.roadLinks.find((l) => l.toId === selectedGov.id);
  const approxDistance = directLink
    ? directLink.distanceKm
    : Math.max(
        25,
        Math.round(
          Math.hypot(
            currentGov.coords.x - selectedGov.coords.x,
            currentGov.coords.y - selectedGov.coords.y
          ) * 1.4
        )
      );
  const estFare = Math.max(
    12,
    Math.round(currentGov.fareBaseEgp * 0.5 + approxDistance * 0.45)
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.88)' }}
    >
      <div className="w-full max-w-6xl h-[88vh] bg-[#0f172a] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              خريطة مصر التفاعلية — 27 محافظة
            </h2>
            <span className="text-xs text-slate-400">
              موقعك الحالي: <strong className="text-emerald-400">{currentGov.nameAr}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الخريطة"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: 3-part layout (Map SVG | Governorate List | Selected Governorate Inspector) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left/Right 1: Interactive Geographic Map of Egypt */}
          <div className="lg:col-span-5 bg-[#09101d] relative flex flex-col p-3 border-b lg:border-b-0 lg:border-e border-white/10 overflow-hidden">
            <svg viewBox="0 0 850 920" className="w-full h-full max-h-[68vh] mx-auto">
              {/* Mediterranean Sea & Red Sea water backdrop */}
              <rect x="0" y="0" width="850" height="145" fill="#0c4a6e" opacity="0.45" />
              <path
                d="M590,260 L660,360 L790,720 L850,720 L850,240 L690,220 Z"
                fill="#0c4a6e"
                opacity="0.45"
              />
              {/* Egypt Landmass Silhouette */}
              <path
                d="M70,150 L290,145 L440,120 L570,138 L665,155 L745,235 L680,365 L615,305 L655,490 L765,780 L760,880 L110,880 L85,480 Z"
                fill="#1e293b"
                stroke="#334155"
                strokeWidth="3"
              />
              {/* Nile River & Delta */}
              <path
                d="M588,880 Q560,720 562,660 Q480,580 455,460 Q458,340 468,260 L345,145 M468,260 L525,135"
                fill="none"
                stroke="#0284c7"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Road Network Links */}
              {EGYPT_GOVERNORATES.map((gov) =>
                gov.roadLinks.map((link) => {
                  const target = GOVERNORATE_BY_ID[link.toId];
                  if (!target || gov.id > target.id) return null;
                  const isHighlighted =
                    (gov.id === currentGovId && target.id === selectedGov.id) ||
                    (target.id === currentGovId && gov.id === selectedGov.id);
                  return (
                    <line
                      key={`${gov.id}-${target.id}`}
                      x1={gov.coords.x}
                      y1={gov.coords.y}
                      x2={target.coords.x}
                      y2={target.coords.y}
                      stroke={isHighlighted ? '#f59e0b' : '#475569'}
                      strokeWidth={isHighlighted ? 4.5 : 1.5}
                      strokeDasharray={isHighlighted ? undefined : '4 4'}
                      opacity={isHighlighted ? 1 : 0.6}
                    />
                  );
                })
              )}

              {/* 27 Governorate Pins */}
              {EGYPT_GOVERNORATES.map((gov) => {
                const isCurrent = gov.id === currentGovId;
                const isSelected = gov.id === selectedGov.id;
                return (
                  <g
                    key={gov.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(gov.id)}
                  >
                    <circle
                      cx={gov.coords.x}
                      cy={gov.coords.y}
                      r={isSelected ? 13 : isCurrent ? 11 : 7}
                      fill={
                        isCurrent
                          ? '#10b981'
                          : isSelected
                          ? '#f59e0b'
                          : '#e2e8f0'
                      }
                      stroke="#0f172a"
                      strokeWidth="2.5"
                    />
                    <text
                      x={gov.coords.x}
                      y={gov.coords.y - 14}
                      textAnchor="middle"
                      fill={isSelected || isCurrent ? '#fef08a' : '#cbd5e1'}
                      fontSize={isSelected ? '19' : '14'}
                      fontWeight={isSelected ? '800' : '600'}
                      fontFamily="Cairo, sans-serif"
                    >
                      {gov.nameAr}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Middle: Search & Filterable 27 Governorates Directory */}
          <div className="lg:col-span-3 flex flex-col border-b lg:border-b-0 lg:border-e border-white/10 overflow-hidden">
            <div className="p-3 border-b border-white/10 flex flex-col gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن محافظة أو مركز أو قرية..."
                  className="w-full bg-slate-900 border border-white/15 rounded-lg pr-9 pl-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {REGIONS.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      regionFilter === reg
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll p-2 space-y-1">
              {filteredGovs.map((gov) => {
                const isSelected = gov.id === selectedGov.id;
                const isCurrent = gov.id === currentGovId;
                return (
                  <button
                    key={gov.id}
                    type="button"
                    onClick={() => setSelectedId(gov.id)}
                    className={`w-full text-right px-3 py-2 rounded-lg flex items-center justify-between text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-500/20 border border-amber-400/60 text-white'
                        : 'bg-slate-900/60 hover:bg-slate-800 text-slate-200 border border-transparent'
                    }`}
                  >
                    <div>
                      <div className="font-bold">{gov.nameAr}</div>
                      <div className="text-[10px] text-slate-400">{gov.region}</div>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-bold text-emerald-400">
                        موقعك
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inspector: Cities, Centers, Villages, Landmarks & Trip Launch */}
          <div className="lg:col-span-4 p-5 flex flex-col justify-between overflow-y-auto custom-scroll">
            <div className="space-y-4">
              <div>
                <div className="text-xs text-amber-400 font-semibold">
                  {selectedGov.region}
                </div>
                <h3 className="text-2xl font-extrabold text-white mt-0.5">
                  محافظة {selectedGov.nameAr}
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-900 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-400">المسافة</div>
                  <div className="text-base font-bold text-white font-mono-num">
                    {selectedGov.id === currentGov.id ? 'داخل المدينة' : `${approxDistance} كم`}
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-400">أجرة الراكب</div>
                  <div className="text-base font-bold text-amber-400 font-mono-num">
                    {estFare} ج.م
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[11px] text-slate-400">الزحام</div>
                  <div className="text-base font-bold text-sky-300 font-mono-num">
                    {Math.round(selectedGov.trafficDensity * 100)}%
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-1.5">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  <span>المدن والمراكز والقرى التابعة</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/70 p-3 rounded-xl border border-white/5">
                  {selectedGov.cities.join(' · ')}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-1.5">
                  <Landmark className="w-4 h-4 text-amber-400" />
                  <span>المعالم والطرق الشهيرة</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/70 p-3 rounded-xl border border-white/5">
                  {selectedGov.landmarks.join(' · ')}
                </p>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-300 mb-1.5">
                  مواقف الميكروباص الرئيسية
                </div>
                <p className="text-xs text-emerald-300 bg-slate-900/70 p-3 rounded-xl border border-white/5">
                  {selectedGov.stops.join(' · ')}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4">
              <button
                type="button"
                onClick={() => onSelectTrip(selectedGov.id)}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors"
              >
                <Navigation className="w-4 h-4" />
                <span>
                  {selectedGov.id === currentGov.id
                    ? `قيادة داخل ${selectedGov.nameAr}`
                    : `ابدأ رحلة ركاب إلى ${selectedGov.nameAr}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
