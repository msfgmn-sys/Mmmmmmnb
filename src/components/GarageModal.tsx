import React, { useState } from 'react';
import { Building, Check, Palette, Sparkles, Truck, Wrench, X } from 'lucide-react';
import { FLEET_BUS_CATALOG } from '../game/simulation';
import { EconomyState, VehicleCustomization } from '../game/types';

interface GarageModalProps {
  customization: VehicleCustomization;
  economy: EconomyState;
  onUpdateCustomization: (next: VehicleCustomization, costEgp: number) => boolean;
  onPurchaseBus: (catalogIdx: number) => boolean;
  onRenameCompany: (name: string) => void;
  onClose: () => void;
}

const PAINT_SWATCHES = [
  { label: 'أبيض مرسيدس', hex: '#f3f4f6', price: 0 },
  { label: 'أزرق نيلي', hex: '#1d4ed8', price: 350 },
  { label: 'فضي معدني', hex: '#94a3b8', price: 400 },
  { label: 'أسود ملكي', hex: '#18181b', price: 500 },
  { label: 'أخضر إسكندراني', hex: '#0f766e', price: 450 },
  { label: 'نبيتي فخم', hex: '#7f1d1d', price: 450 },
];

const LIVERY_SWATCHES = [
  { label: 'ذهبي مصري', hex: '#c9881a' },
  { label: 'أزرق سماوي', hex: '#0284c7' },
  { label: 'أحمر سباق', hex: '#dc2626' },
  { label: 'أخضر دلتا', hex: '#15803d' },
];

export const GarageModal: React.FC<GarageModalProps> = ({
  customization,
  economy,
  onUpdateCustomization,
  onPurchaseBus,
  onRenameCompany,
  onClose,
}) => {
  const [tab, setTab] = useState<'customize' | 'company'>('customize');
  const [companyInput, setCompanyInput] = useState(economy.companyName);
  const [feedback, setFeedback] = useState<string | null>(null);

  const tryApply = (patch: Partial<VehicleCustomization>, cost: number, msg: string) => {
    const ok = onUpdateCustomization({ ...customization, ...patch }, cost);
    setFeedback(ok ? msg : 'الرصيد لا يكفي لهذه الترقية!');
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 15, 0.88)' }}
    >
      <div className="w-full max-w-5xl h-[86vh] bg-[#0f172a] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-4">
            <Wrench className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg md:text-xl font-extrabold text-white">
              جراج التعديل وشركة النقل
            </h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setTab('customize')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'customize'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                تعديل الميكروباص
              </button>
              <button
                type="button"
                onClick={() => setTab('company')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'company'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                شركة النقل والأسطول ({economy.fleet.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm font-bold text-amber-400 font-mono-num">
              {Math.round(economy.moneyEgp).toLocaleString('en-US')} ج.م
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الجراج"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="px-6 py-2 bg-amber-500/15 border-b border-amber-400/30 text-xs font-bold text-amber-300">
            {feedback}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scroll p-6">
          {tab === 'customize' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Paint & Livery */}
              <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Palette className="w-4 h-4 text-amber-400" />
                  <span>لون الهيكل والخطوط الجانبية</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {PAINT_SWATCHES.map((sw) => {
                    const active = customization.paintColor === sw.hex;
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          tryApply(
                            { paintColor: sw.hex },
                            active ? 0 : sw.price,
                            `تم طلاء الميكروباص باللون: ${sw.label}`
                          )
                        }
                        className={`p-2 rounded-xl border text-right flex items-center gap-2 text-xs cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <div className="truncate">
                          <div className="font-bold truncate">{sw.label}</div>
                          <div className="text-[10px] text-amber-400 font-mono-num">
                            {sw.price === 0 ? 'مجاني' : `${sw.price} ج.م`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="text-xs text-slate-400 mb-2">لون خط الهوية الجانبي (150 ج.م)</div>
                  <div className="flex gap-2">
                    {LIVERY_SWATCHES.map((ls) => (
                      <button
                        key={ls.hex}
                        type="button"
                        onClick={() =>
                          tryApply(
                            { liveryColor: ls.hex },
                            customization.liveryColor === ls.hex ? 0 : 150,
                            `تم تغيير الخط الجانبي إلى ${ls.label}`
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                          customization.liveryColor === ls.hex
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-slate-950/60 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full"
                          style={{ backgroundColor: ls.hex }}
                        />
                        <span>{ls.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Engine & Performance */}
              <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>ترقية المحرك والأداء (مرسيدس ديزل)</span>
                </div>

                <div className="space-y-2">
                  {[
                    { lvl: 1 as const, label: 'محرك 150 حصان القياسي', cost: 0 },
                    { lvl: 2 as const, label: 'محرك 190 حصان CDI مطوّر', cost: 1200 },
                    { lvl: 3 as const, label: 'محرك 240 حصان V6 تيربو', cost: 2600 },
                  ].map((eng) => {
                    const active = customization.engineLevel === eng.lvl;
                    return (
                      <button
                        key={eng.lvl}
                        type="button"
                        onClick={() =>
                          tryApply(
                            { engineLevel: eng.lvl },
                            active ? 0 : eng.cost,
                            `تم تركيب ${eng.label}`
                          )
                        }
                        className={`w-full px-4 py-2.5 rounded-xl border flex items-center justify-between text-xs cursor-pointer ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/15 text-white'
                            : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-bold">{eng.label}</span>
                        <span className="font-mono-num text-amber-400">
                          {active ? 'مُركّب' : eng.cost === 0 ? 'قياسي' : `${eng.cost} ج.م`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rims & Lights */}
              <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="text-sm font-bold text-white">الجنوط والإضاءة</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'classic' as const, name: 'جنوط كلاسيك', price: 0 },
                    { id: 'chrome' as const, name: 'جنوط كروم', price: 480 },
                    { id: 'sport' as const, name: 'جنوط سبورت', price: 750 },
                  ].map((rim) => (
                    <button
                      key={rim.id}
                      type="button"
                      onClick={() =>
                        tryApply(
                          { rimStyle: rim.id },
                          customization.rimStyle === rim.id ? 0 : rim.price,
                          `تم تغيير الجنوط إلى ${rim.name}`
                        )
                      }
                      className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        customization.rimStyle === rim.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      <div>{rim.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono-num mt-1">
                        {rim.price === 0 ? 'قياسي' : `${rim.price} ج.م`}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  {[
                    { id: 'halogen' as const, name: 'هالوجين', price: 0 },
                    { id: 'led_white' as const, name: 'LED أبيض', price: 380 },
                    { id: 'xenon_gold' as const, name: 'زينون ذهبي', price: 520 },
                  ].map((hl) => (
                    <button
                      key={hl.id}
                      type="button"
                      onClick={() =>
                        tryApply(
                          { headlightStyle: hl.id },
                          customization.headlightStyle === hl.id ? 0 : hl.price,
                          `تم تعديل الكشافات إلى ${hl.name}`
                        )
                      }
                      className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        customization.headlightStyle === hl.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      <div>{hl.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono-num mt-1">
                        {hl.price === 0 ? 'قياسي' : `${hl.price} ج.م`}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cabin Seats, Dashboard & Accessories */}
              <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="text-sm font-bold text-white">الصالون والطبلون والإكسسوارات</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'standard' as const, name: 'مقاعد قماش', price: 0 },
                    { id: 'velvet_red' as const, name: 'قطيفة حمراء', price: 420 },
                    { id: 'luxury_leather' as const, name: 'جلد فاخر', price: 850 },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        tryApply(
                          { seatStyle: st.id },
                          customization.seatStyle === st.id ? 0 : st.price,
                          `تم تحديث الصالون: ${st.name}`
                        )
                      }
                      className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        customization.seatStyle === st.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      <div>{st.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono-num mt-1">
                        {st.price === 0 ? 'قياسي' : `${st.price} ج.م`}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'classic_wood' as const, name: 'طبلون كلاسيك', price: 0 },
                    { id: 'carbon_sport' as const, name: 'طبلون كربون', price: 450 },
                    { id: 'royal_beige' as const, name: 'طبلون ملكي', price: 450 },
                  ].map((dt) => (
                    <button
                      key={dt.id}
                      type="button"
                      onClick={() =>
                        tryApply(
                          { dashboardTheme: dt.id },
                          customization.dashboardTheme === dt.id ? 0 : dt.price,
                          `تم تغيير شكل الطبلون: ${dt.name}`
                        )
                      }
                      className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        customization.dashboardTheme === dt.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-slate-950/60 text-slate-300'
                      }`}
                    >
                      <div>{dt.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono-num mt-1">
                        {dt.price === 0 ? 'قياسي' : `${dt.price} ج.م`}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      tryApply(
                        { hasRoofRack: !customization.hasRoofRack },
                        customization.hasRoofRack ? 0 : 350,
                        customization.hasRoofRack ? 'تمت إزالة شبكة السقف' : 'تم تركيب شبكة السقف'
                      )
                    }
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      customization.hasRoofRack
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    {customization.hasRoofRack && <Check className="w-4 h-4" />}
                    <span>شبكة السقف (350 ج.م)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      tryApply(
                        { hasNeonTrim: !customization.hasNeonTrim },
                        customization.hasNeonTrim ? 0 : 500,
                        customization.hasNeonTrim ? 'تم إطفاء الإضاءة السفلية' : 'تم تركيب إضاءة سفلية'
                      )
                    }
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      customization.hasNeonTrim
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    {customization.hasNeonTrim && <Check className="w-4 h-4" />}
                    <span>إضاءة شاسيه (500 ج.م)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Transport Company & Fleet Tab */
            <div className="space-y-6">
              <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Building className="w-6 h-6 text-amber-400" />
                  <div>
                    <div className="text-xs text-slate-400">اسم شركة النقل الخاصة بك</div>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        value={companyInput}
                        onChange={(e) => setCompanyInput(e.target.value)}
                        className="bg-slate-950 border border-white/15 rounded-lg px-3 py-1.5 text-sm font-bold text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onRenameCompany(companyInput.trim() || economy.companyName);
                          setFeedback('تم تحديث اسم الشركة بنجاح');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        حفظ الاسم
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-center">
                  <div>
                    <div className="text-[11px] text-slate-400">مستوى الشركة</div>
                    <div className="text-lg font-bold text-amber-400 font-mono-num">
                      {economy.companyLevel}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">الرحلات المكتملة</div>
                    <div className="text-lg font-bold text-white font-mono-num">
                      {economy.completedTrips}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">إجمالي الركاب</div>
                    <div className="text-lg font-bold text-emerald-400 font-mono-num">
                      {economy.totalPassengersCarried}
                    </div>
                  </div>
                </div>
              </div>

              {/* Owned Fleet */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  أسطولك الحالي ({economy.fleet.length} ميكروباص)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {economy.fleet.map((bus) => (
                    <div
                      key={bus.id}
                      className="bg-slate-900 border border-white/10 rounded-xl p-3 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-amber-400" />
                        <div>
                          <div className="text-sm font-bold text-white">{bus.name}</div>
                          <div className="text-xs text-slate-400">{bus.routeLabel}</div>
                        </div>
                      </div>
                      <div className="text-left font-mono-num text-xs text-emerald-400 font-bold">
                        {bus.dailyIncomeEgp > 0 ? `+${Math.round(bus.dailyIncomeEgp * 0.45)} ج.م/رحلة` : 'قيادتك'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Buy Additional Microbuses */}
              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  شراء ميكروباصات إضافية لتوسيع الشركة (دخل سلبي مع كل رحلة)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {FLEET_BUS_CATALOG.map((item, idx) => (
                    <div
                      key={item.name}
                      className="bg-slate-900/80 border border-white/10 rounded-xl p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{item.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          الخط: {item.routeLabel} · عائد كل رحلة:{' '}
                          <span className="text-emerald-400 font-mono-num">
                            +{Math.round(item.dailyIncomeEgp * 0.45)} ج.م
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const ok = onPurchaseBus(idx);
                          setFeedback(
                            ok
                              ? `مبروك! تم شراء ${item.name} وإضافته لأسطولك`
                              : 'الرصيد الحالي لا يكفي لشراء هذا الميكروباص'
                          );
                        }}
                        disabled={economy.moneyEgp < item.priceEgp}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                          economy.moneyEgp >= item.priceEgp
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        شراء ({item.priceEgp.toLocaleString('en-US')} ج.م)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
