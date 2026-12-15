import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { MapViewport } from './components/MapViewport';
import { LANDMARKS, LandmarkItem, ZONE_META, ZoneId } from './data/landmarks';
import { downloadStandaloneHtml } from './utils/exportSingleHtml';

type ZoneFilter = 'all' | ZoneId;

function formatThaiTime(hour: number) {
  const normalized = ((hour % 24) + 24) % 24;
  const hh = Math.floor(normalized).toString().padStart(2, '0');
  const mm = Math.round((normalized % 1) * 60) % 60;
  const mmStr = mm.toString().padStart(2, '0');

  let period = 'กลางวัน';
  if (normalized >= 5.5 && normalized < 9.5) period = 'เช้า';
  else if (normalized >= 9.5 && normalized < 16.5) period = 'กลางวัน';
  else if (normalized >= 16.5 && normalized < 19) period = 'เย็น';
  else period = 'กลางคืน';

  return { clock: `${hh}:${mmStr} น.`, period };
}

export default function App() {
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkItem | null>(null);
  const [timeHour, setTimeHour] = useState<number>(12.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const isNight = timeHour < 6 || timeHour >= 18;
  const timeInfo = formatThaiTime(timeHour);

  const filteredLandmarks = useMemo(() => {
    return LANDMARKS.filter((item) => {
      const matchesZone = zoneFilter === 'all' || item.zone === zoneFilter;
      const matchesQuery =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        item.zoneLabel.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesZone && matchesQuery;
    });
  }, [zoneFilter, searchQuery]);

  const handleResetOverview = () => {
    setSelectedLandmark(null);
    setResetSignal((n) => n + 1);
  };

  const handleStepLandmark = (dir: -1 | 1) => {
    if (!selectedLandmark) {
      setSelectedLandmark(LANDMARKS[0]);
      return;
    }
    const idx = LANDMARKS.findIndex((l) => l.id === selectedLandmark.id);
    const nextIdx = (idx + dir + LANDMARKS.length) % LANDMARKS.length;
    setSelectedLandmark(LANDMARKS[nextIdx]);
  };

  const panelSurface = isNight
    ? 'bg-slate-900/94 text-slate-100 border-slate-700/80'
    : 'bg-white/94 text-slate-900 border-slate-200/90';

  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const subtleBtn = isNight
    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* 3D Interactive Map Canvas + Floating Labels */}
      <MapViewport
        selectedId={selectedLandmark?.id ?? null}
        onSelectLandmark={setSelectedLandmark}
        timeHour={timeHour}
        showLabels={showLabels}
        resetSignal={resetSignal}
      />

      {/* Top Header Bar */}
      <header className="pointer-events-none absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-4">
        <div
          className={`pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-xl border shadow-lg ${panelSurface}`}
        >
          <Compass className="w-5 h-5 text-emerald-600 shrink-0" />
          <h1 className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
            ศูนย์การเรียนรู้เศรษฐกิจพอเพียง
          </h1>
          <span className={`hidden md:inline text-xs whitespace-nowrap ${mutedText}`}>
            แผนที่ชีววิถี 3 มิติ · {LANDMARKS.length} จุดเรียนรู้
          </span>
        </div>

        <div
          className={`pointer-events-auto flex items-center gap-2 px-2.5 py-2 rounded-xl border shadow-lg ${panelSurface}`}
        >
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${subtleBtn}`}
          >
            {showLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetOverview}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${subtleBtn}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={downloadStandaloneHtml}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">ไฟล์ HTML เดี่ยว</span>
          </button>
        </div>
      </header>

      {/* Left Menu: Select Building / Zone */}
      <aside className="pointer-events-none absolute top-[72px] left-3 bottom-3 z-20 flex items-start gap-2">
        {leftOpen ? (
          <div
            className={`pointer-events-auto w-72 max-h-full flex flex-col rounded-xl border shadow-xl overflow-hidden ${panelSurface}`}
          >
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-current/10">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-sm font-semibold whitespace-nowrap">เลือกชมแต่ละสถานที่</span>
              </div>
              <button
                type="button"
                onClick={() => setLeftOpen(false)}
                aria-label="พับเมนูด้านซ้าย"
                className={`p-1 rounded-md transition-colors ${
                  isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Search */}
            <div className="px-3 pt-2.5 pb-2">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาอาคารหรือจุดเรียนรู้..."
                  className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none transition-colors ${
                    isNight
                      ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-400'
                      : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-emerald-500'
                  }`}
                />
              </div>
            </div>

            {/* Zone Tabs */}
            <div className="px-3 pb-2 flex items-center gap-1 overflow-x-auto">
              {(
                [
                  ['all', 'ทั้งหมด'],
                  ['front', 'หน้า'],
                  ['center', 'กลาง'],
                  ['left', 'ซ้าย'],
                  ['right', 'ขวา'],
                ] as Array<[ZoneFilter, string]>
              ).map(([zId, zLabel]) => {
                const active = zoneFilter === zId;
                return (
                  <button
                    key={zId}
                    type="button"
                    onClick={() => setZoneFilter(zId)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : isNight
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {zLabel}
                  </button>
                );
              })}
            </div>

            {/* Landmarks List */}
            <div className="map-scroll flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
              {filteredLandmarks.length === 0 ? (
                <div className={`py-8 text-center text-xs ${mutedText}`}>
                  ไม่พบสถานที่ที่ค้นหา
                </div>
              ) : (
                filteredLandmarks.map((item) => {
                  const active = selectedLandmark?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLandmark(item)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : isNight
                            ? 'hover:bg-slate-800 text-slate-200'
                            : 'hover:bg-emerald-50 text-slate-800'
                      }`}
                    >
                      <span className="text-xs sm:text-[13px] truncate">{item.name}</span>
                      <span
                        className={`text-[11px] shrink-0 whitespace-nowrap ${
                          active ? 'text-slate-900/80' : mutedText
                        }`}
                      >
                        {item.zoneLabel.replace('โซน', '')}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            className={`pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-xl border shadow-lg text-xs font-semibold whitespace-nowrap ${panelSurface}`}
          >
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>รายชื่อสถานที่</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </aside>

      {/* Right Panel: Day / Night Time Slider */}
      <aside className="pointer-events-none absolute top-[72px] right-3 z-20 flex flex-col items-end">
        {rightOpen ? (
          <div
            className={`pointer-events-auto w-60 rounded-xl border shadow-xl p-3.5 space-y-3 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isNight ? (
                  <Moon className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span className="text-sm font-semibold whitespace-nowrap">เวลา กลางวัน/กลางคืน</span>
              </div>
              <button
                type="button"
                onClick={() => setRightOpen(false)}
                aria-label="พับแถบเวลา"
                className={`p-1 rounded-md transition-colors ${
                  isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold tabular-nums">{timeInfo.clock}</span>
              <span className={`text-xs font-medium ${mutedText}`}>{timeInfo.period}</span>
            </div>

            <div>
              <input
                type="range"
                min={0}
                max={24}
                step={0.25}
                value={timeHour}
                aria-label="ปรับเวลา กลางวันและกลางคืน"
                onChange={(e) => setTimeHour(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className={`flex justify-between text-[11px] tabular-nums mt-1 ${mutedText}`}>
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>24:00</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTimeHour(7.5)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
              >
                <Sunrise className="w-3.5 h-3.5 text-orange-400" />
                <span>เช้า</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeHour(12.5)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>กลางวัน</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeHour(17.75)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
              >
                <Sunset className="w-3.5 h-3.5 text-rose-500" />
                <span>เย็น</span>
              </button>
              <button
                type="button"
                onClick={() => setTimeHour(21.5)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
              >
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span>กลางคืน</span>
              </button>
            </div>

            <div className={`pt-2 border-t border-current/10 text-xs ${mutedText}`}>
              {isNight
                ? 'ไฟในอาคารและไฟถนนเปิดสว่างแล้ว'
                : 'ปรับเวลาเป็นช่วงเย็นหรือกลางคืนเพื่อเปิดไฟ'}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRightOpen(true)}
            className={`pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-xl border shadow-lg text-xs font-semibold whitespace-nowrap ${panelSurface}`}
          >
            <ChevronLeft className="w-4 h-4" />
            {isNight ? (
              <Moon className="w-4 h-4 text-amber-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <span className="tabular-nums">{timeInfo.clock}</span>
          </button>
        )}
      </aside>

      {/* Bottom Selected Landmark Detail Drawer */}
      {selectedLandmark && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(560px,calc(100vw-24px))]">
          <div
            className={`pointer-events-auto rounded-xl border shadow-2xl p-4 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className={`text-xs font-medium mb-0.5 ${mutedText}`}>
                  {ZONE_META[selectedLandmark.zone].label}
                </div>
                <h2 className="text-base sm:text-lg font-bold">{selectedLandmark.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLandmark(null)}
                aria-label="ปิดรายละเอียด"
                className={`p-1.5 rounded-lg transition-colors ${
                  isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs sm:text-sm leading-relaxed mt-2 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedLandmark.description}
            </p>

            <div className={`mt-2.5 text-xs ${mutedText}`}>
              {selectedLandmark.highlights.join(' · ')}
            </div>

            <div className="mt-3 pt-3 border-t border-current/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepLandmark(-1)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>ก่อนหน้า</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepLandmark(1)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${subtleBtn}`}
                >
                  <span>ถัดไป</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleResetOverview}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>กลับภาพรวม</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom Helper Tip when no building selected */}
      {!selectedLandmark && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 hidden sm:block">
          <div
            className={`px-3.5 py-1.5 rounded-lg border text-xs shadow-sm whitespace-nowrap ${panelSurface}`}
          >
            ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนมุมมอง · คลิกที่ป้ายชื่อหรืออาคารเพื่อซูมเข้าดู
          </div>
        </div>
      )}
    </div>
  );
}
