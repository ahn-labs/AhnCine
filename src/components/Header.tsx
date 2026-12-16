import { useRef } from 'react';
import { Clapperboard, Download, Upload } from 'lucide-react';

interface HeaderProps {
  totalCount: number;
  watchedCount: number;
  filteredTotal: number;
  filteredWatched: number;
  onExport: () => void;
  onImport: (file: File) => void;
}

export function Header({
  totalCount,
  watchedCount,
  filteredTotal,
  filteredWatched,
  onExport,
  onImport,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const overallPercent =
    totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const filteredPercent =
    filteredTotal > 0 ? Math.round((filteredWatched / filteredTotal) * 100) : 0;
  const isFiltered = filteredTotal !== totalCount;

  return (
    <header className="border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-neutral-950 shadow-lg shadow-amber-500/20">
            <Clapperboard className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-neutral-50 sm:text-2xl">
                Ahns Cinémathèque
              </h1>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                영화제 · 명작 컬렉션
              </span>
            </div>
            <p className="text-xs text-neutral-400 sm:text-sm">
              주요 영화제 수상작 · 추천 명작 · 거장 컬렉션 아카이브
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
          <div className="min-w-[220px] flex-1 sm:flex-initial">
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-neutral-300">
                {isFiltered ? '현재 조건 관람률' : '전체 관람률'}
              </span>
              <span className="tabular-nums text-amber-300">
                <strong className="font-semibold">
                  {isFiltered ? filteredWatched : watchedCount}
                </strong>{' '}
                / {isFiltered ? filteredTotal : totalCount}편 (
                {isFiltered ? filteredPercent : overallPercent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                style={{ width: `${isFiltered ? filteredPercent : overallPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
              title="관람 기록 JSON 백업 다운로드"
            >
              <Download className="h-3.5 w-3.5" />
              <span>백업</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-neutral-700 hover:bg-neutral-800 hover:text-white"
              title="관람 기록 JSON 파일 불러오기"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>복원</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImport(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
