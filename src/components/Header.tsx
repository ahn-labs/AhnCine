import { useRef } from 'react';
import {
  Clapperboard,
  Cloud,
  CloudOff,
  Download,
  Moon,
  RefreshCw,
  Sun,
  Upload,
} from 'lucide-react';
import type { SyncStatus } from '../utils/gistSync';

interface HeaderProps {
  totalCount: number;
  watchedCount: number;
  filteredTotal: number;
  filteredWatched: number;
  onExport: () => void;
  onImport: (file: File) => void;
  isSyncConnected: boolean;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function Header({
  totalCount,
  watchedCount,
  filteredTotal,
  filteredWatched,
  onExport,
  onImport,
  isSyncConnected,
  syncStatus,
  onOpenSync,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const overallPercent =
    totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const filteredPercent =
    filteredTotal > 0 ? Math.round((filteredWatched / filteredTotal) * 100) : 0;
  const isFiltered = filteredTotal !== totalCount;

  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <header className="border-b border-neutral-200 bg-white/90 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2.5 sm:gap-2.5 sm:px-6 sm:py-3.5">
        {/* Top Row: Brand title on left + compact utility buttons (Theme, Sync, Backup, Restore) on top-right */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-neutral-950 shadow-md shadow-amber-500/20 sm:h-9 sm:w-9 sm:rounded-xl">
              <Clapperboard className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.2} />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-base font-bold tracking-tight text-neutral-900 sm:text-xl dark:text-neutral-50">
                AhnCine
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                영화제 · 명작 컬렉션
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className={compactBtnClass}
              title={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
              aria-label={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
            >
              {theme === 'dark' ? (
                <Sun className="h-3 w-3 text-amber-400" />
              ) : (
                <Moon className="h-3 w-3 text-neutral-700" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? '라이트' : '다크'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSync}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:py-1 sm:text-[11px] ${
                syncStatus === 'error'
                  ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/20'
                  : isSyncConnected
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white'
              }`}
              title="GitHub Gist 관람 기록 동기화 설정"
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : isSyncConnected ? (
                <Cloud className="h-3 w-3" />
              ) : (
                <CloudOff className="h-3 w-3" />
              )}
              <span>
                {syncStatus === 'syncing'
                  ? '동기화'
                  : syncStatus === 'error'
                    ? '오류'
                    : isSyncConnected
                      ? '동기화됨'
                      : '동기화'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExport}
              className={compactBtnClass}
              title="관람 기록 JSON 백업 다운로드"
            >
              <Download className="h-3 w-3" />
              <span>백업</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={compactBtnClass}
              title="관람 기록 JSON 파일 불러오기"
            >
              <Upload className="h-3 w-3" />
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

        {/* Second Row: Subtitle + Watched Progress Bar */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="truncate text-[11px] text-neutral-500 sm:text-xs dark:text-neutral-400">
            주요 영화제 수상작 · 추천 명작 · 거장 컬렉션 아카이브
          </p>

          <div className="w-full sm:w-64">
            <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">
                {isFiltered ? '현재 조건 관람률' : '전체 관람률'}
              </span>
              <span className="tabular-nums text-amber-700 dark:text-amber-300">
                <strong className="font-semibold">
                  {isFiltered ? filteredWatched : watchedCount}
                </strong>{' '}
                / {isFiltered ? filteredTotal : totalCount}편 (
                {isFiltered ? filteredPercent : overallPercent}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300 dark:to-amber-300"
                style={{ width: `${isFiltered ? filteredPercent : overallPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
