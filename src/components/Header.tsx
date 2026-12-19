import { useEffect, useState, type RefObject } from 'react';
import {
  Cloud,
  CloudOff,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { SyncStatus } from '../utils/watchedSync';

interface HeaderProps {
  totalCount: number;
  watchedCount: number;
  filteredTotal: number;
  filteredWatched: number;
  isSyncConnected: boolean;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

export function Header({
  totalCount,
  watchedCount,
  filteredTotal,
  filteredWatched,
  isSyncConnected,
  syncStatus,
  onOpenSync,
  isAdmin,
  onOpenAdmin,
  theme,
  onToggleTheme,
  scrollContainerRef,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const onScroll = () => {
      const y = el.scrollTop;
      const maxScroll = el.scrollHeight - el.clientHeight;
      setIsScrolled((prev) => {
        if (!prev && y > 60 && maxScroll > 180) return true;
        if (prev && y < 16) return false;
        return prev;
      });
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollContainerRef]);

  const overallPercent =
    totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;
  const filteredPercent =
    filteredTotal > 0 ? Math.round((filteredWatched / filteredTotal) * 100) : 0;
  const isFiltered = filteredTotal !== totalCount;
  const activeCount = isFiltered ? filteredWatched : watchedCount;
  const activeTotal = isFiltered ? filteredTotal : totalCount;
  const activePercent = isFiltered ? filteredPercent : overallPercent;
  const isComplete = activePercent >= 100;
  const progressBarClass =
    activePercent >= 90
      ? `bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.75)] dark:from-amber-400 dark:via-yellow-200 dark:to-amber-400 dark:shadow-[0_0_10px_rgba(253,224,71,0.65)] ${
          isComplete ? 'progress-gold-glow' : ''
        }`
      : activePercent >= 60
        ? 'bg-gradient-to-r from-slate-400 via-zinc-200 to-slate-300 shadow-[0_0_8px_rgba(148,163,184,0.65)] dark:from-slate-400 dark:via-slate-100 dark:to-slate-300 dark:shadow-[0_0_8px_rgba(226,232,240,0.55)]'
        : activePercent >= 30
          ? 'bg-gradient-to-r from-rose-500 via-pink-300 to-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.5)] dark:from-rose-400 dark:via-pink-200 dark:to-rose-300 dark:shadow-[0_0_8px_rgba(251,113,133,0.55)]'
          : 'bg-slate-400 dark:bg-slate-500';

  const renderProgressFill = () => (
    <div
      className={`relative h-full overflow-hidden rounded-full transition-all duration-300 ${progressBarClass}`}
      style={{ width: `${activePercent}%` }}
    >
      {isComplete ? (
        <>
          {[
            { left: '16%', delay: '0s' },
            { left: '38%', delay: '0.4s' },
            { left: '64%', delay: '0.8s' },
            { left: '86%', delay: '1.2s' },
          ].map((spark) => (
            <span
              key={spark.left}
              aria-hidden="true"
              style={{ left: spark.left, animationDelay: spark.delay }}
              className="progress-twinkle pointer-events-none absolute top-1/2 h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,255,255,0.95)]"
            />
          ))}
        </>
      ) : (
        activePercent >= 30 && (
          <span
            aria-hidden="true"
            className="progress-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/90 to-transparent"
          />
        )
      )}
    </div>
  );

  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <header className="z-30 shrink-0 border-b border-neutral-200 bg-white/95 backdrop-blur-md transition-[padding] duration-200 dark:border-neutral-800/80 dark:bg-neutral-950/95">
      <div
        className={`mx-auto flex max-w-7xl flex-col px-3 transition-all duration-200 sm:gap-2.5 sm:px-6 sm:py-3.5 ${
          isScrolled ? 'gap-1 py-1.5' : 'gap-2 py-2.5'
        }`}
      >
        {/* Top Row: Brand title on left + compact utility buttons (Theme, Sync/Login) on top-right */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              className={`shrink-0 transition-all duration-200 sm:h-9 sm:w-9 ${
                isScrolled ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            />
            <div className="flex min-w-0 items-center gap-2">
              <h1
                className={`truncate font-bold tracking-tight text-neutral-900 transition-all duration-200 sm:text-xl dark:text-neutral-50 ${
                  isScrolled ? 'text-sm' : 'text-base'
                }`}
              >
                AhnCine
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                영화제 · 명작 컬렉션
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={compactBtnClass}
                title="관리자: 영화제 수상작 추가"
              >
                <ShieldCheck className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                <span>관리</span>
              </button>
            )}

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
              title="Firebase 클라우드 시청 기록 동기화"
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
                      : '로그인'}
              </span>
            </button>
          </div>
        </div>

        {/* Second Row: Subtitle + Watched Progress Bar */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p
            className={`truncate text-[11px] text-neutral-500 sm:block sm:text-xs dark:text-neutral-400 ${
              isScrolled ? 'hidden' : 'block'
            }`}
          >
            주요 영화제 수상작 · 추천 명작 · 거장 컬렉션 아카이브
          </p>

          <div className="w-full sm:w-64">
            <div
              className={`flex items-center justify-between gap-2 sm:mb-1 sm:text-[11px] ${
                isScrolled ? 'mb-0 text-[10px]' : 'mb-1 text-[11px]'
              }`}
            >
              <span className="shrink-0 font-medium text-neutral-600 dark:text-neutral-300">
                {isFiltered ? '현재 조건 관람률' : '전체 관람률'}
              </span>
              {isScrolled && (
                <div className="h-1 min-w-0 flex-1 rounded-full bg-neutral-200 sm:hidden dark:bg-neutral-800">
                  {renderProgressFill()}
                </div>
              )}
              <span className="shrink-0 tabular-nums text-amber-700 dark:text-amber-300">
                <strong className="font-semibold">{activeCount}</strong> / {activeTotal}편 (
                {activePercent}%)
              </span>
            </div>
            <div
              className={`h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 ${
                isScrolled ? 'hidden sm:block' : 'block'
              }`}
            >
              {renderProgressFill()}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
